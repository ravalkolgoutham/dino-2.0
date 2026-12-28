import type { BiomeHazard } from './hazards';
import type { RouteSegment, Shockwave } from './mechanics';
import type { GameMode } from './modes';
import type { TerrainId } from './terrains';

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
  isSlamming: boolean;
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
  stumbleTimer: number;
  biteTimer: number;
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

export type CollectibleKind =
  | 'amber'
  | 'fruit'
  | 'shield'
  | 'magnet'
  | 'rocket'
  | 'heart'
  | 'clock'
  | 'fossil';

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
  shape: 'circle' | 'diamond' | 'dust' | 'star' | 'ring' | 'spark';
  rot?: number;
  vrot?: number;
  scaleEnd?: number;
  drag?: number;
  outline?: boolean;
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
    | 'magnet'
    | 'rocket'
    | 'heart'
    | 'clock'
    | 'shieldSmash'
    | 'milestone'
    | 'stumble'
    | 'roar'
    | 'nearMiss'
    | 'fossil'
    | 'rideStart'
    | 'countdown'
    | 'go'
    | 'geyser'
    | 'iceSlide'
    | 'rideVehicle'
    | 'vehicleWipeout'
    | 'slam'
    | 'spring'
    | 'gameover';
  pitchScale?: number;
}

export interface InputState {
  jumpHeld: boolean;
  duckHeld: boolean;
  jumpJustPressed: boolean;
  duckJustPressed: boolean;
  vehicleTrigger?: boolean;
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
  magnetDuration: number;
  rocketDuration: number;
  slowMoDuration: number;
  rideDuration: number;
  vehicleDuration: number;
  vehicleCooldown: number;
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
  fastFallVelocity: -1320,
  baseSpeed: 325,
  maxSpeed: 740,
  speedRampPerSec: 5.1,
  maxLives: 3,
  invulnDuration: 1.45,
  shieldDuration: 6.0,
  multiplierDuration: 7.0,
  magnetDuration: 7.5,
  rocketDuration: 4.5,
  slowMoDuration: 5.5,
  rideDuration: 5.0,
  vehicleDuration: 4.5,
  vehicleCooldown: 12.0,
  countdownDuration: 1.85,
  jumpBufferDuration: 0.16,
  coyoteDuration: 0.11,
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
  magnetsCollected: number;
  rocketsCollected: number;
  heartsCollected: number;
  slowMosCollected: number;
  shieldSmashes: number;
  jumpsCount: number;
  ducksCount: number;
  slamsCount: number;
  slamCrushes: number;
  magnetAmberCount: number;
  scoreMultiplier: number;
  multiplierTimer: number;
  shieldTimer: number;
  magnetTimer: number;
  rocketTimer: number;
  slowMoTimer: number;
  rageMeter: number;
  boostCharge: number;
  nearMissCount: number;
  nearMissBoostTimer: number;
  fossilCount: number;
  totalFossilsCollected: number;
  ridesTriggered: number;
  rideTimer: number;
  vehicleTimer: number;
  vehicleCooldown: number;
  vehicleWipeoutsLeft: number;
  vehicleId: string;
  inTunnel: boolean;
  onIce: boolean;
  iceSlideTimer: number;
  lives: number;
  speed: number;
  scrollX: number;
  nextObstacleDist: number;
  nextAmberDist: number;
  nextPowerupDist: number;
  nextFossilDist: number;
  nextShockwaveDist: number;
  nextRouteDist: number;
  nextHazardDist: number;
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
  shockwaves: Shockwave[];
  routes: RouteSegment[];
  hazards: BiomeHazard[];
  scenery: SceneryProp[];
  particles: Particle[];
  particleCursor: number;
  pops: FloatingPop[];
  popCursor: number;
  pendingSounds: SoundEvent[];
  reducedMotion: boolean;
  reducedShake: boolean;
  mode: GameMode;
  forcedTerrain: TerrainId | null;
  timeRemaining: number;
  timeUp: boolean;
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
  magnetTimer: number;
  magnetMax: number;
  rocketTimer: number;
  rocketMax: number;
  slowMoTimer: number;
  slowMoMax: number;
  rageMeter: number;
  boostCharge: number;
  fossilCount: number;
  rideTimer: number;
  rideMax: number;
  vehicleTimer: number;
  vehicleMax: number;
  vehicleCooldown: number;
  vehicleCooldownMax: number;
  vehicleWipeoutsLeft: number;
  nearMissCount: number;
  shieldSmashes: number;
  ridesTriggered: number;
  playTimeSec: number;
  highestScoreBiome: string;
  terrainId: string;
  terrainName: string;
  isChristmas: boolean;
  isDaily: boolean;
  dailyBest: number;
  isNewDailyBest: boolean;
  mode: GameMode;
  timeRemaining: number;
  timeUp: boolean;
  slamCrushes: number;
  bestTimeAttackScore: number;
  isNewTimeAttackBest: boolean;
}

export interface MilestoneBanner {
  id: number;
  kind: 'biome' | 'unlock' | 'record' | 'christmas' | 'streak';
  title: string;
  subtitle?: string;
  accent?: string;
  swatches?: string[];
}
