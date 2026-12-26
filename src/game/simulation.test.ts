import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGameState,
  createObstacle,
  getMinimumReactionGap,
  getObstacleHitbox,
  getPlayerHitbox,
  rectsOverlap,
  startNewRun,
  stepGame,
} from './simulation';
import { GAME_CONFIG, type InputState } from './types';
import { unlockItem, getDefaultProgress } from './storage';
import { DINO_SKINS, RUNNER_OUTFITS } from './catalog';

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

test('unlocking outfits and dino skins deducts points bank and prevents unaffordable unlocks', () => {
  const start = getDefaultProgress();
  assert.equal(start.selectedOutfit, RUNNER_OUTFITS[0].id);
  assert.equal(start.selectedDino, DINO_SKINS[0].id);

  // Cannot unlock berry outfit with 0 points
  assert.equal(unlockItem(start, 'outfit', 'berry'), null);

  // Grant enough points
  const rich = { ...start, pointsBank: 600 };
  const afterOutfit = unlockItem(rich, 'outfit', 'berry');
  assert.ok(afterOutfit !== null);
  assert.equal(afterOutfit.pointsBank, 400);
  assert.equal(afterOutfit.selectedOutfit, 'berry');
  assert.ok(afterOutfit.unlockedOutfits.includes('berry'));

  const afterDino = unlockItem(afterOutfit, 'dino', 'volcano');
  assert.ok(afterDino !== null);
  assert.equal(afterDino.pointsBank, 150);
  assert.equal(afterDino.selectedDino, 'volcano');
  assert.ok(afterDino.unlockedDinos.includes('volcano'));
});
