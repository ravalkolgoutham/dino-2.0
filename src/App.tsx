import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CustomizeModal } from './components/CustomizeModal';
import { GameOverModal } from './components/GameOverModal';
import { HudOverlay } from './components/HudOverlay';
import { PauseModal } from './components/PauseModal';
import { QuestsModal, type QuestsModalTab } from './components/QuestsModal';
import { TitleOverlay } from './components/TitleOverlay';
import { getWeatherState } from './game/atmosphere';
import { gameAudio } from './game/audio';
import {
  clampVolume,
  DEFAULT_AMBIENT_VOLUME,
  loadVolumePref,
  PREF_AMBIENT_VOLUME_KEY,
  PREF_MUSIC_VOLUME_KEY,
  PREF_SFX_VOLUME_KEY,
  saveVolumePref,
} from './game/audioPrefs';
import {
  extractFirebaseErrorCode,
  getAuthErrorMessage,
  getCloudSyncErrorMessage,
} from './game/authErrors';
import {
  getDinoSkinById,
  getOutfitById,
  getRideableById,
  getRideableSkinById,
} from './game/catalog';
import {
  createSeededRng,
  getDailyDateKey,
  loadDailyBest,
  saveDailyBest,
} from './game/daily';
import {
  fetchChristmasFirstStatus,
  fetchCloudProfile,
  getFirebaseAuth,
  signInWithGoogle,
  signOutAccount,
  submitAllTimeLeaderboardEntry,
  submitDailyLeaderboardEntry,
  testConnection,
  tryClaimChristmasFirst,
  writeCloudProfile,
  type ChristmasFirstStatus,
} from './game/firebase';
import {
  classifySwipe,
  loadBoolPref,
  PREF_REDUCED_SHAKE_KEY,
  PREF_TUTORIAL_DONE_KEY,
  saveBoolPref,
} from './game/input';
import { loadGhostRun, saveGhostRun } from './game/mechanics';
import {
  countClaimableRewards,
  mergeStats,
  type StatCounters,
} from './game/quests';
import { renderGame } from './game/renderer';
import {
  createGameState,
  drainSoundEvents,
  startNewRun,
  stepGame,
} from './game/simulation';
import { MILESTONE_REWARDS } from './game/milestones';
import {
  claimAchievement,
  claimDailyQuest,
  getDefaultProgress,
  grantChristmasFirstSkins,
  grantMilestoneRewards,
  loadGuestProgress,
  normalizeProgress,
  sanitizeDisplayName,
  saveGuestProgress,
  serializeForCloud,
  unlockItem,
  type PlayerProgress,
  type UnlockKind,
} from './game/storage';
import { CHRISTMAS_SCORE_THRESHOLD, getTerrainBlend } from './game/terrains';
import { GAME_CONFIG, type GamePhase, type HudSnapshot } from './game/types';

function makeHudSnapshot(
  phase: GamePhase,
  bestScore: number,
  lastRunPointsEarned = 0
): HudSnapshot {
  return {
    phase,
    score: 0,
    bestScore,
    lives: GAME_CONFIG.maxLives,
    maxLives: GAME_CONFIG.maxLives,
    amberCollected: 0,
    obstaclesDodged: 0,
    distanceMeters: 0,
    countdownNumber: 0,
    isNewBest: false,
    lastRunPointsEarned,
    dinoCloseness: 0.14,
    scoreMultiplier: 1,
    multiplierTimer: 0,
    multiplierMax: GAME_CONFIG.multiplierDuration,
    shieldTimer: 0,
    shieldMax: GAME_CONFIG.shieldDuration,
    magnetTimer: 0,
    magnetMax: GAME_CONFIG.magnetDuration,
    rocketTimer: 0,
    rocketMax: GAME_CONFIG.rocketDuration,
    slowMoTimer: 0,
    slowMoMax: GAME_CONFIG.slowMoDuration,
    rageMeter: 14,
    boostCharge: 0,
    fossilCount: 0,
    rideTimer: 0,
    rideMax: GAME_CONFIG.rideDuration,
    vehicleTimer: 0,
    vehicleMax: GAME_CONFIG.vehicleDuration,
    vehicleCooldown: 0,
    vehicleCooldownMax: GAME_CONFIG.vehicleCooldown,
    nearMissCount: 0,
    terrainId: 'canyon',
    terrainName: 'Red Rock Canyon',
    isChristmas: false,
    isDaily: false,
    dailyBest: 0,
    isNewDailyBest: false,
  };
}

export default function App() {
  const initialGuestRef = useRef<PlayerProgress | null>(null);
  if (initialGuestRef.current === null) {
    const guest = loadGuestProgress();
    initialGuestRef.current = grantMilestoneRewards(
      guest,
      Math.max(guest.bestScore, guest.lifetimeStats.bestRunScore),
      false
    ).progress;
  }

  const [progress, setProgress] = useState<PlayerProgress>(initialGuestRef.current);
  const [activeUser, setActiveUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [questsOpen, setQuestsOpen] = useState(false);
  const [questsInitialTab, setQuestsInitialTab] = useState<QuestsModalTab>('daily');
  const [milestoneToast, setMilestoneToast] = useState<string | null>(null);
  const [christmasStatus, setChristmasStatus] = useState<ChristmasFirstStatus>({
    claimed: false,
    winnerName: null,
    score: null,
    isMe: false,
  });
  const [isDuckHeldUI, setIsDuckHeldUI] = useState(false);
  const [reducedShake, setReducedShake] = useState<boolean>(() =>
    loadBoolPref(PREF_REDUCED_SHAKE_KEY, false)
  );
  const [sfxVolume, setSfxVolume] = useState<number>(() =>
    loadVolumePref(PREF_SFX_VOLUME_KEY, 1)
  );
  const [musicVolume, setMusicVolume] = useState<number>(() =>
    loadVolumePref(PREF_MUSIC_VOLUME_KEY, 1)
  );
  const [ambientVolume, setAmbientVolume] = useState<number>(() =>
    loadVolumePref(PREF_AMBIENT_VOLUME_KEY, DEFAULT_AMBIENT_VOLUME)
  );
  const [dailyBest, setDailyBest] = useState<number>(() => loadDailyBest());
  const [tutorialStep, setTutorialStep] = useState<'jump' | 'duck' | 'done' | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(() =>
    makeHudSnapshot('title', initialGuestRef.current!.bestScore)
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const progressRef = useRef<PlayerProgress>(progress);
  const modalOpenRef = useRef(false);
  const cloudMetaRef = useRef<{
    uid: string | null;
    ready: boolean;
    hasDoc: boolean;
    saveTimer: number | null;
  }>({
    uid: null,
    ready: false,
    hasDoc: false,
    saveTimer: null,
  });
  const skipNextSaveRef = useRef(true);
  const lastTerrainRef = useRef<string>('canyon');
  const toastTimerRef = useRef<number | null>(null);
  const tutorialStepRef = useRef<'jump' | 'duck' | 'done' | null>(null);
  const tutorialTimerRef = useRef<number | null>(null);
  const swipeDuckTimerRef = useRef<number | null>(null);
  const gestureRef = useRef<{
    x: number;
    y: number;
    time: number;
    pointerId: number;
    fired: boolean;
  } | null>(null);
  const christmasClaimAttemptedRef = useRef(false);
  const milestoneCheckedRef = useRef<Set<string>>(new Set());
  const activeUserRef = useRef<User | null>(null);
  const authInFlightRef = useRef(false);
  const gameStateRef = useRef(createGameState(initialGuestRef.current.bestScore));
  const lastBankedRunRef = useRef(false);
  const lastRunPointsRef = useRef(0);
  const gameModeRef = useRef<'classic' | 'daily'>('classic');
  const dailyDateRef = useRef<string>(getDailyDateKey());
  const dailyRngRef = useRef<() => number>(Math.random);
  const dailyBestRef = useRef<number>(dailyBest);
  const isNewDailyBestRef = useRef(false);

  const showMilestoneToast = useCallback((msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setMilestoneToast(msg);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setMilestoneToast(null);
    }, 3400);
  }, []);

  const inputRef = useRef({
    jumpHeld: false,
    duckHeld: false,
    jumpJustPressed: false,
    duckJustPressed: false,
    touchDuckHeld: false,
    vehicleTrigger: false,
  });

  const lastHudKeyRef = useRef('');

  const claimableCount = useMemo(
    () =>
      countClaimableRewards(
        progress.dailyDate,
        progress.dailyStats,
        progress.claimedDailyQuests,
        progress.lifetimeStats,
        progress.claimedAchievements,
        progress.unlockedOutfits.length + progress.unlockedDinos.length
      ),
    [progress]
  );

  useEffect(() => {
    progressRef.current = progress;
    gameAudio.setMuted(progress.muted);

    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    // Strictly isolate persistence: signed-in users write ONLY to their private Firestore path
    // once their cloud profile has finished loading; guests write strictly to the local guest key.
    const meta = cloudMetaRef.current;
    if (meta.uid) {
      if (!meta.ready) return;
      const uid = meta.uid;
      if (meta.saveTimer !== null) {
        window.clearTimeout(meta.saveTimer);
      }
      meta.saveTimer = window.setTimeout(() => {
        meta.saveTimer = null;
        if (cloudMetaRef.current.uid !== uid || !cloudMetaRef.current.ready) return;
        const isNew = !cloudMetaRef.current.hasDoc;
        void writeCloudProfile(uid, serializeForCloud(progressRef.current), isNew)
          .then(() => {
            if (cloudMetaRef.current.uid === uid) {
              cloudMetaRef.current.hasDoc = true;
              setAuthError(null);
            }
          })
          .catch((err) => {
            if (cloudMetaRef.current.uid === uid) {
              console.warn('Cloud save failed:', extractFirebaseErrorCode(err) || 'unknown');
              setAuthError(getCloudSyncErrorMessage(err, 'save'));
            }
          });
      }, 900);
    } else {
      saveGuestProgress(progress);
    }
  }, [progress]);

  useEffect(() => {
    modalOpenRef.current = customizeOpen || questsOpen;
    if (customizeOpen || questsOpen) {
      gameAudio.stopMusic();
      gameAudio.stopAmbient();
    } else if (gameStateRef.current.phase === 'playing' && !progressRef.current.muted) {
      if (gameAudio.getMusicVolume() > 0) gameAudio.startMusic();
      if (gameAudio.getAmbientVolume() > 0) gameAudio.startAmbient();
    }
  }, [customizeOpen, questsOpen]);

  useEffect(() => {
    gameAudio.setSfxVolume(sfxVolume);
  }, [sfxVolume]);

  useEffect(() => {
    gameAudio.setMusicVolume(musicVolume);
  }, [musicVolume]);

  useEffect(() => {
    gameAudio.setAmbientVolume(ambientVolume);
  }, [ambientVolume]);

  const syncCloudForUser = useCallback((user: User) => {
    setAuthError(null);
    cloudMetaRef.current.uid = user.uid;
    cloudMetaRef.current.ready = false;
    cloudMetaRef.current.hasDoc = false;
    const safeName = sanitizeDisplayName(user.displayName || 'Explorer');

    void Promise.all([fetchCloudProfile(user.uid), fetchChristmasFirstStatus(user.uid)])
      .then(([raw, trophy]) => {
        // Guard against stale async completion if user signed out/switched mid-fetch
        if (cloudMetaRef.current.uid !== user.uid) return;
        setChristmasStatus(trophy);
        if (raw) {
          cloudMetaRef.current.hasDoc = true;
          cloudMetaRef.current.ready = true;
          let loaded = normalizeProgress(raw, safeName);
          if (trophy.isMe) {
            loaded = grantChristmasFirstSkins(loaded);
          }
          loaded = grantMilestoneRewards(
            loaded,
            Math.max(loaded.bestScore, loaded.lifetimeStats.bestRunScore),
            false
          ).progress;
          skipNextSaveRef.current = true;
          setProgress(loaded);
          gameStateRef.current.bestScore = loaded.bestScore;
        } else {
          // New account starts with a clean isolated profile (no leakage from prior local user!)
          let fresh = getDefaultProgress(safeName);
          if (trophy.isMe) {
            fresh = grantChristmasFirstSkins(fresh);
          }
          cloudMetaRef.current.hasDoc = false;
          cloudMetaRef.current.ready = true;
          skipNextSaveRef.current = true;
          setProgress(fresh);
          gameStateRef.current.bestScore = fresh.bestScore;
          void writeCloudProfile(user.uid, serializeForCloud(fresh), true)
            .then(() => {
              if (cloudMetaRef.current.uid === user.uid) {
                cloudMetaRef.current.hasDoc = true;
                setAuthError(null);
              }
            })
            .catch((err) => {
              if (cloudMetaRef.current.uid === user.uid) {
                console.warn('Cloud init failed:', extractFirebaseErrorCode(err) || 'unknown');
                setAuthError(getCloudSyncErrorMessage(err, 'init'));
              }
            });
        }
      })
      .catch((err) => {
        if (cloudMetaRef.current.uid === user.uid) {
          console.warn('Cloud load failed:', extractFirebaseErrorCode(err) || 'unknown');
          setAuthError(getCloudSyncErrorMessage(err, 'load'));
        }
      });
  }, []);

  // Startup Firestore connectivity check + Auth state listener
  useEffect(() => {
    void testConnection();
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, (user) => {
      if (cloudMetaRef.current.saveTimer !== null) {
        window.clearTimeout(cloudMetaRef.current.saveTimer);
        cloudMetaRef.current.saveTimer = null;
      }

      if (!user) {
        // Signed out: immediately wipe cloud reference & switch cleanly back to guest profile
        cloudMetaRef.current.uid = null;
        cloudMetaRef.current.ready = false;
        cloudMetaRef.current.hasDoc = false;
        activeUserRef.current = null;
        setActiveUser(null);
        setChristmasStatus({ claimed: false, winnerName: null, score: null, isMe: false });
        const guest = loadGuestProgress();
        skipNextSaveRef.current = true;
        setProgress(guest);
        gameStateRef.current.bestScore = guest.bestScore;
        setAuthError(null);
        return;
      }

      if (!user.emailVerified) {
        cloudMetaRef.current.uid = null;
        cloudMetaRef.current.ready = false;
        cloudMetaRef.current.hasDoc = false;
        activeUserRef.current = null;
        setActiveUser(null);
        setChristmasStatus({ claimed: false, winnerName: null, score: null, isMe: false });
        setAuthError('Please verify your Google email address to sync cloud progress.');
        return;
      }

      activeUserRef.current = user;
      setActiveUser(user);
      syncCloudForUser(user);
    });

    return () => {
      unsub();
      if (cloudMetaRef.current.saveTimer !== null) {
        window.clearTimeout(cloudMetaRef.current.saveTimer);
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [syncCloudForUser]);

  const handleSignIn = useCallback(() => {
    if (authInFlightRef.current) return;
    authInFlightRef.current = true;
    setAuthLoading(true);
    setAuthError(null);
    void signInWithGoogle()
      .then((user) => {
        if (!user.emailVerified) {
          setAuthError('Please verify your Google email address to sync cloud progress.');
        }
      })
      .catch((err) => {
        const code = extractFirebaseErrorCode(err);
        if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
          console.warn('Google sign-in failed:', code || 'unknown');
        }
        const host = typeof window !== 'undefined' ? window.location.hostname : undefined;
        const message = getAuthErrorMessage(err, host);
        if (message) {
          setAuthError(message);
        }
      })
      .finally(() => {
        authInFlightRef.current = false;
        setAuthLoading(false);
      });
  }, []);

  const handleRetryCloudSync = useCallback(() => {
    const user = activeUserRef.current;
    if (!user || !user.emailVerified) return;
    syncCloudForUser(user);
  }, [syncCloudForUser]);

  const handleDismissAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const handleSignOut = useCallback(() => {
    setAuthError(null);
    void signOutAccount().catch((err) => {
      console.warn('Sign-out failed:', extractFirebaseErrorCode(err) || 'unknown');
      setAuthError('Could not sign out right now. Please try again.');
    });
  }, []);

  const clearInputs = useCallback(() => {
    inputRef.current.jumpHeld = false;
    inputRef.current.duckHeld = false;
    inputRef.current.jumpJustPressed = false;
    inputRef.current.duckJustPressed = false;
    inputRef.current.touchDuckHeld = false;
    inputRef.current.vehicleTrigger = false;
    setIsDuckHeldUI(false);
  }, []);

  const syncBodyState = useCallback((phase: GamePhase) => {
    document.body.dataset.state = phase;
  }, []);

  const pushHudIfChanged = useCallback(() => {
    const s = gameStateRef.current;
    const terrain = getTerrainBlend(s.score);
    const countdownNumber =
      s.phase === 'playing' && s.countdownTimer > 0
        ? Math.min(3, Math.ceil(s.countdownTimer / 0.58))
        : 0;
    const key = [
      s.phase,
      s.score,
      s.bestScore,
      s.lives,
      s.amberCollected,
      s.obstaclesDodged,
      countdownNumber,
      s.isNewBest ? 1 : 0,
      lastRunPointsRef.current,
      s.dino.closeness > 0.62 ? 1 : 0,
      s.scoreMultiplier,
      Math.ceil(s.multiplierTimer * 10),
      Math.ceil(s.shieldTimer * 10),
      Math.ceil(s.magnetTimer * 10),
      Math.ceil(s.rocketTimer * 10),
      Math.ceil(s.slowMoTimer * 10),
      Math.round(s.rageMeter / 5),
      Math.round(s.boostCharge / 5),
      s.fossilCount,
      Math.ceil(s.rideTimer * 10),
      Math.ceil(s.vehicleTimer * 10),
      Math.ceil(s.vehicleCooldown),
      s.nearMissCount,
      terrain.currentId,
      gameModeRef.current,
      dailyBestRef.current,
      isNewDailyBestRef.current ? 1 : 0,
    ].join('|');

    if (key === lastHudKeyRef.current) return;
    lastHudKeyRef.current = key;

    // Announce terrain transitions during active gameplay
    if (s.phase === 'playing' && terrain.currentId !== lastTerrainRef.current) {
      lastTerrainRef.current = terrain.currentId;
      if (terrain.currentId === 'christmas') {
        showMilestoneToast('Christmas Wonderland unlocked!');
      } else {
        showMilestoneToast(`Entering ${terrain.name}`);
      }
    }

    setHud({
      phase: s.phase,
      score: s.score,
      bestScore: s.bestScore,
      lives: s.lives,
      maxLives: GAME_CONFIG.maxLives,
      amberCollected: s.amberCollected,
      obstaclesDodged: s.obstaclesDodged,
      distanceMeters: Math.floor(s.distance * 0.05),
      countdownNumber,
      isNewBest: s.isNewBest,
      lastRunPointsEarned: lastRunPointsRef.current,
      dinoCloseness: s.dino.closeness,
      scoreMultiplier: s.scoreMultiplier,
      multiplierTimer: s.multiplierTimer,
      multiplierMax: GAME_CONFIG.multiplierDuration,
      shieldTimer: s.shieldTimer,
      shieldMax: GAME_CONFIG.shieldDuration,
      magnetTimer: s.magnetTimer,
      magnetMax: GAME_CONFIG.magnetDuration,
      rocketTimer: s.rocketTimer,
      rocketMax: GAME_CONFIG.rocketDuration,
      slowMoTimer: s.slowMoTimer,
      slowMoMax: GAME_CONFIG.slowMoDuration,
      rageMeter: s.rageMeter,
      boostCharge: s.boostCharge,
      fossilCount: s.fossilCount,
      rideTimer: s.rideTimer,
      rideMax: GAME_CONFIG.rideDuration,
      vehicleTimer: s.vehicleTimer,
      vehicleMax: GAME_CONFIG.vehicleDuration,
      vehicleCooldown: s.vehicleCooldown,
      vehicleCooldownMax: GAME_CONFIG.vehicleCooldown,
      nearMissCount: s.nearMissCount,
      terrainId: terrain.currentId,
      terrainName: terrain.name,
      isChristmas: terrain.isChristmas,
      isDaily: gameModeRef.current === 'daily',
      dailyBest: dailyBestRef.current,
      isNewDailyBest: isNewDailyBestRef.current,
    });
  }, [showMilestoneToast]);

  const startRunWithMode = useCallback(
    (mode: 'classic' | 'daily') => {
      gameAudio.unlock();
      clearInputs();
      setCustomizeOpen(false);
      setQuestsOpen(false);
      setMilestoneToast(null);
      gameModeRef.current = mode;
      isNewDailyBestRef.current = false;
      if (mode === 'daily') {
        const today = getDailyDateKey();
        dailyDateRef.current = today;
        const freshDailyBest = loadDailyBest(today);
        dailyBestRef.current = freshDailyBest;
        setDailyBest(freshDailyBest);
        dailyRngRef.current = createSeededRng(`canyon-daily-${today}`);
      } else {
        dailyRngRef.current = Math.random;
      }
      lastTerrainRef.current = 'canyon';
      christmasClaimAttemptedRef.current = false;
      milestoneCheckedRef.current = new Set();
      lastBankedRunRef.current = false;
      lastRunPointsRef.current = 0;
      if (tutorialTimerRef.current !== null) {
        window.clearTimeout(tutorialTimerRef.current);
        tutorialTimerRef.current = null;
      }
      const tutDone = loadBoolPref(PREF_TUTORIAL_DONE_KEY, false);
      const nextTut = tutDone ? null : 'jump';
      tutorialStepRef.current = nextTut;
      setTutorialStep(nextTut);
      gameStateRef.current.bestScore = progressRef.current.bestScore;
      gameStateRef.current.reducedShake = reducedShake;
      startNewRun(gameStateRef.current);
      syncBodyState('playing');
      if (!progressRef.current.muted) {
        gameAudio.startMusic();
        gameAudio.startAmbient();
      }
      lastHudKeyRef.current = '';
      pushHudIfChanged();
      canvasRef.current?.focus();
    },
    [clearInputs, pushHudIfChanged, reducedShake, syncBodyState]
  );

  const handleStart = useCallback(() => {
    startRunWithMode('classic');
  }, [startRunWithMode]);

  const handleStartDaily = useCallback(() => {
    startRunWithMode('daily');
  }, [startRunWithMode]);

  const handleRestartCurrent = useCallback(() => {
    startRunWithMode(gameModeRef.current);
  }, [startRunWithMode]);

  const handleTogglePause = useCallback(() => {
    const s = gameStateRef.current;
    if (s.phase === 'playing' && !s.pendingGameOver) {
      s.phase = 'paused';
      gameAudio.stopMusic();
      gameAudio.stopAmbient();
      clearInputs();
      syncBodyState('paused');
      pushHudIfChanged();
    } else if (s.phase === 'paused') {
      s.phase = 'playing';
      if (!progressRef.current.muted) {
        gameAudio.startMusic();
        gameAudio.startAmbient();
      }
      clearInputs();
      syncBodyState('playing');
      pushHudIfChanged();
      canvasRef.current?.focus();
    }
  }, [clearInputs, pushHudIfChanged, syncBodyState]);

  const handleQuitToTitle = useCallback(() => {
    clearInputs();
    gameAudio.stopMusic();
    gameAudio.stopAmbient();
    gameModeRef.current = 'classic';
    isNewDailyBestRef.current = false;
    const s = gameStateRef.current;
    const prevShake = s.reducedShake;
    const prevGhost = s.bestGhost;
    const fresh = createGameState(progressRef.current.bestScore, s.reducedMotion);
    fresh.reducedShake = prevShake;
    fresh.bestGhost = prevGhost;
    Object.assign(s, fresh);
    tutorialStepRef.current = null;
    setTutorialStep(null);
    syncBodyState('title');
    lastHudKeyRef.current = '';
    pushHudIfChanged();
  }, [clearInputs, pushHudIfChanged, syncBodyState]);

  const handleToggleReducedShake = useCallback(() => {
    setReducedShake((prev) => {
      const next = !prev;
      gameStateRef.current.reducedShake = next;
      saveBoolPref(PREF_REDUCED_SHAKE_KEY, next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    gameAudio.unlock();
    setProgress((prev) => {
      const next = { ...prev, muted: !prev.muted };
      gameAudio.setMuted(next.muted);
      if (
        !next.muted &&
        gameStateRef.current.phase === 'playing' &&
        !modalOpenRef.current
      ) {
        if (gameAudio.getMusicVolume() > 0) gameAudio.startMusic();
        if (gameAudio.getAmbientVolume() > 0) gameAudio.startAmbient();
      }
      return next;
    });
  }, []);

  const handleChangeSfxVolume = useCallback((value: number) => {
    const clamped = clampVolume(value);
    setSfxVolume(clamped);
    saveVolumePref(PREF_SFX_VOLUME_KEY, clamped);
    gameAudio.setSfxVolume(clamped);
    if (clamped > 0 && !progressRef.current.muted) {
      gameAudio.playSfxPreview();
    }
  }, []);

  const handleChangeMusicVolume = useCallback((value: number) => {
    const clamped = clampVolume(value);
    setMusicVolume(clamped);
    saveVolumePref(PREF_MUSIC_VOLUME_KEY, clamped);
    gameAudio.setMusicVolume(clamped);
    if (
      clamped > 0 &&
      !progressRef.current.muted &&
      gameStateRef.current.phase === 'playing' &&
      !modalOpenRef.current
    ) {
      gameAudio.startMusic();
    }
  }, []);

  const handleChangeAmbientVolume = useCallback((value: number) => {
    const clamped = clampVolume(value, DEFAULT_AMBIENT_VOLUME);
    setAmbientVolume(clamped);
    saveVolumePref(PREF_AMBIENT_VOLUME_KEY, clamped);
    gameAudio.setAmbientVolume(clamped);
    if (clamped > 0 && !progressRef.current.muted) {
      if (gameStateRef.current.phase === 'playing' && !modalOpenRef.current) {
        gameAudio.startAmbient();
      } else {
        gameAudio.playAmbientPreview();
      }
    }
  }, []);

  const handleSelectOrUnlock = useCallback(
    (kind: UnlockKind, id: string, payWith: 'points' | 'amber' = 'points') => {
      gameAudio.unlock();
      setProgress((prev) => {
        const wasUnlocked =
          kind === 'outfit'
            ? prev.unlockedOutfits.includes(id)
            : kind === 'dino'
              ? prev.unlockedDinos.includes(id)
              : kind === 'vehicle'
                ? prev.unlockedVehicles.includes(id)
                : prev.unlockedVehicleSkins.includes(id);
        const next = unlockItem(prev, kind, id, payWith);
        if (!next) return prev;
        if (!wasUnlocked) {
          gameAudio.playUnlock();
        } else {
          gameAudio.playUiClick();
        }
        return next;
      });
    },
    []
  );

  const handleClaimDaily = useCallback((questId: string) => {
    gameAudio.unlock();
    setProgress((prev) => {
      const next = claimDailyQuest(prev, questId);
      if (!next) return prev;
      gameAudio.playUnlock();
      return next;
    });
  }, []);

  const handleClaimAchievement = useCallback((achievementId: string) => {
    gameAudio.unlock();
    setProgress((prev) => {
      const next = claimAchievement(prev, achievementId);
      if (!next) return prev;
      gameAudio.playUnlock();
      return next;
    });
  }, []);

  const handleTouchJump = useCallback(() => {
    gameAudio.unlock();
    const s = gameStateRef.current;
    if (s.phase !== 'playing') return;
    inputRef.current.jumpJustPressed = true;
    inputRef.current.jumpHeld = true;
    window.setTimeout(() => {
      inputRef.current.jumpHeld = false;
    }, 170);
  }, []);

  const handleTouchDuckChange = useCallback((held: boolean) => {
    gameAudio.unlock();
    if (held && !inputRef.current.touchDuckHeld) {
      inputRef.current.duckJustPressed = true;
    }
    inputRef.current.touchDuckHeld = held;
    setIsDuckHeldUI(held);
  }, []);

  const handleTouchRide = useCallback(() => {
    gameAudio.unlock();
    const s = gameStateRef.current;
    if (s.phase !== 'playing') return;
    inputRef.current.vehicleTrigger = true;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();

      if (key === 'm' && !e.repeat) {
        handleToggleMute();
        return;
      }

      if (modalOpenRef.current) return;

      const s = gameStateRef.current;

      if ((key === 'escape' || key === 'p') && !e.repeat) {
        if (s.phase === 'playing' || s.phase === 'paused') {
          e.preventDefault();
          handleTogglePause();
        }
        return;
      }

      if (key === 'r' && !e.repeat) {
        if (s.phase === 'playing' || s.phase === 'paused' || s.phase === 'gameover') {
          e.preventDefault();
          handleRestartCurrent();
        }
        return;
      }

      if (s.phase === 'title' || s.phase === 'gameover') {
        if ((code === 'Space' || code === 'Enter' || code === 'ArrowUp') && !e.repeat) {
          const target = e.target as HTMLElement | null;
          if (
            target &&
            (target.tagName === 'INPUT' ||
              target.tagName === 'TEXTAREA' ||
              target.tagName === 'SELECT' ||
              target.closest('[role="dialog"]'))
          ) {
            return;
          }
          if (s.phase === 'gameover' && code === 'ArrowUp') return;
          e.preventDefault();
          handleRestartCurrent();
        }
        return;
      }

      if (s.phase !== 'playing') return;

      if (code === 'Space' || code === 'ArrowUp' || key === 'w') {
        e.preventDefault();
        gameAudio.unlock();
        if (!e.repeat) {
          inputRef.current.jumpJustPressed = true;
        }
        inputRef.current.jumpHeld = true;
      } else if (code === 'ArrowDown' || key === 's') {
        e.preventDefault();
        gameAudio.unlock();
        if (!e.repeat && !inputRef.current.duckHeld) {
          inputRef.current.duckJustPressed = true;
        }
        inputRef.current.duckHeld = true;
        setIsDuckHeldUI(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();
      if (code === 'Space' || code === 'ArrowUp' || key === 'w') {
        inputRef.current.jumpHeld = false;
      } else if (code === 'ArrowDown' || key === 's') {
        inputRef.current.duckHeld = false;
        setIsDuckHeldUI(inputRef.current.touchDuckHeld);
      }
    };

    const onBlurOrHide = () => {
      clearInputs();
      if (document.visibilityState === 'hidden') {
        gameAudio.stopMusic();
        gameAudio.stopAmbient();
      }
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlurOrHide);
    document.addEventListener('visibilitychange', onBlurOrHide);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlurOrHide);
      document.removeEventListener('visibilitychange', onBlurOrHide);
    };
  }, [clearInputs, handleRestartCurrent, handleToggleMute, handleTogglePause]);

  // Isolated 60fps canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    gameStateRef.current.reducedMotion = Boolean(motionQuery?.matches);
    gameStateRef.current.bestGhost = loadGhostRun();
    const onMotionChange = (ev: MediaQueryListEvent) => {
      gameStateRef.current.reducedMotion = ev.matches;
    };
    motionQuery?.addEventListener('change', onMotionChange);

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      gameStateRef.current.bestScore = progressRef.current.bestScore;
      startNewRun(gameStateRef.current);
      syncBodyState('playing');
      lastHudKeyRef.current = '';
      pushHudIfChanged();
    } else {
      syncBodyState('title');
      pushHudIfChanged();
    }

    let cssW = container.clientWidth || window.innerWidth;
    let cssH = container.clientHeight || window.innerHeight;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      cssW = Math.max(320, rect.width || window.innerWidth);
      cssH = Math.max(240, rect.height || window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      const s = gameStateRef.current;
      const inp = inputRef.current;

      if (!modalOpenRef.current) {
        stepGame(
          s,
          dt,
          {
            jumpHeld: inp.jumpHeld,
            duckHeld: inp.duckHeld || inp.touchDuckHeld,
            jumpJustPressed: inp.jumpJustPressed,
            duckJustPressed: inp.duckJustPressed,
            vehicleTrigger: inp.vehicleTrigger,
          },
          gameModeRef.current === 'daily' ? dailyRngRef.current : Math.random
        );

        inp.jumpJustPressed = false;
        inp.duckJustPressed = false;
        inp.vehicleTrigger = false;

        gameAudio.setMusicIntensity(s.dino.closeness, s.rideTimer > 0, s.rageMeter);
        if (s.phase === 'playing') {
          const terrain = getTerrainBlend(s.score);
          const weather = getWeatherState(s.elapsedTime, terrain.currentId);
          gameAudio.setAmbientEnvironment(weather.kind, weather.intensity, terrain.currentId);
        }

        for (const sound of drainSoundEvents(s)) {
          gameAudio.play(sound);
        }

        // Exclusive Milestone reward unlocks (500 / 1,500 / 3,000 / 5,000 pts)
        if (s.phase === 'playing') {
          for (const ms of MILESTONE_REWARDS) {
            if (s.score >= ms.score && !milestoneCheckedRef.current.has(ms.id)) {
              milestoneCheckedRef.current.add(ms.id);
              const res = grantMilestoneRewards(progressRef.current, s.score, true);
              if (res.unlocked.length > 0) {
                gameAudio.playUnlock();
                setProgress(res.progress);
                const latest = res.unlocked[res.unlocked.length - 1];
                showMilestoneToast(
                  `${latest.score.toLocaleString()} pts! Unlocked ${latest.rewardName} (+${latest.bonusPoints} pts, +${latest.bonusAmber} Amber)`
                );
              }
            }
          }
        }

        // First-to-10,000 exclusive Christmas skin global race check (fires once per run)
        if (
          s.phase === 'playing' &&
          s.score >= CHRISTMAS_SCORE_THRESHOLD &&
          !christmasClaimAttemptedRef.current
        ) {
          christmasClaimAttemptedRef.current = true;
          const currentUser = activeUserRef.current;
          if (currentUser && currentUser.emailVerified) {
            const safeName = sanitizeDisplayName(currentUser.displayName || 'Explorer');
            void tryClaimChristmasFirst(currentUser.uid, safeName, s.score)
              .then(({ won, status }) => {
                if (activeUserRef.current?.uid !== currentUser.uid) return;
                setChristmasStatus(status);
                if (won || status.isMe) {
                  gameAudio.playUnlock();
                  setProgress((prev) => grantChristmasFirstSkins(prev));
                  showMilestoneToast('1st to 10,000! Exclusive Christmas skins unlocked!');
                } else {
                  showMilestoneToast('Christmas Wonderland! Skins already claimed.');
                }
              })
              .catch(() => {
                showMilestoneToast('Christmas Wonderland reached!');
              });
          } else {
            showMilestoneToast('Christmas Wonderland! Sign in to claim First-to-10,000!');
          }
        }

        // Bank score, amber, and quest/achievement progress once on Game Over
        if (s.phase === 'gameover' && !lastBankedRunRef.current) {
          lastBankedRunRef.current = true;
          gameAudio.stopMusic();
          gameAudio.stopAmbient();
          if (s.ghostUpdated && s.bestGhost) {
            saveGhostRun(s.bestGhost);
            s.ghostUpdated = false;
          }
          const earned = Math.max(0, Math.floor(s.score));
          const currentUser = activeUserRef.current;
          if (currentUser && currentUser.emailVerified && earned > 0) {
            const safeName = sanitizeDisplayName(currentUser.displayName || 'Explorer');
            void submitAllTimeLeaderboardEntry(
              currentUser.uid,
              safeName,
              earned,
              progressRef.current.selectedOutfit,
              progressRef.current.selectedDino
            ).catch((err) => {
              console.warn(
                'All-time leaderboard submit failed:',
                extractFirebaseErrorCode(err) || 'unknown'
              );
            });
          }
          if (gameModeRef.current === 'daily') {
            const beatDaily = saveDailyBest(dailyDateRef.current, earned);
            isNewDailyBestRef.current = beatDaily;
            if (beatDaily) {
              dailyBestRef.current = earned;
              setDailyBest(earned);
            }
            if (currentUser && currentUser.emailVerified && earned > 0) {
              const safeName = sanitizeDisplayName(currentUser.displayName || 'Explorer');
              void submitDailyLeaderboardEntry(
                currentUser.uid,
                dailyDateRef.current,
                safeName,
                earned,
                progressRef.current.selectedOutfit,
                progressRef.current.selectedDino
              ).catch((err) => {
                console.warn(
                  'Daily leaderboard submit failed:',
                  extractFirebaseErrorCode(err) || 'unknown'
                );
              });
            }
          }
          lastRunPointsRef.current = earned;
          syncBodyState('gameover');

          const runDelta: Partial<StatCounters> = {
            runsCompleted: 1,
            bestRunScore: earned,
            totalObstaclesDodged: s.obstaclesDodged,
            totalAmberCollected: s.amberCollected,
            totalFruitsCollected: s.fruitsCollected,
            totalShieldSmashes: s.shieldSmashes,
            totalPowerupsUsed:
              s.fruitsCollected +
              s.shieldsCollected +
              s.magnetsCollected +
              s.rocketsCollected +
              s.heartsCollected +
              s.slowMosCollected,
            totalJumps: s.jumpsCount,
            totalDucks: s.ducksCount,
            totalMagnetAmber: s.magnetAmberCount,
            totalRocketDashes: s.rocketsCollected,
            totalSlowMos: s.slowMosCollected,
          };

          setProgress((prev) => {
            const updated: PlayerProgress = {
              ...prev,
              bestScore: Math.max(prev.bestScore, earned),
              pointsBank: Math.min(10000000, prev.pointsBank + earned),
              amberBank: Math.min(1000000, prev.amberBank + s.amberCollected),
              lifetimeStats: mergeStats(prev.lifetimeStats, runDelta),
              dailyStats: mergeStats(prev.dailyStats, runDelta),
            };
            return grantMilestoneRewards(updated, earned, true).progress;
          });
        }

        // Interactive first-run tutorial progression
        if (s.phase === 'playing' && s.countdownTimer === 0 && tutorialStepRef.current) {
          if (tutorialStepRef.current === 'jump' && s.jumpsCount >= 1) {
            tutorialStepRef.current = 'duck';
            setTutorialStep('duck');
          } else if (tutorialStepRef.current === 'duck' && s.ducksCount >= 1) {
            tutorialStepRef.current = 'done';
            setTutorialStep('done');
            saveBoolPref(PREF_TUTORIAL_DONE_KEY, true);
            if (tutorialTimerRef.current !== null) {
              window.clearTimeout(tutorialTimerRef.current);
            }
            tutorialTimerRef.current = window.setTimeout(() => {
              tutorialTimerRef.current = null;
              tutorialStepRef.current = null;
              setTutorialStep(null);
            }, 2200);
          }
        }

        const outfit = getOutfitById(progressRef.current.selectedOutfit);
        const dinoSkin = getDinoSkinById(progressRef.current.selectedDino);
        const vehicle = getRideableById(progressRef.current.selectedVehicle);
        const vehicleSkin = getRideableSkinById(progressRef.current.selectedVehicleSkin);
        renderGame(ctx, s, cssW, cssH, outfit, dinoSkin, vehicle, vehicleSkin);

        pushHudIfChanged();
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      gameAudio.stopMusic();
      gameAudio.stopAmbient();
      motionQuery?.removeEventListener('change', onMotionChange);
      if (tutorialTimerRef.current !== null) {
        window.clearTimeout(tutorialTimerRef.current);
      }
      if (swipeDuckTimerRef.current !== null) {
        window.clearTimeout(swipeDuckTimerRef.current);
      }
    };
  }, [pushHudIfChanged, syncBodyState]);

  const triggerSwipeDuck = useCallback(
    (holdMs = 460) => {
      if (swipeDuckTimerRef.current !== null) {
        window.clearTimeout(swipeDuckTimerRef.current);
      }
      handleTouchDuckChange(true);
      swipeDuckTimerRef.current = window.setTimeout(() => {
        swipeDuckTimerRef.current = null;
        handleTouchDuckChange(false);
      }, holdMs);
    },
    [handleTouchDuckChange]
  );

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (hud.phase !== 'playing' || customizeOpen || questsOpen) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    gameAudio.unlock();
    if (e.pointerType === 'mouse') {
      // Desktop click stays snappy and instant
      handleTouchJump();
      return;
    }
    gestureRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
      pointerId: e.pointerId,
      fired: false,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId || g.fired) return;
    if (hud.phase !== 'playing' || customizeOpen || questsOpen) return;
    const action = classifySwipe(e.clientX - g.x, e.clientY - g.y, performance.now() - g.time);
    if (action === 'jump') {
      g.fired = true;
      handleTouchJump();
    } else if (action === 'duck') {
      g.fired = true;
      handleTouchDuckChange(true);
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    gestureRef.current = null;
    if (hud.phase !== 'playing' || customizeOpen || questsOpen) {
      handleTouchDuckChange(false);
      return;
    }
    if (!g.fired) {
      const action = classifySwipe(e.clientX - g.x, e.clientY - g.y, performance.now() - g.time);
      if (action === 'tap' || action === 'jump') {
        handleTouchJump();
      } else if (action === 'duck') {
        triggerSwipeDuck(460);
      }
    } else if (inputRef.current.touchDuckHeld) {
      // Keep ducking briefly on quick swipe flicks so players clear overhead hazards easily
      const elapsed = performance.now() - g.time;
      if (elapsed < 320) {
        triggerSwipeDuck(360);
      } else {
        handleTouchDuckChange(false);
      }
    }
  };

  const userName = activeUser
    ? sanitizeDisplayName(activeUser.displayName || activeUser.email?.split('@')[0] || 'Explorer')
    : null;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#FFD8A8]">
      <div ref={containerRef} className="fixed inset-0">
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          tabIndex={0}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          aria-label="Canyon Dash game world. Tap or swipe up or press Space to jump, swipe down or hold Down Arrow to duck."
          className="block h-full w-full outline-none touch-none"
        />
      </div>

      {hud.phase === 'title' && !customizeOpen && !questsOpen && (
        <TitleOverlay
          bestScore={progress.bestScore}
          dailyBest={dailyBest}
          pointsBank={progress.pointsBank}
          amberBank={progress.amberBank}
          claimableCount={claimableCount}
          muted={progress.muted}
          sfxVolume={sfxVolume}
          musicVolume={musicVolume}
          ambientVolume={ambientVolume}
          userName={userName}
          christmasStatus={christmasStatus}
          authLoading={authLoading}
          authError={authError}
          onStart={handleStart}
          onStartDaily={handleStartDaily}
          onOpenCustomize={() => {
            gameAudio.playUiClick();
            setCustomizeOpen(true);
          }}
          onOpenQuests={() => {
            gameAudio.playUiClick();
            setQuestsInitialTab('daily');
            setQuestsOpen(true);
          }}
          onToggleMute={handleToggleMute}
          onChangeSfxVolume={handleChangeSfxVolume}
          onChangeMusicVolume={handleChangeMusicVolume}
          onChangeAmbientVolume={handleChangeAmbientVolume}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onDismissAuthError={handleDismissAuthError}
          onRetryCloudSync={handleRetryCloudSync}
        />
      )}

      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <HudOverlay
          hud={hud}
          muted={progress.muted}
          isDuckHeld={isDuckHeldUI}
          milestoneToast={milestoneToast}
          tutorialStep={tutorialStep}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
          onRestart={handleRestartCurrent}
          onTouchJump={handleTouchJump}
          onTouchDuckChange={handleTouchDuckChange}
          onTouchRide={handleTouchRide}
        />
      )}

      {hud.phase === 'paused' && (
        <PauseModal
          score={hud.score}
          bestScore={hud.bestScore}
          muted={progress.muted}
          sfxVolume={sfxVolume}
          musicVolume={musicVolume}
          ambientVolume={ambientVolume}
          reducedShake={reducedShake}
          onToggleMute={handleToggleMute}
          onChangeSfxVolume={handleChangeSfxVolume}
          onChangeMusicVolume={handleChangeMusicVolume}
          onChangeAmbientVolume={handleChangeAmbientVolume}
          onToggleReducedShake={handleToggleReducedShake}
          onResume={handleTogglePause}
          onRestart={handleRestartCurrent}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {hud.phase === 'gameover' && !customizeOpen && !questsOpen && (
        <GameOverModal
          hud={hud}
          pointsBank={progress.pointsBank}
          amberBank={progress.amberBank}
          claimableCount={claimableCount}
          onPlayAgain={handleRestartCurrent}
          onOpenCustomize={() => {
            gameAudio.playUiClick();
            setCustomizeOpen(true);
          }}
          onOpenQuests={() => {
            gameAudio.playUiClick();
            setQuestsInitialTab('daily');
            setQuestsOpen(true);
          }}
          onOpenLeaderboard={() => {
            gameAudio.playUiClick();
            setQuestsInitialTab('leaderboard');
            setQuestsOpen(true);
          }}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {customizeOpen && (
        <CustomizeModal
          progress={progress}
          christmasStatus={christmasStatus}
          onSelectOrUnlock={handleSelectOrUnlock}
          onClose={() => {
            gameAudio.playUiClick();
            setCustomizeOpen(false);
          }}
          onStartGame={handleStart}
        />
      )}

      {questsOpen && (
        <QuestsModal
          progress={progress}
          christmasStatus={christmasStatus}
          initialTab={questsInitialTab}
          currentUid={activeUser && activeUser.emailVerified ? activeUser.uid : null}
          authLoading={authLoading}
          onSignIn={handleSignIn}
          onPlayDaily={handleStartDaily}
          onClaimDaily={handleClaimDaily}
          onClaimAchievement={handleClaimAchievement}
          onClose={() => {
            gameAudio.playUiClick();
            setQuestsOpen(false);
          }}
        />
      )}
    </main>
  );
}
