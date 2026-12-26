export interface MilestoneReward {
  id: string;
  score: number;
  title: string;
  description: string;
  rewardKind: 'outfit' | 'dino';
  rewardId: string;
  rewardName: string;
  bonusPoints: number;
  bonusAmber: number;
}

export const MILESTONE_REWARDS: readonly MilestoneReward[] = [
  {
    id: 'ms_500',
    score: 500,
    title: 'Trail Pioneer',
    description: 'Reach 500 pts in a single run',
    rewardKind: 'outfit',
    rewardId: 'canyon_ace',
    rewardName: 'Golden Pioneer',
    bonusPoints: 150,
    bonusAmber: 8,
  },
  {
    id: 'ms_1500',
    score: 1500,
    title: 'Volcanic Survivor',
    description: 'Reach 1,500 pts in a single run',
    rewardKind: 'dino',
    rewardId: 'obsidian',
    rewardName: 'Obsidian Rex',
    bonusPoints: 300,
    bonusAmber: 15,
  },
  {
    id: 'ms_3000',
    score: 3000,
    title: 'Eclipse Runner',
    description: 'Reach 3,000 pts in a single run',
    rewardKind: 'outfit',
    rewardId: 'nebula',
    rewardName: 'Eclipse Nomad',
    bonusPoints: 500,
    bonusAmber: 24,
  },
  {
    id: 'ms_5000',
    score: 5000,
    title: 'Aurora Legend',
    description: 'Reach 5,000 pts in a single run',
    rewardKind: 'dino',
    rewardId: 'prismatic',
    rewardName: 'Aurora Rex',
    bonusPoints: 750,
    bonusAmber: 35,
  },
] as const;

export function getNextMilestone(bestScore: number): MilestoneReward | null {
  for (const m of MILESTONE_REWARDS) {
    if (bestScore < m.score) return m;
  }
  return null;
}

export function isMajorMilestoneScore(score: number): boolean {
  return MILESTONE_REWARDS.some((m) => m.score === score) || score === 10000;
}
