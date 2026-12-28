import { getTodayDateKey } from './quests';

export interface LoginStreakState {
  /** Consecutive daily login claims (0 if never claimed). */
  count: number;
  /** YYYY-MM-DD of the most recent claim, or empty string if never claimed. */
  lastClaimDate: string;
}

export interface StreakReward {
  day: number; // 1..7
  points: number;
  amber: number;
  isMega?: boolean;
}

export const STREAK_REWARDS: readonly StreakReward[] = [
  { day: 1, points: 100, amber: 4 },
  { day: 2, points: 150, amber: 6 },
  { day: 3, points: 220, amber: 9 },
  { day: 4, points: 300, amber: 12 },
  { day: 5, points: 420, amber: 16 },
  { day: 6, points: 550, amber: 22 },
  { day: 7, points: 800, amber: 35, isMega: true },
] as const;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function createEmptyLoginStreak(): LoginStreakState {
  return { count: 0, lastClaimDate: '' };
}

export function sanitizeLoginStreak(raw: unknown): LoginStreakState {
  if (!raw || typeof raw !== 'object') return createEmptyLoginStreak();
  const obj = raw as Record<string, unknown>;
  const rawCount = Number(obj.count);
  const count = Number.isFinite(rawCount) && rawCount >= 0 ? Math.min(3650, Math.floor(rawCount)) : 0;
  const lastClaimDate =
    typeof obj.lastClaimDate === 'string' && DATE_RE.test(obj.lastClaimDate)
      ? obj.lastClaimDate
      : '';
  return { count, lastClaimDate };
}

/** Shifts a YYYY-MM-DD key by whole calendar days in local time. */
export function shiftDateKey(dateKey: string, deltaDays: number): string {
  if (!DATE_RE.test(dateKey)) return getTodayDateKey();
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return getTodayDateKey(dt);
}

export interface StreakStatus {
  claimedToday: boolean;
  /** The effective streak count right now (0 if streak expired before today's claim). */
  effectiveCount: number;
  /** The streak count the player will reach after claiming today. */
  nextClaimCount: number;
  /** Day slot (1..7) displayed as today's reward. */
  rewardDay: number;
  /** Reward waiting to be claimed today (or already claimed today). */
  reward: StreakReward;
  /** True if claiming today keeps an existing streak alive. */
  continuing: boolean;
}

export function getStreakStatus(
  streak: LoginStreakState,
  todayKey: string = getTodayDateKey()
): StreakStatus {
  const claimedToday = streak.lastClaimDate === todayKey && streak.count > 0;
  if (claimedToday) {
    const rewardDay = ((streak.count - 1) % 7) + 1;
    return {
      claimedToday: true,
      effectiveCount: streak.count,
      nextClaimCount: streak.count,
      rewardDay,
      reward: STREAK_REWARDS[rewardDay - 1],
      continuing: true,
    };
  }

  const yesterdayKey = shiftDateKey(todayKey, -1);
  const continuing = streak.lastClaimDate === yesterdayKey && streak.count > 0;
  const effectiveCount = continuing ? streak.count : 0;
  const nextClaimCount = effectiveCount + 1;
  const rewardDay = ((nextClaimCount - 1) % 7) + 1;
  return {
    claimedToday: false,
    effectiveCount,
    nextClaimCount,
    rewardDay,
    reward: STREAK_REWARDS[rewardDay - 1],
    continuing,
  };
}

export function getStreakRewardForCount(count: number): StreakReward {
  const safe = Math.max(1, Math.floor(count));
  return STREAK_REWARDS[(safe - 1) % 7];
}
