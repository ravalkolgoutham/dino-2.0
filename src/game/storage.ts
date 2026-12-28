import { DINO_SKINS, RIDEABLE_ITEMS, RIDEABLE_SKINS, RUNNER_OUTFITS, TRAIL_EFFECTS } from './catalog';
import { getBoostersTotalCost, type BoosterId } from './modes';
import { MILESTONE_REWARDS, type MilestoneReward } from './milestones';
import {
  ACHIEVEMENTS,
  createEmptyStats,
  getAchievementProgress,
  getDailyQuestsForDate,
  getTodayDateKey,
  sanitizeStats,
  type StatCounters,
} from './quests';
import {
  createEmptyLoginStreak,
  getStreakStatus,
  sanitizeLoginStreak,
  type LoginStreakState,
} from './streak';
import {
  createEmptyUpgrades,
  getNextUpgradeCost,
  sanitizeUpgrades,
  type UpgradeId,
  type UpgradeLevels,
} from './upgrades';

export interface PlayerProgress {
  displayName: string;
  bestScore: number;
  pointsBank: number;
  amberBank: number;
  unlockedOutfits: string[];
  unlockedDinos: string[];
  selectedOutfit: string;
  selectedDino: string;
  unlockedVehicles: string[];
  selectedVehicle: string;
  unlockedVehicleSkins: string[];
  selectedVehicleSkin: string;
  unlockedTrails: string[];
  selectedTrail: string;
  bestTimeAttackScore: number;
  muted: boolean;
  lifetimeStats: StatCounters;
  claimedAchievements: string[];
  dailyDate: string;
  dailyStats: StatCounters;
  claimedDailyQuests: string[];
  upgrades: UpgradeLevels;
  loginStreak: LoginStreakState;
}

// Guest storage is isolated strictly under a single non-PII key; signed-in user data lives strictly in Firestore!
const GUEST_KEY = 'canyon_dash_v2_guest';

export function getDefaultProgress(displayName = 'Guest Explorer'): PlayerProgress {
  return {
    displayName: sanitizeDisplayName(displayName),
    bestScore: 0,
    pointsBank: 0,
    amberBank: 0,
    unlockedOutfits: [RUNNER_OUTFITS[0].id],
    unlockedDinos: [DINO_SKINS[0].id],
    selectedOutfit: RUNNER_OUTFITS[0].id,
    selectedDino: DINO_SKINS[0].id,
    unlockedVehicles: [RIDEABLE_ITEMS[0].id],
    selectedVehicle: RIDEABLE_ITEMS[0].id,
    unlockedVehicleSkins: [RIDEABLE_SKINS[0].id],
    selectedVehicleSkin: RIDEABLE_SKINS[0].id,
    unlockedTrails: [TRAIL_EFFECTS[0].id],
    selectedTrail: TRAIL_EFFECTS[0].id,
    bestTimeAttackScore: 0,
    muted: false,
    lifetimeStats: createEmptyStats(),
    claimedAchievements: [],
    dailyDate: getTodayDateKey(),
    dailyStats: createEmptyStats(),
    claimedDailyQuests: [],
    upgrades: createEmptyUpgrades(),
    loginStreak: createEmptyLoginStreak(),
  };
}

export function sanitizeDisplayName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Explorer';
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 60);
  return cleaned.length > 0 ? cleaned : 'Explorer';
}

function clampInt(val: unknown, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, Math.floor(n));
}

function sanitizeIdList(raw: unknown, allowedIds: Set<string>, requiredFirst?: string, maxLen = 30): string[] {
  const out: string[] = [];
  if (requiredFirst) out.push(requiredFirst);
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && allowedIds.has(item) && !out.includes(item)) {
        out.push(item);
      }
      if (out.length >= maxLen) break;
    }
  }
  return out;
}

const VALID_OUTFITS = new Set(RUNNER_OUTFITS.map((o) => o.id));
const VALID_DINOS = new Set(DINO_SKINS.map((d) => d.id));
const VALID_VEHICLES = new Set(RIDEABLE_ITEMS.map((v) => v.id));
const VALID_VEHICLE_SKINS = new Set(RIDEABLE_SKINS.map((s) => s.id));
const VALID_TRAILS = new Set(TRAIL_EFFECTS.map((t) => t.id));
const VALID_ACHS = new Set(ACHIEVEMENTS.map((a) => a.id));

export function normalizeProgress(raw: unknown, fallbackName = 'Explorer'): PlayerProgress {
  const defaults = getDefaultProgress(fallbackName);
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;

  const unlockedOutfits = sanitizeIdList(obj.unlockedOutfits, VALID_OUTFITS, RUNNER_OUTFITS[0].id, 40);
  const unlockedDinos = sanitizeIdList(obj.unlockedDinos, VALID_DINOS, DINO_SKINS[0].id, 40);
  const unlockedVehicles = sanitizeIdList(obj.unlockedVehicles, VALID_VEHICLES, RIDEABLE_ITEMS[0].id, 25);
  const unlockedVehicleSkins = sanitizeIdList(
    obj.unlockedVehicleSkins,
    VALID_VEHICLE_SKINS,
    RIDEABLE_SKINS[0].id,
    30
  );
  const selectedOutfit =
    typeof obj.selectedOutfit === 'string' && unlockedOutfits.includes(obj.selectedOutfit)
      ? obj.selectedOutfit
      : RUNNER_OUTFITS[0].id;
  const selectedDino =
    typeof obj.selectedDino === 'string' && unlockedDinos.includes(obj.selectedDino)
      ? obj.selectedDino
      : DINO_SKINS[0].id;
  const selectedVehicle =
    typeof obj.selectedVehicle === 'string' && unlockedVehicles.includes(obj.selectedVehicle)
      ? obj.selectedVehicle
      : RIDEABLE_ITEMS[0].id;
  const selectedVehicleSkin =
    typeof obj.selectedVehicleSkin === 'string' && unlockedVehicleSkins.includes(obj.selectedVehicleSkin)
      ? obj.selectedVehicleSkin
      : RIDEABLE_SKINS[0].id;
  const unlockedTrails = sanitizeIdList(
    obj.unlockedTrails,
    VALID_TRAILS,
    TRAIL_EFFECTS[0].id,
    25
  );
  const selectedTrail =
    typeof obj.selectedTrail === 'string' && unlockedTrails.includes(obj.selectedTrail)
      ? obj.selectedTrail
      : TRAIL_EFFECTS[0].id;

  const today = getTodayDateKey();
  const rawDate = typeof obj.dailyDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.dailyDate)
    ? obj.dailyDate
    : today;
  const isToday = rawDate === today;

  const validDailyIds = new Set(getDailyQuestsForDate(today).map((q) => q.id));

  return {
    displayName: sanitizeDisplayName(obj.displayName ?? fallbackName),
    bestScore: clampInt(obj.bestScore, 10000000),
    pointsBank: clampInt(obj.pointsBank, 10000000),
    amberBank: clampInt(obj.amberBank, 1000000),
    unlockedOutfits,
    unlockedDinos,
    selectedOutfit,
    selectedDino,
    unlockedVehicles,
    selectedVehicle,
    unlockedVehicleSkins,
    selectedVehicleSkin,
    unlockedTrails,
    selectedTrail,
    bestTimeAttackScore: clampInt(obj.bestTimeAttackScore, 10000000),
    muted: Boolean(obj.muted),
    lifetimeStats: sanitizeStats(obj.lifetimeStats),
    claimedAchievements: sanitizeIdList(obj.claimedAchievements, VALID_ACHS, undefined, 30),
    dailyDate: today,
    dailyStats: isToday ? sanitizeStats(obj.dailyStats) : createEmptyStats(),
    claimedDailyQuests: isToday
      ? sanitizeIdList(obj.claimedDailyQuests, validDailyIds, undefined, 10)
      : [],
    upgrades: sanitizeUpgrades(obj.upgrades),
    loginStreak: sanitizeLoginStreak(obj.loginStreak),
  };
}

export function serializeForCloud(progress: PlayerProgress): Record<string, unknown> {
  const safe = normalizeProgress(progress, progress.displayName);
  return {
    displayName: safe.displayName,
    bestScore: safe.bestScore,
    pointsBank: safe.pointsBank,
    amberBank: safe.amberBank,
    selectedOutfit: safe.selectedOutfit,
    selectedDino: safe.selectedDino,
    unlockedOutfits: safe.unlockedOutfits,
    unlockedDinos: safe.unlockedDinos,
    unlockedVehicles: safe.unlockedVehicles,
    selectedVehicle: safe.selectedVehicle,
    unlockedVehicleSkins: safe.unlockedVehicleSkins,
    selectedVehicleSkin: safe.selectedVehicleSkin,
    unlockedTrails: safe.unlockedTrails,
    selectedTrail: safe.selectedTrail,
    bestTimeAttackScore: safe.bestTimeAttackScore,
    muted: safe.muted,
    lifetimeStats: safe.lifetimeStats,
    claimedAchievements: safe.claimedAchievements,
    dailyDate: safe.dailyDate,
    dailyStats: safe.dailyStats,
    claimedDailyQuests: safe.claimedDailyQuests,
    upgrades: safe.upgrades,
    loginStreak: safe.loginStreak,
  };
}

export function loadGuestProgress(): PlayerProgress {
  if (typeof window === 'undefined') return getDefaultProgress();
  try {
    const raw = window.localStorage.getItem(GUEST_KEY);
    if (raw) {
      return normalizeProgress(JSON.parse(raw), 'Guest Explorer');
    }
    // Backwards-compatible migration from initial v1 guest keys if present
    const legacyBest = Number(window.localStorage.getItem('canyon_dash_best_score') || 0);
    const legacyPoints = Number(window.localStorage.getItem('canyon_dash_points_bank') || 0);
    const legacyMuted = window.localStorage.getItem('canyon_dash_muted') === 'true';
    const migrated = getDefaultProgress('Guest Explorer');
    migrated.bestScore = clampInt(legacyBest, 10000000);
    migrated.pointsBank = clampInt(legacyPoints, 10000000);
    migrated.muted = legacyMuted;
    return migrated;
  } catch {
    return getDefaultProgress();
  }
}

export function saveGuestProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_KEY, JSON.stringify(serializeForCloud(progress)));
  } catch {
    // Ignore storage quota errors
  }
}

export type UnlockKind = 'outfit' | 'dino' | 'vehicle' | 'vehicleSkin' | 'trail';

export function unlockItem(
  progress: PlayerProgress,
  kind: UnlockKind,
  id: string,
  payWith: 'points' | 'amber' = 'points'
): PlayerProgress | null {
  if (kind === 'outfit') {
    const outfit = RUNNER_OUTFITS.find((o) => o.id === id);
    if (!outfit) return null;
    if (progress.unlockedOutfits.includes(id)) {
      return { ...progress, selectedOutfit: id };
    }
    if (outfit.exclusive) return null;
    if (payWith === 'amber') {
      if (outfit.amberCost <= 0 || progress.amberBank < outfit.amberCost) return null;
      return {
        ...progress,
        amberBank: progress.amberBank - outfit.amberCost,
        unlockedOutfits: [...progress.unlockedOutfits, id],
        selectedOutfit: id,
      };
    }
    if (progress.pointsBank < outfit.cost) return null;
    return {
      ...progress,
      pointsBank: progress.pointsBank - outfit.cost,
      unlockedOutfits: [...progress.unlockedOutfits, id],
      selectedOutfit: id,
    };
  }

  if (kind === 'vehicle') {
    const vehicle = RIDEABLE_ITEMS.find((v) => v.id === id);
    if (!vehicle) return null;
    if (progress.unlockedVehicles.includes(id)) {
      return { ...progress, selectedVehicle: id };
    }
    if (payWith === 'amber') {
      if (vehicle.amberCost <= 0 || progress.amberBank < vehicle.amberCost) return null;
      return {
        ...progress,
        amberBank: progress.amberBank - vehicle.amberCost,
        unlockedVehicles: [...progress.unlockedVehicles, id],
        selectedVehicle: id,
      };
    }
    if (progress.pointsBank < vehicle.cost) return null;
    return {
      ...progress,
      pointsBank: progress.pointsBank - vehicle.cost,
      unlockedVehicles: [...progress.unlockedVehicles, id],
      selectedVehicle: id,
    };
  }

  if (kind === 'vehicleSkin') {
    const skin = RIDEABLE_SKINS.find((s) => s.id === id);
    if (!skin) return null;
    if (progress.unlockedVehicleSkins.includes(id)) {
      return { ...progress, selectedVehicleSkin: id };
    }
    if (payWith === 'amber') {
      if (skin.amberCost <= 0 || progress.amberBank < skin.amberCost) return null;
      return {
        ...progress,
        amberBank: progress.amberBank - skin.amberCost,
        unlockedVehicleSkins: [...progress.unlockedVehicleSkins, id],
        selectedVehicleSkin: id,
      };
    }
    if (progress.pointsBank < skin.cost) return null;
    return {
      ...progress,
      pointsBank: progress.pointsBank - skin.cost,
      unlockedVehicleSkins: [...progress.unlockedVehicleSkins, id],
      selectedVehicleSkin: id,
    };
  }

  if (kind === 'trail') {
    const trail = TRAIL_EFFECTS.find((t) => t.id === id);
    if (!trail) return null;
    if (progress.unlockedTrails.includes(id)) {
      return { ...progress, selectedTrail: id };
    }
    if (payWith === 'amber') {
      if (trail.amberCost <= 0 || progress.amberBank < trail.amberCost) return null;
      return {
        ...progress,
        amberBank: progress.amberBank - trail.amberCost,
        unlockedTrails: [...progress.unlockedTrails, id],
        selectedTrail: id,
      };
    }
    if (progress.pointsBank < trail.cost) return null;
    return {
      ...progress,
      pointsBank: progress.pointsBank - trail.cost,
      unlockedTrails: [...progress.unlockedTrails, id],
      selectedTrail: id,
    };
  }

  const dino = DINO_SKINS.find((d) => d.id === id);
  if (!dino) return null;
  if (progress.unlockedDinos.includes(id)) {
    return { ...progress, selectedDino: id };
  }
  if (dino.exclusive) return null;
  if (payWith === 'amber') {
    if (dino.amberCost <= 0 || progress.amberBank < dino.amberCost) return null;
    return {
      ...progress,
      amberBank: progress.amberBank - dino.amberCost,
      unlockedDinos: [...progress.unlockedDinos, id],
      selectedDino: id,
    };
  }
  if (progress.pointsBank < dino.cost) return null;
  return {
    ...progress,
    pointsBank: progress.pointsBank - dino.cost,
    unlockedDinos: [...progress.unlockedDinos, id],
    selectedDino: id,
  };
}

export function grantChristmasFirstSkins(progress: PlayerProgress): PlayerProgress {
  const unlockedOutfits = progress.unlockedOutfits.includes('northstar')
    ? progress.unlockedOutfits
    : [...progress.unlockedOutfits, 'northstar'];
  const unlockedDinos = progress.unlockedDinos.includes('frostrex')
    ? progress.unlockedDinos
    : [...progress.unlockedDinos, 'frostrex'];
  return {
    ...progress,
    unlockedOutfits,
    unlockedDinos,
  };
}

export function grantMilestoneRewards(
  progress: PlayerProgress,
  reachedScore: number,
  grantBonus = true
): { progress: PlayerProgress; unlocked: MilestoneReward[] } {
  const safeScore = Math.max(0, Math.floor(reachedScore));
  let unlockedOutfits = progress.unlockedOutfits;
  let unlockedDinos = progress.unlockedDinos;
  let pointsBank = progress.pointsBank;
  let amberBank = progress.amberBank;
  const unlocked: MilestoneReward[] = [];

  for (const ms of MILESTONE_REWARDS) {
    if (safeScore < ms.score) continue;
    const alreadyOwned =
      ms.rewardKind === 'outfit'
        ? unlockedOutfits.includes(ms.rewardId)
        : unlockedDinos.includes(ms.rewardId);
    if (alreadyOwned) continue;

    if (ms.rewardKind === 'outfit') {
      unlockedOutfits = [...unlockedOutfits, ms.rewardId];
    } else {
      unlockedDinos = [...unlockedDinos, ms.rewardId];
    }
    if (grantBonus) {
      pointsBank = Math.min(10000000, pointsBank + ms.bonusPoints);
      amberBank = Math.min(1000000, amberBank + ms.bonusAmber);
    }
    unlocked.push(ms);
  }

  if (unlocked.length === 0) {
    return { progress, unlocked };
  }

  return {
    progress: {
      ...progress,
      pointsBank,
      amberBank,
      unlockedOutfits,
      unlockedDinos,
    },
    unlocked,
  };
}

export function claimDailyQuest(
  progress: PlayerProgress,
  questId: string
): PlayerProgress | null {
  const todayQuests = getDailyQuestsForDate(progress.dailyDate);
  const quest = todayQuests.find((q) => q.id === questId);
  if (!quest) return null;
  if (progress.claimedDailyQuests.includes(questId)) return null;
  if (progress.dailyStats[quest.statKey] < quest.target) return null;

  return {
    ...progress,
    pointsBank: Math.min(10000000, progress.pointsBank + quest.rewardPoints),
    amberBank: Math.min(1000000, progress.amberBank + quest.rewardAmber),
    claimedDailyQuests: [...progress.claimedDailyQuests, questId],
  };
}

export function claimAchievement(
  progress: PlayerProgress,
  achievementId: string
): PlayerProgress | null {
  const ach = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!ach) return null;
  if (progress.claimedAchievements.includes(achievementId)) return null;
  const unlockedCount = progress.unlockedOutfits.length + progress.unlockedDinos.length;
  const val = getAchievementProgress(ach, progress.lifetimeStats, unlockedCount);
  if (val < ach.target) return null;

  let unlockedOutfits = progress.unlockedOutfits;
  let unlockedDinos = progress.unlockedDinos;

  if (ach.rewardOutfitId && !unlockedOutfits.includes(ach.rewardOutfitId)) {
    const outfit = RUNNER_OUTFITS.find((o) => o.id === ach.rewardOutfitId);
    if (outfit && !outfit.exclusive) {
      unlockedOutfits = [...unlockedOutfits, outfit.id];
    }
  }
  if (ach.rewardDinoId && !unlockedDinos.includes(ach.rewardDinoId)) {
    const dino = DINO_SKINS.find((d) => d.id === ach.rewardDinoId);
    if (dino && !dino.exclusive) {
      unlockedDinos = [...unlockedDinos, dino.id];
    }
  }

  return {
    ...progress,
    pointsBank: Math.min(10000000, progress.pointsBank + ach.rewardPoints),
    amberBank: Math.min(1000000, progress.amberBank + ach.rewardAmber),
    unlockedOutfits,
    unlockedDinos,
    claimedAchievements: [...progress.claimedAchievements, achievementId],
  };
}

export function purchaseUpgrade(
  progress: PlayerProgress,
  upgradeId: UpgradeId
): PlayerProgress | null {
  const currentLevel = progress.upgrades[upgradeId] ?? 0;
  const cost = getNextUpgradeCost(upgradeId, currentLevel);
  if (cost === null) return null;
  if (progress.amberBank < cost) return null;
  return {
    ...progress,
    amberBank: progress.amberBank - cost,
    upgrades: {
      ...progress.upgrades,
      [upgradeId]: currentLevel + 1,
    },
  };
}

export function claimLoginStreak(
  progress: PlayerProgress,
  todayKey: string = getTodayDateKey()
): { progress: PlayerProgress; pointsEarned: number; amberEarned: number; dayCount: number } | null {
  const status = getStreakStatus(progress.loginStreak, todayKey);
  if (status.claimedToday) return null;
  return {
    progress: {
      ...progress,
      pointsBank: Math.min(10000000, progress.pointsBank + status.reward.points),
      amberBank: Math.min(1000000, progress.amberBank + status.reward.amber),
      loginStreak: {
        count: Math.min(3650, status.nextClaimCount),
        lastClaimDate: todayKey,
      },
    },
    pointsEarned: status.reward.points,
    amberEarned: status.reward.amber,
    dayCount: status.nextClaimCount,
  };
}

export function spendPointsForBoosters(
  progress: PlayerProgress,
  boosters: readonly BoosterId[]
): PlayerProgress | null {
  const cost = getBoostersTotalCost(boosters);
  if (cost <= 0) return progress;
  if (progress.pointsBank < cost) return null;
  return {
    ...progress,
    pointsBank: progress.pointsBank - cost,
  };
}
