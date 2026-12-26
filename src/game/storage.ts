import { DINO_SKINS, RUNNER_OUTFITS } from './catalog';

export interface PlayerProgress {
  bestScore: number;
  pointsBank: number;
  unlockedOutfits: string[];
  unlockedDinos: string[];
  selectedOutfit: string;
  selectedDino: string;
  muted: boolean;
}

const KEYS = {
  bestScore: 'canyon_dash_best_score',
  pointsBank: 'canyon_dash_points_bank',
  unlockedOutfits: 'canyon_dash_unlocked_outfits',
  unlockedDinos: 'canyon_dash_unlocked_dinos',
  selectedOutfit: 'canyon_dash_selected_outfit',
  selectedDino: 'canyon_dash_selected_dino',
  muted: 'canyon_dash_muted',
} as const;

export function getDefaultProgress(): PlayerProgress {
  return {
    bestScore: 0,
    pointsBank: 0,
    unlockedOutfits: [RUNNER_OUTFITS[0].id],
    unlockedDinos: [DINO_SKINS[0].id],
    selectedOutfit: RUNNER_OUTFITS[0].id,
    selectedDino: DINO_SKINS[0].id,
    muted: false,
  };
}

function safeReadNumber(key: string, fallback: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : fallback;
  } catch {
    return fallback;
  }
}

function safeReadStringArray(key: string, requiredFirst: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [requiredFirst];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [requiredFirst];
    const valid = parsed.filter((item): item is string => typeof item === 'string');
    if (!valid.includes(requiredFirst)) {
      valid.unshift(requiredFirst);
    }
    return Array.from(new Set(valid));
  } catch {
    return [requiredFirst];
  }
}

export function loadProgress(): PlayerProgress {
  const defaults = getDefaultProgress();
  if (typeof window === 'undefined') return defaults;

  const unlockedOutfits = safeReadStringArray(KEYS.unlockedOutfits, RUNNER_OUTFITS[0].id).filter(
    (id) => RUNNER_OUTFITS.some((o) => o.id === id)
  );
  const unlockedDinos = safeReadStringArray(KEYS.unlockedDinos, DINO_SKINS[0].id).filter((id) =>
    DINO_SKINS.some((d) => d.id === id)
  );

  let selectedOutfit = defaults.selectedOutfit;
  let selectedDino = defaults.selectedDino;
  let muted = defaults.muted;

  try {
    const rawOutfit = window.localStorage.getItem(KEYS.selectedOutfit);
    if (rawOutfit && unlockedOutfits.includes(rawOutfit)) {
      selectedOutfit = rawOutfit;
    }
    const rawDino = window.localStorage.getItem(KEYS.selectedDino);
    if (rawDino && unlockedDinos.includes(rawDino)) {
      selectedDino = rawDino;
    }
    muted = window.localStorage.getItem(KEYS.muted) === 'true';
  } catch {
    // Ignore storage errors (private browsing, sandbox restrictions)
  }

  return {
    bestScore: safeReadNumber(KEYS.bestScore, 0),
    pointsBank: safeReadNumber(KEYS.pointsBank, 0),
    unlockedOutfits,
    unlockedDinos,
    selectedOutfit,
    selectedDino,
    muted,
  };
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEYS.bestScore, String(Math.max(0, Math.floor(progress.bestScore))));
    window.localStorage.setItem(KEYS.pointsBank, String(Math.max(0, Math.floor(progress.pointsBank))));
    window.localStorage.setItem(KEYS.unlockedOutfits, JSON.stringify(progress.unlockedOutfits));
    window.localStorage.setItem(KEYS.unlockedDinos, JSON.stringify(progress.unlockedDinos));
    window.localStorage.setItem(KEYS.selectedOutfit, progress.selectedOutfit);
    window.localStorage.setItem(KEYS.selectedDino, progress.selectedDino);
    window.localStorage.setItem(KEYS.muted, String(Boolean(progress.muted)));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}

export function unlockItem(
  progress: PlayerProgress,
  kind: 'outfit' | 'dino',
  id: string
): PlayerProgress | null {
  if (kind === 'outfit') {
    const outfit = RUNNER_OUTFITS.find((o) => o.id === id);
    if (!outfit) return null;
    if (progress.unlockedOutfits.includes(id)) {
      return { ...progress, selectedOutfit: id };
    }
    if (progress.pointsBank < outfit.cost) return null;
    return {
      ...progress,
      pointsBank: progress.pointsBank - outfit.cost,
      unlockedOutfits: [...progress.unlockedOutfits, id],
      selectedOutfit: id,
    };
  }

  const dino = DINO_SKINS.find((d) => d.id === id);
  if (!dino) return null;
  if (progress.unlockedDinos.includes(id)) {
    return { ...progress, selectedDino: id };
  }
  if (progress.pointsBank < dino.cost) return null;
  return {
    ...progress,
    pointsBank: progress.pointsBank - dino.cost,
    unlockedDinos: [...progress.unlockedDinos, id],
    selectedDino: id,
  };
}
