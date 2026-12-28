import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOSSIL_INITIAL_DIST,
  FOSSIL_MIN_GAP,
  POWERUP_ACTIVE_EXTRA_GAP,
  POWERUP_INITIAL_DIST,
  POWERUP_MIN_GAP,
  applyRunBoosters,
  createGameState,
  createObstacle,
  emitMilestoneBurst,
  emitPickupBurst,
  getMinimumReactionGap,
  getObstacleHitbox,
  getPlayerHitbox,
  rectsOverlap,
  shouldTriggerVehicle,
  startNewRun,
  stepGame,
} from './simulation';
import {
  BIOME_TRAITS,
  createBiomeHazard,
  GEYSER_BUBBLE_END,
  GEYSER_ERUPT_END,
  getBiomeTrait,
  getGeyserHitbox,
  getGeyserState,
  getIceSlideBonus,
  getSpringPadHitbox,
  isPlayerOnIcePatch,
  pickBiomeHazardKind,
} from './hazards';
import { GAME_CONFIG, type InputState } from './types';
import {
  claimAchievement,
  claimDailyQuest,
  claimLoginStreak,
  getDefaultProgress,
  grantChristmasFirstSkins,
  grantMilestoneRewards,
  normalizeProgress,
  purchaseUpgrade,
  serializeForCloud,
  spendPointsForBoosters,
  unlockItem,
} from './storage';
import {
  MAX_UPGRADE_LEVEL,
  getNextUpgradeCost,
  getTotalUpgradeLevels,
  getUpgradeBonuses,
} from './upgrades';
import {
  STREAK_REWARDS,
  getStreakStatus,
  shiftDateKey,
} from './streak';
import {
  DINO_SKINS,
  RIDEABLE_ITEMS,
  RIDEABLE_SKINS,
  RUNNER_OUTFITS,
  TRAIL_EFFECTS,
  getRideableById,
  getTrailById,
} from './catalog';
import {
  TIME_ATTACK_DURATION,
  formatTimeAttackClock,
  getBoostersTotalCost,
} from './modes';
import {
  CRATE_COST_AMBER,
  CRATE_COST_POINTS,
  getLockedPurchasableItems,
  openMysteryCrate,
  randomizeLoadout,
} from './crates';
import { getNextMilestone, MILESTONE_REWARDS } from './milestones';
import {
  ACHIEVEMENTS,
  countClaimableRewards,
  getDailyQuestsForDate,
  getTodayDateKey,
} from './quests';
import {
  CHRISTMAS_SCORE_THRESHOLD,
  getTerrainBlend,
  getTerrainForScore,
} from './terrains';
import { classifySwipe } from './input';
import { DAY_CYCLE_SECONDS, getTimeOfDayLighting, getWeatherState } from './atmosphere';
import {
  getActiveSupportFloor,
  getShockwaveHitbox,
  hasPickupInRange,
  isInsideTunnel,
} from './mechanics';
import { createSeededRng, getDailyDateKey, rankLeaderboardEntries } from './daily';
import {
  extractFirebaseErrorCode,
  getAuthErrorMessage,
  getCloudSyncErrorMessage,
} from './authErrors';
import {
  clampVolume,
  computeAmbientMix,
  formatVolumePercent,
  getEffectiveGain,
  parseStoredVolume,
} from './audioPrefs';

const NO_INPUT: InputState = {
  jumpHeld: false,
  duckHeld: false,
  jumpJustPressed: false,
  duckJustPressed: false,
};

const fixedRng = () => 0.42;

function advancePastCountdown(state: ReturnType<typeof createGameState>): void {
  startNewRun(state);
  // Advance past countdown in realistic 1/60s frames
  for (let i = 0; i < 140; i++) {
    stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  }
  assert.equal(state.countdownTimer, 0);
}

test('single jump prevents infinite mid-air jumping and lands smoothly', () => {
  const state = createGameState();
  advancePastCountdown(state);

  // Trigger jump
  stepGame(state, 1 / 60, { ...NO_INPUT, jumpHeld: true, jumpJustPressed: true }, fixedRng);
  assert.equal(state.player.isGrounded, false);
  assert.ok(state.player.yOffset > 0);
  const vyAfterJump = state.player.vy;

  // Attempt repeated mid-air jump — should NOT reset vy upwards
  stepGame(state, 1 / 60, { ...NO_INPUT, jumpHeld: true, jumpJustPressed: true }, fixedRng);
  assert.ok(state.player.vy < vyAfterJump);

  // Let gravity bring runner back to the ground
  for (let i = 0; i < 80; i++) {
    stepGame(state, 1 / 60, NO_INPUT, fixedRng);
    if (state.player.isGrounded) break;
  }
  assert.equal(state.player.isGrounded, true);
  assert.equal(state.player.yOffset, 0);
});

test('ducking shrinks player hitbox safely below overhead pterodactyl and vines', () => {
  const state = createGameState();
  advancePastCountdown(state);

  const ptero = createObstacle(1, 'pterodactyl', state.player.x - 20, fixedRng);
  const vine = createObstacle(2, 'vine', state.player.x - 20, fixedRng);

  const standingBox = getPlayerHitbox(state);
  assert.equal(rectsOverlap(standingBox, getObstacleHitbox(ptero)), true);
  assert.equal(rectsOverlap(standingBox, getObstacleHitbox(vine)), true);

  // Ducking
  stepGame(state, 1 / 60, { ...NO_INPUT, duckHeld: true, duckJustPressed: true }, fixedRng);
  const duckingBox = getPlayerHitbox(state);
  assert.equal(rectsOverlap(duckingBox, getObstacleHitbox(ptero)), false);
  assert.equal(rectsOverlap(duckingBox, getObstacleHitbox(vine)), false);
});

test('minimum reaction gap remains generous across difficulty speeds', () => {
  const slowGap = getMinimumReactionGap(GAME_CONFIG.baseSpeed, 60, 0);
  const fastGap = getMinimumReactionGap(GAME_CONFIG.maxSpeed, 60, 1);
  assert.ok(slowGap >= 420);
  assert.ok(fastGap >= 450);
  // Reaction window stays positive even at max speed
  assert.ok((fastGap - 60) / GAME_CONFIG.maxSpeed >= 0.6);
});

test('energy fruit doubles score rate and shield prevents damage while smashing obstacles', () => {
  const state = createGameState();
  advancePastCountdown(state);

  // Collect energy fruit directly
  state.pickups.push({
    id: 999,
    kind: 'fruit',
    x: state.player.x,
    yOffset: 40,
    collected: false,
    bobPhase: 0,
  });
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(state.scoreMultiplier, 2);
  assert.ok(state.multiplierTimer > 6);

  // Collect shield directly
  state.pickups.push({
    id: 1000,
    kind: 'shield',
    x: state.player.x,
    yOffset: 40,
    collected: false,
    bobPhase: 0,
  });
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.ok(state.shieldTimer > 5);

  const livesBefore = state.lives;
  const bonusBefore = state.bonusScore;
  // Place rock directly overlapping player — shield should smash it with bonus points, no life lost!
  state.obstacles.push(createObstacle(1001, 'rock', state.player.x - 10, fixedRng));
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(state.lives, livesBefore);
  assert.ok(state.bonusScore > bonusBefore);
});

test('magnet pulls nearby amber gems into the runner and tracks magnetAmberCount', () => {
  const state = createGameState();
  advancePastCountdown(state);

  // Collect magnet
  state.pickups.push({
    id: 2001,
    kind: 'magnet',
    x: state.player.x,
    yOffset: 40,
    collected: false,
    bobPhase: 0,
  });
  // Place an amber gem 180px ahead and high up so normal running wouldn't touch it
  state.pickups.push({
    id: 2002,
    kind: 'amber',
    x: state.player.x + 180,
    yOffset: 150,
    collected: false,
    bobPhase: 0,
  });

  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.ok(state.magnetTimer > 6);
  const startAmber = state.amberCollected;

  for (let i = 0; i < 45; i++) {
    stepGame(state, 1 / 60, NO_INPUT, fixedRng);
    if (state.amberCollected > startAmber) break;
  }
  assert.ok(state.amberCollected > startAmber);
  assert.ok(state.magnetAmberCount >= 1);
});

test('rocket boosts speed and smashes obstacles, heart heals up to maxLives, clock slows speed', () => {
  const state = createGameState();
  advancePastCountdown(state);

  // Test heart leaf healing capped at maxLives
  state.lives = 1;
  state.pickups.push({
    id: 3001,
    kind: 'heart',
    x: state.player.x,
    yOffset: 40,
    collected: false,
    bobPhase: 0,
  });
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(state.lives, 2);

  state.lives = GAME_CONFIG.maxLives;
  state.pickups.push({
    id: 3002,
    kind: 'heart',
    x: state.player.x,
    yOffset: 40,
    collected: false,
    bobPhase: 0,
  });
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(state.lives, GAME_CONFIG.maxLives);

  // Test clock slow-mo reduces speed significantly
  const baseDistanceBefore = state.distance;
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  const normalStepDist = state.distance - baseDistanceBefore;

  state.pickups.push({
    id: 3003,
    kind: 'clock',
    x: state.player.x,
    yOffset: 40,
    collected: false,
    bobPhase: 0,
  });
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.ok(state.slowMoTimer > 4);
  const slowBefore = state.distance;
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  const slowStepDist = state.distance - slowBefore;
  assert.ok(slowStepDist < normalStepDist * 0.75);

  // Test rocket dash boosts speed and smashes obstacles safely
  state.slowMoTimer = 0;
  state.pickups.push({
    id: 3004,
    kind: 'rocket',
    x: state.player.x,
    yOffset: 40,
    collected: false,
    bobPhase: 0,
  });
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.ok(state.rocketTimer > 3);
  const fastBefore = state.distance;
  const smashesBefore = state.shieldSmashes;
  const bonusBefore = state.bonusScore;
  const livesBefore = state.lives;
  state.obstacles.push(createObstacle(3005, 'rock', state.player.x - 10, fixedRng));
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  const fastStepDist = state.distance - fastBefore;
  assert.ok(fastStepDist > normalStepDist * 1.35);
  assert.equal(state.lives, livesBefore);
  assert.ok(state.shieldSmashes > smashesBefore);
  assert.ok(state.bonusScore > bonusBefore);
});

test('collisions drain vitality, grant brief invulnerability, and end in gameover at 0 lives', () => {
  const state = createGameState();
  advancePastCountdown(state);
  assert.equal(state.lives, GAME_CONFIG.maxLives);

  // Hit #1
  state.obstacles.push(createObstacle(10, 'rock', state.player.x - 10, fixedRng));
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(state.lives, GAME_CONFIG.maxLives - 1);
  assert.ok(state.player.invulnTimer > 1);

  // Hit during invulnerability grace period does NOT double-hit
  state.obstacles.push(createObstacle(11, 'rock', state.player.x - 10, fixedRng));
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(state.lives, GAME_CONFIG.maxLives - 1);

  // Clear hitstop & invulnerability, take remaining hits
  state.hitstopTimer = 0;
  state.player.invulnTimer = 0;
  state.obstacles.push(createObstacle(12, 'rock', state.player.x - 10, fixedRng));
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(state.lives, 1);

  state.hitstopTimer = 0;
  state.player.invulnTimer = 0;
  state.obstacles.push(createObstacle(13, 'rock', state.player.x - 10, fixedRng));
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(state.lives, 0);
  assert.equal(state.pendingGameOver, true);

  // Advance past gameover beat
  for (let i = 0; i < 40; i++) {
    stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  }
  assert.equal(state.phase, 'gameover');
  assert.ok(state.bestScore >= state.score);
});

test('unlocking outfits and dino skins works with points or amber and rejects unaffordable unlocks', () => {
  const start = getDefaultProgress();
  assert.equal(start.selectedOutfit, RUNNER_OUTFITS[0].id);
  assert.equal(start.selectedDino, DINO_SKINS[0].id);
  assert.equal(RUNNER_OUTFITS.length, 17);
  assert.equal(DINO_SKINS.length, 16);
  assert.equal(RIDEABLE_ITEMS.length, 5);
  assert.equal(RIDEABLE_SKINS.length, 6);

  // Cannot unlock berry outfit with 0 points or 0 amber
  assert.equal(unlockItem(start, 'outfit', 'berry', 'points'), null);
  assert.equal(unlockItem(start, 'outfit', 'berry', 'amber'), null);

  // Unlock with points
  const rich = { ...start, pointsBank: 600, amberBank: 20 };
  const afterOutfit = unlockItem(rich, 'outfit', 'berry', 'points');
  assert.ok(afterOutfit !== null);
  assert.equal(afterOutfit.pointsBank, 400);
  assert.equal(afterOutfit.selectedOutfit, 'berry');
  assert.ok(afterOutfit.unlockedOutfits.includes('berry'));

  // Unlock dino with amber
  const afterDino = unlockItem(afterOutfit, 'dino', 'volcano', 'amber');
  assert.ok(afterDino !== null);
  assert.equal(afterDino.amberBank, 12);
  assert.equal(afterDino.selectedDino, 'volcano');
  assert.ok(afterDino.unlockedDinos.includes('volcano'));

  // Exclusive First-to-10,000 skins cannot be bought with points or amber
  assert.equal(unlockItem(rich, 'outfit', 'northstar', 'points'), null);
  assert.equal(unlockItem(rich, 'outfit', 'northstar', 'amber'), null);
  assert.equal(unlockItem(rich, 'dino', 'frostrex', 'points'), null);
  assert.equal(unlockItem(rich, 'dino', 'frostrex', 'amber'), null);

  // Winner receives both skins cleanly via grantChristmasFirstSkins and can equip them
  const winner = grantChristmasFirstSkins(afterDino);
  assert.ok(winner.unlockedOutfits.includes('northstar'));
  assert.ok(winner.unlockedDinos.includes('frostrex'));
  const equipped = unlockItem(winner, 'outfit', 'northstar');
  assert.equal(equipped?.selectedOutfit, 'northstar');
});

test('terrains shift smoothly across 5 biomes and switch to Christmas Wonderland at 10,000', () => {
  assert.equal(getTerrainForScore(0), 'canyon');
  assert.equal(getTerrainForScore(650), 'jungle');
  assert.equal(getTerrainForScore(1250), 'volcano');
  assert.equal(getTerrainForScore(1850), 'glacier');
  assert.equal(getTerrainForScore(2450), 'twilight');
  assert.equal(getTerrainForScore(3050), 'canyon');

  // Christmas Wonderland triggers right at 10,000 with snow + stars + northern lights
  assert.equal(getTerrainForScore(CHRISTMAS_SCORE_THRESHOLD), 'christmas');
  const xmas = getTerrainBlend(CHRISTMAS_SCORE_THRESHOLD + 200);
  assert.equal(xmas.currentId, 'christmas');
  assert.equal(xmas.isChristmas, true);
  assert.equal(xmas.isWinter, true);
  assert.equal(xmas.palette.snowAmount, 1);
  assert.equal(xmas.palette.auroraAmount, 1);

  // Smooth transition window blends cleanly between Canyon and Jungle
  const midBlend = getTerrainBlend(520);
  assert.ok(midBlend.palette.skyTop !== getTerrainBlend(0).palette.skyTop);
  assert.ok(midBlend.palette.skyTop !== getTerrainBlend(650).palette.skyTop);
});

test('daily quests rotate deterministically, award points + amber, and prevent double claims', () => {
  const dateA = '2026-12-26';
  const questsA1 = getDailyQuestsForDate(dateA);
  const questsA2 = getDailyQuestsForDate(dateA);
  assert.equal(questsA1.length, 3);
  assert.deepEqual(
    questsA1.map((q) => q.id),
    questsA2.map((q) => q.id)
  );

  const q = questsA1[0];
  const progress = {
    ...getDefaultProgress(),
    dailyDate: dateA,
  };

  // Not yet complete -> cannot claim
  assert.equal(claimDailyQuest(progress, q.id), null);

  // Complete target
  progress.dailyStats[q.statKey] = q.target;
  const ach = ACHIEVEMENTS[0]; // runsCompleted >= 1
  progress.lifetimeStats.runsCompleted = 1;

  assert.equal(
    countClaimableRewards(
      progress.dailyDate,
      progress.dailyStats,
      progress.claimedDailyQuests,
      progress.lifetimeStats,
      progress.claimedAchievements,
      2
    ),
    2
  );

  const afterDaily = claimDailyQuest(progress, q.id);
  assert.ok(afterDaily !== null);
  assert.equal(afterDaily.pointsBank, q.rewardPoints);
  assert.equal(afterDaily.amberBank, q.rewardAmber);
  // Double-claim rejected
  assert.equal(claimDailyQuest(afterDaily, q.id), null);

  const afterAch = claimAchievement(afterDaily, ach.id);
  assert.ok(afterAch !== null);
  assert.equal(afterAch.pointsBank, q.rewardPoints + ach.rewardPoints);
  assert.equal(afterAch.amberBank, q.rewardAmber + ach.rewardAmber);
  assert.equal(claimAchievement(afterAch, ach.id), null);
});

test('normalizeProgress resets stale daily stats and serializes clean bounded cloud payloads', () => {
  const today = getTodayDateKey();
  const stale = normalizeProgress({
    displayName: '   Trail   Hero  ',
    bestScore: -50,
    pointsBank: 999999999,
    amberBank: 42.9,
    unlockedOutfits: ['scout', 'fake_outfit'],
    unlockedDinos: ['jungle', 'not_a_dino'],
    selectedOutfit: 'fake_outfit',
    dailyDate: '2020-01-01',
    dailyStats: { runsCompleted: 99 },
    claimedDailyQuests: ['dq_runs_3'],
    email: 'secret@example.com', // must never be kept
  });

  assert.equal(stale.displayName, 'Trail Hero');
  assert.equal(stale.bestScore, 0);
  assert.equal(stale.pointsBank, 10000000);
  assert.equal(stale.amberBank, 42);
  assert.deepEqual(stale.unlockedOutfits, ['scout']);
  assert.deepEqual(stale.unlockedDinos, ['jungle']);
  assert.equal(stale.selectedOutfit, 'scout');
  assert.equal(stale.dailyDate, today);
  assert.equal(stale.dailyStats.runsCompleted, 0);
  assert.deepEqual(stale.claimedDailyQuests, []);

  const payload = serializeForCloud(stale);
  assert.equal('email' in payload, false);
  assert.equal(payload.dailyDate, today);
});

test('classifySwipe detects swipe up, swipe down, quick tap, and rejects horizontal drags', () => {
  assert.equal(classifySwipe(4, -52, 120), 'jump');
  assert.equal(classifySwipe(-6, 48, 140), 'duck');
  assert.equal(classifySwipe(8, 10, 110), 'tap');
  assert.equal(classifySwipe(80, 10, 180), null);
  assert.equal(classifySwipe(5, 6, 450), null);
});

test('forgiving jump buffer launches on landing, coyote time works, and reducedShake caps impact shake', () => {
  const state = createGameState();
  state.reducedShake = true;
  advancePastCountdown(state);
  assert.equal(state.reducedShake, true);

  // Jump up, press jump again while just above ground so input buffer fires on landing
  stepGame(state, 1 / 60, { ...NO_INPUT, jumpHeld: true, jumpJustPressed: true }, fixedRng);
  for (let i = 0; i < 65; i++) {
    stepGame(state, 1 / 60, NO_INPUT, fixedRng);
    if (state.player.yOffset < 18 && state.player.vy < 0) {
      stepGame(state, 1 / 60, { ...NO_INPUT, jumpHeld: true, jumpJustPressed: true }, fixedRng);
      break;
    }
  }
  const jumpsBeforeLand = state.jumpsCount;
  for (let i = 0; i < 15; i++) {
    stepGame(state, 1 / 60, { ...NO_INPUT, jumpHeld: true }, fixedRng);
  }
  assert.ok(state.jumpsCount > jumpsBeforeLand);

  // Verify reducedShake sharply caps trauma on obstacle collision
  state.hitstopTimer = 0;
  state.player.invulnTimer = 0;
  state.player.yOffset = 0;
  state.player.isGrounded = true;
  state.obstacles.push(createObstacle(5001, 'rock', state.player.x - 10, fixedRng));
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.ok(state.shakeTrauma <= 0.16);
});

test('day/sunset/night cycle transitions smoothly with bounded lighting and night rim glow', () => {
  const day = getTimeOfDayLighting(0);
  assert.equal(day.phase, 'day');
  assert.equal(day.nightAmount, 0);

  const sunset = getTimeOfDayLighting(DAY_CYCLE_SECONDS * 0.43);
  assert.equal(sunset.phase, 'sunset');
  assert.ok(sunset.sunsetAmount > 0.5);
  assert.ok(sunset.rimGlowAlpha > 0.2);

  const night = getTimeOfDayLighting(DAY_CYCLE_SECONDS * 0.7);
  assert.equal(night.phase, 'night');
  assert.ok(night.nightAmount > 0.8);
  assert.ok(night.moonAlpha > 0.8);
  assert.ok(night.rimGlowAlpha > 0.6);

  const dawn = getTimeOfDayLighting(DAY_CYCLE_SECONDS * 0.91);
  assert.equal(dawn.phase, 'dawn');
  assert.ok(dawn.sunsetAmount > 0.4);

  // Sample entire cycle to guarantee finite bounded outputs
  for (let i = 0; i <= 24; i++) {
    const l = getTimeOfDayLighting((i / 24) * DAY_CYCLE_SECONDS);
    assert.ok(l.nightAmount >= 0 && l.nightAmount <= 1);
    assert.ok(l.sunsetAmount >= 0 && l.sunsetAmount <= 1);
    assert.ok(l.sunArc >= 0 && l.sunArc <= 1);
    assert.ok(l.moonAlpha >= 0 && l.moonAlpha <= 1);
    assert.ok(l.rimGlowAlpha >= 0 && l.rimGlowAlpha <= 1);
    assert.ok(l.worldWashAlpha <= 0.35);
  }
});

test('weather stays clear during intro and winter biomes, casts ash in volcano and dust gusts in canyon', () => {
  assert.equal(getWeatherState(4, 'canyon').kind, 'clear');
  assert.equal(getWeatherState(20, 'christmas').kind, 'clear');
  assert.equal(getWeatherState(20, 'glacier').kind, 'clear');

  const ash = getWeatherState(20, 'volcano');
  assert.equal(ash.kind, 'ash');
  assert.ok(ash.intensity > 0.25 && ash.intensity <= 1);

  const dust = getWeatherState(14.5, 'canyon');
  assert.equal(dust.kind, 'dust');
  assert.ok(dust.intensity > 0.4 && dust.intensity <= 1);

  const clearGap = getWeatherState(28, 'canyon');
  assert.equal(clearGap.kind, 'clear');
});

test('grounded running spawns pooled footstep dust, rocket triggers dino stumble, and defeat triggers dino bite', () => {
  const state = createGameState();
  advancePastCountdown(state);

  // Clear pool, then run grounded for several frames to cross stride contact phases
  for (const p of state.particles) p.active = false;
  for (let i = 0; i < 30; i++) {
    stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  }
  const activeDust = state.particles.filter((p) => p.active && p.shape === 'dust').length;
  assert.ok(activeDust > 0);
  assert.equal(state.particles.length, 160);

  // Rocket pushback triggers expressive dino stumble recoil
  state.pickups.push({
    id: 6001,
    kind: 'rocket',
    x: state.player.x,
    yOffset: 40,
    collected: false,
    bobPhase: 0,
  });
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.ok(state.dino.stumbleTimer > 0.4);

  // Final hit triggers expressive dino bite lunge
  state.lives = 1;
  state.rocketTimer = 0;
  state.hitstopTimer = 0;
  state.player.invulnTimer = 0;
  state.obstacles.push(createObstacle(6002, 'rock', state.player.x - 10, fixedRng));
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(state.pendingGameOver, true);
  assert.ok(state.dino.biteTimer > 0.3);
});

test('near-miss charges boost surge, cools rage, and pushes T-Rex back when reaching 100%', () => {
  const state = createGameState();
  advancePastCountdown(state);
  state.rageMeter = 50;
  state.boostCharge = 70;
  state.dino.targetCloseness = 0.65;

  // Position rock right behind player threshold so next step marks it passed closely
  const obs = createObstacle(7101, 'rock', state.player.x - 18 - 44, fixedRng);
  obs.width = 48;
  obs.height = 42;
  state.obstacles.push(obs);
  // Place player just slightly above rock top for clean near-miss clearance
  state.player.yOffset = 46;
  state.player.isGrounded = false;
  state.player.vy = 120;

  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.ok(state.nearMissCount >= 1);
  assert.ok(state.nearMissBoostTimer > 1.5);
  assert.ok(state.rageMeter < 20);
  assert.ok(state.dino.targetCloseness < 0.45);
});

test('Echo Canyon shockwaves require jump for low wave and duck for high wave', () => {
  const state = createGameState();
  advancePastCountdown(state);
  const lowWave = {
    id: 7201,
    x: state.player.x - 10,
    kind: 'low' as const,
    yOffset: 0,
    width: 34,
    height: 46,
    speedBonus: 200,
    hit: false,
    passed: false,
    phase: 0,
  };
  const highWave = {
    id: 7202,
    x: state.player.x - 10,
    kind: 'high' as const,
    yOffset: 48,
    width: 34,
    height: 62,
    speedBonus: 200,
    hit: false,
    passed: false,
    phase: 0,
  };

  // Standing player gets hit by both
  const standBox = getPlayerHitbox(state);
  assert.equal(rectsOverlap(standBox, getShockwaveHitbox(lowWave, GAME_CONFIG.groundY)), true);
  assert.equal(rectsOverlap(standBox, getShockwaveHitbox(highWave, GAME_CONFIG.groundY)), true);

  // Ducking dodges high wave cleanly
  stepGame(state, 1 / 60, { ...NO_INPUT, duckHeld: true, duckJustPressed: true }, fixedRng);
  const duckBox = getPlayerHitbox(state);
  assert.equal(rectsOverlap(duckBox, getShockwaveHitbox(highWave, GAME_CONFIG.groundY)), false);

  // Jumping clears low wave cleanly
  state.player.isDucking = false;
  state.player.isGrounded = false;
  state.player.yOffset = 75;
  const jumpBox = getPlayerHitbox(state);
  assert.equal(rectsOverlap(jumpBox, getShockwaveHitbox(lowWave, GAME_CONFIG.groundY)), false);
});

test('high ledge supports runner landing and low tunnel detection works cleanly', () => {
  const routes = [
    {
      id: 7301,
      x: 200,
      width: 600,
      ledgeY: 128,
      tunnelHeight: 96,
      hasEnteredLedge: false,
      hasEnteredTunnel: false,
    },
  ];
  assert.equal(getActiveSupportFloor(350, 134, 122, routes), 128);
  assert.equal(getActiveSupportFloor(350, 60, 50, routes), 0);
  assert.equal(getActiveSupportFloor(900, 128, 120, routes), 0);
  assert.equal(isInsideTunnel(350, 0, routes), true);
  assert.equal(isInsideTunnel(350, 128, routes), false);
});

test('collecting 3 fossils triggers Turn the Tables T-Rex ride that smashes obstacles and ends safely', () => {
  const state = createGameState();
  advancePastCountdown(state);
  state.rageMeter = 80;

  for (let i = 0; i < 3; i++) {
    state.pickups.push({
      id: 7400 + i,
      kind: 'fossil',
      x: state.player.x,
      yOffset: 40,
      collected: false,
      bobPhase: 0,
    });
    stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  }
  assert.equal(state.fossilCount, 0);
  assert.ok(state.rideTimer > 4.5);
  assert.equal(state.rageMeter, 0);

  // Smash obstacle safely while riding T-Rex for +60 bonus
  const livesBefore = state.lives;
  const bonusBefore = state.bonusScore;
  state.obstacles.push(createObstacle(7499, 'rock', state.player.x - 10, fixedRng));
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(state.lives, livesBefore);
  assert.ok(state.bonusScore >= bonusBefore + 60);

  // Expire rideTimer cleanly -> safe drop-off grants invulnerability
  state.hitstopTimer = 0;
  state.rideTimer = 0.01;
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(state.rideTimer, 0);
  assert.ok(state.player.invulnTimer >= 1.2);
});

test('Daily Canyon seeded PRNG is deterministic per date and spawns identical layouts', () => {
  const todayKey = getDailyDateKey(new Date('2026-12-26T12:00:00Z'));
  const rngA = createSeededRng(`canyon-daily-${todayKey}`);
  const rngB = createSeededRng(`canyon-daily-${todayKey}`);
  const rngOtherDay = createSeededRng('canyon-daily-2026-12-27');

  const seqA = Array.from({ length: 8 }, () => rngA());
  const seqB = Array.from({ length: 8 }, () => rngB());
  const seqOther = Array.from({ length: 8 }, () => rngOtherDay());
  assert.deepEqual(seqA, seqB);
  assert.notDeepEqual(seqA, seqOther);
  for (const n of seqA) {
    assert.ok(n >= 0 && n < 1);
  }

  const run1 = createGameState();
  const run2 = createGameState();
  const simRng1 = createSeededRng(`canyon-daily-${todayKey}`);
  const simRng2 = createSeededRng(`canyon-daily-${todayKey}`);
  startNewRun(run1);
  startNewRun(run2);
  for (let i = 0; i < 420; i++) {
    stepGame(run1, 1 / 60, NO_INPUT, simRng1);
    stepGame(run2, 1 / 60, NO_INPUT, simRng2);
  }
  assert.ok(run1.obstacles.length > 0);
  assert.deepEqual(
    run1.obstacles.map((o) => ({ kind: o.kind, x: Math.round(o.x), yOffset: o.yOffset })),
    run2.obstacles.map((o) => ({ kind: o.kind, x: Math.round(o.x), yOffset: o.yOffset }))
  );
  assert.deepEqual(
    run1.pickups.map((p) => ({ kind: p.kind, x: Math.round(p.x), yOffset: p.yOffset })),
    run2.pickups.map((p) => ({ kind: p.kind, x: Math.round(p.x), yOffset: p.yOffset }))
  );
});

test('mission achievements unlock character outfits and dino skins without touching exclusive skins', () => {
  const base = getDefaultProgress();
  assert.equal(base.unlockedOutfits.includes('berry'), false);
  assert.equal(base.unlockedDinos.includes('volcano'), false);

  base.lifetimeStats.runsCompleted = 1;
  base.lifetimeStats.totalObstaclesDodged = 75;

  const afterFirst = claimAchievement(base, 'ach_first_run');
  assert.ok(afterFirst !== null);
  assert.ok(afterFirst.unlockedOutfits.includes('berry'));
  assert.equal(afterFirst.unlockedOutfits.includes('northstar'), false);
  assert.equal(claimAchievement(afterFirst, 'ach_first_run'), null);

  const afterAce = claimAchievement(afterFirst, 'ach_dodge_75');
  assert.ok(afterAce !== null);
  assert.ok(afterAce.unlockedDinos.includes('volcano'));
  assert.equal(afterAce.unlockedDinos.includes('frostrex'), false);
});

test('power-ups and fossils stay generously spaced and never cluster onto nearby pickups', () => {
  assert.ok(POWERUP_INITIAL_DIST >= 3000);
  assert.ok(POWERUP_MIN_GAP >= 4000);
  assert.ok(FOSSIL_INITIAL_DIST >= 2200);
  assert.ok(FOSSIL_MIN_GAP >= 2200);

  assert.equal(
    hasPickupInRange(1000, 1400, [
      { x: 1200, collected: false },
    ]),
    true
  );
  assert.equal(
    hasPickupInRange(1000, 1400, [
      { x: 1200, collected: true },
    ]),
    false
  );
  assert.equal(
    hasPickupInRange(1000, 1400, [
      { x: 1800, collected: false },
    ]),
    false
  );

  // Confirm active buff pushes the next power-up gap even further out
  const state = createGameState();
  advancePastCountdown(state);
  state.obstacles = [];
  state.pickups = [];
  state.shieldTimer = 4;
  state.nextPowerupDist = 1;
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.ok(state.nextPowerupDist >= POWERUP_MIN_GAP + POWERUP_ACTIVE_EXTRA_GAP - 20);
});

test('auth error formatting surfaces exact Firebase Auth and Firestore causes', () => {
  assert.equal(extractFirebaseErrorCode({ code: 'auth/unauthorized-domain' }), 'auth/unauthorized-domain');
  assert.equal(
    extractFirebaseErrorCode(new Error('Firebase: Error (auth/popup-blocked).')),
    'auth/popup-blocked'
  );
  assert.equal(getAuthErrorMessage({ code: 'auth/popup-closed-by-user' }), null);
  assert.equal(getAuthErrorMessage({ code: 'auth/cancelled-popup-request' }), null);

  const unauthMsg = getAuthErrorMessage({ code: 'auth/unauthorized-domain' }, 'localhost');
  assert.ok(unauthMsg && unauthMsg.includes('localhost') && unauthMsg.includes('Authorized domains'));

  const blockedMsg = getAuthErrorMessage({ code: 'auth/popup-blocked' });
  assert.ok(blockedMsg && blockedMsg.toLowerCase().includes('popup'));

  const disabledMsg = getAuthErrorMessage({ code: 'auth/operation-not-allowed' });
  assert.ok(disabledMsg && disabledMsg.includes('Sign-in method'));

  const quotaMsg = getCloudSyncErrorMessage(new Error('Quota exceeded.'), 'save');
  assert.ok(quotaMsg.toLowerCase().includes('quota'));

  const permMsg = getCloudSyncErrorMessage(new Error('Missing or insufficient permissions.'), 'load');
  assert.ok(permMsg.toLowerCase().includes('permission'));
});

test('vibrant pickup and milestone bursts emit rings, stars, sparks, and outlined hero effects', () => {
  const state = createGameState();
  advancePastCountdown(state);

  // Amber burst
  emitPickupBurst(state, 400, 380, 'amber', fixedRng);
  const amberActive = state.particles.filter((p) => p.active);
  assert.ok(amberActive.length >= 16);
  assert.ok(amberActive.some((p) => p.shape === 'ring'));
  assert.ok(amberActive.some((p) => p.shape === 'star'));
  assert.ok(amberActive.some((p) => p.shape === 'spark'));
  assert.ok(amberActive.some((p) => p.outline === true));

  // Fruit burst (double ring + larger particle fountain)
  state.particles.forEach((p) => { p.active = false; });
  emitPickupBurst(state, 420, 360, 'fruit', fixedRng);
  const fruitActive = state.particles.filter((p) => p.active);
  assert.equal(fruitActive.filter((p) => p.shape === 'ring').length, 2);
  assert.ok(fruitActive.length >= 24);

  // Rocket power-up burst
  state.particles.forEach((p) => { p.active = false; });
  emitPickupBurst(state, 420, 360, 'rocket', fixedRng);
  const rocketActive = state.particles.filter((p) => p.active);
  assert.equal(rocketActive.filter((p) => p.shape === 'ring').length, 2);
  assert.ok(rocketActive.length >= 26);

  // Major milestone burst spawns rainbow-gold confetti stars + double halo rings
  state.particles.forEach((p) => { p.active = false; });
  emitMilestoneBurst(state, 360, 380, true, fixedRng);
  const msActive = state.particles.filter((p) => p.active);
  assert.equal(msActive.filter((p) => p.shape === 'ring').length, 2);
  assert.ok(msActive.length >= 30);
});

test('exclusive milestone rewards cannot be bought, unlock at exact thresholds, and never grant Christmas skins', () => {
  const rich = {
    ...getDefaultProgress(),
    pointsBank: 99999,
    amberBank: 9999,
  };

  // Milestone-exclusive skins must not be purchasable with points or amber
  assert.equal(unlockItem(rich, 'outfit', 'canyon_ace', 'points'), null);
  assert.equal(unlockItem(rich, 'outfit', 'canyon_ace', 'amber'), null);
  assert.equal(unlockItem(rich, 'dino', 'obsidian', 'points'), null);
  assert.equal(unlockItem(rich, 'outfit', 'nebula', 'points'), null);
  assert.equal(unlockItem(rich, 'dino', 'prismatic', 'amber'), null);

  assert.equal(getNextMilestone(0)?.score, 500);
  assert.equal(getNextMilestone(600)?.score, 1500);
  assert.equal(getNextMilestone(5000), null);

  // Crossing 500 unlocks Golden Pioneer + bonus pts/amber
  const base = getDefaultProgress();
  const r1 = grantMilestoneRewards(base, 500, true);
  assert.equal(r1.unlocked.length, 1);
  assert.equal(r1.unlocked[0].rewardId, 'canyon_ace');
  assert.ok(r1.progress.unlockedOutfits.includes('canyon_ace'));
  assert.equal(r1.progress.pointsBank, MILESTONE_REWARDS[0].bonusPoints);
  assert.equal(r1.progress.amberBank, MILESTONE_REWARDS[0].bonusAmber);
  assert.equal(r1.progress.unlockedOutfits.includes('northstar'), false);
  assert.equal(r1.progress.unlockedDinos.includes('frostrex'), false);

  // Idempotent: re-running at 500 grants nothing again
  const rRepeat = grantMilestoneRewards(r1.progress, 500, true);
  assert.equal(rRepeat.unlocked.length, 0);
  assert.equal(rRepeat.progress.pointsBank, r1.progress.pointsBank);

  // Retroactive skin-only unlock at 5,000 grants remaining skins with zero bonus duplication
  const rAll = grantMilestoneRewards(r1.progress, 5000, false);
  assert.equal(rAll.unlocked.length, 3);
  assert.ok(rAll.progress.unlockedDinos.includes('obsidian'));
  assert.ok(rAll.progress.unlockedOutfits.includes('nebula'));
  assert.ok(rAll.progress.unlockedDinos.includes('prismatic'));
  assert.equal(rAll.progress.pointsBank, r1.progress.pointsBank);
});

test('audio volume helpers clamp, parse, format, and apply mute cleanly', () => {
  assert.equal(clampVolume(-0.5), 0);
  assert.equal(clampVolume(1.5), 1);
  assert.equal(clampVolume(0.42), 0.42);
  assert.equal(clampVolume(Number.NaN), 1);
  assert.equal(clampVolume(Number.POSITIVE_INFINITY, 0.7), 0.7);

  assert.equal(parseStoredVolume(null), 1);
  assert.equal(parseStoredVolume(''), 1);
  assert.equal(parseStoredVolume('abc', 0.8), 0.8);
  assert.equal(parseStoredVolume('0.65'), 0.65);
  assert.equal(parseStoredVolume('2'), 1);
  assert.equal(parseStoredVolume('-1'), 0);

  assert.equal(formatVolumePercent(0), '0%');
  assert.equal(formatVolumePercent(0.75), '75%');
  assert.equal(formatVolumePercent(1), '100%');
  assert.equal(formatVolumePercent(1.2), '100%');

  assert.equal(getEffectiveGain(0.8, true), 0);
  assert.equal(getEffectiveGain(0.8, false), 0.8);
  assert.equal(getEffectiveGain(0, false), 0);
});

test('ambient weather audio mix adapts smoothly across biomes and weather intensities', () => {
  const calm = computeAmbientMix('clear', 0, 'canyon');
  const dust = computeAmbientMix('dust', 0.8, 'canyon');
  const ash = computeAmbientMix('ash', 0.7, 'volcano');
  const snow = computeAmbientMix('clear', 0, 'christmas');

  assert.equal(calm.profile, 'breeze');
  assert.equal(dust.profile, 'dust');
  assert.equal(ash.profile, 'ash');
  assert.equal(snow.profile, 'snow');
  assert.ok(dust.gain > calm.gain);
  assert.ok(ash.gain > calm.gain);
  assert.ok(snow.frequency > dust.frequency);
  assert.ok(dust.gain <= 0.15 && ash.gain <= 0.15 && snow.gain <= 0.15);
});

test('Daily Canyon leaderboard ranks highest score first, breaks ties by earliest time, and flags current user', () => {
  const ranked = rankLeaderboardEntries(
    [
      { ownerId: 'u2', displayName: 'Kai', score: 1200, selectedOutfit: 'explorer', selectedDino: 'classic', updatedAtMs: 500 },
      { ownerId: 'u1', displayName: 'Ava', score: 1500, selectedOutfit: 'berry', selectedDino: 'volcano', updatedAtMs: 900 },
      { ownerId: 'u3', displayName: 'Leo', score: 1200, selectedOutfit: 'nebula', selectedDino: 'obsidian', updatedAtMs: 200 },
    ],
    'u2'
  );
  assert.deepEqual(
    ranked.map((r) => ({ ownerId: r.ownerId, rank: r.rank, isMe: r.isMe })),
    [
      { ownerId: 'u1', rank: 1, isMe: false },
      { ownerId: 'u3', rank: 2, isMe: false },
      { ownerId: 'u2', rank: 3, isMe: true },
    ]
  );
});

test('lava geyser follows bubbling -> erupting (lethal) -> cooling (safe) cycle with bounded ratios', () => {
  const bubbling = getGeyserState(0.5, 0);
  assert.equal(bubbling.phase, 'bubbling');
  assert.equal(bubbling.lethal, false);
  assert.ok(bubbling.warnRatio >= 0.25 && bubbling.warnRatio <= 1);

  const erupting = getGeyserState(GEYSER_BUBBLE_END + 0.45, 0);
  assert.equal(erupting.phase, 'erupting');
  assert.equal(erupting.lethal, true);
  assert.ok(erupting.heightRatio > 0.85 && erupting.heightRatio <= 1);

  const cooling = getGeyserState(GEYSER_ERUPT_END + 0.35, 0);
  assert.equal(cooling.phase, 'cooling');
  assert.equal(cooling.lethal, false);
  assert.ok(cooling.heightRatio >= 0 && cooling.heightRatio < 0.2);

  const geyser = createBiomeHazard(9001, 'lava_geyser', 400, fixedRng);
  assert.equal(getGeyserHitbox(geyser, bubbling, GAME_CONFIG.groundY), null);
  assert.equal(getGeyserHitbox(geyser, cooling, GAME_CONFIG.groundY), null);
  const hotBox = getGeyserHitbox(geyser, erupting, GAME_CONFIG.groundY);
  assert.ok(hotBox !== null && hotBox.h > 60 && hotBox.w > 20);
});

test('pickBiomeHazardKind respects warm-up window and picks biome-authentic hazards', () => {
  assert.equal(pickBiomeHazardKind('volcano', 50, 2, fixedRng), null);
  assert.equal(pickBiomeHazardKind('volcano', 1300, 15, () => 0.9), 'lava_geyser');
  assert.equal(pickBiomeHazardKind('glacier', 1900, 20, () => 0.9), 'ice_patch');
  assert.equal(pickBiomeHazardKind('christmas', 10200, 40, () => 0.9), 'ice_patch');
  assert.equal(pickBiomeHazardKind('canyon', 300, 12, () => 0.1), 'spring_pad');
  assert.equal(pickBiomeHazardKind('jungle', 700, 14, () => 0.9), null);
  assert.equal(pickBiomeHazardKind('canyon', 300, 12, () => 0.7), 'spring_pad');
});

test('ice slide boosts speed and jump without damaging runner, and erupting lava geyser respects shield', () => {
  assert.deepEqual(getIceSlideBonus(false), { speedMult: 1, jumpMult: 1 });
  const boost = getIceSlideBonus(true);
  assert.ok(boost.speedMult > 1.1 && boost.jumpMult > 1.05);

  const state = createGameState();
  advancePastCountdown(state);
  const ice = createBiomeHazard(9101, 'ice_patch', state.player.x - 40, fixedRng);
  state.hazards.push(ice);
  assert.equal(isPlayerOnIcePatch(state.player.x, 0, true, state.hazards), true);
  assert.equal(isPlayerOnIcePatch(state.player.x, 40, false, state.hazards), false);

  const livesBefore = state.lives;
  const bonusBefore = state.bonusScore;
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(state.onIce, true);
  assert.equal(state.lives, livesBefore);
  assert.ok(state.bonusScore >= bonusBefore + 15);
  assert.ok(state.iceSlideTimer > 0);

  // Shield safely quenches an erupting lava geyser and grants bonus points
  state.hazards.length = 0;
  state.shieldTimer = 4;
  state.player.invulnTimer = 0;
  state.player.yOffset = 0;
  state.elapsedTime = GEYSER_BUBBLE_END + 0.45;
  const geyser = createBiomeHazard(9102, 'lava_geyser', state.player.x - 24, () => 0);
  geyser.animOffset = 0;
  state.hazards.push(geyser);
  const bonusBeforeQuench = state.bonusScore;
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(state.lives, livesBefore);
  assert.ok(state.bonusScore >= bonusBeforeQuench + 35);
});

test('new outfits, dinos, rideable items, and rideable skins unlock with points or stars and normalize safely', () => {
  const start = getDefaultProgress();
  assert.equal(start.selectedVehicle, 'skateboard');
  assert.equal(start.selectedVehicleSkin, 'classic');
  assert.deepEqual(start.unlockedVehicles, ['skateboard']);
  assert.deepEqual(start.unlockedVehicleSkins, ['classic']);

  // Cannot unlock unaffordable rideable or skin
  assert.equal(unlockItem(start, 'vehicle', 'toilet', 'points'), null);
  assert.equal(unlockItem(start, 'vehicleSkin', 'rainbow', 'amber'), null);

  const rich = { ...start, pointsBank: 6000, amberBank: 160 };
  const afterCowboy = unlockItem(rich, 'outfit', 'cowboy', 'points');
  assert.ok(afterCowboy && afterCowboy.unlockedOutfits.includes('cowboy'));
  assert.equal(afterCowboy.selectedOutfit, 'cowboy');

  const afterMagma = unlockItem(afterCowboy, 'dino', 'magma', 'amber');
  assert.ok(afterMagma && afterMagma.unlockedDinos.includes('magma'));
  assert.equal(afterMagma.selectedDino, 'magma');

  const afterToilet = unlockItem(afterMagma, 'vehicle', 'toilet', 'points');
  assert.ok(afterToilet && afterToilet.unlockedVehicles.includes('toilet'));
  assert.equal(afterToilet.selectedVehicle, 'toilet');

  const afterRainbow = unlockItem(afterToilet, 'vehicleSkin', 'rainbow', 'amber');
  assert.ok(afterRainbow && afterRainbow.unlockedVehicleSkins.includes('rainbow'));
  assert.equal(afterRainbow.selectedVehicleSkin, 'rainbow');

  // Invalid IDs stripped cleanly during normalizeProgress
  const normalized = normalizeProgress({
    unlockedVehicles: ['skateboard', 'toilet', 'jetpack_fake'],
    selectedVehicle: 'jetpack_fake',
    unlockedVehicleSkins: ['classic', 'rainbow', 'fake_paint'],
    selectedVehicleSkin: 'rainbow',
  });
  assert.deepEqual(normalized.unlockedVehicles, ['skateboard', 'toilet']);
  assert.equal(normalized.selectedVehicle, 'skateboard');
  assert.deepEqual(normalized.unlockedVehicleSkins, ['classic', 'rainbow']);
  assert.equal(normalized.selectedVehicleSkin, 'rainbow');

  const payload = serializeForCloud(normalized);
  assert.deepEqual(payload.unlockedVehicles, ['skateboard', 'toilet']);
  assert.equal(payload.selectedVehicleSkin, 'rainbow');
});

test('shouldTriggerVehicle fires on Up+Down chord or explicit button trigger', () => {
  assert.equal(shouldTriggerVehicle(NO_INPUT), false);
  assert.equal(shouldTriggerVehicle({ ...NO_INPUT, jumpHeld: true, jumpJustPressed: true }), false);
  assert.equal(shouldTriggerVehicle({ ...NO_INPUT, duckHeld: true, duckJustPressed: true }), false);
  // Both held, but neither freshly pressed -> false
  assert.equal(shouldTriggerVehicle({ ...NO_INPUT, jumpHeld: true, duckHeld: true }), false);
  // Up+Down chord pressed together -> true!
  assert.equal(
    shouldTriggerVehicle({
      ...NO_INPUT,
      jumpHeld: true,
      duckHeld: true,
      jumpJustPressed: true,
      duckJustPressed: true,
    }),
    true
  );
  // Holding one then pressing the other -> true!
  assert.equal(
    shouldTriggerVehicle({
      ...NO_INPUT,
      jumpHeld: true,
      duckHeld: true,
      duckJustPressed: true,
    }),
    true
  );
  // Mobile/HUD button trigger -> true!
  assert.equal(shouldTriggerVehicle({ ...NO_INPUT, vehicleTrigger: true }), true);
});

test('rideable boosts speed, suppresses accidental frame-0 jump, and absorbs 1 hit as a wipeout', () => {
  const state = createGameState();
  advancePastCountdown(state);
  assert.equal(state.vehicleTimer, 0);
  assert.equal(state.vehicleCooldown, 0);

  // Measure normal single-frame distance
  const baseDistBefore = state.distance;
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  const normalStep = state.distance - baseDistBefore;

  // Activate rideable via Up+Down chord
  stepGame(
    state,
    1 / 60,
    {
      ...NO_INPUT,
      jumpHeld: true,
      duckHeld: true,
      jumpJustPressed: true,
      duckJustPressed: true,
    },
    fixedRng
  );
  assert.ok(state.vehicleTimer > GAME_CONFIG.vehicleDuration - 0.1);
  assert.ok(state.vehicleCooldown > 0);
  // No accidental jump on activation frame
  assert.equal(state.player.yOffset, 0);
  assert.equal(state.player.isGrounded, true);

  // Speed boost while riding
  const rideDistBefore = state.distance;
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  const rideStep = state.distance - rideDistBefore;
  assert.ok(rideStep > normalStep * 1.15);

  // Obstacle hit while riding triggers wipeout with zero life lost and grants invulnerability
  const livesBefore = state.lives;
  state.obstacles.push(createObstacle(9501, 'rock', state.player.x - 10, fixedRng));
  stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(state.lives, livesBefore);
  assert.equal(state.vehicleTimer, 0);
  assert.ok(state.player.invulnTimer >= 1.0);
});

test('unique rideable perks give Scooter fast cooldown, Unicycle star magnet, Cart double bumper, and Throne flush smash', () => {
  const scooter = getRideableById('scooter');
  const unicycle = getRideableById('unicycle');
  const cart = getRideableById('shoppingcart');
  const throne = getRideableById('toilet');

  // Scooter: fast cooldown
  const s1 = createGameState();
  advancePastCountdown(s1);
  stepGame(s1, 1 / 60, { ...NO_INPUT, vehicleTrigger: true }, fixedRng, GAME_CONFIG, scooter);
  assert.ok(s1.vehicleCooldown <= 8.6 && s1.vehicleCooldown > 8.3);

  // Unicycle: pulls nearby amber star without magnet pickup
  const s2 = createGameState();
  advancePastCountdown(s2);
  stepGame(s2, 1 / 60, { ...NO_INPUT, vehicleTrigger: true }, fixedRng, GAME_CONFIG, unicycle);
  s2.pickups.push({
    id: 9601,
    kind: 'amber',
    x: s2.player.x + 160,
    yOffset: 120,
    collected: false,
    bobPhase: 0,
  });
  const startAmber = s2.amberCollected;
  for (let i = 0; i < 40; i++) {
    stepGame(s2, 1 / 60, NO_INPUT, fixedRng, GAME_CONFIG, unicycle);
    if (s2.amberCollected > startAmber) break;
  }
  assert.ok(s2.amberCollected > startAmber);

  // Canyon Cart: absorbs 2 hits before ending ride!
  const s3 = createGameState();
  advancePastCountdown(s3);
  stepGame(s3, 1 / 60, { ...NO_INPUT, vehicleTrigger: true }, fixedRng, GAME_CONFIG, cart);
  assert.equal(s3.vehicleWipeoutsLeft, 2);
  const livesCart = s3.lives;
  s3.obstacles.push(createObstacle(9602, 'rock', s3.player.x - 10, fixedRng));
  stepGame(s3, 1 / 60, NO_INPUT, fixedRng, GAME_CONFIG, cart);
  assert.equal(s3.lives, livesCart);
  assert.equal(s3.vehicleWipeoutsLeft, 1);
  assert.ok(s3.vehicleTimer > 0);
  s3.hitstopTimer = 0;
  s3.player.invulnTimer = 0;
  s3.obstacles.push(createObstacle(9603, 'rock', s3.player.x - 10, fixedRng));
  stepGame(s3, 1 / 60, NO_INPUT, fixedRng, GAME_CONFIG, cart);
  assert.equal(s3.lives, livesCart);
  assert.equal(s3.vehicleWipeoutsLeft, 0);
  assert.equal(s3.vehicleTimer, 0);

  // Rocket Throne: smashes obstacle cleanly for bonus points while staying active
  const s4 = createGameState();
  advancePastCountdown(s4);
  stepGame(s4, 1 / 60, { ...NO_INPUT, vehicleTrigger: true }, fixedRng, GAME_CONFIG, throne);
  const livesThrone = s4.lives;
  const bonusBefore = s4.bonusScore;
  s4.obstacles.push(createObstacle(9604, 'rock', s4.player.x - 10, fixedRng));
  stepGame(s4, 1 / 60, NO_INPUT, fixedRng, GAME_CONFIG, throne);
  assert.equal(s4.lives, livesThrone);
  assert.ok(s4.vehicleTimer > 0);
  assert.ok(s4.bonusScore > bonusBefore);
});

test('Mystery Crate prevents duplicates, never grants exclusives, hits jackpot when complete, and randomizeLoadout rotates unlocked gear', () => {
  const broke = getDefaultProgress();
  assert.equal(openMysteryCrate(broke, 'points'), null);
  assert.equal(openMysteryCrate(broke, 'amber'), null);

  let progress = { ...broke, pointsBank: CRATE_COST_POINTS * 2, amberBank: CRATE_COST_AMBER * 2 };
  const startPool = getLockedPurchasableItems(progress);
  assert.ok(startPool.length > 20);
  // Must never contain starter or exclusive items
  assert.equal(startPool.some((item) => item.id === 'northstar' || item.id === 'frostrex'), false);
  assert.equal(startPool.some((item) => item.id === 'canyon_ace' || item.id === 'obsidian'), false);

  const r1 = openMysteryCrate(progress, 'points', () => 0.15);
  assert.ok(r1 && !r1.isJackpot);
  assert.equal(r1.progress.pointsBank, CRATE_COST_POINTS);
  assert.equal(r1.remainingLocked, startPool.length - 1);

  const r2 = openMysteryCrate(r1.progress, 'amber', () => 0.15);
  assert.ok(r2 && !r2.isJackpot);
  assert.equal(r2.progress.amberBank, CRATE_COST_AMBER);
  assert.equal(r2.remainingLocked, startPool.length - 2);
  // No duplicates allowed
  assert.notEqual(`${r1.item.kind}:${r1.item.id}`, `${r2.item.kind}:${r2.item.id}`);

  // When every purchasable item is owned, crate pays out a Jackpot Bonus
  let maxed = {
    ...progress,
    unlockedOutfits: RUNNER_OUTFITS.filter((o) => !o.exclusive).map((o) => o.id),
    unlockedDinos: DINO_SKINS.filter((d) => !d.exclusive).map((d) => d.id),
    unlockedVehicles: RIDEABLE_ITEMS.map((v) => v.id),
    unlockedVehicleSkins: RIDEABLE_SKINS.map((s) => s.id),
    unlockedTrails: TRAIL_EFFECTS.map((t) => t.id),
  };
  assert.equal(getLockedPurchasableItems(maxed).length, 0);
  const jackpot = openMysteryCrate(maxed, 'points', () => 0.5);
  assert.ok(jackpot && jackpot.isJackpot && jackpot.bonusAmber > 0);

  // Randomize prefers switching away from the currently equipped item when alternatives exist
  const shuffled = randomizeLoadout(maxed, () => 0);
  assert.notEqual(shuffled.selectedOutfit, maxed.selectedOutfit);
  assert.notEqual(shuffled.selectedDino, maxed.selectedDino);
  assert.notEqual(shuffled.selectedVehicle, maxed.selectedVehicle);
  assert.notEqual(shuffled.selectedVehicleSkin, maxed.selectedVehicleSkin);
});

test('permanent star upgrades deduct stars, cap at max level, normalize safely, and boost stepGame power-ups & rideables', () => {
  const broke = getDefaultProgress();
  assert.equal(getTotalUpgradeLevels(broke.upgrades), 0);
  assert.equal(purchaseUpgrade(broke, 'magnet'), null);

  let prog = { ...broke, amberBank: 500 };
  const costLv1 = getNextUpgradeCost('shield', 0);
  assert.equal(costLv1, 8);
  const after1 = purchaseUpgrade(prog, 'shield');
  assert.ok(after1 !== null);
  assert.equal(after1.amberBank, 500 - 8);
  assert.equal(after1.upgrades.shield, 1);

  // Max out shield to Lv 5 and ensure further upgrades are rejected
  let maxed = after1;
  for (let lv = 1; lv < MAX_UPGRADE_LEVEL; lv++) {
    const next = purchaseUpgrade(maxed, 'shield');
    assert.ok(next !== null);
    maxed = next;
  }
  assert.equal(maxed.upgrades.shield, MAX_UPGRADE_LEVEL);
  assert.equal(getNextUpgradeCost('shield', MAX_UPGRADE_LEVEL), null);
  assert.equal(purchaseUpgrade(maxed, 'shield'), null);

  // Sanitization clamps invalid levels & keeps valid ones in cloud payload
  const sanitized = normalizeProgress({
    upgrades: { magnet: 99, shield: -3, rocket: 2.9, ride: 'bad' },
  });
  assert.deepEqual(sanitized.upgrades, {
    magnet: MAX_UPGRADE_LEVEL,
    shield: 0,
    rocket: 2,
    ride: 0,
  });
  assert.deepEqual(serializeForCloud(sanitized).upgrades, sanitized.upgrades);

  // Compare base vs max upgraded power-ups and rideable in stepGame
  const baseState = createGameState();
  const upgState = createGameState();
  advancePastCountdown(baseState);
  advancePastCountdown(upgState);
  const maxBonuses = getUpgradeBonuses({
    magnet: MAX_UPGRADE_LEVEL,
    shield: MAX_UPGRADE_LEVEL,
    rocket: MAX_UPGRADE_LEVEL,
    ride: MAX_UPGRADE_LEVEL,
  });

  // Shield duration bonus
  baseState.pickups.push({ id: 9701, kind: 'shield', x: baseState.player.x, yOffset: 40, collected: false, bobPhase: 0 });
  upgState.pickups.push({ id: 9701, kind: 'shield', x: upgState.player.x, yOffset: 40, collected: false, bobPhase: 0 });
  stepGame(baseState, 1 / 60, NO_INPUT, fixedRng);
  stepGame(upgState, 1 / 60, NO_INPUT, fixedRng, GAME_CONFIG, undefined, maxBonuses);
  assert.ok(upgState.shieldTimer > baseState.shieldTimer + 4.5);

  // Magnet duration & wider pull radius
  baseState.pickups.push({ id: 9702, kind: 'magnet', x: baseState.player.x, yOffset: 40, collected: false, bobPhase: 0 });
  upgState.pickups.push({ id: 9702, kind: 'magnet', x: upgState.player.x, yOffset: 40, collected: false, bobPhase: 0 });
  stepGame(baseState, 1 / 60, NO_INPUT, fixedRng);
  stepGame(upgState, 1 / 60, NO_INPUT, fixedRng, GAME_CONFIG, undefined, maxBonuses);
  assert.ok(upgState.magnetTimer > baseState.magnetTimer + 5.5);

  const farX = upgState.player.x + 380 + 60;
  baseState.pickups.push({ id: 9703, kind: 'amber', x: farX, yOffset: 100, collected: false, bobPhase: 0 });
  upgState.pickups.push({ id: 9703, kind: 'amber', x: farX, yOffset: 100, collected: false, bobPhase: 0 });
  const baseAmberBefore = baseState.pickups.find((p) => p.id === 9703)!;
  const upgAmberBefore = upgState.pickups.find((p) => p.id === 9703)!;
  stepGame(baseState, 1 / 60, NO_INPUT, fixedRng);
  stepGame(upgState, 1 / 60, NO_INPUT, fixedRng, GAME_CONFIG, undefined, maxBonuses);
  // Base magnet won't pull beyond 380px while max magnet (540px radius) pulls the star noticeably closer
  assert.ok(upgAmberBefore.x < baseAmberBefore.x - 4);

  // Rocket duration & smash bonus
  baseState.pickups.push({ id: 9704, kind: 'rocket', x: baseState.player.x, yOffset: 40, collected: false, bobPhase: 0 });
  upgState.pickups.push({ id: 9704, kind: 'rocket', x: upgState.player.x, yOffset: 40, collected: false, bobPhase: 0 });
  stepGame(baseState, 1 / 60, NO_INPUT, fixedRng);
  stepGame(upgState, 1 / 60, NO_INPUT, fixedRng, GAME_CONFIG, undefined, maxBonuses);
  assert.ok(upgState.rocketTimer > baseState.rocketTimer + 2.5);

  const baseBonusBefore = baseState.bonusScore;
  const upgBonusBefore = upgState.bonusScore;
  baseState.obstacles.push(createObstacle(9705, 'rock', baseState.player.x - 10, fixedRng));
  upgState.obstacles.push(createObstacle(9705, 'rock', upgState.player.x - 10, fixedRng));
  stepGame(baseState, 1 / 60, NO_INPUT, fixedRng);
  stepGame(upgState, 1 / 60, NO_INPUT, fixedRng, GAME_CONFIG, undefined, maxBonuses);
  assert.ok(upgState.bonusScore - upgBonusBefore >= baseState.bonusScore - baseBonusBefore + maxBonuses.rocketSmashBonus);

  // Rideable duration boost & cooldown reduction
  const scooter = getRideableById('scooter');
  const rBase = createGameState();
  const rUpg = createGameState();
  advancePastCountdown(rBase);
  advancePastCountdown(rUpg);
  stepGame(rBase, 1 / 60, { ...NO_INPUT, vehicleTrigger: true }, fixedRng, GAME_CONFIG, scooter);
  stepGame(rUpg, 1 / 60, { ...NO_INPUT, vehicleTrigger: true }, fixedRng, GAME_CONFIG, scooter, maxBonuses);
  assert.ok(rUpg.vehicleTimer > rBase.vehicleTimer + 2.0);
  assert.ok(rUpg.vehicleCooldown < rBase.vehicleCooldown - 3.5);
  assert.ok(rUpg.vehicleCooldown >= 3.5);
});

test('daily login streak escalates Days 1-7, blocks same-day double claims, resets after missed day, and tracks ridesTriggered', () => {
  let prog = getDefaultProgress();
  const day1 = '2026-12-20';
  assert.equal(getStreakStatus(prog.loginStreak, day1).claimedToday, false);
  assert.equal(getStreakStatus(prog.loginStreak, day1).rewardDay, 1);

  // Claim Days 1..7 consecutively and verify escalating rewards + Mega Day 7
  for (let i = 0; i < 7; i++) {
    const dateKey = shiftDateKey(day1, i);
    const status = getStreakStatus(prog.loginStreak, dateKey);
    assert.equal(status.claimedToday, false);
    assert.equal(status.rewardDay, i + 1);
    const expected = STREAK_REWARDS[i];
    const ptsBefore = prog.pointsBank;
    const amberBefore = prog.amberBank;

    const claimed = claimLoginStreak(prog, dateKey);
    assert.ok(claimed !== null);
    assert.equal(claimed.dayCount, i + 1);
    assert.equal(claimed.pointsEarned, expected.points);
    assert.equal(claimed.amberEarned, expected.amber);
    assert.equal(claimed.progress.pointsBank, ptsBefore + expected.points);
    assert.equal(claimed.progress.amberBank, amberBefore + expected.amber);
    prog = claimed.progress;

    // Double-claim same day rejected
    assert.equal(claimLoginStreak(prog, dateKey), null);
    assert.equal(getStreakStatus(prog.loginStreak, dateKey).claimedToday, true);
  }

  // Day 8 wraps reward cycle back to Day 1 slot while preserving streak count 8
  const day8 = shiftDateKey(day1, 7);
  const status8 = getStreakStatus(prog.loginStreak, day8);
  assert.equal(status8.continuing, true);
  assert.equal(status8.rewardDay, 1);
  assert.equal(status8.nextClaimCount, 8);

  // Missing a day resets effective streak to 0 / next claim Day 1
  const missed = shiftDateKey(day1, 10);
  const statusMissed = getStreakStatus(prog.loginStreak, missed);
  assert.equal(statusMissed.continuing, false);
  assert.equal(statusMissed.effectiveCount, 0);
  assert.equal(statusMissed.nextClaimCount, 1);
  assert.equal(statusMissed.rewardDay, 1);

  // Cloud serialization preserves loginStreak cleanly
  const cloud = serializeForCloud(prog);
  assert.deepEqual(cloud.loginStreak, { count: 7, lastClaimDate: shiftDateKey(day1, 6) });

  // Verify ridesTriggered increments when collecting 3 fossils
  const state = createGameState();
  advancePastCountdown(state);
  assert.equal(state.ridesTriggered, 0);
  for (let i = 0; i < 3; i++) {
    state.pickups.push({
      id: 9800 + i,
      kind: 'fossil',
      x: state.player.x,
      yOffset: 40,
      collected: false,
      bobPhase: 0,
    });
    stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  }
  assert.equal(state.ridesTriggered, 1);
});

test('unlockable trails integrate with unlockItem, normalizeProgress, serializeForCloud, Mystery Crate, and randomizeLoadout', () => {
  const start = getDefaultProgress();
  assert.equal(TRAIL_EFFECTS.length, 6);
  assert.equal(start.selectedTrail, 'classic');
  assert.deepEqual(start.unlockedTrails, ['classic']);

  // Cannot buy unaffordable trail
  assert.equal(unlockItem(start, 'trail', 'ember', 'points'), null);
  assert.equal(unlockItem(start, 'trail', 'rainbow', 'amber'), null);

  const rich = { ...start, pointsBank: 2000, amberBank: 100 };
  const afterEmber = unlockItem(rich, 'trail', 'ember', 'points');
  assert.ok(afterEmber !== null);
  assert.equal(afterEmber.selectedTrail, 'ember');
  assert.ok(afterEmber.unlockedTrails.includes('ember'));

  const afterFrost = unlockItem(afterEmber, 'trail', 'frost', 'amber');
  assert.ok(afterFrost !== null);
  assert.equal(afterFrost.selectedTrail, 'frost');
  assert.ok(afterFrost.unlockedTrails.includes('frost'));

  // normalizeProgress strips unknown trails and keeps valid ones
  const normalized = normalizeProgress({
    unlockedTrails: ['classic', 'ember', 'fake_trail'],
    selectedTrail: 'fake_trail',
    bestTimeAttackScore: 1450.9,
  });
  assert.deepEqual(normalized.unlockedTrails, ['classic', 'ember']);
  assert.equal(normalized.selectedTrail, 'classic');
  assert.equal(normalized.bestTimeAttackScore, 1450);

  const cloud = serializeForCloud(normalized);
  assert.deepEqual(cloud.unlockedTrails, ['classic', 'ember']);
  assert.equal(cloud.selectedTrail, 'classic');
  assert.equal(cloud.bestTimeAttackScore, 1450);

  // Mystery Crate includes locked trails
  const pool = getLockedPurchasableItems(start);
  assert.ok(pool.some((item) => item.kind === 'trail' && item.id === 'ember'));

  // randomizeLoadout switches unlocked trail when alternatives exist
  const shuffled = randomizeLoadout(afterFrost, () => 0);
  assert.notEqual(shuffled.selectedTrail, afterFrost.selectedTrail);
  assert.ok(afterFrost.unlockedTrails.includes(shuffled.selectedTrail));

  // Fallback getter returns classic for unknown IDs
  assert.equal(getTrailById('nonexistent').id, 'classic');
});

test('spendPointsForBoosters and applyRunBoosters deduct points cleanly and apply buffs (skipped in Daily)', () => {
  const start = getDefaultProgress();
  assert.equal(getBoostersTotalCost(['shieldStart', 'starSurge']), 350);
  assert.equal(getBoostersTotalCost(['shieldStart', 'shieldStart']), 150);
  assert.equal(spendPointsForBoosters(start, ['shieldStart']), null);

  const funded = { ...start, pointsBank: 700 };
  const afterSpend = spendPointsForBoosters(funded, ['shieldStart', 'starSurge', 'headStart']);
  assert.ok(afterSpend !== null);
  assert.equal(afterSpend.pointsBank, 100);

  // Classic run applies all 3 armed boosters
  const classicState = createGameState();
  startNewRun(classicState, GAME_CONFIG, {
    mode: 'classic',
    boosters: ['shieldStart', 'starSurge', 'headStart'],
  });
  assert.ok(classicState.shieldTimer >= GAME_CONFIG.shieldDuration);
  assert.equal(classicState.scoreMultiplier, 2);
  assert.ok(classicState.multiplierTimer >= GAME_CONFIG.multiplierDuration);
  assert.ok(classicState.magnetTimer >= GAME_CONFIG.magnetDuration);
  assert.ok(classicState.rocketTimer >= GAME_CONFIG.rocketDuration);

  // Direct applyRunBoosters honors upgrade bonuses
  const upgState = createGameState();
  const maxBonuses = getUpgradeBonuses({
    magnet: MAX_UPGRADE_LEVEL,
    shield: MAX_UPGRADE_LEVEL,
    rocket: MAX_UPGRADE_LEVEL,
    ride: 0,
  });
  applyRunBoosters(upgState, ['shieldStart', 'headStart'], GAME_CONFIG, maxBonuses);
  assert.equal(upgState.shieldTimer, GAME_CONFIG.shieldDuration + maxBonuses.shieldDurationBonus);
  assert.equal(upgState.rocketTimer, GAME_CONFIG.rocketDuration + maxBonuses.rocketDurationBonus);

  // Daily mode ignores boosters for fair competition
  const dailyState = createGameState();
  startNewRun(dailyState, GAME_CONFIG, {
    mode: 'daily',
    boosters: ['shieldStart', 'starSurge', 'headStart'],
  });
  assert.equal(dailyState.shieldTimer, 0);
  assert.equal(dailyState.rocketTimer, 0);
  assert.equal(dailyState.magnetTimer, 0);
});

test('mid-air fast-fall slam crushes ground rocks, emits shockwave, and grants +1s in Time Attack', () => {
  const state = createGameState();
  startNewRun(state, GAME_CONFIG, { mode: 'timeattack' });
  for (let i = 0; i < 140; i++) {
    stepGame(state, 1 / 60, NO_INPUT, fixedRng);
  }
  state.obstacles = [];
  state.hazards = [];
  state.timeRemaining = 30;

  // Lift runner airborne above a ground rock
  state.player.isGrounded = false;
  state.player.yOffset = 110;
  state.player.vy = 0;
  state.obstacles.push(createObstacle(9901, 'rock', state.player.x + 12, fixedRng));

  // Trigger mid-air slam via duckJustPressed
  stepGame(
    state,
    1 / 60,
    { ...NO_INPUT, duckHeld: true, duckJustPressed: true },
    fixedRng,
    GAME_CONFIG,
    RIDEABLE_ITEMS[0],
    undefined,
    getTrailById('ember')
  );
  assert.equal(state.player.isSlamming, true);
  assert.equal(state.slamsCount, 0);

  const bonusBefore = state.bonusScore;
  const timeBefore = state.timeRemaining;
  for (let i = 0; i < 20; i++) {
    stepGame(state, 1 / 60, NO_INPUT, fixedRng);
    if (state.player.isGrounded && state.slamCrushes > 0) break;
  }
  assert.equal(state.lives, GAME_CONFIG.maxLives);
  assert.equal(state.slamsCount, 1);
  assert.equal(state.slamCrushes, 1);
  assert.ok(state.bonusScore >= bonusBefore + 45);
  assert.ok(state.timeRemaining > timeBefore + 0.5);
  assert.ok(state.particles.some((p) => p.active && p.shape === 'ring'));
  assert.ok(state.pendingSounds.some((s) => s.type === 'slam'));
});

test('Time Attack countdown ends cleanly at 0 with timeUp = true and Practice mode locks forcedTerrain', () => {
  assert.equal(TIME_ATTACK_DURATION, 60);
  assert.equal(formatTimeAttackClock(60), '1:00');
  assert.equal(formatTimeAttackClock(9.2), '10s');
  assert.equal(formatTimeAttackClock(0), '0s');

  const sprint = createGameState();
  startNewRun(sprint, GAME_CONFIG, { mode: 'timeattack' });
  for (let i = 0; i < 140; i++) {
    stepGame(sprint, 1 / 60, NO_INPUT, fixedRng);
  }
  sprint.obstacles = [];
  sprint.hazards = [];
  sprint.timeRemaining = 0.01;
  stepGame(sprint, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(sprint.timeRemaining, 0);
  assert.equal(sprint.timeUp, true);
  assert.equal(sprint.pendingGameOver, true);

  for (let i = 0; i < 40; i++) {
    stepGame(sprint, 1 / 60, NO_INPUT, fixedRng);
  }
  assert.equal(sprint.phase, 'gameover');

  // Practice mode preserves forcedTerrain
  const practice = createGameState();
  startNewRun(practice, GAME_CONFIG, { mode: 'practice', forcedTerrain: 'volcano' });
  assert.equal(practice.mode, 'practice');
  assert.equal(practice.forcedTerrain, 'volcano');

  // Classic clears forcedTerrain
  const classic = createGameState();
  startNewRun(classic, GAME_CONFIG, { mode: 'classic', forcedTerrain: 'volcano' });
  assert.equal(classic.forcedTerrain, null);
});

test('early start pacing is gentler and gives generous opening obstacle distance and reaction gap', () => {
  const state = createGameState();
  startNewRun(state);
  assert.ok(GAME_CONFIG.baseSpeed <= 340);
  assert.ok(state.nextObstacleDist >= 800);
  const earlyGap = getMinimumReactionGap(GAME_CONFIG.baseSpeed, 60, 0);
  const lateGap = getMinimumReactionGap(GAME_CONFIG.maxSpeed, 60, 1);
  assert.ok(earlyGap >= 450);
  assert.ok((earlyGap - 60) / GAME_CONFIG.baseSpeed >= 1.15);
  assert.ok(lateGap >= 450);
});

test('bouncy spring pads launch runner sky-high into star arcs and each biome provides a distinct trait', () => {
  const tags = Object.values(BIOME_TRAITS).map((t) => t.tag);
  assert.equal(new Set(tags).size, 6);
  assert.equal(getBiomeTrait('twilight').starPointMult, 2);
  assert.equal(getBiomeTrait('jungle').bonusAirStars, 2);
  assert.equal(getBiomeTrait('christmas').starPointMult, 2);

  // Spring pad launches runner sky-high and plays spring sound with bonus points
  const s = createGameState();
  startNewRun(s, GAME_CONFIG, { mode: 'practice', forcedTerrain: 'canyon' });
  for (let i = 0; i < 140; i++) {
    stepGame(s, 1 / 60, NO_INPUT, fixedRng);
  }
  s.obstacles = [];
  s.hazards = [];
  const pad = createBiomeHazard(9950, 'spring_pad', s.player.x - 10, fixedRng);
  assert.ok(getSpringPadHitbox(pad, GAME_CONFIG.groundY) !== null);
  s.hazards.push(pad);
  const bonusBefore = s.bonusScore;
  stepGame(s, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(pad.hit, true);
  assert.equal(s.player.isGrounded, false);
  assert.ok(s.player.vy > GAME_CONFIG.jumpVelocity * 1.25);
  assert.ok(s.bonusScore >= bonusBefore + 30);
  assert.ok(s.pendingSounds.some((ev) => ev.type === 'spring'));

  // Jungle spring pad spawns 7 airborne stars (5 base + 2 bonusAirStars)
  const j = createGameState();
  startNewRun(j, GAME_CONFIG, { mode: 'practice', forcedTerrain: 'jungle' });
  for (let i = 0; i < 140; i++) {
    stepGame(j, 1 / 60, NO_INPUT, fixedRng);
  }
  j.obstacles = [];
  j.hazards = [];
  j.pickups = [];
  j.routes = [];
  j.playTime = 12;
  j.nextHazardDist = 1;
  stepGame(j, 1 / 60, NO_INPUT, () => 0.1);
  assert.equal(j.hazards.filter((h) => h.kind === 'spring_pad').length, 1);
  assert.equal(j.pickups.filter((p) => p.kind === 'amber' && p.yOffset >= 120).length, 7);

  // Twilight doubles amber star bonus points (100 vs 50)
  const tw = createGameState();
  startNewRun(tw, GAME_CONFIG, { mode: 'practice', forcedTerrain: 'twilight' });
  for (let i = 0; i < 140; i++) {
    stepGame(tw, 1 / 60, NO_INPUT, fixedRng);
  }
  tw.obstacles = [];
  tw.hazards = [];
  tw.pickups.push({
    id: 9960,
    kind: 'amber',
    x: tw.player.x,
    yOffset: 40,
    collected: false,
    bobPhase: 0,
  });
  const twBonusBefore = tw.bonusScore;
  stepGame(tw, 1 / 60, NO_INPUT, fixedRng);
  assert.equal(tw.bonusScore - twBonusBefore, 100);
});


