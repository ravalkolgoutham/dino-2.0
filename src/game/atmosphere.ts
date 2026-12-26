import type { TerrainId } from './terrains';

export type TimeOfDayPhase = 'day' | 'sunset' | 'night' | 'dawn';

export interface TimeOfDayLighting {
  phase: TimeOfDayPhase;
  phaseLabel: string;
  /** 0..1 overall darkness factor (peaks at midnight). */
  nightAmount: number;
  /** 0..1 warm amber/coral twilight glow (peaks at sunset & dawn). */
  sunsetAmount: number;
  /** 0..1 sun horizontal/arc progress across the sky. */
  sunArc: number;
  /** 0..1 crescent moon visibility. */
  moonAlpha: number;
  /** Sky gradient tint overlay color (drawn over base terrain sky). */
  skyTintColor: string;
  /** 0..0.52 alpha for the sky tint overlay. */
  skyTintAlpha: number;
  /** Soft tint drawn behind gameplay entities so obstacles always stand out. */
  worldWashColor: string;
  worldWashAlpha: number;
  /** 0..0.9 crisp rim highlight strength for foreground obstacles/characters. */
  rimGlowAlpha: number;
  /** Color of the rim highlight (warm amber at sunset, cool ivory-cyan at night). */
  rimGlowColor: string;
  /** Extra twinkling star visibility added by nightfall. */
  extraStarAlpha: number;
}

export type WeatherKind = 'clear' | 'dust' | 'ash';

export interface WeatherState {
  kind: WeatherKind;
  /** 0..1 weather intensity. */
  intensity: number;
  /** Subtle background haze color. */
  hazeColor: string;
  hazeAlpha: number;
}

/** Full day -> sunset -> night -> dawn cycle length in seconds. */
export const DAY_CYCLE_SECONDS = 96;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Pure day/sunset/night lighting curve.
 * Starts in bright, inviting daytime (`t = 0`) and smoothly arcs through
 * golden sunset (`t ~ 0.35–0.52`), cozy indigo night (`t ~ 0.56–0.84`),
 * and soft rosy dawn (`t ~ 0.88–1.0`).
 */
export function getTimeOfDayLighting(timeSeconds: number): TimeOfDayLighting {
  const safeTime = Number.isFinite(timeSeconds) && timeSeconds >= 0 ? timeSeconds : 0;
  const u = (safeTime % DAY_CYCLE_SECONDS) / DAY_CYCLE_SECONDS;

  // Sun rises smoothly across the first ~55% of the cycle
  const sunArc = clamp01(u / 0.55);

  // Night bell curve peaking around u = 0.72
  const duskIn = smoothstep(0.42, 0.58, u);
  const dawnOut = 1 - smoothstep(0.80, 0.94, u);
  const nightAmount = clamp01(duskIn * dawnOut);

  // Sunset glow peaking around u = 0.44, dawn glow peaking around u = 0.91
  const sunsetPeak =
    smoothstep(0.30, 0.44, u) * (1 - smoothstep(0.46, 0.60, u));
  const dawnPeak =
    smoothstep(0.82, 0.91, u) * (1 - smoothstep(0.92, 1.0, u));
  const sunsetAmount = clamp01(Math.max(sunsetPeak, dawnPeak * 0.85));

  const moonAlpha = clamp01(smoothstep(0.50, 0.62, u) * (1 - smoothstep(0.84, 0.95, u)));

  let phase: TimeOfDayPhase = 'day';
  let phaseLabel = 'Day';
  if (nightAmount >= 0.45) {
    phase = 'night';
    phaseLabel = 'Night';
  } else if (u >= 0.82) {
    phase = 'dawn';
    phaseLabel = 'Dawn';
  } else if (sunsetAmount >= 0.32) {
    phase = 'sunset';
    phaseLabel = 'Sunset';
  }

  // Blend tint colors cleanly
  const skyTintColor = nightAmount > sunsetAmount * 0.85 ? '#16204A' : '#FF7E47';
  const skyTintAlpha = clamp01(Math.max(nightAmount * 0.52, sunsetAmount * 0.32));

  // Keep gameplay wash gentler than sky tint so ground & obstacles remain vibrant
  const worldWashColor = nightAmount > sunsetAmount * 0.8 ? '#18244D' : '#F48C3B';
  const worldWashAlpha = clamp01(Math.max(nightAmount * 0.32, sunsetAmount * 0.14));

  const rimGlowAlpha = clamp01(Math.max(nightAmount * 0.85, sunsetAmount * 0.42));
  const rimGlowColor = nightAmount >= 0.35 ? '#FFF3D1' : '#FFE099';

  return {
    phase,
    phaseLabel,
    nightAmount,
    sunsetAmount,
    sunArc,
    moonAlpha,
    skyTintColor,
    skyTintAlpha,
    worldWashColor,
    worldWashAlpha,
    rimGlowAlpha,
    rimGlowColor,
    extraStarAlpha: moonAlpha,
  };
}

/**
 * Pure occasional weather state:
 * - Always clear during the first 10 seconds of a session for spotless first sightlines.
 * - Occasional golden dust storms in canyon/twilight biomes.
 * - Drifting volcanic ash flakes in volcano (and occasional wind-blown ash bursts).
 * - Glacier & Christmas stay clear here so their signature snowfall shines.
 */
export function getWeatherState(timeSeconds: number, terrainId: TerrainId): WeatherState {
  const safeTime = Number.isFinite(timeSeconds) && timeSeconds >= 0 ? timeSeconds : 0;
  if (safeTime < 10) {
    return { kind: 'clear', intensity: 0, hazeColor: '#000000', hazeAlpha: 0 };
  }

  if (terrainId === 'christmas' || terrainId === 'glacier') {
    return { kind: 'clear', intensity: 0, hazeColor: '#000000', hazeAlpha: 0 };
  }

  if (terrainId === 'volcano') {
    // Periodic heavier ash waves while inside Ember Badlands
    const wave = 0.5 + 0.5 * Math.sin(safeTime * 0.24 - 1.0);
    const intensity = clamp01(0.32 + wave * 0.58);
    return {
      kind: 'ash',
      intensity,
      hazeColor: '#4A2C2E',
      hazeAlpha: intensity * 0.18,
    };
  }

  // Periodic occasional weather gusts (dust storm in canyon/twilight, light ash puff elsewhere)
  const period = 42;
  const localT = (safeTime - 10) % period;
  // Gust lasts ~11 seconds with smooth ease-in and ease-out
  if (localT < 11) {
    const fadeIn = smoothstep(0, 2.5, localT);
    const fadeOut = 1 - smoothstep(8.2, 11, localT);
    const intensity = clamp01(fadeIn * fadeOut * 0.9);
    if (intensity > 0.04) {
      if (terrainId === 'jungle') {
        return {
          kind: 'ash',
          intensity: intensity * 0.55,
          hazeColor: '#5B4E3F',
          hazeAlpha: intensity * 0.09,
        };
      }
      return {
        kind: 'dust',
        intensity,
        hazeColor: '#E8B274',
        hazeAlpha: intensity * 0.2,
      };
    }
  }

  return { kind: 'clear', intensity: 0, hazeColor: '#000000', hazeAlpha: 0 };
}
