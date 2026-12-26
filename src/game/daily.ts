export const DAILY_BEST_STORAGE_KEY = 'canyon_dash_daily_best_v1';

export interface DailyBestRecord {
  date: string;
  bestScore: number;
}

export function getDailyDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function hashSeed(seed: string): number {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0;
}

/** Deterministic Mulberry32 PRNG returning values in [0, 1). */
export function createSeededRng(seedStr: string): () => number {
  let state = hashSeed(seedStr) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function loadDailyBest(dateKey: string = getDailyDateKey()): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(DAILY_BEST_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as Partial<DailyBestRecord>;
    if (parsed.date !== dateKey) return 0;
    const val = Number(parsed.bestScore);
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(10000000, Math.floor(val));
  } catch {
    return 0;
  }
}

export function saveDailyBest(dateKey: string, score: number): boolean {
  if (typeof window === 'undefined') return false;
  const cleanScore = Math.max(0, Math.min(10000000, Math.floor(score)));
  const prev = loadDailyBest(dateKey);
  if (cleanScore <= prev) return false;
  try {
    const payload: DailyBestRecord = {
      date: dateKey,
      bestScore: cleanScore,
    };
    window.localStorage.setItem(DAILY_BEST_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export interface RawLeaderboardItem {
  ownerId: string;
  displayName: string;
  score: number;
  selectedOutfit: string;
  selectedDino: string;
  updatedAtMs?: number;
}

export interface RankedLeaderboardItem extends RawLeaderboardItem {
  rank: number;
  isMe: boolean;
}

export function rankLeaderboardEntries(
  entries: RawLeaderboardItem[],
  currentUid: string | null
): RankedLeaderboardItem[] {
  const sorted = [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const ta = a.updatedAtMs ?? 0;
    const tb = b.updatedAtMs ?? 0;
    if (ta !== tb) return ta - tb;
    return a.displayName.localeCompare(b.displayName);
  });
  return sorted.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
    isMe: currentUid !== null && entry.ownerId === currentUid,
  }));
}
