import {
  DINO_SKINS,
  RIDEABLE_ITEMS,
  RIDEABLE_SKINS,
  RUNNER_OUTFITS,
  TRAIL_EFFECTS,
  getItemRarity,
  type ItemRarity,
} from './catalog';
import type { PlayerProgress, UnlockKind } from './storage';

export const CRATE_COST_POINTS = 600;
export const CRATE_COST_AMBER = 15;
export const CRATE_JACKPOT_POINTS = 750;
export const CRATE_JACKPOT_AMBER = 20;

export interface CrateItemEntry {
  kind: UnlockKind;
  id: string;
  name: string;
  cost: number;
  amberCost: number;
  rarity: ItemRarity;
  swatches: [string, string, string] | null;
  tagline?: string;
  perkLabel?: string;
}

export type CrateOpenResult =
  | {
      progress: PlayerProgress;
      isJackpot: false;
      item: CrateItemEntry;
      remainingLocked: number;
    }
  | {
      progress: PlayerProgress;
      isJackpot: true;
      bonusPoints: number;
      bonusAmber: number;
      remainingLocked: 0;
    };

export function getLockedPurchasableItems(progress: PlayerProgress): CrateItemEntry[] {
  const pool: CrateItemEntry[] = [];

  for (const outfit of RUNNER_OUTFITS) {
    if (outfit.exclusive || outfit.cost <= 0) continue;
    if (progress.unlockedOutfits.includes(outfit.id)) continue;
    pool.push({
      kind: 'outfit',
      id: outfit.id,
      name: outfit.name,
      cost: outfit.cost,
      amberCost: outfit.amberCost,
      rarity: getItemRarity(outfit.cost, outfit.exclusive),
      swatches: [outfit.tunic, outfit.accent, outfit.vest],
    });
  }

  for (const dino of DINO_SKINS) {
    if (dino.exclusive || dino.cost <= 0) continue;
    if (progress.unlockedDinos.includes(dino.id)) continue;
    pool.push({
      kind: 'dino',
      id: dino.id,
      name: dino.name,
      cost: dino.cost,
      amberCost: dino.amberCost,
      rarity: getItemRarity(dino.cost, dino.exclusive),
      swatches: [dino.body, dino.crest, dino.belly],
    });
  }

  for (const vehicle of RIDEABLE_ITEMS) {
    if (vehicle.cost <= 0) continue;
    if (progress.unlockedVehicles.includes(vehicle.id)) continue;
    pool.push({
      kind: 'vehicle',
      id: vehicle.id,
      name: vehicle.name,
      cost: vehicle.cost,
      amberCost: vehicle.amberCost,
      rarity: getItemRarity(vehicle.cost),
      swatches: null,
      tagline: vehicle.tagline,
      perkLabel: `${vehicle.perk.label} · ${vehicle.perk.detail}`,
    });
  }

  for (const skin of RIDEABLE_SKINS) {
    if (skin.cost <= 0) continue;
    if (progress.unlockedVehicleSkins.includes(skin.id)) continue;
    pool.push({
      kind: 'vehicleSkin',
      id: skin.id,
      name: skin.name,
      cost: skin.cost,
      amberCost: skin.amberCost,
      rarity: getItemRarity(skin.cost),
      swatches: [skin.primary, skin.secondary, skin.wheel],
    });
  }

  for (const trail of TRAIL_EFFECTS) {
    if (trail.cost <= 0) continue;
    if (progress.unlockedTrails.includes(trail.id)) continue;
    pool.push({
      kind: 'trail',
      id: trail.id,
      name: trail.name,
      cost: trail.cost,
      amberCost: trail.amberCost,
      rarity: getItemRarity(trail.cost),
      swatches: [trail.colors[0], trail.colors[1] ?? trail.colors[0], trail.colors[2] ?? trail.colors[0]],
      tagline: trail.tagline,
    });
  }

  return pool;
}

function getCrateWeight(rarity: ItemRarity): number {
  switch (rarity) {
    case 'common':
      return 4.5;
    case 'rare':
      return 3.0;
    case 'epic':
      return 1.75;
    case 'legendary':
      return 0.9;
    default:
      return 1;
  }
}

export function openMysteryCrate(
  progress: PlayerProgress,
  payWith: 'points' | 'amber',
  rng: () => number = Math.random
): CrateOpenResult | null {
  if (payWith === 'points' && progress.pointsBank < CRATE_COST_POINTS) return null;
  if (payWith === 'amber' && progress.amberBank < CRATE_COST_AMBER) return null;

  const basePoints = payWith === 'points' ? progress.pointsBank - CRATE_COST_POINTS : progress.pointsBank;
  const baseAmber = payWith === 'amber' ? progress.amberBank - CRATE_COST_AMBER : progress.amberBank;

  const pool = getLockedPurchasableItems(progress);
  if (pool.length === 0) {
    const bonusPoints = payWith === 'amber' ? CRATE_JACKPOT_POINTS : 0;
    const bonusAmber = payWith === 'points' ? CRATE_JACKPOT_AMBER : 0;
    return {
      progress: {
        ...progress,
        pointsBank: Math.min(10000000, basePoints + bonusPoints),
        amberBank: Math.min(1000000, baseAmber + bonusAmber),
      },
      isJackpot: true,
      bonusPoints,
      bonusAmber,
      remainingLocked: 0,
    };
  }

  const totalWeight = pool.reduce((sum, entry) => sum + getCrateWeight(entry.rarity), 0);
  let target = Math.max(0, Math.min(0.999999, rng())) * totalWeight;
  let picked = pool[pool.length - 1];
  for (const entry of pool) {
    target -= getCrateWeight(entry.rarity);
    if (target <= 0) {
      picked = entry;
      break;
    }
  }

  const next: PlayerProgress = {
    ...progress,
    pointsBank: basePoints,
    amberBank: baseAmber,
    unlockedOutfits:
      picked.kind === 'outfit' ? [...progress.unlockedOutfits, picked.id] : progress.unlockedOutfits,
    unlockedDinos:
      picked.kind === 'dino' ? [...progress.unlockedDinos, picked.id] : progress.unlockedDinos,
    unlockedVehicles:
      picked.kind === 'vehicle'
        ? [...progress.unlockedVehicles, picked.id]
        : progress.unlockedVehicles,
    unlockedVehicleSkins:
      picked.kind === 'vehicleSkin'
        ? [...progress.unlockedVehicleSkins, picked.id]
        : progress.unlockedVehicleSkins,
    unlockedTrails:
      picked.kind === 'trail' ? [...progress.unlockedTrails, picked.id] : progress.unlockedTrails,
  };

  return {
    progress: next,
    isJackpot: false,
    item: picked,
    remainingLocked: pool.length - 1,
  };
}

function pickRandomOther(list: string[], current: string, rng: () => number): string {
  if (list.length === 0) return current;
  if (list.length === 1) return list[0];
  const others = list.filter((id) => id !== current);
  const pool = others.length > 0 ? others : list;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * pool.length);
  return pool[idx];
}

export function randomizeLoadout(
  progress: PlayerProgress,
  rng: () => number = Math.random
): PlayerProgress {
  return {
    ...progress,
    selectedOutfit: pickRandomOther(progress.unlockedOutfits, progress.selectedOutfit, rng),
    selectedDino: pickRandomOther(progress.unlockedDinos, progress.selectedDino, rng),
    selectedVehicle: pickRandomOther(progress.unlockedVehicles, progress.selectedVehicle, rng),
    selectedVehicleSkin: pickRandomOther(
      progress.unlockedVehicleSkins,
      progress.selectedVehicleSkin,
      rng
    ),
    selectedTrail: pickRandomOther(progress.unlockedTrails, progress.selectedTrail, rng),
  };
}
