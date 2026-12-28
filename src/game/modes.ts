import type { TerrainId } from './terrains';

export type GameMode = 'classic' | 'daily' | 'timeattack' | 'practice';

export const TIME_ATTACK_DURATION = 60;

export type BoosterId = 'shieldStart' | 'starSurge' | 'headStart';

export interface BoosterDefinition {
  id: BoosterId;
  name: string;
  shortDesc: string;
  costPoints: number;
  color: string;
  tintBg: string;
}

export const BOOSTER_DEFINITIONS: readonly BoosterDefinition[] = [
  {
    id: 'shieldStart',
    name: 'Shield Start',
    shortDesc: 'Begin with Tough Shield',
    costPoints: 150,
    color: '#0EA5E9',
    tintBg: '#E0F2FE',
  },
  {
    id: 'starSurge',
    name: 'Star Surge',
    shortDesc: '2× Score & Star Magnet',
    costPoints: 200,
    color: '#22C55E',
    tintBg: '#DCFCE7',
  },
  {
    id: 'headStart',
    name: 'Head Start',
    shortDesc: 'Launch on Rocket Dash',
    costPoints: 250,
    color: '#F97316',
    tintBg: '#FFEDD5',
  },
] as const;

export interface PracticeBiomeOption {
  id: TerrainId;
  label: string;
  swatch: string;
}

export const PRACTICE_BIOMES: readonly PracticeBiomeOption[] = [
  { id: 'canyon', label: 'Canyon', swatch: '#D87551' },
  { id: 'jungle', label: 'Jungle', swatch: '#4F9460' },
  { id: 'volcano', label: 'Volcano', swatch: '#C94436' },
  { id: 'glacier', label: 'Glacier', swatch: '#4A89C4' },
  { id: 'twilight', label: 'Twilight', swatch: '#6E4C8A' },
  { id: 'christmas', label: 'Wonderland', swatch: '#2D608A' },
] as const;

export function getBoosterById(id: BoosterId): BoosterDefinition {
  return BOOSTER_DEFINITIONS.find((b) => b.id === id) ?? BOOSTER_DEFINITIONS[0];
}

export function getBoostersTotalCost(ids: readonly BoosterId[]): number {
  const unique = new Set(ids);
  let total = 0;
  for (const id of unique) {
    total += getBoosterById(id).costPoints;
  }
  return total;
}

export function formatTimeAttackClock(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return m > 0 ? `${m}:${s.toString().padStart(2, '0')}` : `${s}s`;
}
