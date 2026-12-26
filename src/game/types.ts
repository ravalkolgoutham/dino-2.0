export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type ObstacleKind = 'cactus' | 'rock' | 'fossil' | 'log' | 'pterodactyl' | 'vine';

export type SceneryCarKind = 'sedan' | 'camper' | 'beetle';

export interface PlayerState {
  /** World X coordinate (fixed anchor relative to stage width). */
  x: number;
  /** Offset upward from ground (0 = grounded, positive = airborne). */
  yOffset: number;
  vy: number;
  isGrounded: boolean;
  isDucking: boolean;
  jumpBufferTimer: number;
  coyoteTimer: number;
  invulnTimer: number;
  stumbleTimer: number;
  squashX: number;
  squashY: number;
  runCycle: number;
  flashTimer: number;
}

export interface DinoState {
  /** 0 = far back (safe), 1 = lunging right behind runner (danger). */
  closeness: number;
  targetCloseness: number;
  strideCycle: number;
  jawOpen: number;
  roarTimer: number;
}

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  /** Vertical bottom offset from ground (0 for ground obstacles, >0 for overhead). */
  yOffset: number;
  width: number;
  height: number;
  variant: number;
  passed: boolean;
  hit: boolean;
  animOffset: number;
}

export type CollectibleKind = 'amber' | 'fruit' | 'shield';

export interface Collectible {
  id: number;
  kind: CollectibleKind;
  x: number;
  yOffset: number;
  collected: boolean;
  bobPhase: number;
}

export interface SceneryProp {
  id: number;
  kind: 'car' | 'bush' | 'fern' | 'signpost';
  carKind?: SceneryCarKind;
  x: number;
  scale: number;
  colorIndex: number;
  layer: 'mid' | 'near';
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
  shape: 'circle' | 'diamond' | 'dust';
}

export interface FloatingPop {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SoundEvent {
  type:
    | 'jump'
    | 'land'
    | 'duck'
    | 'pickup'
    | 'fruit'
    | 'shield'
    | 'shieldSmash'
    | 'milestone'
    | 'stumble'
    | 'countdown'
    | 'go'
    | 'gameover';
  pitchScale?: number;
}

export interface InputState {
  jumpHeld: boolean;
  duckHeld: boolean;
  jumpJustPressed: boolean;
  duckJustPressed: boolean;
}

export interface GameConfig {
  /** Logical world width & height in world units (scaled cleanly to canvas viewport). */
  worldWidth: number;
  worldHeight: number;
  groundY: number;
  playerX: number;
  playerStandW: number;
  playerStandH: number;
  playerDuckW: number;
  playerDuckH: number;
  gravity: number;
  jumpVelocity: number;
  fastFallVelocity: number;
  baseSpeed: number;
  maxSpeed: number;
  speedRampPerSec: number;
  maxLives: number;
  invulnDuration: number;
  shieldDuration: number;
  multiplierDuration: number;
  countdownDuration: number;
  jumpBufferDuration: number;
  coyoteDuration: number;
}

export const GAME_CONFIG: GameConfig = {
  worldWidth: 1240,
  worldHeight: 620,
  groundY: 500,
  playerX: 350,
  playerStandW: 48,
  playerStandH: 82,
  playerDuckW: 64,
  playerDuckH: 44,
  gravity: 2350,
  jumpVelocity: 880,
  fastFallVelocity: -1250,
  baseSpeed: 360,
  maxSpeed: 740,
  speedRampPerSec: 6.2,
  maxLives: 3,
  invulnDuration: 1.45,
  shieldDuration: 6.0,
  multiplierDuration: 7.0,
  countdownDuration: 1.85,
  jumpBufferDuration: 0.13,
  coyoteDuration: 0.08,
};

export interface GameState {
  phase: GamePhase;
  elapsedTime: number;
  playTime: number;
  countdownTimer: number;
  lastCountdownBeat: number;
  distance: number;
  score: number;
  scoreFloat: number;
  bonusScore: number;
  bestScore: number;
  lastMilestone: number;
  obstaclesDodged: number;
  amberCollected: number;
  fruitsCollected: number;
  shieldsCollected: number;
  scoreMultiplier: number;
  multiplierTimer: number;
  shieldTimer: number;
  lives: number;
  speed: number;
  scrollX: number;
  nextObstacleDist: number;
  nextAmberDist: number;
  nextPowerupDist: number;
  nextSceneryDist: number;
  nextEntityId: number;
  hitstopTimer: number;
  shakeTrauma: number;
  gameoverBeatTimer: number;
  pendingGameOver: boolean;
  isNewBest: boolean;
  cleanStreak: number;
  player: PlayerState;
  dino: DinoState;
  obstacles: Obstacle[];
  pickups: Collectible[];
  scenery: SceneryProp[];
  particles: Particle[];
  particleCursor: number;
  pops: FloatingPop[];
  popCursor: number;
  pendingSounds: SoundEvent[];
  reducedMotion: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  bestScore: number;
  lives: number;
  maxLives: number;
  amberCollected: number;
  obstaclesDodged: number;
  distanceMeters: number;
  countdownNumber: number; // 3, 2, 1, 0 = GO / hidden
  isNewBest: boolean;
  lastRunPointsEarned: number;
  dinoCloseness: number;
  scoreMultiplier: number;
  multiplierTimer: number;
  multiplierMax: number;
  shieldTimer: number;
  shieldMax: number;
}
