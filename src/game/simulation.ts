import {
  GAME_CONFIG,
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

const PARTICLE_POOL_SIZE = 72;
const POP_POOL_SIZE = 12;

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
    scoreMultiplier: 1,
    multiplierTimer: 0,
    shieldTimer: 0,
    lives: config.maxLives,
    speed: config.baseSpeed,
    scrollX: 0,
    nextObstacleDist: 720,
    nextAmberDist: 560,
    nextPowerupDist: 1650,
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
    },
    obstacles: [],
    pickups: [],
    scenery: createInitialScenery(config),
    particles: createEmptyParticles(),
    particleCursor: 0,
    pops: createEmptyPops(),
    popCursor: 0,
    pendingSounds: [],
    reducedMotion,
  };
}

export function startNewRun(state: GameState, config: GameConfig = GAME_CONFIG): void {
  const bestScore = state.bestScore;
  const reducedMotion = state.reducedMotion;
  const fresh = createGameState(bestScore, reducedMotion, config);
  Object.assign(state, fresh);
  state.phase = 'playing';
  state.countdownTimer = config.countdownDuration;
  state.lastCountdownBeat = 3;
  state.nextObstacleDist = 660;
  state.nextAmberDist = 520;
  state.nextPowerupDist = 1480;
  state.dino.closeness = 0.22;
  state.dino.targetCloseness = 0.18;
  state.dino.roarTimer = 0.5;
  state.pendingSounds.push({ type: 'countdown', pitchScale: 0.95 });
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
  shape: Particle['shape'] = 'circle'
): void {
  if (state.reducedMotion && state.particles.filter((p) => p.active).length > 10) return;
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
  // Smoothly tightens from ~1.12s down to ~0.62s reaction time, always fair & clearable
  const reactionSeconds = 1.12 - difficultyRatio * 0.5;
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
  // Opening warm-up: stick to clear ground hazards first so player gets a smooth start
  if (playTime < 5 && score < 120) {
    const r = rng();
    if (r < 0.4) return 'rock';
    if (r < 0.78) return 'cactus';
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
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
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
  config: GameConfig = GAME_CONFIG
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

  // Smoothly return squash/stretch to neutral
  const damp = 1 - Math.exp(-15 * dt);
  state.player.squashX += (1 - state.player.squashX) * damp;
  state.player.squashY += (1 - state.player.squashY) * damp;

  // Smooth dino chase distance interpolation
  const dinoDamp = 1 - Math.exp(-4.5 * dt);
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

  // Active gameplay step
  state.playTime += dt;
  const targetSpeed = Math.min(
    config.maxSpeed,
    config.baseSpeed + state.playTime * config.speedRampPerSec
  );
  // Slight slowdown during stumble recovery for visceral feel
  const stumbleFactor = state.player.stumbleTimer > 0 ? 0.72 : 1;
  state.speed = targetSpeed * stumbleFactor;
  const difficultyRatio = Math.min(1, (targetSpeed - config.baseSpeed) / (config.maxSpeed - config.baseSpeed));

  const dx = state.speed * dt;
  state.scrollX += dx;
  state.distance += dx;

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

  // Score rises smoothly with distance traveled * active multiplier + bonus points
  state.scoreFloat += dx * 0.045 * state.scoreMultiplier;
  state.score = Math.floor(state.scoreFloat) + state.bonusScore;

  // Milestone chime every 100 points
  const milestone = Math.floor(state.score / 100) * 100;
  if (milestone > 0 && milestone > state.lastMilestone) {
    state.lastMilestone = milestone;
    state.pendingSounds.push({ type: 'milestone' });
    spawnPop(state, state.player.x + 12, config.groundY - 118, `${milestone}!`, '#F2C14E');
  }

  // Timers
  if (state.player.invulnTimer > 0) {
    state.player.invulnTimer = Math.max(0, state.player.invulnTimer - dt);
  }
  if (state.player.stumbleTimer > 0) {
    state.player.stumbleTimer = Math.max(0, state.player.stumbleTimer - dt);
  }

  // Jump input buffering & coyote time
  if (input.jumpJustPressed) {
    state.player.jumpBufferTimer = config.jumpBufferDuration;
  } else if (state.player.jumpBufferTimer > 0) {
    state.player.jumpBufferTimer = Math.max(0, state.player.jumpBufferTimer - dt);
  }

  if (state.player.isGrounded) {
    state.player.coyoteTimer = config.coyoteDuration;
  } else if (state.player.coyoteTimer > 0) {
    state.player.coyoteTimer = Math.max(0, state.player.coyoteTimer - dt);
  }

  // Execute buffered jump if legal (prevents infinite mid-air jumps)
  if (state.player.jumpBufferTimer > 0 && state.player.coyoteTimer > 0) {
    state.player.vy = config.jumpVelocity;
    state.player.isGrounded = false;
    state.player.isDucking = false;
    state.player.jumpBufferTimer = 0;
    state.player.coyoteTimer = 0;
    state.player.squashX = 0.82;
    state.player.squashY = 1.22;
    state.pendingSounds.push({ type: 'jump', pitchScale: 0.96 + rng() * 0.1 });
    for (let i = 0; i < 6; i++) {
      spawnParticle(
        state,
        state.player.x + (rng() - 0.5) * 20,
        config.groundY - 3,
        -60 - rng() * 110 + (rng() - 0.5) * 60,
        -25 - rng() * 75,
        5 + rng() * 4,
        0.28 + rng() * 0.18,
        '#EFE0C8',
        260,
        'dust'
      );
    }
  }

  // Variable jump height cut when jump key is released early while ascending
  if (!input.jumpHeld && state.player.vy > 220) {
    state.player.vy *= Math.pow(0.015, dt);
  }

  // Ducking & fast-fall
  const wantsDuck = input.duckHeld;
  if (state.player.isGrounded) {
    if (wantsDuck && !state.player.isDucking && input.duckJustPressed) {
      state.player.squashX = 1.18;
      state.player.squashY = 0.8;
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
        '#E8C698',
        120,
        'dust'
      );
    }
  } else {
    state.player.isDucking = false;
    if (wantsDuck && state.player.vy > config.fastFallVelocity) {
      state.player.vy = config.fastFallVelocity;
    }
  }

  // Vertical jump arc integration
  if (!state.player.isGrounded) {
    state.player.vy -= config.gravity * dt;
    state.player.yOffset += state.player.vy * dt;
    if (state.player.yOffset <= 0) {
      const impactVy = Math.abs(state.player.vy);
      state.player.yOffset = 0;
      state.player.vy = 0;
      state.player.isGrounded = true;
      state.player.isDucking = wantsDuck;
      state.player.squashX = impactVy > 900 ? 1.28 : 1.2;
      state.player.squashY = impactVy > 900 ? 0.72 : 0.8;
      state.pendingSounds.push({
        type: 'land',
        pitchScale: impactVy > 900 ? 0.82 : 1.0,
      });
      for (let i = 0; i < 6; i++) {
        spawnParticle(
          state,
          state.player.x + (i - 2.5) * 8,
          config.groundY - 2,
          (i - 2.5) * 45 - 30,
          -35 - rng() * 75,
          5 + rng() * 4,
          0.26 + rng() * 0.16,
          '#E5C294',
          360,
          'dust'
        );
      }
    }
  }

  // Distance-synced animations (never skate!)
  if (state.player.isGrounded) {
    state.player.runCycle += dx * 0.044;
  }
  state.dino.strideCycle += dx * 0.032;
  state.dino.jawOpen =
    state.dino.roarTimer > 0
      ? 0.65
      : 0.12 + state.dino.closeness * 0.28 + Math.sin(state.elapsedTime * 7) * 0.06;

  // Background scenery scroll & spawn
  updateScenery(state, dx, config, rng);

  // Scroll & spawn obstacles with guaranteed fair spacing
  state.nextObstacleDist -= dx;
  if (state.nextObstacleDist <= 0) {
    const kind = pickObstacleKind(state.playTime, state.score, rng);
    const obs = createObstacle(state.nextEntityId++, kind, config.worldWidth + 80, rng);
    state.obstacles.push(obs);

    const minGap = getMinimumReactionGap(targetSpeed, obs.width, difficultyRatio);
    const extraJitter = rng() * (240 - difficultyRatio * 90);
    state.nextObstacleDist = minGap + extraJitter;

    // Occasionally place an amber bonus on the safe arc above ground obstacles or beneath overhead hazards
    if (rng() < 0.55) {
      const amberY =
        kind === 'pterodactyl' || kind === 'vine'
          ? 26
          : obs.height + 58 + Math.floor(rng() * 18);
      state.pickups.push({
        id: state.nextEntityId++,
        kind: 'amber',
        x: obs.x + obs.width / 2,
        yOffset: amberY,
        collected: false,
        bobPhase: rng() * Math.PI * 2,
      });
    }
  }

  // Occasional standalone amber pickup along the trail
  state.nextAmberDist -= dx;
  if (state.nextAmberDist <= 0) {
    state.nextAmberDist = 680 + rng() * 520;
    const tooClose = state.obstacles.some(
      (o) => Math.abs(o.x - (config.worldWidth + 140)) < 140
    );
    if (!tooClose) {
      state.pickups.push({
        id: state.nextEntityId++,
        kind: 'amber',
        x: config.worldWidth + 140,
        yOffset: rng() < 0.5 ? 42 : 112,
        collected: false,
        bobPhase: rng() * Math.PI * 2,
      });
    }
  }

  // Periodic Energy Fruit (2x multiplier) and Protective Shield spawns
  state.nextPowerupDist -= dx;
  if (state.nextPowerupDist <= 0) {
    const tooClose = state.obstacles.some(
      (o) => Math.abs(o.x - (config.worldWidth + 160)) < 130
    );
    if (!tooClose) {
      const kind = rng() < 0.52 ? 'fruit' : 'shield';
      state.pickups.push({
        id: state.nextEntityId++,
        kind,
        x: config.worldWidth + 160,
        yOffset: rng() < 0.45 ? 48 : 116,
        collected: false,
        bobPhase: rng() * Math.PI * 2,
      });
      state.nextPowerupDist = 1750 + rng() * 1200;
    } else {
      state.nextPowerupDist = 180;
    }
  }

  // Move & collide obstacles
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
        // Gradually reward clean dodging by letting runner pull away from T-Rex
        if (state.cleanStreak % 3 === 0) {
          state.dino.targetCloseness = Math.max(0.08, state.dino.targetCloseness - 0.12);
        }
      }
    }

    if (!obs.hit && state.player.invulnTimer <= 0) {
      const obsBox = getObstacleHitbox(obs, config);
      if (rectsOverlap(playerBox, obsBox)) {
        if (state.shieldTimer > 0) {
          // Protective shield smashes safely through the hazard!
          obs.hit = true;
          obs.passed = true;
          state.obstaclesDodged += 1;
          const smashBonus = 25 * state.scoreMultiplier;
          state.bonusScore += smashBonus;
          state.hitstopTimer = 0.032;
          state.shakeTrauma = state.reducedMotion ? 0.1 : 0.28;
          state.pendingSounds.push({ type: 'shieldSmash' });
          spawnPop(
            state,
            obs.x + obs.width / 2,
            config.groundY - obs.yOffset - obs.height - 16,
            `+${smashBonus}`,
            '#56D6E8'
          );
          for (let k = 0; k < 10; k++) {
            const ang = (k / 10) * Math.PI * 2;
            spawnParticle(
              state,
              obs.x + obs.width / 2,
              config.groundY - obs.yOffset - obs.height * 0.5,
              Math.cos(ang) * (130 + rng() * 90),
              Math.sin(ang) * (130 + rng() * 90) - 50,
              6 + rng() * 4,
              0.36 + rng() * 0.16,
              k % 2 === 0 ? '#56D6E8' : '#FFF8EB',
              420,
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

  // Move & collect pickups (amber, energy fruit, protective shield)
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const p = state.pickups[i];
    p.x -= dx;
    p.bobPhase += dt * 4.2;

    if (!p.collected) {
      const hitSize = p.kind === 'amber' ? 36 : 44;
      const pickupBox: Rect = {
        x: p.x - hitSize / 2,
        y: config.groundY - p.yOffset - hitSize / 2 - 4,
        w: hitSize,
        h: hitSize,
      };
      if (rectsOverlap(playerBox, pickupBox)) {
        p.collected = true;
        if (p.kind === 'amber') {
          state.amberCollected += 1;
          const pts = 50 * state.scoreMultiplier;
          state.bonusScore += pts;
          state.dino.targetCloseness = Math.max(0.06, state.dino.targetCloseness - 0.08);
          state.pendingSounds.push({ type: 'pickup', pitchScale: 0.96 + rng() * 0.12 });
          spawnPop(state, p.x, config.groundY - p.yOffset - 26, `+${pts}`, '#FFD166');
          for (let k = 0; k < 9; k++) {
            const angle = (k / 9) * Math.PI * 2;
            spawnParticle(
              state,
              p.x,
              config.groundY - p.yOffset - 8,
              Math.cos(angle) * (90 + rng() * 80),
              Math.sin(angle) * (90 + rng() * 80) - 40,
              6 + rng() * 3,
              0.38 + rng() * 0.18,
              k % 2 === 0 ? '#FFD166' : '#FF8C42',
              260,
              'diamond'
            );
          }
        } else if (p.kind === 'fruit') {
          state.fruitsCollected += 1;
          state.multiplierTimer = config.multiplierDuration;
          state.scoreMultiplier = 2;
          state.bonusScore += 25;
          state.dino.targetCloseness = Math.max(0.06, state.dino.targetCloseness - 0.14);
          state.pendingSounds.push({ type: 'fruit' });
          spawnPop(state, p.x, config.groundY - p.yOffset - 30, '2× SCORE!', '#FF6B9D');
          for (let k = 0; k < 14; k++) {
            const angle = (k / 14) * Math.PI * 2;
            spawnParticle(
              state,
              p.x,
              config.groundY - p.yOffset - 6,
              Math.cos(angle) * (110 + rng() * 90),
              Math.sin(angle) * (110 + rng() * 90) - 55,
              7 + rng() * 3,
              0.45 + rng() * 0.2,
              k % 3 === 0 ? '#FF5E8E' : k % 3 === 1 ? '#FFD166' : '#68D391',
              210,
              k % 2 === 0 ? 'diamond' : 'circle'
            );
          }
        } else if (p.kind === 'shield') {
          state.shieldsCollected += 1;
          state.shieldTimer = config.shieldDuration;
          state.bonusScore += 25;
          state.pendingSounds.push({ type: 'shield' });
          spawnPop(state, p.x, config.groundY - p.yOffset - 30, 'SHIELD!', '#56D6E8');
          for (let k = 0; k < 14; k++) {
            const angle = (k / 14) * Math.PI * 2;
            spawnParticle(
              state,
              p.x,
              config.groundY - p.yOffset - 6,
              Math.cos(angle) * (110 + rng() * 90),
              Math.sin(angle) * (110 + rng() * 90) - 45,
              7 + rng() * 3,
              0.48 + rng() * 0.2,
              k % 2 === 0 ? '#56D6E8' : '#E0FBFF',
              180,
              'circle'
            );
          }
        }
      }
    }

    if (p.collected || p.x < -80) {
      state.pickups.splice(i, 1);
    }
  }

  updateParticlesAndPops(state, dt);
}

function handleCollision(state: GameState, config: GameConfig, rng: RngFn): void {
  state.lives -= 1;
  state.cleanStreak = 0;
  state.player.invulnTimer = config.invulnDuration;
  state.player.stumbleTimer = 0.42;
  state.player.flashTimer = 0.14;
  state.player.squashX = 1.25;
  state.player.squashY = 0.78;
  state.hitstopTimer = 0.055;
  state.shakeTrauma = state.reducedMotion ? 0.25 : 0.75;
  state.dino.roarTimer = 0.65;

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
    state.pendingGameOver = true;
    state.gameoverBeatTimer = 0.48;
    spawnPop(state, state.player.x + 12, config.groundY - 120, 'CHOMP!', '#E85D3F');
  } else {
    state.dino.targetCloseness = Math.min(0.86, 0.28 + (config.maxLives - state.lives) * 0.28);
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
