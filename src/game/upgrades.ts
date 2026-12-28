export type UpgradeId = 'magnet' | 'shield' | 'rocket' | 'ride';

export type UpgradeLevels = Record<UpgradeId, number>;

export const MAX_UPGRADE_LEVEL = 5;

export interface UpgradeDefinition {
  id: UpgradeId;
  name: string;
  tagline: string;
  color: string;
  tintBg: string;
  /** Star (amber) cost for levels 1..5 */
  costs: readonly [number, number, number, number, number];
  formatLevelEffect: (level: number) => string;
}

export const UPGRADE_DEFINITIONS: readonly UpgradeDefinition[] = [
  {
    id: 'magnet',
    name: 'Star Magnet',
    tagline: 'Longer pull & wider radius for stars',
    color: '#22C55E',
    tintBg: '#DCFCE7',
    costs: [8, 14, 22, 32, 45],
    formatLevelEffect: (lvl) => `+${(lvl * 1.2).toFixed(1)}s · +${lvl * 32}px pull`,
  },
  {
    id: 'shield',
    name: 'Tough Shield',
    tagline: 'Shield lasts longer through tough hazards',
    color: '#0EA5E9',
    tintBg: '#E0F2FE',
    costs: [8, 14, 22, 32, 45],
    formatLevelEffect: (lvl) => `+${(lvl * 1.0).toFixed(1)}s shield time`,
  },
  {
    id: 'rocket',
    name: 'Rocket Fuel',
    tagline: 'Longer dashes & bigger smash bonuses',
    color: '#F97316',
    tintBg: '#FFEDD5',
    costs: [10, 16, 25, 36, 50],
    formatLevelEffect: (lvl) => `+${(lvl * 0.6).toFixed(1)}s · +${lvl * 8} smash`,
  },
  {
    id: 'ride',
    name: 'Ride Turbo',
    tagline: 'Faster rideable recharge & extra ride time',
    color: '#8B5CF6',
    tintBg: '#EDE9FE',
    costs: [10, 18, 28, 40, 55],
    formatLevelEffect: (lvl) => `+${(lvl * 0.5).toFixed(1)}s · -${(lvl * 0.8).toFixed(1)}s cd`,
  },
] as const;

export const UPGRADE_IDS: readonly UpgradeId[] = ['magnet', 'shield', 'rocket', 'ride'];

export function createEmptyUpgrades(): UpgradeLevels {
  return {
    magnet: 0,
    shield: 0,
    rocket: 0,
    ride: 0,
  };
}

export function clampUpgradeLevel(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(MAX_UPGRADE_LEVEL, Math.floor(n));
}

export function sanitizeUpgrades(raw: unknown): UpgradeLevels {
  const base = createEmptyUpgrades();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  for (const id of UPGRADE_IDS) {
    base[id] = clampUpgradeLevel(obj[id]);
  }
  return base;
}

export function getUpgradeDefinition(id: UpgradeId): UpgradeDefinition {
  return UPGRADE_DEFINITIONS.find((u) => u.id === id) ?? UPGRADE_DEFINITIONS[0];
}

export function getNextUpgradeCost(id: UpgradeId, currentLevel: number): number | null {
  const lvl = clampUpgradeLevel(currentLevel);
  if (lvl >= MAX_UPGRADE_LEVEL) return null;
  return getUpgradeDefinition(id).costs[lvl];
}

export interface UpgradeBonuses {
  magnetDurationBonus: number;
  magnetRadiusBonus: number;
  shieldDurationBonus: number;
  rocketDurationBonus: number;
  rocketSmashBonus: number;
  rideDurationBonus: number;
  rideCooldownReduction: number;
}

export const ZERO_UPGRADE_BONUSES: UpgradeBonuses = {
  magnetDurationBonus: 0,
  magnetRadiusBonus: 0,
  shieldDurationBonus: 0,
  rocketDurationBonus: 0,
  rocketSmashBonus: 0,
  rideDurationBonus: 0,
  rideCooldownReduction: 0,
};

export function getUpgradeBonuses(levels?: Partial<UpgradeLevels> | null): UpgradeBonuses {
  if (!levels) return ZERO_UPGRADE_BONUSES;
  const mag = clampUpgradeLevel(levels.magnet ?? 0);
  const shd = clampUpgradeLevel(levels.shield ?? 0);
  const rkt = clampUpgradeLevel(levels.rocket ?? 0);
  const ride = clampUpgradeLevel(levels.ride ?? 0);
  return {
    magnetDurationBonus: mag * 1.2,
    magnetRadiusBonus: mag * 32,
    shieldDurationBonus: shd * 1.0,
    rocketDurationBonus: rkt * 0.6,
    rocketSmashBonus: rkt * 8,
    rideDurationBonus: ride * 0.5,
    rideCooldownReduction: ride * 0.8,
  };
}

export function getTotalUpgradeLevels(levels?: Partial<UpgradeLevels> | null): number {
  if (!levels) return 0;
  return UPGRADE_IDS.reduce((sum, id) => sum + clampUpgradeLevel(levels[id] ?? 0), 0);
}
