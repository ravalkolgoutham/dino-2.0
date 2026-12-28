import type { TerrainId } from './terrains';

export type BiomeHazardKind = 'lava_geyser' | 'ice_patch' | 'spring_pad';

export interface BiomeTrait {
  id: TerrainId;
  shortName: string;
  tag: string;
  accent: string;
  starPointMult: number;
  bonusAirStars: number;
  springChance: number;
}

export const BIOME_TRAITS: Record<TerrainId, BiomeTrait> = {
  canyon: {
    id: 'canyon',
    shortName: 'Canyon',
    tag: 'Springs',
    accent: '#F59E0B',
    starPointMult: 1,
    bonusAirStars: 0,
    springChance: 0.65,
  },
  jungle: {
    id: 'jungle',
    shortName: 'Jungle',
    tag: 'Rich Stars',
    accent: '#22C55E',
    starPointMult: 1,
    bonusAirStars: 2,
    springChance: 0.72,
  },
  volcano: {
    id: 'volcano',
    shortName: 'Volcano',
    tag: 'Geysers',
    accent: '#EF4444',
    starPointMult: 1,
    bonusAirStars: 0,
    springChance: 0.28,
  },
  glacier: {
    id: 'glacier',
    shortName: 'Glacier',
    tag: 'Ice Slides',
    accent: '#38BDF8',
    starPointMult: 1,
    bonusAirStars: 0,
    springChance: 0.26,
  },
  twilight: {
    id: 'twilight',
    shortName: 'Twilight',
    tag: '2× Stars',
    accent: '#C084FC',
    starPointMult: 2,
    bonusAirStars: 1,
    springChance: 0.45,
  },
  christmas: {
    id: 'christmas',
    shortName: 'Wonderland',
    tag: 'Gift Ice',
    accent: '#F43F5E',
    starPointMult: 2,
    bonusAirStars: 2,
    springChance: 0.34,
  },
};

export function getBiomeTrait(terrainId: TerrainId): BiomeTrait {
  return BIOME_TRAITS[terrainId] ?? BIOME_TRAITS.canyon;
}

export interface BiomeHazard {
  id: number;
  kind: BiomeHazardKind;
  x: number;
  width: number;
  height: number;
  animOffset: number;
  passed: boolean;
  hit: boolean;
  triggeredPop: boolean;
}

export interface GeyserState {
  phase: 'bubbling' | 'erupting' | 'cooling';
  cycleT: number;
  heightRatio: number;
  warnRatio: number;
  lethal: boolean;
}

export interface HazardRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const GEYSER_CYCLE_SEC = 3.2;
export const GEYSER_BUBBLE_END = 1.35;
export const GEYSER_ERUPT_END = 2.4;

/**
 * Deterministic 3-phase telegraph -> erupt -> cool cycle for geothermal lava geysers.
 * Readers always get a bright bubbling telegraph before the column becomes lethal.
 */
export function getGeyserState(time: number, animOffset: number): GeyserState {
  const safeTime = Number.isFinite(time) ? time : 0;
  const safeOffset = Number.isFinite(animOffset) ? animOffset : 0;
  const raw = (safeTime + safeOffset) % GEYSER_CYCLE_SEC;
  const cycleT = raw < 0 ? raw + GEYSER_CYCLE_SEC : raw;

  if (cycleT < GEYSER_BUBBLE_END) {
    const p = cycleT / GEYSER_BUBBLE_END;
    return {
      phase: 'bubbling',
      cycleT,
      heightRatio: 0.08 + p * 0.14,
      warnRatio: 0.25 + p * 0.75,
      lethal: false,
    };
  }

  if (cycleT < GEYSER_ERUPT_END) {
    const eruptSpan = GEYSER_ERUPT_END - GEYSER_BUBBLE_END;
    const p = (cycleT - GEYSER_BUBBLE_END) / eruptSpan;
    let heightRatio = 1;
    if (p < 0.14) {
      const rise = p / 0.14;
      heightRatio = 0.22 + (1 - (1 - rise) * (1 - rise)) * 0.78;
    } else if (p > 0.82) {
      const fall = (1 - p) / 0.18;
      heightRatio = Math.max(0.2, fall);
    } else {
      heightRatio = 0.94 + Math.sin(p * Math.PI * 10) * 0.06;
    }
    return {
      phase: 'erupting',
      cycleT,
      heightRatio: Math.max(0, Math.min(1, heightRatio)),
      warnRatio: 1,
      lethal: heightRatio > 0.35,
    };
  }

  const coolSpan = GEYSER_CYCLE_SEC - GEYSER_ERUPT_END;
  const p = (cycleT - GEYSER_ERUPT_END) / coolSpan;
  return {
    phase: 'cooling',
    cycleT,
    heightRatio: Math.max(0, (1 - p) * 0.18),
    warnRatio: Math.max(0, (1 - p) * 0.35),
    lethal: false,
  };
}

export function getGeyserHitbox(
  hazard: BiomeHazard,
  geyser: GeyserState,
  groundY: number
): HazardRect | null {
  if (hazard.kind !== 'lava_geyser' || !geyser.lethal) return null;
  const colH = Math.max(24, hazard.height * geyser.heightRatio);
  const padX = 11;
  const padTop = 10;
  return {
    x: hazard.x + padX,
    y: groundY - colH + padTop,
    w: Math.max(12, hazard.width - padX * 2),
    h: Math.max(16, colH - padTop),
  };
}

export function getSpringPadHitbox(hazard: BiomeHazard, groundY: number): HazardRect | null {
  if (hazard.kind !== 'spring_pad') return null;
  return {
    x: hazard.x + 2,
    y: groundY - hazard.height - 6,
    w: Math.max(20, hazard.width - 4),
    h: hazard.height + 8,
  };
}

export function pickBiomeHazardKind(
  terrainId: TerrainId,
  score: number,
  playTime: number,
  rng: () => number
): BiomeHazardKind | null {
  if (playTime < 6 && score < 160) {
    return null;
  }
  const trait = getBiomeTrait(terrainId);
  if (rng() < trait.springChance) {
    return 'spring_pad';
  }
  switch (terrainId) {
    case 'volcano':
      return 'lava_geyser';
    case 'glacier':
    case 'christmas':
      return 'ice_patch';
    case 'twilight':
      return rng() < 0.5 ? 'lava_geyser' : 'ice_patch';
    case 'jungle':
      return rng() < 0.4 ? 'spring_pad' : null;
    case 'canyon':
    default:
      if (score >= 240 || playTime > 9) {
        return rng() < 0.55 ? 'lava_geyser' : 'spring_pad';
      }
      return 'spring_pad';
  }
}

export function createBiomeHazard(
  id: number,
  kind: BiomeHazardKind,
  x: number,
  rng: () => number
): BiomeHazard {
  if (kind === 'ice_patch') {
    const width = 196 + Math.floor(rng() * 76);
    return {
      id,
      kind,
      x,
      width,
      height: 14,
      animOffset: rng() * Math.PI * 2,
      passed: false,
      hit: false,
      triggeredPop: false,
    };
  }
  if (kind === 'spring_pad') {
    return {
      id,
      kind,
      x,
      width: 66,
      height: 24,
      animOffset: rng() * Math.PI * 2,
      passed: false,
      hit: false,
      triggeredPop: false,
    };
  }
  return {
    id,
    kind: 'lava_geyser',
    x,
    width: 60,
    height: 118,
    animOffset: rng() * GEYSER_CYCLE_SEC,
    passed: false,
    hit: false,
    triggeredPop: false,
  };
}

export function getIceSlideBonus(active: boolean): { speedMult: number; jumpMult: number } {
  if (!active) {
    return { speedMult: 1, jumpMult: 1 };
  }
  return { speedMult: 1.16, jumpMult: 1.09 };
}

export function isPlayerOnIcePatch(
  playerX: number,
  playerYOffset: number,
  isGrounded: boolean,
  hazards: BiomeHazard[]
): boolean {
  if (!isGrounded || playerYOffset > 6) return false;
  for (const h of hazards) {
    if (h.kind === 'ice_patch' && playerX >= h.x + 4 && playerX <= h.x + h.width - 4) {
      return true;
    }
  }
  return false;
}
