export interface StatCounters {
  runsCompleted: number;
  bestRunScore: number;
  totalObstaclesDodged: number;
  totalAmberCollected: number;
  totalFruitsCollected: number;
  totalShieldSmashes: number;
  totalPowerupsUsed: number;
  totalJumps: number;
  totalDucks: number;
  totalMagnetAmber: number;
  totalRocketDashes: number;
  totalSlowMos: number;
}

export type StatKey = keyof StatCounters;

export interface QuestDefinition {
  id: string;
  title: string;
  description: string;
  statKey: StatKey;
  target: number;
  rewardPoints: number;
  rewardAmber: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  statKey: StatKey | 'unlockedCosmetics';
  target: number;
  rewardPoints: number;
  rewardAmber: number;
  rewardOutfitId?: string;
  rewardDinoId?: string;
}

export function createEmptyStats(): StatCounters {
  return {
    runsCompleted: 0,
    bestRunScore: 0,
    totalObstaclesDodged: 0,
    totalAmberCollected: 0,
    totalFruitsCollected: 0,
    totalShieldSmashes: 0,
    totalPowerupsUsed: 0,
    totalJumps: 0,
    totalDucks: 0,
    totalMagnetAmber: 0,
    totalRocketDashes: 0,
    totalSlowMos: 0,
  };
}

export function sanitizeStats(raw: unknown): StatCounters {
  const base = createEmptyStats();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  for (const key of Object.keys(base) as StatKey[]) {
    const val = Number(obj[key]);
    if (Number.isFinite(val) && val >= 0) {
      base[key] = Math.min(10000000, Math.floor(val));
    }
  }
  return base;
}

export function mergeStats(current: StatCounters, delta: Partial<StatCounters>): StatCounters {
  return {
    runsCompleted: Math.min(1000000, current.runsCompleted + (delta.runsCompleted ?? 0)),
    bestRunScore: Math.min(10000000, Math.max(current.bestRunScore, delta.bestRunScore ?? 0)),
    totalObstaclesDodged: Math.min(10000000, current.totalObstaclesDodged + (delta.totalObstaclesDodged ?? 0)),
    totalAmberCollected: Math.min(10000000, current.totalAmberCollected + (delta.totalAmberCollected ?? 0)),
    totalFruitsCollected: Math.min(1000000, current.totalFruitsCollected + (delta.totalFruitsCollected ?? 0)),
    totalShieldSmashes: Math.min(1000000, current.totalShieldSmashes + (delta.totalShieldSmashes ?? 0)),
    totalPowerupsUsed: Math.min(1000000, current.totalPowerupsUsed + (delta.totalPowerupsUsed ?? 0)),
    totalJumps: Math.min(10000000, current.totalJumps + (delta.totalJumps ?? 0)),
    totalDucks: Math.min(10000000, current.totalDucks + (delta.totalDucks ?? 0)),
    totalMagnetAmber: Math.min(10000000, current.totalMagnetAmber + (delta.totalMagnetAmber ?? 0)),
    totalRocketDashes: Math.min(1000000, current.totalRocketDashes + (delta.totalRocketDashes ?? 0)),
    totalSlowMos: Math.min(1000000, current.totalSlowMos + (delta.totalSlowMos ?? 0)),
  };
}

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const DAILY_QUEST_POOL: readonly QuestDefinition[] = [
  {
    id: 'dq_dodge_20',
    title: 'Canyon Sprinter',
    description: 'Dodge 20 obstacles today',
    statKey: 'totalObstaclesDodged',
    target: 20,
    rewardPoints: 160,
    rewardAmber: 6,
  },
  {
    id: 'dq_amber_8',
    title: 'Amber Gatherer',
    description: 'Collect 8 amber gems today',
    statKey: 'totalAmberCollected',
    target: 8,
    rewardPoints: 140,
    rewardAmber: 5,
  },
  {
    id: 'dq_score_350',
    title: 'High Runner',
    description: 'Reach 350 score in a run',
    statKey: 'bestRunScore',
    target: 350,
    rewardPoints: 180,
    rewardAmber: 8,
  },
  {
    id: 'dq_jump_18',
    title: 'Spring Feet',
    description: 'Jump 18 times today',
    statKey: 'totalJumps',
    target: 18,
    rewardPoints: 120,
    rewardAmber: 4,
  },
  {
    id: 'dq_powerup_3',
    title: 'Power Collector',
    description: 'Grab 3 power-ups today',
    statKey: 'totalPowerupsUsed',
    target: 3,
    rewardPoints: 170,
    rewardAmber: 7,
  },
  {
    id: 'dq_duck_6',
    title: 'Low Rider',
    description: 'Duck under hazards 6 times',
    statKey: 'totalDucks',
    target: 6,
    rewardPoints: 130,
    rewardAmber: 5,
  },
  {
    id: 'dq_runs_3',
    title: 'Daily Explorer',
    description: 'Complete 3 runs today',
    statKey: 'runsCompleted',
    target: 3,
    rewardPoints: 150,
    rewardAmber: 6,
  },
  {
    id: 'dq_fruit_2',
    title: 'Berry Boost',
    description: 'Collect 2 energy fruits today',
    statKey: 'totalFruitsCollected',
    target: 2,
    rewardPoints: 160,
    rewardAmber: 7,
  },
  {
    id: 'dq_rocket_1',
    title: 'Rocket Rush',
    description: 'Use a Rocket Dash today',
    statKey: 'totalRocketDashes',
    target: 1,
    rewardPoints: 180,
    rewardAmber: 8,
  },
] as const;

export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  {
    id: 'ach_first_run',
    title: 'First Steps',
    description: 'Complete your very first run',
    statKey: 'runsCompleted',
    target: 1,
    rewardPoints: 100,
    rewardAmber: 5,
    rewardOutfitId: 'berry',
  },
  {
    id: 'ach_score_500',
    title: 'Trailblazer',
    description: 'Score 500 in a single run',
    statKey: 'bestRunScore',
    target: 500,
    rewardPoints: 180,
    rewardAmber: 8,
    rewardOutfitId: 'mango',
  },
  {
    id: 'ach_score_1500',
    title: 'Canyon Legend',
    description: 'Score 1,500 in a single run',
    statKey: 'bestRunScore',
    target: 1500,
    rewardPoints: 400,
    rewardAmber: 20,
  },
  {
    id: 'ach_dodge_75',
    title: 'Obstacle Ace',
    description: 'Dodge 75 total obstacles',
    statKey: 'totalObstaclesDodged',
    target: 75,
    rewardPoints: 220,
    rewardAmber: 10,
    rewardDinoId: 'volcano',
  },
  {
    id: 'ach_amber_40',
    title: 'Amber Hunter',
    description: 'Collect 40 total amber gems',
    statKey: 'totalAmberCollected',
    target: 40,
    rewardPoints: 240,
    rewardAmber: 12,
  },
  {
    id: 'ach_fruit_8',
    title: 'Berry Fanatic',
    description: 'Collect 8 energy fruits',
    statKey: 'totalFruitsCollected',
    target: 8,
    rewardPoints: 220,
    rewardAmber: 10,
  },
  {
    id: 'ach_smash_10',
    title: 'Unstoppable',
    description: 'Smash 10 obstacles with shield or rocket',
    statKey: 'totalShieldSmashes',
    target: 10,
    rewardPoints: 260,
    rewardAmber: 14,
    rewardDinoId: 'sunburst',
  },
  {
    id: 'ach_powerups_15',
    title: 'Relic Master',
    description: 'Activate 15 total power-ups',
    statKey: 'totalPowerupsUsed',
    target: 15,
    rewardPoints: 250,
    rewardAmber: 12,
  },
  {
    id: 'ach_duck_20',
    title: 'Quick Reflexes',
    description: 'Duck 20 times during runs',
    statKey: 'totalDucks',
    target: 20,
    rewardPoints: 180,
    rewardAmber: 9,
  },
  {
    id: 'ach_style_4',
    title: 'Style Collector',
    description: 'Unlock 4 outfits or dino skins',
    statKey: 'unlockedCosmetics',
    target: 4,
    rewardPoints: 320,
    rewardAmber: 16,
  },
] as const;

function dateSeed(dateKey: string): number {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

export function getDailyQuestsForDate(dateKey: string): QuestDefinition[] {
  const pool = [...DAILY_QUEST_POOL];
  let seed = dateSeed(dateKey);
  for (let i = pool.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, 3);
}

export function getAchievementProgress(
  ach: AchievementDefinition,
  lifetimeStats: StatCounters,
  unlockedCosmeticsCount: number
): number {
  if (ach.statKey === 'unlockedCosmetics') {
    return unlockedCosmeticsCount;
  }
  return lifetimeStats[ach.statKey];
}

export function countClaimableRewards(
  dailyDate: string,
  dailyStats: StatCounters,
  claimedDailyQuests: string[],
  lifetimeStats: StatCounters,
  claimedAchievements: string[],
  unlockedCosmeticsCount: number
): number {
  let count = 0;
  for (const q of getDailyQuestsForDate(dailyDate)) {
    if (!claimedDailyQuests.includes(q.id) && dailyStats[q.statKey] >= q.target) {
      count += 1;
    }
  }
  for (const a of ACHIEVEMENTS) {
    const val = getAchievementProgress(a, lifetimeStats, unlockedCosmeticsCount);
    if (!claimedAchievements.includes(a.id) && val >= a.target) {
      count += 1;
    }
  }
  return count;
}
