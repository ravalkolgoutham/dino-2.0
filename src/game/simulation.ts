import {
  createBiomeHazard,
  getBiomeTrait,
  getGeyserHitbox,
  getGeyserState,
  getIceSlideBonus,
  getSpringPadHitbox,
  isPlayerOnIcePatch,
  pickBiomeHazardKind,
} from './hazards';
import {
  clampBoost,
  clampRage,
  getActiveSupportFloor,
  getShockwaveHitbox,
  hasObstacleInRange,
  hasPickupInRange,
  isCloseVerticalClearance,
  isInsideTunnel,
} from './mechanics';
import { getTerrainBlend, type TerrainId } from './terrains';
import { getRideableById, RIDEABLE_ITEMS, TRAIL_EFFECTS, type RideableItem, type TrailEffect } from './catalog';
import { TIME_ATTACK_DURATION, type BoosterId, type GameMode } from './modes';
import { ZERO_UPGRADE_BONUSES, type UpgradeBonuses } from './upgrades';
import {
  GAME_CONFIG,
  type Collectible,
  type FloatingPop,
  type GameConfig,
  type GameState,
  type InputState,
  type Obstacle,
  type ObstacleKind,
  type Particle,
  type SceneryCarKind,
  type SceneryProp,
  type SoundEvent,
} from './types';

import { isMajorMilestoneScore } from './milestones';

const PARTICLE_POOL_SIZE = 160;
const POP_POOL_SIZE = 12;

export const POWERUP_INITIAL_DIST = 3400;
export const POWERUP_MIN_GAP = 4200;
export const POWERUP_GAP_JITTER = 2400;
export const POWERUP_ACTIVE_EXTRA_GAP = 1400;
export const FOSSIL_INITIAL_DIST = 2400;
export const FOSSIL_MIN_GAP = 2300;
export const FOSSIL_GAP_JITTER = 1300;
export const AMBER_INITIAL_DIST = 820;
export const AMBER_MIN_GAP = 1080;
export const AMBER_GAP_JITTER = 700;
export const ROUTE_INITIAL_DIST = 2600;
export const SHOCKWAVE_INITIAL_DIST = 3000;
export const HAZARD_INITIAL_DIST = 1900;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type RngFn = () => number;

function createEmptyParticles(): Particle[] {
  const list: Particle[] = [];
  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    list.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 6,
      life: 0,
      maxLife: 0.4,
      color: '#F4CE6A',
      gravity: 600,
      shape: 'circle',
      rot: 0,
      vrot: 0,
      scaleEnd: 0.4,
      drag: 0,
      outline: false,
    });
  }
  return list;
}

function createEmptyPops(): FloatingPop[] {
  const list: FloatingPop[] = [];
  for (let i = 0; i < POP_POOL_SIZE; i++) {
    list.push({
      active: false,
      x: 0,
      y: 0,
      vy: -80,
      text: '',
      color: '#FFF8EB',
      life: 0,
      maxLife: 0.75,
    });
  }
  return list;
}

function createInitialScenery(config: GameConfig): SceneryProp[] {
  const props: SceneryProp[] = [
    { id: 1, kind: 'fern', x: 120, scale: 1.0, colorIndex: 0, layer: 'mid' },
    { id: 2, kind: 'car', carKind: 'camper', x: 380, scale: 1.0, colorIndex: 0, layer: 'mid' },
    { id: 3, kind: 'bush', x: 640, scale: 1.1, colorIndex: 1, layer: 'mid' },
    { id: 4, kind: 'car', carKind: 'sedan', x: 930, scale: 0.95, colorIndex: 1, layer: 'mid' },
    { id: 5, kind: 'signpost', x: 1170, scale: 1.0, colorIndex: 0, layer: 'mid' },
    { id: 6, kind: 'car', carKind: 'beetle', x: 1460, scale: 0.96, colorIndex: 2, layer: 'mid' },
    { id: 7, kind: 'fern', x: 1620, scale: 0.92, colorIndex: 2, layer: 'mid' },
  ];
  // Guarantee props fill beyond viewport
  return props.filter((p) => p.x < config.worldWidth + 600);
}

export function createGameState(
  bestScore = 0,
  reducedMotion = false,
  config: GameConfig = GAME_CONFIG
): GameState {
  return {
    phase: 'title',
    elapsedTime: 0,
    playTime: 0,
    countdownTimer: 0,
    lastCountdownBeat: 0,
    distance: 0,
    score: 0,
    scoreFloat: 0,
    bonusScore: 0,
    bestScore,
    lastMilestone: 0,
    obstaclesDodged: 0,
    amberCollected: 0,
    fruitsCollected: 0,
    shieldsCollected: 0,
    magnetsCollected: 0,
    rocketsCollected: 0,
    heartsCollected: 0,
    slowMosCollected: 0,
    shieldSmashes: 0,
    jumpsCount: 0,
    ducksCount: 0,
    slamsCount: 0,
    slamCrushes: 0,
    magnetAmberCount: 0,
    scoreMultiplier: 1,
    multiplierTimer: 0,
    shieldTimer: 0,
    magnetTimer: 0,
    rocketTimer: 0,
    slowMoTimer: 0,
    rageMeter: 14,
    boostCharge: 0,
    nearMissCount: 0,
    nearMissBoostTimer: 0,
    fossilCount: 0,
    totalFossilsCollected: 0,
    ridesTriggered: 0,
    rideTimer: 0,
    vehicleTimer: 0,
    vehicleCooldown: 0,
    vehicleWipeoutsLeft: 0,
    vehicleId: RIDEABLE_ITEMS[0].id,
    inTunnel: false,
    onIce: false,
    iceSlideTimer: 0,
    lives: config.maxLives,
    speed: config.baseSpeed,
    scrollX: 0,
    nextObstacleDist: 820,
    nextAmberDist: AMBER_INITIAL_DIST,
    nextPowerupDist: POWERUP_INITIAL_DIST,
    nextFossilDist: FOSSIL_INITIAL_DIST,
    nextShockwaveDist: SHOCKWAVE_INITIAL_DIST,
    nextRouteDist: ROUTE_INITIAL_DIST,
    nextHazardDist: HAZARD_INITIAL_DIST,
    nextSceneryDist: 280,
    nextEntityId: 100,
    hitstopTimer: 0,
    shakeTrauma: 0,
    gameoverBeatTimer: 0,
    pendingGameOver: false,
    isNewBest: false,
    cleanStreak: 0,
    player: {
      x: config.playerX,
      yOffset: 0,
      vy: 0,
      isGrounded: true,
      isDucking: false,
      isSlamming: false,
      jumpBufferTimer: 0,
      coyoteTimer: config.coyoteDuration,
      invulnTimer: 0,
      stumbleTimer: 0,
      squashX: 1,
      squashY: 1,
      runCycle: 0,
      flashTimer: 0,
    },
    dino: {
      closeness: 0.14,
      targetCloseness: 0.14,
      strideCycle: 0,
      jawOpen: 0.12,
      roarTimer: 0,
      stumbleTimer: 0,
      biteTimer: 0,
    },
    obstacles: [],
    pickups: [],
    shockwaves: [],
    routes: [],
    hazards: [],
    scenery: createInitialScenery(config),
    particles: createEmptyParticles(),
    particleCursor: 0,
    pops: createEmptyPops(),
    popCursor: 0,
    pendingSounds: [],
    reducedMotion,
    reducedShake: false,
    mode: 'classic',
    forcedTerrain: null,
    timeRemaining: TIME_ATTACK_DURATION,
    timeUp: false,
  };
}

export function startNewRun(
  state: GameState,
  config: GameConfig = GAME_CONFIG,
  options?: {
    mode?: GameMode;
    forcedTerrain?: TerrainId | null;
    boosters?: readonly BoosterId[];
    upgradeBonuses?: UpgradeBonuses;
  }
): void {
  const bestScore = state.bestScore;
  const reducedMotion = state.reducedMotion;
  const reducedShake = state.reducedShake;
  const fresh = createGameState(bestScore, reducedMotion, config);
  Object.assign(state, fresh);
  state.reducedShake = reducedShake;
  state.phase = 'playing';
  state.countdownTimer = config.countdownDuration;
  state.lastCountdownBeat = 3;
  state.nextObstacleDist = 820;
  state.nextAmberDist = AMBER_INITIAL_DIST;
  state.nextPowerupDist = POWERUP_INITIAL_DIST;
  state.nextFossilDist = FOSSIL_INITIAL_DIST;
  state.nextShockwaveDist = SHOCKWAVE_INITIAL_DIST;
  state.nextRouteDist = ROUTE_INITIAL_DIST;
  state.nextHazardDist = HAZARD_INITIAL_DIST;
  state.dino.closeness = 0.22;
  state.dino.targetCloseness = 0.18;
  state.dino.roarTimer = 0.5;
  state.mode = options?.mode ?? 'classic';
  state.forcedTerrain = state.mode === 'practice' ? (options?.forcedTerrain ?? 'canyon') : null;
  state.timeRemaining = TIME_ATTACK_DURATION;
  state.timeUp = false;
  if (options?.boosters && options.boosters.length > 0 && state.mode !== 'daily') {
    applyRunBoosters(state, options.boosters, config, options.upgradeBonuses ?? ZERO_UPGRADE_BONUSES);
  }
  state.pendingSounds.push({ type: 'countdown', pitchScale: 0.95 });
}

export function applyRunBoosters(
  state: GameState,
  boosters: readonly BoosterId[],
  config: GameConfig = GAME_CONFIG,
  upgradeBonuses: UpgradeBonuses = ZERO_UPGRADE_BONUSES
): void {
  const set = new Set(boosters);
  if (set.has('shieldStart')) {
    state.shieldTimer = Math.max(
      state.shieldTimer,
      config.shieldDuration + upgradeBonuses.shieldDurationBonus
    );
  }
  if (set.has('starSurge')) {
    state.multiplierTimer = Math.max(state.multiplierTimer, config.multiplierDuration);
    state.scoreMultiplier = 2;
    state.magnetTimer = Math.max(
      state.magnetTimer,
      config.magnetDuration + upgradeBonuses.magnetDurationBonus
    );
  }
  if (set.has('headStart')) {
    state.rocketTimer = Math.max(
      state.rocketTimer,
      config.rocketDuration + upgradeBonuses.rocketDurationBonus
    );
    state.dino.targetCloseness = 0.05;
  }
}

export function spawnParticle(
  state: GameState,
  x: number,
  y: number,
  vx: number,
  vy: number,
  size: number,
  maxLife: number,
  color: string,
  gravity = 600,
  shape: Particle['shape'] = 'circle',
  opts?: {
    rot?: number;
    vrot?: number;
    scaleEnd?: number;
    drag?: number;
    outline?: boolean;
  }
): void {
  if (state.reducedMotion && state.particles.filter((p) => p.active).length > 16) return;
  const p = state.particles[state.particleCursor];
  state.particleCursor = (state.particleCursor + 1) % state.particles.length;
  p.active = true;
  p.x = x;
  p.y = y;
  p.vx = vx;
  p.vy = vy;
  p.size = size;
  p.life = maxLife;
  p.maxLife = maxLife;
  p.color = color;
  p.gravity = gravity;
  p.shape = shape;
  p.rot = opts?.rot ?? 0;
  p.vrot = opts?.vrot ?? 0;
  p.scaleEnd = opts?.scaleEnd ?? (shape === 'ring' ? 3.2 : shape === 'dust' ? 1.6 : 0.35);
  p.drag = opts?.drag ?? 0;
  p.outline = opts?.outline ?? false;
}

export function emitPickupBurst(
  state: GameState,
  x: number,
  y: number,
  kind: Collectible['kind'] | 'rideStart',
  rng: RngFn
): void {
  const paletteByKind: Record<
    Collectible['kind'] | 'rideStart',
    { ring: string; colors: string[]; count: number; speedMin: number; speedMax: number; lift: number; gravity: number; doubleRing?: boolean }
  > = {
    amber: {
      ring: '#FFD166',
      colors: ['#FFE680', '#FFD166', '#FF9F1C', '#FFF8EB'],
      count: 14,
      speedMin: 95,
      speedMax: 210,
      lift: 50,
      gravity: 260,
    },
    fruit: {
      ring: '#FF5E8E',
      colors: ['#FF5E8E', '#FFD166', '#68D391', '#FFF8EB', '#FF9E44'],
      count: 22,
      speedMin: 120,
      speedMax: 265,
      lift: 95,
      gravity: 215,
      doubleRing: true,
    },
    shield: {
      ring: '#56D6E8',
      colors: ['#56D6E8', '#A5F3FC', '#E0FBFF', '#22B8CF'],
      count: 20,
      speedMin: 115,
      speedMax: 240,
      lift: 55,
      gravity: 165,
      doubleRing: true,
    },
    magnet: {
      ring: '#48BB78',
      colors: ['#48BB78', '#68D391', '#FFD166', '#FFF8EB'],
      count: 18,
      speedMin: 110,
      speedMax: 235,
      lift: 50,
      gravity: 155,
    },
    rocket: {
      ring: '#FF7B29',
      colors: ['#FF5A1F', '#FF8C42', '#FFD166', '#FFF5C2'],
      count: 24,
      speedMin: 145,
      speedMax: 300,
      lift: 65,
      gravity: 170,
      doubleRing: true,
    },
    heart: {
      ring: '#E85D75',
      colors: ['#E85D3F', '#FF6B9D', '#FFD6C9', '#FFD166'],
      count: 18,
      speedMin: 105,
      speedMax: 220,
      lift: 85,
      gravity: 140,
    },
    clock: {
      ring: '#669DF6',
      colors: ['#4285F4', '#669DF6', '#A5D8FF', '#FFF8EB'],
      count: 18,
      speedMin: 100,
      speedMax: 215,
      lift: 45,
      gravity: 110,
    },
    fossil: {
      ring: '#F4C95D',
      colors: ['#FFE7B3', '#F4C95D', '#E59F2B', '#FFF8EB'],
      count: 18,
      speedMin: 115,
      speedMax: 235,
      lift: 60,
      gravity: 210,
    },
    rideStart: {
      ring: '#FFD166',
      colors: ['#FFD166', '#FF7B29', '#2A9D8F', '#FFF8EB', '#FF5E8E'],
      count: 30,
      speedMin: 150,
      speedMax: 340,
      lift: 95,
      gravity: 190,
      doubleRing: true,
    },
  };

  const spec = paletteByKind[kind];

  // Crisp expanding shockwave halo ring
  spawnParticle(state, x, y, 0, 0, kind === 'rideStart' ? 30 : 20, 0.42, spec.ring, 0, 'ring', {
    scaleEnd: kind === 'rideStart' ? 4.4 : 3.2,
    outline: true,
  });
  if (spec.doubleRing) {
    spawnParticle(state, x, y, 0, 0, kind === 'rideStart' ? 18 : 12, 0.56, '#FFF8EB', 0, 'ring', {
      scaleEnd: kind === 'rideStart' ? 5.2 : 3.9,
      outline: false,
    });
  }

  // Soft white-gold flash core pop
  spawnParticle(state, x, y, 0, 0, kind === 'amber' ? 12 : 16, 0.16, '#FFFDF5', 0, 'circle', {
    scaleEnd: 0.15,
  });

  // Radial stars, directional sparks, and spinning diamonds
  for (let k = 0; k < spec.count; k++) {
    const baseAngle = (k / spec.count) * Math.PI * 2;
    const angle = baseAngle + (rng() - 0.5) * 0.28;
    const speed = spec.speedMin + rng() * (spec.speedMax - spec.speedMin);
    const color = spec.colors[k % spec.colors.length];
    const shapeRoll = k % 3;
    const shape: Particle['shape'] =
      shapeRoll === 0 ? 'star' : shapeRoll === 1 ? 'spark' : 'diamond';
    const life = (shape === 'spark' ? 0.34 : 0.48) + rng() * 0.22;
    const size = shape === 'star' ? 9 + rng() * 5 : shape === 'spark' ? 10 + rng() * 6 : 6.5 + rng() * 4;

    spawnParticle(
      state,
      x + Math.cos(angle) * 6,
      y + Math.sin(angle) * 6,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed - spec.lift,
      size,
      life,
      color,
      spec.gravity,
      shape,
      {
        rot: shape === 'spark' ? angle : rng() * Math.PI * 2,
        vrot: shape === 'spark' ? 0 : (rng() < 0.5 ? -1 : 1) * (4.5 + rng() * 5.5),
        scaleEnd: shape === 'spark' ? 0.25 : 0.18,
        drag: 0.16,
        outline: shape === 'star',
      }
    );
  }
}

export function emitMilestoneBurst(
  state: GameState,
  x: number,
  y: number,
  major: boolean,
  rng: RngFn
): void {
  const colors = major
    ? ['#FFD166', '#FF5E8E', '#56D6E8', '#68D391', '#FFF8EB', '#FF7B29']
    : ['#FFD166', '#FFF5C2', '#FF9F1C'];
  const count = major ? 28 : 12;

  spawnParticle(state, x, y, 0, 0, major ? 28 : 18, major ? 0.55 : 0.38, '#FFD166', 0, 'ring', {
    scaleEnd: major ? 4.8 : 3.0,
    outline: major,
  });
  if (major) {
    spawnParticle(state, x, y, 0, 0, 18, 0.7, '#FFF8EB', 0, 'ring', {
      scaleEnd: 5.5,
    });
  }

  for (let k = 0; k < count; k++) {
    const angle = (k / count) * Math.PI * 2 + (rng() - 0.5) * 0.22;
    const speed = (major ? 140 : 85) + rng() * (major ? 220 : 110);
    const shape: Particle['shape'] = k % 3 === 0 ? 'star' : k % 3 === 1 ? 'spark' : 'diamond';
    spawnParticle(
      state,
      x,
      y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed - (major ? 110 : 50),
      (major ? 10 : 7) + rng() * 5,
      (major ? 0.62 : 0.42) + rng() * 0.22,
      colors[k % colors.length],
      major ? 220 : 180,
      shape,
      {
        rot: shape === 'spark' ? angle : rng() * Math.PI,
        vrot: shape === 'spark' ? 0 : (rng() < 0.5 ? -1 : 1) * 6,
        scaleEnd: 0.15,
        drag: 0.18,
        outline: shape === 'star' && major,
      }
    );
  }
}

export function spawnPop(
  state: GameState,
  x: number,
  y: number,
  text: string,
  color = '#FFF8EB'
): void {
  const pop = state.pops[state.popCursor];
  state.popCursor = (state.popCursor + 1) % state.pops.length;
  pop.active = true;
  pop.x = x;
  pop.y = y;
  pop.vy = -78;
  pop.text = text;
  pop.color = color;
  pop.life = 0.8;
  pop.maxLife = 0.8;
}

export function getMinimumReactionGap(speed: number, prevWidth: number, difficultyRatio: number): number {
  // Generous ~1.22s reaction time early, smoothly tightening to ~0.62s at max speed
  const reactionSeconds = 1.22 - difficultyRatio * 0.6;
  return Math.round(prevWidth + speed * reactionSeconds);
}

export function getPlayerHitbox(state: GameState, config: GameConfig = GAME_CONFIG): Rect {
  const ducking = state.player.isDucking && state.player.isGrounded;
  const rawW = ducking ? config.playerDuckW : config.playerStandW;
  const rawH = ducking ? config.playerDuckH : config.playerStandH;
  // Slightly forgiving inner hitbox so near-misses feel awesome and fair
  const padX = ducking ? 9 : 10;
  const padTop = ducking ? 8 : 10;
  const bottomY = config.groundY - state.player.yOffset;
  return {
    x: state.player.x - rawW / 2 + padX,
    y: bottomY - rawH + padTop,
    w: rawW - padX * 2,
    h: rawH - padTop - 4,
  };
}

export function getObstacleHitbox(obs: Obstacle, config: GameConfig = GAME_CONFIG): Rect {
  const bottomY = config.groundY - obs.yOffset;
  let padX = 7;
  let padTop = 7;
  let padBottom = 2;

  if (obs.kind === 'pterodactyl') {
    padX = 11;
    padTop = 8;
    padBottom = 4;
  } else if (obs.kind === 'vine') {
    padX = 8;
    padTop = 0;
    padBottom = 4;
  } else if (obs.kind === 'cactus') {
    padX = 8;
    padTop = 8;
  }

  return {
    x: obs.x + padX,
    y: bottomY - obs.height + padTop,
    w: Math.max(8, obs.width - padX * 2),
    h: Math.max(8, obs.height - padTop - padBottom),
  };
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function pickObstacleKind(playTime: number, score: number, rng: RngFn): ObstacleKind {
  // Extended gentle warm-up: clear ground hazards first so new players settle in smoothly
  if (playTime < 8 && score < 240) {
    const r = rng();
    if (r < 0.44) return 'rock';
    if (r < 0.8) return 'cactus';
    return 'log';
  }
  const r = rng();
  if (r < 0.22) return 'cactus';
  if (r < 0.4) return 'rock';
  if (r < 0.56) return 'fossil';
  if (r < 0.7) return 'log';
  if (r < 0.86) return 'pterodactyl';
  return 'vine';
}

export function createObstacle(
  id: number,
  kind: ObstacleKind,
  x: number,
  rng: RngFn
): Obstacle {
  const variant = Math.floor(rng() * 3);
  switch (kind) {
    case 'cactus': {
      const count = variant === 0 ? 1 : variant === 1 ? 2 : 3;
      const width = count === 1 ? 38 : count === 2 ? 64 : 84;
      const height = variant === 0 ? 64 : variant === 1 ? 58 : 66;
      return { id, kind, x, yOffset: 0, width, height, variant, passed: false, hit: false, animOffset: rng() * 6 };
    }
    case 'rock': {
      const width = variant === 0 ? 48 : variant === 1 ? 64 : 56;
      const height = variant === 0 ? 42 : variant === 1 ? 50 : 46;
      return { id, kind, x, yOffset: 0, width, height, variant, passed: false, hit: false, animOffset: rng() * 6 };
    }
    case 'fossil': {
      const width = variant === 0 ? 74 : 88;
      const height = variant === 0 ? 54 : 60;
      return { id, kind, x, yOffset: 0, width, height, variant, passed: false, hit: false, animOffset: rng() * 6 };
    }
    case 'log': {
      const width = variant === 0 ? 72 : 90;
      const height = variant === 0 ? 42 : 48;
      return { id, kind, x, yOffset: 0, width, height, variant, passed: false, hit: false, animOffset: rng() * 6 };
    }
    case 'pterodactyl': {
      // Positioned cleanly above ducking runner (duck hitbox top = 36) and overlapping standing runner (stand hitbox top = 72)
      const yOffset = variant === 0 ? 48 : variant === 1 ? 54 : 50;
      return { id, kind, x, yOffset, width: 78, height: 42, variant, passed: false, hit: false, animOffset: rng() * 6 };
    }
    case 'vine': {
      // Hangs down from canopy top to yOffset ~48-54 so player must duck under it
      const yOffset = variant === 0 ? 48 : 54;
      const height = 260;
      const width = variant === 0 ? 66 : 78;
      return { id, kind, x, yOffset, width, height, variant, passed: false, hit: false, animOffset: rng() * 6 };
    }
  }
}

function updateParticlesAndPops(state: GameState, dt: number): void {
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    if (p.drag && p.drag > 0) {
      const damping = Math.pow(p.drag, dt);
      p.vx *= damping;
      p.vy *= damping;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.vrot) {
      p.rot = (p.rot ?? 0) + p.vrot * dt;
    }
  }

  for (let i = 0; i < state.pops.length; i++) {
    const pop = state.pops[i];
    if (!pop.active) continue;
    pop.life -= dt;
    if (pop.life <= 0) {
      pop.active = false;
      continue;
    }
    pop.y += pop.vy * dt;
    pop.vy *= Math.pow(0.25, dt);
  }
}

function updateScenery(state: GameState, dx: number, config: GameConfig, rng: RngFn): void {
  // Scroll mid-ground scenery slightly slower than foreground lane for depth
  const midDx = dx * 0.78;
  for (let i = state.scenery.length - 1; i >= 0; i--) {
    const prop = state.scenery[i];
    prop.x -= midDx;
    if (prop.x < -280) {
      state.scenery.splice(i, 1);
    }
  }

  state.nextSceneryDist -= midDx;
  if (state.nextSceneryDist <= 0) {
    const roll = rng();
    const id = state.nextEntityId++;
    if (roll < 0.28) {
      const carRoll = rng();
      const carKind: SceneryCarKind =
        carRoll < 0.34 ? 'sedan' : carRoll < 0.68 ? 'camper' : 'beetle';
      state.scenery.push({
        id,
        kind: 'car',
        carKind,
        x: config.worldWidth + 160,
        scale: 0.9 + rng() * 0.16,
        colorIndex: Math.floor(rng() * 3),
        layer: 'mid',
      });
      state.nextSceneryDist = 320 + rng() * 260;
    } else if (roll < 0.62) {
      state.scenery.push({
        id,
        kind: 'fern',
        x: config.worldWidth + 120,
        scale: 0.8 + rng() * 0.45,
        colorIndex: Math.floor(rng() * 3),
        layer: 'mid',
      });
      state.nextSceneryDist = 170 + rng() * 200;
    } else if (roll < 0.88) {
      state.scenery.push({
        id,
        kind: 'bush',
        x: config.worldWidth + 120,
        scale: 0.85 + rng() * 0.4,
        colorIndex: Math.floor(rng() * 3),
        layer: 'mid',
      });
      state.nextSceneryDist = 180 + rng() * 220;
    } else {
      state.scenery.push({
        id,
        kind: 'signpost',
        x: config.worldWidth + 120,
        scale: 0.95,
        colorIndex: Math.floor(rng() * 2),
        layer: 'mid',
      });
      state.nextSceneryDist = 300 + rng() * 240;
    }
  }
}

export function stepGame(
  state: GameState,
  rawDt: number,
  input: InputState,
  rng: RngFn = Math.random,
  config: GameConfig = GAME_CONFIG,
  equippedVehicle: RideableItem = RIDEABLE_ITEMS[0],
  upgradeBonuses: UpgradeBonuses = ZERO_UPGRADE_BONUSES,
  equippedTrail: TrailEffect = TRAIL_EFFECTS[0]
): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  state.elapsedTime += dt;

  // Decay screen shake & hit flash in real dt
  if (state.shakeTrauma > 0) {
    state.shakeTrauma = Math.max(0, state.shakeTrauma - dt * 2.4);
  }
  if (state.player.flashTimer > 0) {
    state.player.flashTimer = Math.max(0, state.player.flashTimer - dt);
  }
  if (state.dino.roarTimer > 0) {
    state.dino.roarTimer = Math.max(0, state.dino.roarTimer - dt);
  }
  if (state.dino.stumbleTimer > 0) {
    state.dino.stumbleTimer = Math.max(0, state.dino.stumbleTimer - dt);
  }
  if (state.dino.biteTimer > 0) {
    state.dino.biteTimer = Math.max(0, state.dino.biteTimer - dt);
  }

  // Smoothly return squash/stretch to neutral
  const damp = 1 - Math.exp(-12 * dt);
  state.player.squashX += (1 - state.player.squashX) * damp;
  state.player.squashY += (1 - state.player.squashY) * damp;

  // Smooth dino chase distance interpolation
  const dinoDamp = 1 - Math.exp(-3.4 * dt);
  state.dino.closeness += (state.dino.targetCloseness - state.dino.closeness) * dinoDamp;

  // Live animated world pan on Title screen
  if (state.phase === 'title') {
    const cruiseSpeed = 165;
    const dx = cruiseSpeed * dt;
    state.scrollX += dx;
    state.player.runCycle += dx * 0.036;
    state.dino.strideCycle += dx * 0.028;
    state.dino.jawOpen = 0.08 + Math.sin(state.elapsedTime * 2.6) * 0.06;
    updateScenery(state, dx, config, rng);
    updateParticlesAndPops(state, dt);
    return;
  }

  if (state.phase === 'paused') {
    return;
  }

  // On Game Over, keep particles and dino chomp animation settling
  if (state.phase === 'gameover') {
    state.dino.jawOpen = 0.1 + Math.abs(Math.sin(state.elapsedTime * 5)) * 0.25;
    updateParticlesAndPops(state, dt);
    return;
  }

  // Brief defeat beat before showing Game Over modal
  if (state.pendingGameOver) {
    state.gameoverBeatTimer -= dt;
    updateParticlesAndPops(state, dt);
    state.dino.jawOpen = Math.min(1, state.dino.jawOpen + dt * 5);
    if (state.gameoverBeatTimer <= 0) {
      state.pendingGameOver = false;
      state.phase = 'gameover';
      if (state.score > state.bestScore) {
        state.bestScore = state.score;
        state.isNewBest = true;
      }
      state.pendingSounds.push({ type: 'gameover' });
    }
    return;
  }

  // Hitstop freezes simulation physics briefly on impact while keeping shake/particles snappy
  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    updateParticlesAndPops(state, dt * 0.35);
    return;
  }

  // Countdown phase: live runner ready jog, safe ground, snappy 3-2-1-GO!
  if (state.countdownTimer > 0) {
    state.countdownTimer = Math.max(0, state.countdownTimer - dt);
    const beat = Math.ceil(state.countdownTimer / 0.58);
    if (beat < state.lastCountdownBeat && beat >= 1) {
      state.lastCountdownBeat = beat;
      state.pendingSounds.push({ type: 'countdown', pitchScale: 0.95 + (3 - beat) * 0.08 });
    }
    const readyDx = 240 * dt;
    state.scrollX += readyDx;
    state.player.runCycle += readyDx * 0.04;
    state.dino.strideCycle += readyDx * 0.032;
    state.dino.jawOpen = state.dino.roarTimer > 0 ? 0.65 : 0.14 + Math.sin(state.elapsedTime * 6) * 0.08;
    updateScenery(state, readyDx, config, rng);
    updateParticlesAndPops(state, dt);
    if (state.countdownTimer === 0) {
      state.lastCountdownBeat = 0;
      state.pendingSounds.push({ type: 'go' });
      spawnPop(state, state.player.x, config.groundY - 125, 'GO!', '#F2C14E');
      // Burst of start dust
      for (let i = 0; i < 7; i++) {
        spawnParticle(
          state,
          state.player.x - 18,
          config.groundY - 4,
          -90 - rng() * 140,
          -30 - rng() * 90,
          6 + rng() * 5,
          0.35 + rng() * 0.2,
          '#F3DEC0',
          220,
          'dust'
        );
      }
    }
    return;
  }

  // Power-up timers
  if (state.multiplierTimer > 0) {
    state.multiplierTimer = Math.max(0, state.multiplierTimer - dt);
    state.scoreMultiplier = state.multiplierTimer > 0 ? 2 : 1;
  } else {
    state.scoreMultiplier = 1;
  }
  if (state.shieldTimer > 0) {
    state.shieldTimer = Math.max(0, state.shieldTimer - dt);
  }
  if (state.magnetTimer > 0) {
    state.magnetTimer = Math.max(0, state.magnetTimer - dt);
  }
  if (state.rocketTimer > 0) {
    state.rocketTimer = Math.max(0, state.rocketTimer - dt);
  }
  if (state.slowMoTimer > 0) {
    state.slowMoTimer = Math.max(0, state.slowMoTimer - dt);
  }
  if (state.nearMissBoostTimer > 0) {
    state.nearMissBoostTimer = Math.max(0, state.nearMissBoostTimer - dt);
  }
  if (state.rideTimer > 0) {
    state.rideTimer = Math.max(0, state.rideTimer - dt);
    if (state.rideTimer === 0) {
      // Smooth safe drop-off when T-Rex ride ends!
      state.player.invulnTimer = Math.max(state.player.invulnTimer, 1.4);
      state.dino.closeness = 0.28;
      state.dino.targetCloseness = 0.16;
      state.dino.stumbleTimer = 0.45;
      spawnPop(state, state.player.x, config.groundY - state.player.yOffset - 108, 'SAFE LAND!', '#56D6E8');
    }
  }

  if (state.iceSlideTimer > 0) {
    state.iceSlideTimer = Math.max(0, state.iceSlideTimer - dt);
  }
  if (state.vehicleTimer > 0) {
    state.vehicleTimer = Math.max(0, state.vehicleTimer - dt);
    if (state.vehicleTimer === 0) {
      state.vehicleWipeoutsLeft = 0;
    }
  }
  if (state.vehicleCooldown > 0) {
    state.vehicleCooldown = Math.max(0, state.vehicleCooldown - dt);
  }

  // Up + Down simultaneous activation (or touch Ride button) launches your equipped goofy rideable!
  let consumedByVehicle = false;
  if (
    shouldTriggerVehicle(input) &&
    state.vehicleTimer <= 0 &&
    state.vehicleCooldown <= 0 &&
    state.rideTimer <= 0
  ) {
    consumedByVehicle = true;
    const perk = equippedVehicle.perk;
    state.vehicleId = equippedVehicle.id;
    state.vehicleTimer = perk.duration + upgradeBonuses.rideDurationBonus;
    state.vehicleCooldown = Math.max(3.5, perk.cooldown - upgradeBonuses.rideCooldownReduction);
    state.vehicleWipeoutsLeft = perk.wipeoutCharges;
    state.player.squashX = 1.18;
    state.player.squashY = 0.84;
    state.dino.targetCloseness = Math.max(0.06, state.dino.targetCloseness - 0.14);
    state.pendingSounds.push({ type: 'rideVehicle' });
    spawnPop(
      state,
      state.player.x,
      config.groundY - state.player.yOffset - 128,
      perk.popText,
      '#FFD166'
    );
    emitPickupBurst(
      state,
      state.player.x,
      config.groundY - state.player.yOffset - 28,
      'rideStart',
      rng
    );
  }

  const activeVehicle = state.vehicleTimer > 0 ? getRideableById(state.vehicleId) : null;
  const activePerk = activeVehicle?.perk ?? null;
  const activeTerrain = state.forcedTerrain ?? getTerrainBlend(state.score).currentId;
  const iceBonus = getIceSlideBonus(state.onIce || state.iceSlideTimer > 0);
  const vehicleSpeedFactor =
    activePerk && state.rocketTimer <= 0 && state.rideTimer <= 0 ? activePerk.speedMult : 1;
  const vehicleJumpFactor = activePerk ? activePerk.jumpMult : 1;

  // Time Attack 60s sprint countdown
  if (state.mode === 'timeattack') {
    state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    if (state.timeRemaining <= 0) {
      state.timeUp = true;
      state.pendingGameOver = true;
      state.gameoverBeatTimer = 0.48;
      state.pendingSounds.push({ type: 'milestone' });
      spawnPop(state, state.player.x, config.groundY - state.player.yOffset - 128, 'TIME UP!', '#FFD166');
      emitMilestoneBurst(state, state.player.x, config.groundY - state.player.yOffset - 50, true, rng);
      return;
    }
  }

  // Active gameplay step speed modulated by stumble, rocket, near-miss surge, T-Rex ride, rideable, ice slide, and slow-mo
  state.playTime += dt;
  const targetSpeed = Math.min(
    config.maxSpeed,
    config.baseSpeed + state.playTime * config.speedRampPerSec
  );
  const stumbleFactor = state.player.stumbleTimer > 0 ? 0.72 : 1;
  const rocketFactor = state.rocketTimer > 0 ? 1.52 : 1;
  const surgeFactor = state.nearMissBoostTimer > 0 && state.rocketTimer <= 0 ? 1.24 : 1;
  const rideFactor = state.rideTimer > 0 && state.rocketTimer <= 0 ? 1.38 : 1;
  const slowMoFactor =
    state.slowMoTimer > 0 && state.rocketTimer <= 0 && state.rideTimer <= 0 ? 0.62 : 1;
  state.speed =
    targetSpeed *
    stumbleFactor *
    rocketFactor *
    surgeFactor *
    rideFactor *
    vehicleSpeedFactor *
    slowMoFactor *
    iceBonus.speedMult;
  const difficultyRatio = Math.min(1, (targetSpeed - config.baseSpeed) / (config.maxSpeed - config.baseSpeed));

  const dx = state.speed * dt;
  state.scrollX += dx;
  state.distance += dx;

  // Keep Rex rage meter softly synced to closeness when calm
  if (state.rideTimer > 0) {
    state.rageMeter = 0;
  } else {
    state.rageMeter = clampRage(state.rageMeter - dt * 2.2);
  }

  // Rocket dash flame trail!
  if (state.rocketTimer > 0 && rng() < dt * 42) {
    spawnParticle(
      state,
      state.player.x - 24,
      config.groundY - state.player.yOffset - (state.player.isDucking ? 20 : 38) + (rng() - 0.5) * 14,
      -260 - rng() * 140,
      (rng() - 0.5) * 50,
      7 + rng() * 5,
      0.24 + rng() * 0.14,
      rng() < 0.5 ? '#FF7B29' : '#FFE17D',
      0,
      'circle'
    );
  }

  // Score rises smoothly with distance traveled * active multiplier + bonus points
  state.scoreFloat += dx * 0.045 * state.scoreMultiplier;
  state.score = Math.floor(state.scoreFloat) + state.bonusScore;

  // Milestone chime + celebratory burst every 100 points
  const milestone = Math.floor(state.score / 100) * 100;
  if (milestone > 0 && milestone > state.lastMilestone) {
    state.lastMilestone = milestone;
    const isMajor = isMajorMilestoneScore(milestone);
    state.pendingSounds.push({ type: 'milestone' });
    spawnPop(
      state,
      state.player.x + 12,
      config.groundY - 122,
      isMajor ? `★ ${milestone}! ★` : `${milestone}!`,
      isMajor ? '#FFE17D' : '#F2C14E'
    );
    emitMilestoneBurst(
      state,
      state.player.x + 10,
      config.groundY - state.player.yOffset - 46,
      isMajor,
      rng
    );
  }

  // Timers
  if (state.player.invulnTimer > 0) {
    state.player.invulnTimer = Math.max(0, state.player.invulnTimer - dt);
  }
  if (state.player.stumbleTimer > 0) {
    state.player.stumbleTimer = Math.max(0, state.player.stumbleTimer - dt);
  }

  // Sparkle trail while zooming on your goofy rideable!
  if (state.vehicleTimer > 0 && rng() < dt * 26) {
    const colors = ['#FFD166', '#56E0F5', '#FF6B9D', '#FFF8EB'];
    spawnParticle(
      state,
      state.player.x - 28,
      config.groundY - state.player.yOffset - 8 + (rng() - 0.5) * 14,
      -170 - rng() * 140,
      -18 - rng() * 60,
      5 + rng() * 3.5,
      0.24 + rng() * 0.14,
      colors[Math.floor(rng() * colors.length)],
      160,
      rng() < 0.45 ? 'star' : 'spark',
      { rot: rng() * Math.PI, vrot: 7, scaleEnd: 0.2 }
    );
  }

  // Jump input buffering & coyote time (skip accidental jump on exact frame rideable launches!)
  if (!consumedByVehicle && input.jumpJustPressed) {
    state.player.jumpBufferTimer = config.jumpBufferDuration;
  } else if (state.player.jumpBufferTimer > 0) {
    state.player.jumpBufferTimer = Math.max(0, state.player.jumpBufferTimer - dt);
  }

  if (state.player.isGrounded) {
    state.player.coyoteTimer = config.coyoteDuration;
  } else if (state.player.coyoteTimer > 0) {
    state.player.coyoteTimer = Math.max(0, state.player.coyoteTimer - dt);
  }

  // Execute buffered jump if legal (prevents infinite mid-air jumps; ice slides & rideables boost jump!)
  if (!consumedByVehicle && state.player.jumpBufferTimer > 0 && state.player.coyoteTimer > 0) {
    const wasDucking = state.player.isDucking;
    state.player.vy = config.jumpVelocity * iceBonus.jumpMult * vehicleJumpFactor;
    state.player.isGrounded = false;
    state.player.isDucking = false;
    state.player.jumpBufferTimer = 0;
    state.player.coyoteTimer = 0;
    state.player.squashX = wasDucking ? 0.82 : 0.85;
    state.player.squashY = wasDucking ? 1.2 : 1.17;
    state.jumpsCount += 1;
    state.pendingSounds.push({ type: 'jump', pitchScale: 0.96 + rng() * 0.1 });
    const useCustomTrail = equippedTrail.id !== 'classic';
    const burstCount = useCustomTrail ? equippedTrail.jumpBurstCount : 6;
    for (let i = 0; i < burstCount; i++) {
      const trailColor = useCustomTrail
        ? equippedTrail.colors[i % equippedTrail.colors.length]
        : '#EFE0C8';
      spawnParticle(
        state,
        state.player.x + (rng() - 0.5) * 24,
        config.groundY - state.player.yOffset - 3,
        -60 - rng() * 120 + (rng() - 0.5) * 90,
        -35 - rng() * (useCustomTrail ? 120 : 75),
        (useCustomTrail ? 6 : 5) + rng() * 4,
        (useCustomTrail ? 0.36 : 0.28) + rng() * 0.18,
        trailColor,
        useCustomTrail ? 220 : 260,
        useCustomTrail ? equippedTrail.shape : 'dust',
        useCustomTrail ? { rot: rng() * Math.PI, vrot: 7, scaleEnd: 0.2 } : undefined
      );
    }
  }

  // Variable jump height cut when jump key is released early while ascending
  if (!input.jumpHeld && state.player.vy > 220) {
    state.player.vy *= Math.pow(0.015, dt);
  }

  // Ducking, fast-fall, and Mid-Air Slam attack!
  const wantsDuck = input.duckHeld;
  if (state.player.isGrounded) {
    state.player.isSlamming = false;
    if (wantsDuck && !state.player.isDucking && input.duckJustPressed) {
      state.player.squashX = 1.18;
      state.player.squashY = 0.8;
      state.ducksCount += 1;
      state.pendingSounds.push({ type: 'duck' });
    }
    state.player.isDucking = wantsDuck;
    // Slide dust puffs while ducking on ground
    if (wantsDuck && rng() < dt * 16) {
      spawnParticle(
        state,
        state.player.x - 16,
        config.groundY - 4,
        -90 - rng() * 70,
        -20 - rng() * 40,
        4 + rng() * 3,
        0.24,
        equippedTrail.id !== 'classic'
          ? equippedTrail.colors[Math.floor(rng() * equippedTrail.colors.length)]
          : '#E8C698',
        120,
        equippedTrail.id !== 'classic' ? equippedTrail.shape : 'dust'
      );
    }
  } else {
    state.player.isDucking = false;
    if (!consumedByVehicle && input.duckJustPressed && state.player.yOffset > 14 && !state.player.isSlamming) {
      state.player.isSlamming = true;
      state.player.vy = config.fastFallVelocity;
      state.player.squashX = 0.76;
      state.player.squashY = 1.3;
      for (let i = 0; i < 6; i++) {
        spawnParticle(
          state,
          state.player.x + (rng() - 0.5) * 26,
          config.groundY - state.player.yOffset - 24,
          (rng() - 0.5) * 110,
          120 + rng() * 110,
          5 + rng() * 3.5,
          0.22,
          i % 2 === 0 ? '#FFD166' : '#56E0F5',
          120,
          'spark'
        );
      }
    } else if (wantsDuck && state.player.vy > config.fastFallVelocity) {
      state.player.vy = config.fastFallVelocity;
    }
    if (state.player.isSlamming && rng() < dt * 45) {
      spawnParticle(
        state,
        state.player.x + (rng() - 0.5) * 20,
        config.groundY - state.player.yOffset - 46,
        (rng() - 0.5) * 30,
        180 + rng() * 120,
        4.5 + rng() * 3,
        0.2,
        rng() < 0.5 ? '#FFD166' : '#FFFFFF',
        0,
        'spark'
      );
    }
  }

  // Vertical jump arc integration with forgiving apex hang-time, snappy descent, Slam Crush, and High Ledge support
  const prevYOffset = state.player.yOffset;
  if (!state.player.isGrounded) {
    let gravityScale = 1.0;
    if (state.player.isSlamming) {
      gravityScale = 1.45;
    } else if (Math.abs(state.player.vy) < 130) {
      gravityScale = 0.78;
    } else if (state.player.vy < -40) {
      gravityScale = 1.18;
    }
    state.player.vy -= config.gravity * gravityScale * dt;
    state.player.yOffset += state.player.vy * dt;
    const supportY = getActiveSupportFloor(state.player.x, prevYOffset, state.player.yOffset, state.routes);
    if (state.player.yOffset <= supportY) {
      const impactVy = Math.abs(state.player.vy);
      const wasSlamming = state.player.isSlamming;
      state.player.yOffset = supportY;
      state.player.vy = 0;
      state.player.isGrounded = true;
      state.player.isSlamming = false;
      state.player.isDucking = wantsDuck;
      if (wantsDuck) {
        state.ducksCount += 1;
      }

      if (wasSlamming) {
        state.slamsCount += 1;
        state.player.squashX = 1.36;
        state.player.squashY = 0.66;
        state.shakeTrauma = state.reducedMotion || state.reducedShake ? 0.12 : 0.44;
        state.pendingSounds.push({ type: 'slam' });
        // Expanding shockwave ring on slam impact!
        spawnParticle(
          state,
          state.player.x,
          config.groundY - supportY - 6,
          0,
          0,
          26,
          0.32,
          '#FFD166',
          0,
          'ring',
          { scaleEnd: 3.6, outline: true }
        );
        // Crush nearby ground rocks/obstacles within smash shockwave radius!
        let crushedAny = false;
        const smashRadius = 104;
        for (const obs of state.obstacles) {
          if (obs.hit || obs.yOffset > 4) continue;
          const obsCenter = obs.x + obs.width * 0.5;
          if (Math.abs(obsCenter - state.player.x) <= smashRadius) {
            obs.hit = true;
            obs.passed = true;
            crushedAny = true;
            state.obstaclesDodged += 1;
            state.slamCrushes += 1;
            state.shieldSmashes += 1;
            const bonus = 45 * state.scoreMultiplier;
            state.bonusScore += bonus;
            if (state.mode === 'timeattack') {
              state.timeRemaining = Math.min(TIME_ATTACK_DURATION + 15, state.timeRemaining + 1.0);
            }
            spawnPop(
              state,
              obsCenter,
              config.groundY - obs.height - 22,
              state.mode === 'timeattack' ? `CRUSH +${bonus} +1s!` : `SLAM +${bonus}!`,
              '#FFD166'
            );
            for (let k = 0; k < 10; k++) {
              const ang = (k / 10) * Math.PI * 2;
              spawnParticle(
                state,
                obsCenter,
                config.groundY - obs.height * 0.5,
                Math.cos(ang) * (130 + rng() * 110),
                Math.sin(ang) * (120 + rng() * 100) - 80,
                6 + rng() * 4,
                0.36 + rng() * 0.16,
                k % 2 === 0 ? '#FFD166' : '#B08968',
                460,
                'diamond'
              );
            }
          }
        }
        if (crushedAny) {
          state.hitstopTimer = 0.025;
          state.dino.targetCloseness = Math.max(0.06, state.dino.targetCloseness - 0.08);
        }
      } else {
        state.player.squashX = impactVy > 900 ? 1.22 : 1.15;
        state.player.squashY = impactVy > 900 ? 0.78 : 0.85;
        state.pendingSounds.push({
          type: 'land',
          pitchScale: impactVy > 900 ? 0.82 : 1.0,
        });
      }

      const landCount = wasSlamming ? 12 : 6;
      for (let i = 0; i < landCount; i++) {
        spawnParticle(
          state,
          state.player.x + (i - (landCount - 1) * 0.5) * 9,
          config.groundY - supportY - 2,
          (i - (landCount - 1) * 0.5) * (wasSlamming ? 58 : 45) - 20,
          -40 - rng() * (wasSlamming ? 120 : 75),
          (wasSlamming ? 6 : 5) + rng() * 4,
          0.26 + rng() * 0.18,
          wasSlamming && i % 2 === 0 ? '#FFD166' : '#E5C294',
          360,
          wasSlamming && i % 3 === 0 ? 'spark' : 'dust'
        );
      }
    }
  } else {
    // Check if runner walked off the edge of a high ledge -> smooth drop with coyote time!
    const currentFloor = getActiveSupportFloor(
      state.player.x,
      state.player.yOffset,
      state.player.yOffset,
      state.routes
    );
    if (state.player.yOffset > currentFloor) {
      state.player.isGrounded = false;
      state.player.vy = 0;
    }
  }
  state.inTunnel = isInsideTunnel(state.player.x, state.player.yOffset, state.routes);

  // Distance-synced animations (never skate!) + biome-tinted footstep dust / ice frost sparks
  const stepDustColor =
    state.onIce || state.iceSlideTimer > 0
      ? '#CFF6FF'
      : activeTerrain === 'glacier' || activeTerrain === 'christmas'
        ? '#E6F5FF'
        : activeTerrain === 'volcano'
          ? '#D88D6D'
          : activeTerrain === 'jungle'
            ? '#BFD99B'
            : '#EFE0C8';
  if (state.player.isGrounded) {
    const prevRunStep = Math.floor(state.player.runCycle / Math.PI);
    state.player.runCycle += dx * (state.onIce ? 0.022 : 0.044);
    const nextRunStep = Math.floor(state.player.runCycle / Math.PI);
    if (nextRunStep > prevRunStep && !state.player.isDucking) {
      for (let i = 0; i < 2; i++) {
        spawnParticle(
          state,
          state.player.x - 10 + (rng() - 0.5) * 10,
          config.groundY - 3,
          -55 - rng() * 85,
          -18 - rng() * 44,
          4 + rng() * 3.5,
          0.26 + rng() * 0.12,
          stepDustColor,
          210,
          state.onIce ? 'spark' : 'dust'
        );
      }
    }
    // Custom running trail particles!
    if (equippedTrail.id !== 'classic' && rng() < dt * 24) {
      const c = equippedTrail.colors[Math.floor(rng() * equippedTrail.colors.length)];
      spawnParticle(
        state,
        state.player.x - 16 + (rng() - 0.5) * 14,
        config.groundY - 8 + (rng() - 0.5) * 10,
        -110 - rng() * 110,
        -18 - rng() * 58,
        5 + rng() * 3.5,
        0.3 + rng() * 0.18,
        c,
        140,
        equippedTrail.shape,
        { rot: rng() * Math.PI, vrot: 6, scaleEnd: 0.18 }
      );
    }
    if (state.onIce && rng() < dt * 28) {
      spawnParticle(
        state,
        state.player.x - 14 + (rng() - 0.5) * 18,
        config.groundY - 4,
        -120 - rng() * 140,
        -18 - rng() * 64,
        5 + rng() * 4,
        0.24 + rng() * 0.16,
        rng() < 0.5 ? '#E0FBFF' : '#7CE8FF',
        180,
        rng() < 0.45 ? 'star' : 'spark',
        { rot: rng() * Math.PI, vrot: 6, scaleEnd: 0.2 }
      );
    }
  } else if (equippedTrail.id !== 'classic' && rng() < dt * 18) {
    // Airborne ribbon trail!
    const c = equippedTrail.colors[Math.floor(rng() * equippedTrail.colors.length)];
    spawnParticle(
      state,
      state.player.x - 10 + (rng() - 0.5) * 14,
      config.groundY - state.player.yOffset - 12 + (rng() - 0.5) * 12,
      -90 - rng() * 90,
      (rng() - 0.5) * 40,
      4.5 + rng() * 3.5,
      0.28 + rng() * 0.14,
      c,
      90,
      equippedTrail.shape,
      { rot: rng() * Math.PI, vrot: 6, scaleEnd: 0.15 }
    );
  }
  const prevDinoStep = Math.floor(state.dino.strideCycle / Math.PI);
  state.dino.strideCycle += dx * 0.032;
  const nextDinoStep = Math.floor(state.dino.strideCycle / Math.PI);
  const dinoXWorld = 160 + state.dino.closeness * 102;
  if (nextDinoStep > prevDinoStep) {
    for (let i = 0; i < 3; i++) {
      spawnParticle(
        state,
        dinoXWorld - 10 + (rng() - 0.5) * 32,
        config.groundY - 3,
        -75 - rng() * 90,
        -24 - rng() * 58,
        6 + rng() * 4.5,
        0.34 + rng() * 0.16,
        '#E5C69A',
        220,
        'dust'
      );
    }
  }
  // Occasional snapping bite anticipation when the T-Rex gets dangerously close
  if (state.dino.closeness > 0.72 && state.dino.biteTimer <= 0 && rng() < dt * 0.85) {
    state.dino.biteTimer = 0.34;
  }
  state.dino.jawOpen =
    state.dino.biteTimer > 0
      ? Math.max(0.2, Math.sin((state.dino.biteTimer / 0.34) * Math.PI) * 0.92)
      : state.dino.roarTimer > 0
        ? 0.72
        : 0.12 + state.dino.closeness * 0.28 + Math.sin(state.elapsedTime * 7) * 0.06;

  // Background scenery scroll & spawn
  updateScenery(state, dx, config, rng);

  // Scroll & update Route Segments (High Ledge = bonus points & risk, Low Dark Tunnel = safe & dimmer)
  for (let i = state.routes.length - 1; i >= 0; i--) {
    const r = state.routes[i];
    r.x -= dx;
    if (state.player.x >= r.x + 12 && state.player.x <= r.x + r.width - 12) {
      if (state.player.yOffset >= r.ledgeY - 12 && !r.hasEnteredLedge) {
        r.hasEnteredLedge = true;
        spawnPop(state, state.player.x, config.groundY - r.ledgeY - 96, 'HIGH LEDGE!', '#FFD166');
      } else if (state.player.yOffset < r.ledgeY - 24 && !r.hasEnteredTunnel) {
        r.hasEnteredTunnel = true;
        spawnPop(state, state.player.x, config.groundY - 108, 'DARK TUNNEL', '#A3C1E8');
      }
    }
    if (r.x + r.width < -120) {
      state.routes.splice(i, 1);
    }
  }

  state.nextRouteDist -= dx;
  if (state.nextRouteDist <= 0 && state.playTime > 6) {
    const width = 560 + Math.floor(rng() * 140);
    const spawnX = config.worldWidth + 140;
    const tooClose = hasObstacleInRange(spawnX - 180, spawnX + width + 180, state.obstacles);
    if (!tooClose) {
      const ledgeY = 128;
      state.routes.push({
        id: state.nextEntityId++,
        x: spawnX,
        width,
        ledgeY,
        tunnelHeight: 96,
        hasEnteredLedge: false,
        hasEnteredTunnel: false,
      });
      // Line high ledge with rewarding golden amber gems (more points, higher risk!)
      for (let a = 0; a < 4; a++) {
        state.pickups.push({
          id: state.nextEntityId++,
          kind: 'amber',
          x: spawnX + 95 + a * ((width - 190) / 3),
          yOffset: ledgeY + 42,
          collected: false,
          bobPhase: a * 0.8,
        });
      }
      // Put one optional small risk rock mid-ledge on wider ledges; low tunnel stays 100% obstacle-free!
      if (width > 610 && rng() < 0.65) {
        const riskRock = createObstacle(state.nextEntityId++, 'rock', spawnX + width * 0.52, () => 0.1);
        riskRock.yOffset = ledgeY;
        riskRock.width = 42;
        riskRock.height = 38;
        state.obstacles.push(riskRock);
      }
      state.nextRouteDist = 3400 + rng() * 1400;
    } else {
      state.nextRouteDist = 260;
    }
  }

  // Scroll & spawn obstacles with guaranteed fair spacing (never inside safe low dark tunnel or on geysers!)
  state.nextObstacleDist -= dx;
  if (state.nextObstacleDist <= 0) {
    const spawnX = config.worldWidth + 80;
    const insideTunnelSpawn = state.routes.some(
      (r) => spawnX >= r.x - 120 && spawnX <= r.x + r.width + 120
    );
    const overlapsHazard = hasObstacleInRange(spawnX - 110, spawnX + 110, state.hazards);
    if (insideTunnelSpawn || overlapsHazard) {
      state.nextObstacleDist = 180;
    } else {
      const kind = pickObstacleKind(state.playTime, state.score, rng);
      const obs = createObstacle(state.nextEntityId++, kind, spawnX, rng);
      state.obstacles.push(obs);

      const minGap = getMinimumReactionGap(targetSpeed, obs.width, difficultyRatio);
      const extraJitter = rng() * (240 - difficultyRatio * 90);
      state.nextObstacleDist = minGap + extraJitter;

      // Occasionally place an amber bonus on the safe arc above ground obstacles or beneath overhead hazards
      const arcX = obs.x + obs.width / 2;
      if (rng() < 0.34 && !hasPickupInRange(arcX - 240, arcX + 240, state.pickups)) {
        const amberY =
          kind === 'pterodactyl' || kind === 'vine'
            ? 26
            : obs.height + 58 + Math.floor(rng() * 18);
        state.pickups.push({
          id: state.nextEntityId++,
          kind: 'amber',
          x: arcX,
          yOffset: amberY,
          collected: false,
          bobPhase: rng() * Math.PI * 2,
        });
      }
    }
  }

  // Spawn collectible Golden Fossil tokens (collect 3 to Turn the Tables & Ride the T-Rex for 5s!)
  state.nextFossilDist -= dx;
  if (state.nextFossilDist <= 0 && state.rideTimer <= 0) {
    const spawnX = config.worldWidth + 150;
    const tooCloseObs = hasObstacleInRange(spawnX - 150, spawnX + 150, state.obstacles);
    const tooClosePickup = hasPickupInRange(spawnX - 260, spawnX + 260, state.pickups);
    if (!tooCloseObs && !tooClosePickup) {
      state.pickups.push({
        id: state.nextEntityId++,
        kind: 'fossil',
        x: spawnX,
        yOffset: rng() < 0.5 ? 58 : 118,
        collected: false,
        bobPhase: rng() * Math.PI * 2,
      });
      state.nextFossilDist = FOSSIL_MIN_GAP + rng() * FOSSIL_GAP_JITTER;
    } else {
      state.nextFossilDist = 240;
    }
  }

  // Spawn Echo Canyon Roar Shockwaves periodically (jump over low waves, duck under high waves!)
  state.nextShockwaveDist -= dx;
  if (state.nextShockwaveDist <= 0 && state.playTime > 8 && state.rideTimer <= 0) {
    const waveKind: 'low' | 'high' = rng() < 0.55 ? 'low' : 'high';
    const dinoXLaunch = 160 + state.dino.closeness * 102 + 72;
    const blocksObstacle = state.obstacles.some(
      (o) => o.x > dinoXLaunch - 60 && o.x < state.player.x + 260
    );
    if (!blocksObstacle) {
      state.dino.roarTimer = 0.65;
      state.pendingSounds.push({ type: 'roar' });
      state.shockwaves.push({
        id: state.nextEntityId++,
        x: dinoXLaunch,
        kind: waveKind,
        yOffset: waveKind === 'low' ? 0 : 48,
        width: 34,
        height: waveKind === 'low' ? 46 : 62,
        speedBonus: 195 + difficultyRatio * 65,
        hit: false,
        passed: false,
        phase: rng() * Math.PI * 2,
      });
      state.nextShockwaveDist = 2900 + rng() * 1600 - difficultyRatio * 350;
    } else {
      state.nextShockwaveDist = 300;
    }
  }

  // Occasional standalone amber pickup along the trail
  state.nextAmberDist -= dx;
  if (state.nextAmberDist <= 0) {
    const spawnX = config.worldWidth + 140;
    const tooCloseObs = state.obstacles.some((o) => Math.abs(o.x - spawnX) < 170);
    const tooClosePickup = hasPickupInRange(spawnX - 220, spawnX + 220, state.pickups);
    if (!tooCloseObs && !tooClosePickup) {
      state.pickups.push({
        id: state.nextEntityId++,
        kind: 'amber',
        x: spawnX,
        yOffset: rng() < 0.5 ? 42 : 112,
        collected: false,
        bobPhase: rng() * Math.PI * 2,
      });
      state.nextAmberDist = AMBER_MIN_GAP + rng() * AMBER_GAP_JITTER;
    } else {
      state.nextAmberDist = 220;
    }
  }

  // Periodic Power-up spawns: well-spaced so each pickup feels exciting & uncluttered
  state.nextPowerupDist -= dx;
  if (state.nextPowerupDist <= 0) {
    const spawnX = config.worldWidth + 160;
    const tooCloseObs = state.obstacles.some((o) => Math.abs(o.x - spawnX) < 180);
    const tooClosePickup = hasPickupInRange(spawnX - 300, spawnX + 300, state.pickups);
    if (!tooCloseObs && !tooClosePickup) {
      const roll = rng();
      let kind: Collectible['kind'];
      if (state.lives < config.maxLives && roll < 0.2) {
        kind = 'heart';
      } else if (roll < 0.36) {
        kind = 'fruit';
      } else if (roll < 0.52) {
        kind = 'shield';
      } else if (roll < 0.7) {
        kind = 'magnet';
      } else if (roll < 0.86) {
        kind = 'rocket';
      } else {
        kind = 'clock';
      }
      state.pickups.push({
        id: state.nextEntityId++,
        kind,
        x: spawnX,
        yOffset: rng() < 0.45 ? 50 : 114,
        collected: false,
        bobPhase: rng() * Math.PI * 2,
      });
      const anyBuffActive =
        state.multiplierTimer > 0 ||
        state.shieldTimer > 0 ||
        state.magnetTimer > 0 ||
        state.rocketTimer > 0 ||
        state.slowMoTimer > 0;
      state.nextPowerupDist =
        POWERUP_MIN_GAP + rng() * POWERUP_GAP_JITTER + (anyBuffActive ? POWERUP_ACTIVE_EXTRA_GAP : 0);
    } else {
      state.nextPowerupDist = 300;
    }
  }

  // Move & collide obstacles (plus near-miss boost charge & T-Rex ride smashing!)
  const playerBox = getPlayerHitbox(state, config);

  for (let i = state.obstacles.length - 1; i >= 0; i--) {
    const obs = state.obstacles[i];
    // Pterodactyl glides slightly faster into the runner for readable flight feel
    const obsSpeed = obs.kind === 'pterodactyl' ? dx * 1.12 : dx;
    obs.x -= obsSpeed;

    if (!obs.passed && obs.x + obs.width < state.player.x - 18) {
      obs.passed = true;
      if (!obs.hit) {
        state.obstaclesDodged += 1;
        state.cleanStreak += 1;
        const obsBox = getObstacleHitbox(obs, config);
        if (isCloseVerticalClearance(playerBox, obsBox, obs.kind)) {
          state.nearMissCount += 1;
          state.rageMeter = clampRage(state.rageMeter - 10);
          state.boostCharge = clampBoost(state.boostCharge + 34);
          state.bonusScore += 20 * state.scoreMultiplier;
          state.pendingSounds.push({ type: 'nearMiss' });
          if (state.boostCharge >= 100) {
            state.boostCharge = 0;
            state.nearMissBoostTimer = 2.2;
            state.rageMeter = clampRage(state.rageMeter - 36);
            state.dino.targetCloseness = Math.max(0.05, state.dino.targetCloseness - 0.34);
            state.dino.stumbleTimer = 0.72;
            spawnPop(state, state.player.x, config.groundY - state.player.yOffset - 122, 'BOOST SURGE!', '#FFD166');
          } else {
            spawnPop(state, state.player.x + 12, config.groundY - state.player.yOffset - 110, 'NEAR MISS!', '#56E0F5');
          }
        }
        if (state.cleanStreak % 3 === 0) {
          state.dino.targetCloseness = Math.max(0.08, state.dino.targetCloseness - 0.12);
          state.rageMeter = clampRage(state.rageMeter - 12);
          state.dino.stumbleTimer = 0.5;
        }
      }
    }

    if (!obs.hit && state.player.invulnTimer <= 0) {
      const obsBox = getObstacleHitbox(obs, config);
      if (rectsOverlap(playerBox, obsBox)) {
        if (
          state.shieldTimer > 0 ||
          state.rocketTimer > 0 ||
          state.rideTimer > 0 ||
          Boolean(activePerk?.smashObstacles)
        ) {
          // Shield, Rocket Dash, T-Rex Ride, or Flush Smash rideable smashes safely through the hazard!
          obs.hit = true;
          obs.passed = true;
          state.obstaclesDodged += 1;
          state.shieldSmashes += 1;
          const isRide = state.rideTimer > 0;
          const isRocket = state.rocketTimer > 0;
          const isFlushSmash = !isRide && !isRocket && Boolean(activePerk?.smashObstacles);
          const baseSmash = isRide
            ? 60
            : isRocket
              ? 35 + upgradeBonuses.rocketSmashBonus
              : isFlushSmash
                ? 35
                : 25;
          const smashBonus = Math.round(
            baseSmash * state.scoreMultiplier * (isFlushSmash ? activePerk!.bonusMult : 1)
          );
          state.bonusScore += smashBonus;
          state.hitstopTimer = isRide ? 0.02 : isRocket || isFlushSmash ? 0.022 : 0.032;
          state.shakeTrauma = state.reducedMotion || state.reducedShake ? 0.08 : isRide ? 0.36 : 0.28;
          state.pendingSounds.push({ type: 'shieldSmash' });
          spawnPop(
            state,
            obs.x + obs.width / 2,
            config.groundY - obs.yOffset - obs.height - 16,
            isRide ? `SMASH +${smashBonus}` : isFlushSmash ? `FLUSH +${smashBonus}` : `+${smashBonus}`,
            isRide ? '#FFD166' : isRocket || isFlushSmash ? '#FF9E44' : '#56D6E8'
          );
          for (let k = 0; k < 12; k++) {
            const ang = (k / 12) * Math.PI * 2;
            spawnParticle(
              state,
              obs.x + obs.width / 2,
              config.groundY - obs.yOffset - obs.height * 0.5,
              Math.cos(ang) * (140 + rng() * 100),
              Math.sin(ang) * (140 + rng() * 100) - 55,
              6 + rng() * 4.5,
              0.38 + rng() * 0.16,
              isRide
                ? k % 2 === 0 ? '#FFD166' : '#B08968'
                : isRocket
                  ? k % 2 === 0 ? '#FF7B29' : '#FFE17D'
                  : k % 2 === 0 ? '#56D6E8' : '#FFF8EB',
              420,
              'diamond'
            );
          }
        } else if (state.player.isSlamming && obs.yOffset <= 4) {
          // Slamming straight down onto a ground obstacle crushes it cleanly instead of hurting the runner!
          obs.hit = true;
          obs.passed = true;
          state.obstaclesDodged += 1;
          state.slamCrushes += 1;
          state.shieldSmashes += 1;
          const obsCenter = obs.x + obs.width * 0.5;
          const bonus = 45 * state.scoreMultiplier;
          state.bonusScore += bonus;
          if (state.mode === 'timeattack') {
            state.timeRemaining = Math.min(TIME_ATTACK_DURATION + 15, state.timeRemaining + 1.0);
          }
          state.hitstopTimer = 0.024;
          state.shakeTrauma = state.reducedMotion || state.reducedShake ? 0.1 : 0.4;
          state.pendingSounds.push({ type: 'slam' });
          spawnPop(
            state,
            obsCenter,
            config.groundY - obs.height - 22,
            state.mode === 'timeattack' ? `CRUSH +${bonus} +1s!` : `SLAM +${bonus}!`,
            '#FFD166'
          );
          spawnParticle(
            state,
            obsCenter,
            config.groundY - 6,
            0,
            0,
            26,
            0.32,
            '#FFD166',
            0,
            'ring',
            { scaleEnd: 3.6, outline: true }
          );
          for (let k = 0; k < 10; k++) {
            const ang = (k / 10) * Math.PI * 2;
            spawnParticle(
              state,
              obsCenter,
              config.groundY - obs.height * 0.5,
              Math.cos(ang) * (130 + rng() * 110),
              Math.sin(ang) * (120 + rng() * 100) - 80,
              6 + rng() * 4,
              0.36 + rng() * 0.16,
              k % 2 === 0 ? '#FFD166' : '#B08968',
              460,
              'diamond'
            );
          }
        } else {
          obs.hit = true;
          handleCollision(state, config, rng);
          if (state.pendingGameOver) {
            break;
          }
        }
      }
    }

    if (obs.x + obs.width < -160) {
      state.obstacles.splice(i, 1);
    }
  }

  // Scroll, spawn & interact with Biome Hazards (Lava Geysers & Ice Slides)
  state.nextHazardDist -= dx;
  if (state.nextHazardDist <= 0) {
    const spawnX = config.worldWidth + 130;
    const hazardKind = pickBiomeHazardKind(activeTerrain, state.score, state.playTime, rng);
    if (!hazardKind) {
      state.nextHazardDist = 520;
    } else {
      const insideTunnelSpawn = state.routes.some(
        (r) => spawnX >= r.x - 140 && spawnX <= r.x + r.width + 260
      );
      const obsClearPad = hazardKind === 'ice_patch' ? 280 : 150;
      const tooCloseObs = hasObstacleInRange(spawnX - 110, spawnX + obsClearPad, state.obstacles);
      const tooCloseHaz = hasObstacleInRange(spawnX - 180, spawnX + 320, state.hazards);
      if (!insideTunnelSpawn && !tooCloseObs && !tooCloseHaz) {
        const haz = createBiomeHazard(state.nextEntityId++, hazardKind, spawnX, rng);
        state.hazards.push(haz);
        if (hazardKind === 'spring_pad') {
          const trait = getBiomeTrait(activeTerrain);
          const starCount = 5 + trait.bonusAirStars;
          const arcSpan = Math.max(300, state.speed * 0.92);
          for (let sIdx = 0; sIdx < starCount; sIdx++) {
            const t = starCount > 1 ? sIdx / (starCount - 1) : 0.5;
            const arcY = 128 + Math.sin(t * Math.PI) * 145;
            state.pickups.push({
              id: state.nextEntityId++,
              kind: 'amber',
              x: spawnX + 95 + t * arcSpan,
              yOffset: Math.round(arcY),
              collected: false,
              bobPhase: sIdx * 0.55,
            });
          }
        } else if (hazardKind === 'ice_patch' && activeTerrain === 'christmas') {
          // Festive Wonderland Gift Ice showers bonus stars right along the slide!
          for (let gIdx = 0; gIdx < 3; gIdx++) {
            state.pickups.push({
              id: state.nextEntityId++,
              kind: 'amber',
              x: spawnX + 42 + gIdx * Math.floor((haz.width - 84) / 2),
              yOffset: 44,
              collected: false,
              bobPhase: gIdx * 0.8,
            });
          }
        }
        state.nextHazardDist =
          (hazardKind === 'spring_pad' ? 1180 : hazardKind === 'ice_patch' ? 1450 : 1680) +
          rng() * (hazardKind === 'spring_pad' ? 680 : 980) -
          difficultyRatio * 200;
      } else {
        state.nextHazardDist = 260;
      }
    }
  }

  for (let i = state.hazards.length - 1; i >= 0; i--) {
    const haz = state.hazards[i];
    haz.x -= dx;

    if (haz.kind === 'lava_geyser') {
      const geyser = getGeyserState(state.elapsedTime, haz.animOffset);
      // Emit crisp rising ember sparks while bubbling or erupting
      if (haz.x > -40 && haz.x < config.worldWidth + 40) {
        if (geyser.phase === 'bubbling' && rng() < dt * 10) {
          spawnParticle(
            state,
            haz.x + haz.width * 0.5 + (rng() - 0.5) * 30,
            config.groundY - 4,
            (rng() - 0.5) * 34,
            -75 - rng() * 90,
            4 + rng() * 3,
            0.35 + rng() * 0.2,
            rng() < 0.5 ? '#FFD166' : '#FF7B29',
            180,
            'circle'
          );
        } else if (geyser.phase === 'erupting' && rng() < dt * 26) {
          spawnParticle(
            state,
            haz.x + haz.width * 0.5 + (rng() - 0.5) * 36,
            config.groundY - haz.height * geyser.heightRatio,
            (rng() - 0.5) * 140,
            -90 - rng() * 140,
            5 + rng() * 4.5,
            0.32 + rng() * 0.2,
            rng() < 0.45 ? '#FFF3B0' : rng() < 0.8 ? '#FF8C42' : '#E85D3F',
            460,
            rng() < 0.4 ? 'spark' : 'circle'
          );
        }
        if (geyser.phase === 'erupting' && !haz.triggeredPop && haz.x < config.worldWidth - 30) {
          haz.triggeredPop = true;
          state.pendingSounds.push({ type: 'geyser', pitchScale: 0.92 + rng() * 0.16 });
        }
      }

      if (!haz.passed && haz.x + haz.width < state.player.x - 16) {
        haz.passed = true;
        if (!haz.hit && geyser.lethal) {
          state.obstaclesDodged += 1;
          state.bonusScore += 25 * state.scoreMultiplier;
          spawnPop(state, state.player.x, config.groundY - state.player.yOffset - 118, 'HOT HOP!', '#FF9E44');
        }
      }

      if (!haz.hit && state.player.invulnTimer <= 0 && !state.pendingGameOver) {
        const gBox = getGeyserHitbox(haz, geyser, config.groundY);
        if (gBox && rectsOverlap(playerBox, gBox)) {
          haz.hit = true;
          if (
            state.shieldTimer > 0 ||
            state.rocketTimer > 0 ||
            state.rideTimer > 0 ||
            Boolean(activePerk?.smashObstacles)
          ) {
            state.pendingSounds.push({ type: 'shieldSmash' });
            state.bonusScore += 35 * state.scoreMultiplier;
            spawnPop(state, haz.x + haz.width / 2, config.groundY - 96, 'QUENCHED!', '#56D6E8');
          } else {
            handleCollision(state, config, rng);
            if (state.pendingGameOver) break;
          }
        }
      }
    } else if (haz.kind === 'spring_pad' && !haz.hit && !state.pendingGameOver) {
      const sBox = getSpringPadHitbox(haz, config.groundY);
      if (sBox && rectsOverlap(playerBox, sBox) && state.player.yOffset <= 36) {
        haz.hit = true;
        haz.triggeredPop = true;
        const launchVy = config.jumpVelocity * 1.48;
        state.player.isGrounded = false;
        state.player.isDucking = false;
        state.player.isSlamming = false;
        state.player.vy = Math.max(state.player.vy, launchVy);
        state.player.yOffset = Math.max(state.player.yOffset, 12);
        state.player.squashX = 0.72;
        state.player.squashY = 1.36;
        state.jumpsCount += 1;
        const bouncePts = 30 * state.scoreMultiplier;
        state.bonusScore += bouncePts;
        state.shakeTrauma = state.reducedMotion || state.reducedShake ? 0.06 : 0.18;
        state.pendingSounds.push({ type: 'spring', pitchScale: 0.96 + rng() * 0.12 });
        spawnPop(state, haz.x + haz.width * 0.5, config.groundY - 56, `BOING +${bouncePts}`, '#FFD166');
        spawnParticle(state, haz.x + haz.width * 0.5, config.groundY - 18, 0, 0, 22, 0.3, '#FFD166', 0, 'ring', {
          scaleEnd: 2.8,
          outline: true,
        });
        for (let k = 0; k < 8; k++) {
          spawnParticle(
            state,
            haz.x + haz.width * 0.5 + (rng() - 0.5) * 32,
            config.groundY - 22,
            (rng() - 0.5) * 160,
            -160 - rng() * 140,
            5 + rng() * 3.5,
            0.34 + rng() * 0.14,
            k % 2 === 0 ? '#FFD166' : getBiomeTrait(activeTerrain).accent,
            340,
            'star'
          );
        }
      }
    }

    if (haz.x + haz.width < -180) {
      state.hazards.splice(i, 1);
    }
  }

  const nowOnIce = isPlayerOnIcePatch(
    state.player.x,
    state.player.yOffset,
    state.player.isGrounded,
    state.hazards
  );
  if (nowOnIce && !state.onIce) {
    state.iceSlideTimer = 0.28;
    const hitIce = state.hazards.find(
      (h) => h.kind === 'ice_patch' && state.player.x >= h.x && state.player.x <= h.x + h.width
    );
    if (hitIce && !hitIce.triggeredPop) {
      hitIce.triggeredPop = true;
      state.bonusScore += 15 * state.scoreMultiplier;
      state.pendingSounds.push({ type: 'iceSlide' });
      spawnPop(state, state.player.x, config.groundY - 108, 'ICE SLIDE!', '#7CE8FF');
    }
  } else if (nowOnIce) {
    state.iceSlideTimer = 0.28;
  }
  state.onIce = nowOnIce;

  // Move & collide Echo Canyon Roar Shockwaves (emitted forward by the T-Rex!)
  for (let i = state.shockwaves.length - 1; i >= 0; i--) {
    const wave = state.shockwaves[i];
    wave.phase += dt * 10;
    wave.x += wave.speedBonus * dt;
    if (!wave.passed && wave.x > state.player.x + 28) {
      wave.passed = true;
      if (!wave.hit) {
        state.obstaclesDodged += 1;
        state.bonusScore += 25 * state.scoreMultiplier;
        spawnPop(state, state.player.x, config.groundY - 110, 'DODGED!', '#FFD166');
      }
    }
    if (!wave.hit && state.player.invulnTimer <= 0 && !state.pendingGameOver) {
      const waveBox = getShockwaveHitbox(wave, config.groundY);
      if (rectsOverlap(playerBox, waveBox)) {
        wave.hit = true;
        if (
          state.shieldTimer > 0 ||
          state.rocketTimer > 0 ||
          state.rideTimer > 0 ||
          Boolean(activePerk?.smashObstacles)
        ) {
          state.pendingSounds.push({ type: 'shieldSmash' });
          state.bonusScore += 30 * state.scoreMultiplier;
          spawnPop(state, wave.x, config.groundY - wave.yOffset - 50, 'SHATTER!', '#56D6E8');
        } else {
          handleCollision(state, config, rng);
          if (state.pendingGameOver) break;
        }
      }
    }
    if (wave.x > config.worldWidth + 240) {
      state.shockwaves.splice(i, 1);
    }
  }

  // Move & collect pickups (amber, energy fruit, shield, magnet, rocket, heart, slow-mo clock)
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const p = state.pickups[i];
    p.x -= dx;
    p.bobPhase += dt * 3.1;

    // Amber Magnet power-up OR Star Magnet rideable perk pulls nearby stars straight into the runner!
    let magnetized = false;
    const pullRadius = Math.max(
      state.magnetTimer > 0 ? 380 + upgradeBonuses.magnetRadiusBonus : 0,
      activePerk?.magnetRadius ?? 0
    );
    if (!p.collected && p.kind === 'amber' && pullRadius > 0) {
      const targetX = state.player.x;
      const targetYOff = state.player.yOffset + (state.player.isDucking ? 24 : 44);
      const diffX = targetX - p.x;
      const diffY = targetYOff - p.yOffset;
      const dist = Math.hypot(diffX, diffY);
      if (dist < pullRadius && dist > 1) {
        magnetized = true;
        const pull = 780 * dt;
        p.x += (diffX / dist) * pull;
        p.yOffset += (diffY / dist) * pull;
      }
    }

    if (!p.collected) {
      const hitSize = p.kind === 'amber' ? 40 : 46;
      const pickupBox: Rect = {
        x: p.x - hitSize / 2,
        y: config.groundY - p.yOffset - hitSize / 2 - 4,
        w: hitSize,
        h: hitSize,
      };
      if (rectsOverlap(playerBox, pickupBox)) {
        p.collected = true;
        const burstY = config.groundY - p.yOffset - 8;
        if (p.kind === 'amber') {
          state.amberCollected += 1;
          if (magnetized || state.magnetTimer > 0) {
            state.magnetAmberCount += 1;
          }
          const starTrait = getBiomeTrait(activeTerrain);
          const pts = 50 * state.scoreMultiplier * starTrait.starPointMult;
          state.bonusScore += pts;
          state.dino.targetCloseness = Math.max(0.06, state.dino.targetCloseness - 0.08);
          state.pendingSounds.push({ type: 'pickup', pitchScale: 0.96 + rng() * 0.12 });
          spawnPop(
            state,
            p.x,
            config.groundY - p.yOffset - 26,
            starTrait.starPointMult > 1 ? `+${pts} ★` : `+${pts}`,
            starTrait.starPointMult > 1 ? '#E9D5FF' : '#FFD166'
          );
          emitPickupBurst(state, p.x, burstY, 'amber', rng);
        } else if (p.kind === 'fruit') {
          state.fruitsCollected += 1;
          state.multiplierTimer = config.multiplierDuration;
          state.scoreMultiplier = 2;
          state.bonusScore += 25;
          state.dino.targetCloseness = Math.max(0.06, state.dino.targetCloseness - 0.14);
          state.dino.stumbleTimer = 0.55;
          state.pendingSounds.push({ type: 'fruit' });
          spawnPop(state, p.x, config.groundY - p.yOffset - 30, '2× SCORE!', '#FF6B9D');
          emitPickupBurst(state, p.x, burstY, 'fruit', rng);
        } else if (p.kind === 'shield') {
          state.shieldsCollected += 1;
          state.shieldTimer = config.shieldDuration + upgradeBonuses.shieldDurationBonus;
          state.bonusScore += 25;
          state.pendingSounds.push({ type: 'shield' });
          spawnPop(state, p.x, config.groundY - p.yOffset - 30, 'SHIELD!', '#56D6E8');
          emitPickupBurst(state, p.x, burstY, 'shield', rng);
        } else if (p.kind === 'magnet') {
          state.magnetsCollected += 1;
          state.magnetTimer = config.magnetDuration + upgradeBonuses.magnetDurationBonus;
          state.bonusScore += 25;
          state.pendingSounds.push({ type: 'magnet' });
          spawnPop(state, p.x, config.groundY - p.yOffset - 30, 'MAGNET!', '#68D391');
          emitPickupBurst(state, p.x, burstY, 'magnet', rng);
        } else if (p.kind === 'rocket') {
          state.rocketsCollected += 1;
          state.rocketTimer = config.rocketDuration + upgradeBonuses.rocketDurationBonus;
          state.bonusScore += 40;
          state.dino.targetCloseness = Math.max(0.05, state.dino.targetCloseness - 0.35);
          state.dino.stumbleTimer = 0.72;
          state.pendingSounds.push({ type: 'rocket' });
          spawnPop(state, p.x, config.groundY - p.yOffset - 32, 'BOOST!', '#FF7B29');
          emitPickupBurst(state, p.x, burstY, 'rocket', rng);
        } else if (p.kind === 'heart') {
          state.heartsCollected += 1;
          state.lives = Math.min(config.maxLives, state.lives + 1);
          state.dino.targetCloseness = Math.max(0.08, state.dino.targetCloseness - 0.28);
          state.dino.stumbleTimer = 0.5;
          state.bonusScore += 30;
          state.pendingSounds.push({ type: 'heart' });
          spawnPop(state, p.x, config.groundY - p.yOffset - 30, '+1 LIFE!', '#E85D3F');
          emitPickupBurst(state, p.x, burstY, 'heart', rng);
        } else if (p.kind === 'fossil') {
          state.totalFossilsCollected += 1;
          state.fossilCount += 1;
          state.bonusScore += 45 * state.scoreMultiplier;
          state.rageMeter = clampRage(state.rageMeter - 12);
          emitPickupBurst(state, p.x, burstY, 'fossil', rng);
          if (state.fossilCount >= 3) {
            // TURN THE TABLES! Ride the T-Rex for 5 seconds and smash everything!
            state.fossilCount = 0;
            state.ridesTriggered += 1;
            state.rideTimer = config.rideDuration;
            state.rageMeter = 0;
            state.shockwaves.length = 0;
            state.pendingSounds.push({ type: 'rideStart' });
            spawnPop(state, state.player.x, config.groundY - state.player.yOffset - 126, 'RIDE REX!', '#FFD166');
            emitPickupBurst(state, state.player.x, config.groundY - state.player.yOffset - 46, 'rideStart', rng);
          } else {
            state.pendingSounds.push({ type: 'fossil' });
            spawnPop(
              state,
              p.x,
              config.groundY - p.yOffset - 30,
              `FOSSIL ${state.fossilCount}/3`,
              '#FFE17D'
            );
          }
        } else if (p.kind === 'clock') {
          state.slowMosCollected += 1;
          state.slowMoTimer = config.slowMoDuration;
          state.bonusScore += 25;
          state.pendingSounds.push({ type: 'clock' });
          spawnPop(state, p.x, config.groundY - p.yOffset - 30, 'SLOW-MO!', '#669DF6');
          emitPickupBurst(state, p.x, burstY, 'clock', rng);
        }
      }
    }

    if (p.collected || p.x < -80) {
      state.pickups.splice(i, 1);
    }
  }

  updateParticlesAndPops(state, dt);
}

export function shouldTriggerVehicle(input: InputState): boolean {
  if (input.vehicleTrigger) return true;
  return Boolean(
    input.jumpHeld &&
      input.duckHeld &&
      (input.jumpJustPressed || input.duckJustPressed)
  );
}

function handleCollision(state: GameState, config: GameConfig, rng: RngFn): void {
  // Goofy rideables absorb hits (Canyon Cart absorbs 2!) with a dramatic cartoon wipeout instead of losing a heart!
  if (state.vehicleTimer > 0) {
    state.vehicleWipeoutsLeft = Math.max(0, state.vehicleWipeoutsLeft - 1);
    const keepRiding = state.vehicleWipeoutsLeft > 0;
    if (!keepRiding) {
      state.vehicleTimer = 0;
    }
    state.player.invulnTimer = Math.max(state.player.invulnTimer, keepRiding ? 0.85 : 1.15);
    state.player.squashX = 1.24;
    state.player.squashY = 0.78;
    state.hitstopTimer = 0.04;
    state.shakeTrauma = state.reducedMotion || state.reducedShake ? 0.1 : keepRiding ? 0.3 : 0.42;
    state.pendingSounds.push({ type: 'vehicleWipeout' });
    spawnPop(
      state,
      state.player.x,
      config.groundY - state.player.yOffset - 118,
      keepRiding ? 'BUMPER!' : 'WIPEOUT!',
      keepRiding ? '#FFD166' : '#56E0F5'
    );
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      spawnParticle(
        state,
        state.player.x,
        config.groundY - state.player.yOffset - 22,
        Math.cos(ang) * (140 + rng() * 110),
        Math.sin(ang) * (120 + rng() * 90) - 90,
        6 + rng() * 4,
        0.38 + rng() * 0.18,
        i % 2 === 0 ? '#FFD166' : '#56E0F5',
        460,
        'star',
        { rot: rng() * Math.PI, vrot: 8, scaleEnd: 0.2 }
      );
    }
    return;
  }

  state.lives -= 1;
  state.cleanStreak = 0;
  state.player.invulnTimer = config.invulnDuration;
  state.player.stumbleTimer = 0.42;
  state.player.flashTimer = 0.14;
  state.player.squashX = 1.25;
  state.player.squashY = 0.78;
  state.hitstopTimer = 0.055;
  state.shakeTrauma = state.reducedMotion || state.reducedShake ? 0.15 : 0.75;
  state.dino.roarTimer = 0.65;
  state.rageMeter = clampRage(state.rageMeter + 34);

  // Burst of stumble sparks & dust
  for (let i = 0; i < 14; i++) {
    spawnParticle(
      state,
      state.player.x + (rng() - 0.5) * 24,
      config.groundY - state.player.yOffset - 36,
      (rng() - 0.5) * 280,
      -80 - rng() * 200,
      6 + rng() * 5,
      0.38 + rng() * 0.22,
      i % 2 === 0 ? '#FFF2C9' : '#E85D3F',
      520,
      i % 3 === 0 ? 'diamond' : 'circle'
    );
  }

  if (state.lives <= 0) {
    state.lives = 0;
    state.dino.targetCloseness = 1.0;
    state.dino.closeness = 0.92;
    state.dino.biteTimer = 0.52;
    state.pendingGameOver = true;
    state.gameoverBeatTimer = 0.48;
    spawnPop(state, state.player.x + 12, config.groundY - 120, 'CHOMP!', '#E85D3F');
  } else {
    state.dino.targetCloseness = Math.min(0.86, 0.28 + (config.maxLives - state.lives) * 0.28);
    state.dino.biteTimer = 0.28;
    state.pendingSounds.push({ type: 'stumble' });
    spawnPop(state, state.player.x + 8, config.groundY - 110, 'OOPS!', '#FF9E44');
  }
}

export function drainSoundEvents(state: GameState): SoundEvent[] {
  if (state.pendingSounds.length === 0) return [];
  const out = state.pendingSounds.slice();
  state.pendingSounds.length = 0;
  return out;
}
