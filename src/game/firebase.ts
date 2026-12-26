import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  inMemoryPersistence,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (!appInstance) {
    appInstance = initializeApp(firebaseConfig);
  }
  return appInstance;
}

export function getFirebaseAuth(): Auth {
  if (!authInstance) {
    const app = getFirebaseApp();
    try {
      // Configure fallback persistence + explicit popup resolver once at init so
      // signInWithPopup stays synchronous with the user click gesture (no popup blocking)
      // and continues working even under strict/partitioned iframe storage.
      authInstance = initializeAuth(app, {
        persistence: [
          indexedDBLocalPersistence,
          browserLocalPersistence,
          browserSessionPersistence,
          inMemoryPersistence,
        ],
        popupRedirectResolver: browserPopupRedirectResolver,
      });
    } catch {
      // Fallback if Auth was already initialized (e.g., module re-evaluation)
      authInstance = getAuth(app);
    }
  }
  return authInstance;
}

export function getFirebaseDb(): Firestore {
  if (!dbInstance) {
    // Pass explicit firestoreDatabaseId from firebase-applet-config.json
    dbInstance = getFirestore(getFirebaseApp(), firebaseConfig.firestoreDatabaseId);
  }
  return dbInstance;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const auth = getFirebaseAuth();
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    const db = getFirebaseDb();
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function signInWithGoogle(): Promise<User> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider, browserPopupRedirectResolver);
  return result.user;
}

export async function signOutAccount(): Promise<void> {
  const auth = getFirebaseAuth();
  await signOut(auth);
}

export function getProfileDocPath(uid: string): string {
  return `users/${uid}/gameState/profile`;
}

export async function fetchCloudProfile(uid: string): Promise<Record<string, unknown> | null> {
  const db = getFirebaseDb();
  const path = getProfileDocPath(uid);
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'gameState', 'profile'));
    if (!snap.exists()) return null;
    return snap.data() as Record<string, unknown>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function writeCloudProfile(
  uid: string,
  payload: Record<string, unknown>,
  isNew: boolean
): Promise<void> {
  const db = getFirebaseDb();
  const path = getProfileDocPath(uid);
  try {
    const data: Record<string, unknown> = {
      ...payload,
      ownerId: uid,
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      data.createdAt = serverTimestamp();
    }
    await setDoc(doc(db, 'users', uid, 'gameState', 'profile'), data, {
      merge: !isNew,
    });
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export interface ChristmasFirstStatus {
  claimed: boolean;
  winnerName: string | null;
  score: number | null;
  isMe: boolean;
}

const CHRISTMAS_RECORD_PATH = 'globalRecords/christmasFirst';

export async function fetchChristmasFirstStatus(
  currentUid: string | null
): Promise<ChristmasFirstStatus> {
  if (!currentUid) {
    return { claimed: false, winnerName: null, score: null, isMe: false };
  }
  const db = getFirebaseDb();
  try {
    const snap = await getDoc(doc(db, 'globalRecords', 'christmasFirst'));
    if (!snap.exists()) {
      return { claimed: false, winnerName: null, score: null, isMe: false };
    }
    const data = snap.data() as Record<string, unknown>;
    return {
      claimed: true,
      winnerName: typeof data.winnerName === 'string' ? data.winnerName.slice(0, 60) : 'Explorer',
      score: typeof data.score === 'number' ? data.score : 10000,
      isMe: data.ownerId === currentUid,
    };
  } catch (error) {
    console.warn('Could not read Christmas milestone status:', error instanceof Error ? error.message : String(error));
    return { claimed: false, winnerName: null, score: null, isMe: false };
  }
}

export async function tryClaimChristmasFirst(
  uid: string,
  winnerName: string,
  score: number
): Promise<{ won: boolean; status: ChristmasFirstStatus }> {
  const db = getFirebaseDb();
  const safeName = winnerName.trim().replace(/\s+/g, ' ').slice(0, 60) || 'Explorer';
  const safeScore = Math.max(10000, Math.min(10000000, Math.floor(score)));
  const ref = doc(db, 'globalRecords', 'christmasFirst');

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) {
        const data = snap.data() as Record<string, unknown>;
        return {
          won: false,
          status: {
            claimed: true,
            winnerName:
              typeof data.winnerName === 'string' ? data.winnerName.slice(0, 60) : 'Explorer',
            score: typeof data.score === 'number' ? data.score : 10000,
            isMe: data.ownerId === uid,
          },
        };
      }

      tx.set(ref, {
        ownerId: uid,
        winnerName: safeName,
        score: safeScore,
        claimedAt: serverTimestamp(),
      });

      return {
        won: true,
        status: {
          claimed: true,
          winnerName: safeName,
          score: safeScore,
          isMe: true,
        },
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, CHRISTMAS_RECORD_PATH);
  }
}

export interface DailyLeaderboardEntry {
  ownerId: string;
  dateKey: string;
  displayName: string;
  score: number;
  selectedOutfit: string;
  selectedDino: string;
  updatedAtMs: number;
}

const VALID_SLUG_RE = /^[a-z0-9_-]{1,32}$/;
const VALID_DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

function sanitizeSlug(val: string, fallback: string): string {
  return VALID_SLUG_RE.test(val) ? val : fallback;
}

export function subscribeDailyLeaderboard(
  dateKey: string,
  onEntries: (entries: DailyLeaderboardEntry[]) => void,
  onError: (err: unknown) => void,
  maxEntries = 25
): () => void {
  if (!VALID_DATE_KEY_RE.test(dateKey)) {
    onEntries([]);
    return () => {};
  }
  const db = getFirebaseDb();
  const safeLimit = Math.max(1, Math.min(50, Math.floor(maxEntries)));
  const colRef = collection(db, 'dailyLeaderboards', dateKey, 'entries');
  const q = query(
    colRef,
    where('dateKey', '==', dateKey),
    orderBy('score', 'desc'),
    limit(safeLimit)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: DailyLeaderboardEntry[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const score = typeof d.score === 'number' && Number.isFinite(d.score) ? Math.floor(d.score) : 0;
        const ts = d.updatedAt as { toMillis?: () => number } | undefined;
        items.push({
          ownerId: typeof d.ownerId === 'string' ? d.ownerId : docSnap.id,
          dateKey: typeof d.dateKey === 'string' ? d.dateKey : dateKey,
          displayName: typeof d.displayName === 'string' && d.displayName.trim() ? d.displayName.slice(0, 60) : 'Explorer',
          score,
          selectedOutfit: typeof d.selectedOutfit === 'string' ? sanitizeSlug(d.selectedOutfit, 'explorer') : 'explorer',
          selectedDino: typeof d.selectedDino === 'string' ? sanitizeSlug(d.selectedDino, 'classic') : 'classic',
          updatedAtMs: typeof ts?.toMillis === 'function' ? ts.toMillis() : 0,
        });
      });
      onEntries(items);
    },
    (error) => {
      console.warn('Leaderboard subscription error:', error instanceof Error ? error.message : String(error));
      onError(error);
    }
  );
}

export async function submitDailyLeaderboardEntry(
  uid: string,
  dateKey: string,
  displayName: string,
  score: number,
  selectedOutfit: string,
  selectedDino: string
): Promise<boolean> {
  if (!VALID_DATE_KEY_RE.test(dateKey)) return false;
  const safeScore = Math.max(0, Math.min(10000000, Math.floor(score)));
  if (safeScore <= 0) return false;

  const safeName = displayName.trim().replace(/\s+/g, ' ').slice(0, 60) || 'Explorer';
  const safeOutfit = sanitizeSlug(selectedOutfit, 'explorer');
  const safeDino = sanitizeSlug(selectedDino, 'classic');
  const db = getFirebaseDb();
  const path = `dailyLeaderboards/${dateKey}/entries/${uid}`;
  const ref = doc(db, 'dailyLeaderboards', dateKey, 'entries', uid);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) {
        const existingScore = Number(snap.data()?.score ?? 0);
        if (Number.isFinite(existingScore) && safeScore <= existingScore) {
          return false;
        }
      }
      tx.set(ref, {
        ownerId: uid,
        dateKey,
        displayName: safeName,
        score: safeScore,
        selectedOutfit: safeOutfit,
        selectedDino: safeDino,
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface AllTimeLeaderboardEntry {
  ownerId: string;
  displayName: string;
  score: number;
  selectedOutfit: string;
  selectedDino: string;
  updatedAtMs: number;
}

export function subscribeAllTimeLeaderboard(
  onEntries: (entries: AllTimeLeaderboardEntry[]) => void,
  onError: (err: unknown) => void,
  maxEntries = 25
): () => void {
  const db = getFirebaseDb();
  const safeLimit = Math.max(1, Math.min(50, Math.floor(maxEntries)));
  const colRef = collection(db, 'allTimeLeaderboard');
  const q = query(colRef, where('score', '>=', 0), orderBy('score', 'desc'), limit(safeLimit));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: AllTimeLeaderboardEntry[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const score =
          typeof d.score === 'number' && Number.isFinite(d.score) ? Math.floor(d.score) : 0;
        const ts = d.updatedAt as { toMillis?: () => number } | undefined;
        items.push({
          ownerId: typeof d.ownerId === 'string' ? d.ownerId : docSnap.id,
          displayName:
            typeof d.displayName === 'string' && d.displayName.trim()
              ? d.displayName.slice(0, 60)
              : 'Explorer',
          score,
          selectedOutfit:
            typeof d.selectedOutfit === 'string'
              ? sanitizeSlug(d.selectedOutfit, 'explorer')
              : 'explorer',
          selectedDino:
            typeof d.selectedDino === 'string' ? sanitizeSlug(d.selectedDino, 'classic') : 'classic',
          updatedAtMs: typeof ts?.toMillis === 'function' ? ts.toMillis() : 0,
        });
      });
      onEntries(items);
    },
    (error) => {
      console.warn(
        'All-time leaderboard subscription error:',
        error instanceof Error ? error.message : String(error)
      );
      onError(error);
    }
  );
}

export async function submitAllTimeLeaderboardEntry(
  uid: string,
  displayName: string,
  score: number,
  selectedOutfit: string,
  selectedDino: string
): Promise<boolean> {
  const safeScore = Math.max(0, Math.min(10000000, Math.floor(score)));
  if (safeScore <= 0) return false;

  const safeName = displayName.trim().replace(/\s+/g, ' ').slice(0, 60) || 'Explorer';
  const safeOutfit = sanitizeSlug(selectedOutfit, 'explorer');
  const safeDino = sanitizeSlug(selectedDino, 'classic');
  const db = getFirebaseDb();
  const path = `allTimeLeaderboard/${uid}`;
  const ref = doc(db, 'allTimeLeaderboard', uid);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) {
        const existingScore = Number(snap.data()?.score ?? 0);
        if (Number.isFinite(existingScore) && safeScore <= existingScore) {
          return false;
        }
      }
      tx.set(ref, {
        ownerId: uid,
        displayName: safeName,
        score: safeScore,
        selectedOutfit: safeOutfit,
        selectedDino: safeDino,
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
