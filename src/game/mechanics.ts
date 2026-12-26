import type { Rect } from './simulation';

export const GHOST_STORAGE_KEY = 'canyon_dash_ghost_v1';
export const GHOST_SAMPLE_INTERVAL = 0.15;
export const GHOST_MAX_SAMPLES = 400; // ~60s compact timeline

export interface GhostSample {
  /** Elapsed playTime in seconds. */
  t: number;
  /** Runner yOffset above groundY. */
  y: number;
  /** 1 if ducking, 0 otherwise (compact JSON). */
  d: 0 | 1;
}

export interface GhostRun {
  score: number;
  samples: GhostSample[];
}

export interface Shockwave {
  id: number;
  x: number;
  kind: 'low' | 'high';
  /** Vertical bottom offset from ground (0 = jump over, ~50 = duck under). */
  yOffset: number;
  width: number;
  height: number;
  speedBonus: number;
  hit: boolean;
  passed: boolean;
  phase: number;
}

export interface RouteSegment {
  id: number;
  x: number;
  width: number;
  ledgeY: number; // height of upper ledge above groundY (e.g. 128)
  tunnelHeight: number; // clearance height of lower dark tunnel (e.g. 96)
  hasEnteredLedge: boolean;
  hasEnteredTunnel: boolean;
}

export function clampRage(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function clampBoost(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function getShockwaveHitbox(wave: Shockwave, groundY: number): Rect {
  const bottomY = groundY - wave.yOffset;
  return {
    x: wave.x + 6,
    y: bottomY - wave.height + 6,
    w: Math.max(10, wave.width - 12),
    h: Math.max(10, wave.height - 10),
  };
}

/**
 * Checks whether an obstacle clearance counts as an exciting near-miss.
 * Triggered right after the player clears the obstacle closely vertically
 * (either jumping just above a ground hazard or ducking snugly under an overhead hazard).
 */
export function isCloseVerticalClearance(
  playerBox: Rect,
  obsBox: Rect,
  obsKind: string
): boolean {
  if (obsKind === 'pterodactyl' || obsKind === 'vine') {
    const gapBelowObs = playerBox.y - (obsBox.y + obsBox.h);
    return gapBelowObs >= -6 && gapBelowObs <= 28;
  }
  const gapAboveObs = obsBox.y - (playerBox.y + playerBox.h);
  return gapAboveObs >= -6 && gapAboveObs <= 52;
}

/**
 * Returns the active walkable floor height (`yOffset`) under the runner.
 * High ledges catch descending runners cleanly while letting them run right off either end.
 */
export function getActiveSupportFloor(
  playerX: number,
  prevYOffset: number,
  newYOffset: number,
  routes: RouteSegment[]
): number {
  for (const r of routes) {
    if (playerX >= r.x + 8 && playerX <= r.x + r.width - 8) {
      // Only snap onto ledge when crossing downward across ledge top (or already standing on it)
      if (prevYOffset >= r.ledgeY - 14 && newYOffset <= r.ledgeY) {
        return r.ledgeY;
      }
    }
  }
  return 0;
}

export function isInsideTunnel(
  playerX: number,
  yOffset: number,
  routes: RouteSegment[]
): boolean {
  for (const r of routes) {
    if (playerX >= r.x + 12 && playerX <= r.x + r.width - 12 && yOffset < r.ledgeY - 24) {
      return true;
    }
  }
  return false;
}

export function hasObstacleInRange(
  xStart: number,
  xEnd: number,
  items: { x: number; width: number }[]
): boolean {
  for (const item of items) {
    if (item.x + item.width >= xStart && item.x <= xEnd) {
      return true;
    }
  }
  return false;
}

export function hasPickupInRange(
  xStart: number,
  xEnd: number,
  pickups: { x: number; collected: boolean }[]
): boolean {
  for (const p of pickups) {
    if (!p.collected && p.x >= xStart && p.x <= xEnd) {
      return true;
    }
  }
  return false;
}

export function recordGhostSample(
  samples: GhostSample[],
  t: number,
  yOffset: number,
  isDucking: boolean
): void {
  if (samples.length >= GHOST_MAX_SAMPLES) return;
  const last = samples[samples.length - 1];
  if (last && t - last.t < GHOST_SAMPLE_INTERVAL) return;
  samples.push({
    t: Math.round(t * 100) / 100,
    y: Math.round(Math.max(0, yOffset)),
    d: isDucking ? 1 : 0,
  });
}

export function sampleGhostFrame(
  ghost: GhostRun | null,
  playTime: number
): { yOffset: number; isDucking: boolean; active: boolean } {
  if (!ghost || ghost.samples.length === 0) {
    return { yOffset: 0, isDucking: false, active: false };
  }
  const samples = ghost.samples;
  if (playTime < 0 || playTime > samples[samples.length - 1].t + 0.35) {
    return { yOffset: 0, isDucking: false, active: false };
  }
  if (playTime <= samples[0].t) {
    return { yOffset: samples[0].y, isDucking: samples[0].d === 1, active: true };
  }
  // Linear search is instant for <= 400 samples, or keep clean binary search
  let lo = 0;
  let hi = samples.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].t <= playTime) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const span = b.t - a.t;
  const frac = span > 0.001 ? Math.max(0, Math.min(1, (playTime - a.t) / span)) : 0;
  return {
    yOffset: a.y + (b.y - a.y) * frac,
    isDucking: frac < 0.5 ? a.d === 1 : b.d === 1,
    active: true,
  };
}

export function loadGhostRun(): GhostRun | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(GHOST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GhostRun>;
    if (
      typeof parsed?.score !== 'number' ||
      !Number.isFinite(parsed.score) ||
      !Array.isArray(parsed.samples)
    ) {
      return null;
    }
    const cleanSamples: GhostSample[] = [];
    for (const s of parsed.samples.slice(0, GHOST_MAX_SAMPLES)) {
      if (
        s &&
        typeof s.t === 'number' &&
        Number.isFinite(s.t) &&
        typeof s.y === 'number' &&
        Number.isFinite(s.y)
      ) {
        cleanSamples.push({
          t: Math.max(0, s.t),
          y: Math.max(0, Math.min(400, s.y)),
          d: s.d === 1 ? 1 : 0,
        });
      }
    }
    if (cleanSamples.length < 2) return null;
    return { score: Math.max(0, Math.floor(parsed.score)), samples: cleanSamples };
  } catch {
    return null;
  }
}

export function saveGhostRun(ghost: GhostRun): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (ghost.samples.length < 2) return;
    localStorage.setItem(GHOST_STORAGE_KEY, JSON.stringify(ghost));
  } catch {
    // Storage quota or privacy mode fallback — ignore silently
  }
}
