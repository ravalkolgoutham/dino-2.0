import { getTimeOfDayLighting, getWeatherState, type WeatherState } from './atmosphere';
import type { DinoSkin, RideableItem, RideableSkin, RunnerOutfit } from './catalog';
import { getBiomeTrait, getGeyserState, type BiomeHazard } from './hazards';
import type { RouteSegment, Shockwave } from './mechanics';
import { getTerrainBlend, getTerrainStatic, type TerrainId, type TerrainPalette } from './terrains';
import {
  GAME_CONFIG,
  type Collectible,
  type GameState,
  type Obstacle,
  type SceneryProp,
} from './types';

const INK = '#2B1B14';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  fill = 'rgba(255, 250, 236, 0.92)',
  shade = 'rgba(247, 198, 150, 0.45)'
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.arc(26, -12, 30, 0, Math.PI * 2);
  ctx.arc(60, -4, 24, 0, Math.PI * 2);
  ctx.arc(82, 6, 17, 0, Math.PI * 2);
  ctx.arc(-20, 8, 16, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.48;
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.roundRect(-34, 8, 130, 14, 7);
  ctx.fill();
  ctx.restore();
}

function drawVolcano(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  time: number,
  palette: TerrainPalette
): void {
  ctx.save();
  ctx.translate(x, groundY);

  // Drifting stylized steam puffs
  for (let i = 0; i < 4; i++) {
    const t = (time * 0.28 + i * 0.25) % 1;
    const puffX = -8 + t * 88 + Math.sin(time + i * 2) * 8;
    const puffY = -286 - t * 92;
    const radius = 16 + t * 28;
    ctx.fillStyle = `rgba(255, 242, 224, ${(1 - t) * 0.48})`;
    ctx.beginPath();
    ctx.arc(puffX, puffY, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Volcano / snow-peak silhouette body
  ctx.fillStyle = palette.volcanoBody;
  ctx.beginPath();
  ctx.moveTo(-210, 0);
  ctx.quadraticCurveTo(-90, -140, -46, -278);
  ctx.lineTo(44, -278);
  ctx.quadraticCurveTo(96, -138, 220, 0);
  ctx.closePath();
  ctx.fill();

  // Warm sunlit side highlight
  ctx.fillStyle = palette.volcanoLight;
  ctx.beginPath();
  ctx.moveTo(-46, -278);
  ctx.lineTo(6, -278);
  ctx.lineTo(36, 0);
  ctx.lineTo(-140, 0);
  ctx.quadraticCurveTo(-76, -125, -46, -278);
  ctx.closePath();
  ctx.fill();

  // Rim / snow cap or glowing lava
  ctx.fillStyle = palette.volcanoRim;
  ctx.beginPath();
  ctx.ellipse(-1, -278, 45, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  if (palette.snowAmount > 0.35) {
    // Festive snowy mountain cap
    ctx.beginPath();
    ctx.moveTo(-78, -214);
    ctx.lineTo(-46, -278);
    ctx.lineTo(44, -278);
    ctx.lineTo(78, -210);
    ctx.quadraticCurveTo(42, -234, 16, -206);
    ctx.quadraticCurveTo(-18, -234, -46, -210);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-18, -274);
    ctx.quadraticCurveTo(-14, -242, -8, -238);
    ctx.quadraticCurveTo(-2, -236, -4, -274);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = palette.volcanoGlow;
  ctx.beginPath();
  ctx.ellipse(-1, -279, 28, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawMesa(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  w: number,
  h: number,
  mainColor: string,
  shadowColor: string,
  topColor: string
): void {
  ctx.save();
  ctx.translate(x, groundY);

  // Main flat-top canyon mesa
  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.14, -h);
  ctx.lineTo(w * 0.86, -h);
  ctx.lineTo(w, 0);
  ctx.closePath();
  ctx.fill();

  // Shaded right cliff face
  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.moveTo(w * 0.62, -h);
  ctx.lineTo(w * 0.86, -h);
  ctx.lineTo(w, 0);
  ctx.lineTo(w * 0.68, 0);
  ctx.closePath();
  ctx.fill();

  // Sunlit horizontal rim band
  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(w * 0.14, -h);
  ctx.lineTo(w * 0.86, -h);
  ctx.lineTo(w * 0.88, -h + 14);
  ctx.lineTo(w * 0.12, -h + 14);
  ctx.closePath();
  ctx.fill();

  // Subtle strata bands
  ctx.fillStyle = 'rgba(255, 224, 182, 0.22)';
  ctx.fillRect(w * 0.13, -h * 0.62, w * 0.56, 8);
  ctx.fillRect(w * 0.08, -h * 0.34, w * 0.62, 6);

  ctx.restore();
}

function drawSceneryCar(
  ctx: CanvasRenderingContext2D,
  prop: SceneryProp,
  groundY: number
): void {
  const palettes = [
    { body: '#89B4AA', roof: '#A6CCC3', rust: '#A85F43' },
    { body: '#E5D8BF', roof: '#F2E9D5', rust: '#B26546' },
    { body: '#C97B67', roof: '#DF9C88', rust: '#8E4937' },
  ];
  const p = palettes[prop.colorIndex % palettes.length];
  ctx.save();
  ctx.translate(prop.x, groundY - 8);
  ctx.scale(prop.scale, prop.scale);

  // Subtle faded outline so stationary cars read unmistakably as scenery behind play lane
  ctx.globalAlpha = 0.88;
  ctx.strokeStyle = '#533B2E';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';

  if (prop.carKind === 'camper') {
    // Ground shadow
    ctx.fillStyle = 'rgba(78, 46, 28, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 62, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Camper body
    ctx.fillStyle = p.body;
    drawRoundedRect(ctx, -56, -54, 112, 48, 12);
    ctx.fill();
    ctx.stroke();

    // Upper cream stripe
    ctx.fillStyle = p.roof;
    drawRoundedRect(ctx, -54, -52, 108, 22, 10);
    ctx.fill();

    // Vintage dusty windows
    ctx.fillStyle = '#5D7279';
    drawRoundedRect(ctx, -46, -46, 26, 16, 4);
    ctx.fill();
    drawRoundedRect(ctx, -14, -46, 26, 16, 4);
    ctx.fill();
    drawRoundedRect(ctx, 18, -46, 28, 16, 4);
    ctx.fill();

    // Rust patch
    ctx.fillStyle = p.rust;
    ctx.beginPath();
    ctx.arc(30, -14, 9, 0, Math.PI * 2);
    ctx.fill();

    // Flat sunk tires
    ctx.fillStyle = '#3B302A';
    ctx.beginPath();
    ctx.arc(-32, -6, 11, 0, Math.PI * 2);
    ctx.arc(32, -6, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C9BBA7';
    ctx.beginPath();
    ctx.arc(-32, -6, 5, 0, Math.PI * 2);
    ctx.arc(32, -6, 5, 0, Math.PI * 2);
    ctx.fill();

    // Overgrown vine & tiny flower on roof
    ctx.fillStyle = '#4C915F';
    ctx.beginPath();
    ctx.arc(-20, -54, 8, 0, Math.PI * 2);
    ctx.arc(-10, -56, 7, 0, Math.PI * 2);
    ctx.arc(-2, -52, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2C14E';
    ctx.beginPath();
    ctx.arc(-11, -59, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.carKind === 'beetle') {
    ctx.fillStyle = 'rgba(78, 46, 28, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 50, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rounded retro beetle silhouette
    ctx.fillStyle = p.body;
    ctx.beginPath();
    ctx.moveTo(-44, -10);
    ctx.quadraticCurveTo(-42, -32, -20, -34);
    ctx.quadraticCurveTo(-10, -52, 12, -50);
    ctx.quadraticCurveTo(32, -48, 36, -28);
    ctx.quadraticCurveTo(48, -22, 46, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Windows
    ctx.fillStyle = '#5D7279';
    ctx.beginPath();
    ctx.arc(0, -33, 12, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(16, -33, 10, Math.PI, 0);
    ctx.fill();

    // Tires
    ctx.fillStyle = '#3B302A';
    ctx.beginPath();
    ctx.arc(-26, -7, 10, 0, Math.PI * 2);
    ctx.arc(28, -7, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D5C7B2';
    ctx.beginPath();
    ctx.arc(-26, -7, 4.5, 0, Math.PI * 2);
    ctx.arc(28, -7, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Tiny fern sprouting near hood
    ctx.fillStyle = '#4E9460';
    ctx.beginPath();
    ctx.ellipse(-40, -10, 9, 4, -0.6, 0, Math.PI * 2);
    ctx.ellipse(-34, -14, 8, 3.5, -1.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Classic vintage sedan
    ctx.fillStyle = 'rgba(78, 46, 28, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 58, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lower chassis
    ctx.fillStyle = p.body;
    drawRoundedRect(ctx, -52, -28, 104, 22, 7);
    ctx.fill();
    ctx.stroke();

    // Cabin
    ctx.fillStyle = p.roof;
    ctx.beginPath();
    ctx.moveTo(-28, -28);
    ctx.lineTo(-18, -46);
    ctx.lineTo(20, -46);
    ctx.lineTo(30, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Windows
    ctx.fillStyle = '#5D7279';
    ctx.beginPath();
    ctx.moveTo(-22, -30);
    ctx.lineTo(-15, -42);
    ctx.lineTo(0, -42);
    ctx.lineTo(0, -30);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4, -30);
    ctx.lineTo(4, -42);
    ctx.lineTo(17, -42);
    ctx.lineTo(24, -30);
    ctx.closePath();
    ctx.fill();

    // Rust speck
    ctx.fillStyle = p.rust;
    ctx.fillRect(-44, -18, 14, 6);

    // Wheels
    ctx.fillStyle = '#3B302A';
    ctx.beginPath();
    ctx.arc(-30, -6, 10, 0, Math.PI * 2);
    ctx.arc(30, -6, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D5C7B2';
    ctx.beginPath();
    ctx.arc(-30, -6, 4.5, 0, Math.PI * 2);
    ctx.arc(30, -6, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSceneryProp(
  ctx: CanvasRenderingContext2D,
  prop: SceneryProp,
  groundY: number,
  time: number,
  isChristmas: boolean,
  isWinter: boolean
): void {
  if (prop.kind === 'car') {
    drawSceneryCar(ctx, prop, groundY);
    return;
  }

  ctx.save();
  ctx.translate(prop.x, groundY - 8);
  ctx.scale(prop.scale, prop.scale);

  if (isChristmas && (prop.kind === 'fern' || prop.kind === 'bush')) {
    // Decorated evergreen pine tree
    ctx.fillStyle = '#6E4226';
    ctx.fillRect(-5, -16, 10, 16);

    const tiers = prop.kind === 'fern' ? 3 : 2;
    for (let t = 0; t < tiers; t++) {
      const baseY = -14 - t * 20;
      const halfW = 28 - t * 6;
      const topY = baseY - 28;
      ctx.fillStyle = t % 2 === 0 ? '#1B6B46' : '#248256';
      ctx.beginPath();
      ctx.moveTo(-halfW, baseY);
      ctx.lineTo(0, topY);
      ctx.lineTo(halfW, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#13422D';
      ctx.lineWidth = 2;
      ctx.stroke();

      // White snow frosting on tier tips
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-halfW + 3, baseY);
      ctx.lineTo(-halfW * 0.45, baseY - 12);
      ctx.lineTo(0, baseY - 4);
      ctx.lineTo(halfW * 0.45, baseY - 12);
      ctx.lineTo(halfW - 3, baseY);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing ornaments
    const colors = ['#E85D3F', '#FFD166', '#56D6E8'];
    for (let i = 0; i < (prop.kind === 'fern' ? 4 : 2); i++) {
      const ox = (i % 2 === 0 ? -1 : 1) * (9 + (i % 3) * 4);
      const oy = -24 - i * 11;
      ctx.fillStyle = colors[(prop.colorIndex + i) % colors.length];
      ctx.beginPath();
      ctx.arc(ox, oy, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Little golden star topper on tall pines
    if (prop.kind === 'fern') {
      ctx.fillStyle = '#FFD166';
      const pulse = 1 + Math.sin(time * 5 + prop.id) * 0.12;
      ctx.save();
      ctx.translate(0, -82);
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(2.5, -2);
      ctx.lineTo(7, -1);
      ctx.lineTo(3.5, 2.5);
      ctx.lineTo(4.5, 7);
      ctx.lineTo(0, 4.5);
      ctx.lineTo(-4.5, 7);
      ctx.lineTo(-3.5, 2.5);
      ctx.lineTo(-7, -1);
      ctx.lineTo(-2.5, -2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (isChristmas && prop.kind === 'signpost') {
    // Striped candy-cane North Pole sign
    ctx.strokeStyle = '#4A2C1D';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-5, -56, 10, 56);
    ctx.fillStyle = '#D92B2B';
    for (let sy = -52; sy < -4; sy += 14) {
      ctx.fillRect(-5, sy, 10, 7);
    }
    ctx.strokeRect(-5, -56, 10, 56);
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.arc(0, -60, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#C92A2A';
    ctx.beginPath();
    ctx.moveTo(-28, -46);
    ctx.lineTo(24, -46);
    ctx.lineTo(36, -37);
    ctx.lineTo(24, -28);
    ctx.lineTo(-28, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop.kind === 'fern') {
    const sway = Math.sin(time * 2.2 + prop.id) * 0.05;
    ctx.rotate(sway);
    const greens = isWinter
      ? ['#5E8FA8', '#7FB1C9', '#4A778F']
      : ['#3C8D5E', '#54A367', '#2D734F'];
    ctx.fillStyle = greens[prop.colorIndex % greens.length];
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.38);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-8, -22, 0, -44 + Math.abs(i) * 5);
      ctx.quadraticCurveTo(8, -22, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  } else if (prop.kind === 'bush') {
    ctx.fillStyle = isWinter ? '#6E9CB8' : '#4B915E';
    ctx.beginPath();
    ctx.arc(-18, -12, 16, 0, Math.PI * 2);
    ctx.arc(0, -22, 22, 0, Math.PI * 2);
    ctx.arc(20, -12, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isWinter ? '#F2FAFF' : '#6DB46F';
    ctx.beginPath();
    ctx.arc(-4, -27, 13, 0, Math.PI * 2);
    ctx.fill();
    // Little warm blossoms
    if (!isWinter && prop.colorIndex % 2 === 0) {
      ctx.fillStyle = '#F48C2E';
      ctx.beginPath();
      ctx.arc(-14, -18, 3.5, 0, Math.PI * 2);
      ctx.arc(8, -22, 3, 0, Math.PI * 2);
      ctx.arc(18, -10, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (prop.kind === 'signpost') {
    ctx.fillStyle = '#7C4D32';
    ctx.strokeStyle = '#4A2C1D';
    ctx.lineWidth = 2;
    ctx.fillRect(-5, -52, 10, 52);
    ctx.strokeRect(-5, -52, 10, 52);
    ctx.fillStyle = '#C98A54';
    ctx.beginPath();
    ctx.moveTo(-28, -46);
    ctx.lineTo(24, -46);
    ctx.lineTo(36, -37);
    ctx.lineTo(24, -28);
    ctx.lineTo(-28, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawRunner(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  yOffset: number,
  runCycle: number,
  isGrounded: boolean,
  isDucking: boolean,
  squashX: number,
  squashY: number,
  outfit: RunnerOutfit,
  options?: {
    invulnTimer?: number;
    flashTimer?: number;
    shieldTimer?: number;
    multiplierTimer?: number;
    magnetTimer?: number;
    rocketTimer?: number;
    time?: number;
    stumble?: boolean;
    crash?: boolean;
    alpha?: number;
  }
): void {
  const time = options?.time ?? 0;
  const invulnTimer = options?.invulnTimer ?? 0;
  const flashTimer = options?.flashTimer ?? 0;
  const shieldTimer = options?.shieldTimer ?? 0;
  const multiplierTimer = options?.multiplierTimer ?? 0;
  const magnetTimer = options?.magnetTimer ?? 0;
  const rocketTimer = options?.rocketTimer ?? 0;
  const isCrash = options?.crash ?? false;
  const baseAlpha = options?.alpha ?? 1;

  // Ground contact shadow stays anchored on the trail and shrinks while jumping
  const shadowScale = Math.max(0.38, 1 - yOffset / 260);
  ctx.save();
  ctx.globalAlpha = baseAlpha;
  ctx.fillStyle = 'rgba(43, 27, 20, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, groundY + 4, (isDucking ? 34 : 26) * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Blink softly during stumble invulnerability
  const blinkAlpha =
    (invulnTimer > 0 && Math.floor(invulnTimer * 14) % 2 === 0 ? 0.55 : 1) * baseAlpha;

  ctx.save();
  ctx.translate(x, groundY - yOffset);
  ctx.globalAlpha = blinkAlpha;

  // Energy Fruit 2x Golden Aura behind runner
  if (multiplierTimer > 0) {
    ctx.save();
    const pulse = 1 + Math.sin(time * 12) * 0.08;
    const auraGrad = ctx.createRadialGradient(0, isDucking ? -22 : -44, 6, 0, isDucking ? -22 : -44, 58 * pulse);
    auraGrad.addColorStop(0, 'rgba(255, 214, 102, 0.55)');
    auraGrad.addColorStop(0.6, 'rgba(255, 107, 157, 0.22)');
    auraGrad.addColorStop(1, 'rgba(255, 214, 102, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, isDucking ? -22 : -44, 58 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Amber Magnet pulsing field ring
  if (magnetTimer > 0) {
    ctx.save();
    const wave = (time * 2.2) % 1;
    const r = 34 + wave * 42;
    ctx.strokeStyle = `rgba(72, 187, 120, ${(1 - wave) * 0.72})`;
    ctx.lineWidth = 3.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, isDucking ? -22 : -44, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Rocket Dash fiery nose aura
  if (rocketTimer > 0) {
    ctx.save();
    const grad = ctx.createRadialGradient(14, isDucking ? -22 : -42, 6, 0, isDucking ? -22 : -42, 64);
    grad.addColorStop(0, 'rgba(255, 225, 125, 0.65)');
    grad.addColorStop(0.55, 'rgba(255, 123, 41, 0.32)');
    grad.addColorStop(1, 'rgba(255, 123, 41, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, isDucking ? -22 : -42, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.scale(squashX, squashY);
  if (isCrash) {
    ctx.rotate(-0.22 + Math.sin(time * 9) * 0.05);
  } else if (options?.stumble) {
    ctx.rotate(-0.08 + Math.sin(time * 20) * 0.04);
  }

  // Expressive bounce & lean (smooth sine crest instead of sharp abs cusp)
  const legSwing = isCrash ? -0.32 : isGrounded ? Math.sin(runCycle) : 0.62;
  const oppSwing = isCrash ? 0.38 : isGrounded ? Math.sin(runCycle + Math.PI) : -0.48;
  const bob =
    isGrounded && !isDucking && !isCrash
      ? (0.5 - 0.5 * Math.cos(runCycle * 2)) * 5.5
      : 0;

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (isDucking && isGrounded) {
    // Low crouched slide pose — clearly under overhead pterodactyls & vines!
    ctx.translate(0, 0);

    // Flowing scarf/headband tail
    ctx.fillStyle = outfit.accent;
    ctx.beginPath();
    ctx.moveTo(-10, -28);
    ctx.quadraticCurveTo(-30, -34 + Math.sin(time * 18) * 5, -48, -22);
    ctx.lineTo(-42, -14);
    ctx.quadraticCurveTo(-24, -22, -8, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tucked back leg
    ctx.fillStyle = outfit.shorts;
    drawRoundedRect(ctx, -28, -18, 22, 12, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = outfit.shoe;
    drawRoundedRect(ctx, -34, -13, 16, 11, 5);
    ctx.fill();
    ctx.stroke();

    // Forward sliding leg
    ctx.fillStyle = outfit.shorts;
    drawRoundedRect(ctx, 2, -17, 26, 12, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = outfit.shoe;
    drawRoundedRect(ctx, 20, -14, 18, 12, 5);
    ctx.fill();
    ctx.stroke();

    // Torso tucked low & leaning forward
    ctx.save();
    ctx.translate(-2, -24);
    ctx.rotate(0.45);
    ctx.fillStyle = flashTimer > 0 ? '#FFFFFF' : outfit.tunic;
    drawRoundedRect(ctx, -18, -14, 34, 24, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = outfit.vest;
    drawRoundedRect(ctx, -8, -12, 18, 20, 6);
    ctx.fill();
    ctx.restore();

    // Head low
    ctx.save();
    ctx.translate(16, -32);
    ctx.fillStyle = flashTimer > 0 ? '#FFFFFF' : outfit.skin;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair tuft
    ctx.fillStyle = outfit.hair;
    ctx.beginPath();
    ctx.arc(-4, -6, 12, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    ctx.stroke();

    // Accessory strip
    ctx.fillStyle = outfit.accent;
    drawRoundedRect(ctx, -14, -9, 26, 6, 3);
    ctx.fill();
    ctx.stroke();

    // Determined eye
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(6, 0, 2.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Standing / Running / Jumping cartoon explorer
    ctx.translate(0, -bob);

    // Flowing scarf / headband tail behind head
    ctx.fillStyle = outfit.accent;
    ctx.beginPath();
    ctx.moveTo(-6, -68);
    ctx.quadraticCurveTo(
      -26,
      -74 + Math.sin(runCycle * 1.1 + time * 5) * 6,
      -42,
      -62 + Math.cos(runCycle) * 5
    );
    ctx.lineTo(-36, -54 + Math.cos(runCycle) * 4);
    ctx.quadraticCurveTo(-20, -64, -4, -60);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Back arm
    ctx.save();
    ctx.translate(-2, -48);
    ctx.rotate(oppSwing * 0.72);
    ctx.fillStyle = outfit.skin;
    drawRoundedRect(ctx, -5, 0, 10, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Back leg
    ctx.save();
    ctx.translate(-4, -26);
    ctx.rotate(oppSwing * 0.78);
    ctx.fillStyle = outfit.shorts;
    drawRoundedRect(ctx, -7, 0, 14, 17, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = outfit.shoe;
    drawRoundedRect(ctx, -6, 13, 20, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Front leg
    ctx.save();
    ctx.translate(5, -26);
    ctx.rotate(legSwing * 0.78);
    ctx.fillStyle = outfit.shorts;
    drawRoundedRect(ctx, -7, 0, 14, 17, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = outfit.shoe;
    drawRoundedRect(ctx, -5, 13, 20, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Torso (slightly leaning forward)
    ctx.save();
    ctx.translate(0, -40);
    ctx.rotate(0.14);
    // Tiny explorer backpack
    ctx.fillStyle = outfit.accentDark;
    drawRoundedRect(ctx, -20, -14, 14, 24, 6);
    ctx.fill();
    ctx.stroke();

    // Main tunic
    ctx.fillStyle = flashTimer > 0 ? '#FFFFFF' : outfit.tunic;
    drawRoundedRect(ctx, -12, -16, 26, 30, 9);
    ctx.fill();
    ctx.stroke();

    // Contrast vest panel
    ctx.fillStyle = flashTimer > 0 ? '#FFFFFF' : outfit.vest;
    drawRoundedRect(ctx, -4, -14, 15, 22, 5);
    ctx.fill();

    // Neck scarf
    ctx.fillStyle = outfit.accent;
    drawRoundedRect(ctx, -13, -18, 28, 7, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Front arm
    ctx.save();
    ctx.translate(5, -48);
    ctx.rotate(legSwing * 0.7);
    ctx.fillStyle = outfit.skin;
    drawRoundedRect(ctx, -5, 0, 10, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Head
    ctx.save();
    ctx.translate(4, -67);
    ctx.rotate(0.08);
    ctx.fillStyle = flashTimer > 0 ? '#FFFFFF' : outfit.skin;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair
    ctx.fillStyle = outfit.hair;
    ctx.beginPath();
    ctx.arc(-3, -6, 14, Math.PI * 0.85, Math.PI * 2.15);
    ctx.lineTo(12, -8);
    ctx.quadraticCurveTo(-2, -14, -16, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Outfit-specific headgear accessory
    if (outfit.accessory === 'headband' || outfit.accessory === 'bandana') {
      ctx.fillStyle = outfit.accent;
      drawRoundedRect(ctx, -15, -11, 30, 7, 3);
      ctx.fill();
      ctx.stroke();
      if (outfit.accessory === 'bandana') {
        ctx.fillStyle = '#FFF8EB';
        ctx.beginPath();
        ctx.arc(6, -7.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (outfit.accessory === 'visor') {
      ctx.fillStyle = outfit.accent;
      drawRoundedRect(ctx, -15, -13, 28, 8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6, -9);
      ctx.lineTo(24, -6);
      ctx.lineTo(18, -1);
      ctx.lineTo(5, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (outfit.accessory === 'goggles') {
      ctx.fillStyle = outfit.accent;
      drawRoundedRect(ctx, -15, -12, 30, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9CE7F2';
      ctx.beginPath();
      ctx.arc(5, -11, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(3, -13, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (outfit.accessory === 'leaf') {
      ctx.fillStyle = outfit.accent;
      drawRoundedRect(ctx, -15, -11, 30, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#70C968';
      ctx.beginPath();
      ctx.ellipse(-8, -18, 10, 5, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (outfit.accessory === 'crown') {
      ctx.fillStyle = '#F4C95D';
      ctx.beginPath();
      ctx.moveTo(-12, -10);
      ctx.lineTo(-10, -24);
      ctx.lineTo(-2, -16);
      ctx.lineTo(4, -26);
      ctx.lineTo(10, -16);
      ctx.lineTo(15, -22);
      ctx.lineTo(13, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (outfit.accessory === 'ninja') {
      ctx.fillStyle = outfit.accent;
      drawRoundedRect(ctx, -15, -12, 30, 7, 3);
      ctx.fill();
      ctx.stroke();
      // Lower face mask
      ctx.fillStyle = outfit.tunic;
      ctx.beginPath();
      ctx.arc(2, 4, 14, 0.05, Math.PI - 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (outfit.accessory === 'diver') {
      ctx.fillStyle = outfit.accent;
      drawRoundedRect(ctx, -15, -7, 30, 5, 2.5);
      ctx.fill();
      ctx.stroke();
      // Big brass-rimmed diving mask lens
      ctx.fillStyle = '#9CE7F2';
      ctx.beginPath();
      ctx.ellipse(6, -1, 8.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E09F3E';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
    } else if (outfit.accessory === 'dinohat') {
      // Cute green mini dino hood over head
      ctx.fillStyle = '#2E936C';
      ctx.beginPath();
      ctx.arc(-1, -4, 17, Math.PI * 0.85, Math.PI * 2.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F4C95D';
      ctx.beginPath();
      ctx.moveTo(-10, -17);
      ctx.lineTo(-4, -27);
      ctx.lineTo(2, -17);
      ctx.lineTo(8, -25);
      ctx.lineTo(11, -15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (outfit.accessory === 'wizardhat') {
      ctx.fillStyle = '#3D3B8E';
      ctx.beginPath();
      ctx.ellipse(0, -11, 22, 6, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-14, -12);
      ctx.lineTo(-2, -38);
      ctx.lineTo(14, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Golden star emblem
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.arc(0, -21, 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (outfit.accessory === 'santahat') {
      // Red velvet Santa hat with fluffy white trim and pom-pom
      ctx.fillStyle = '#D92B2B';
      ctx.beginPath();
      ctx.moveTo(-15, -10);
      ctx.quadraticCurveTo(-8, -32, 6, -30);
      ctx.quadraticCurveTo(18, -28, 12, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, -17, -14, 34, 9, 4.5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-18, -24, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (outfit.accessory === 'cowboyhat') {
      // Wide-brimmed Canyon Cowboy sheriff hat with gold band & star
      ctx.fillStyle = '#7A421E';
      ctx.beginPath();
      ctx.ellipse(0, -11, 26, 6.5, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-13, -12);
      ctx.quadraticCurveTo(-12, -28, -4, -27);
      ctx.quadraticCurveTo(2, -22, 8, -27);
      ctx.quadraticCurveTo(14, -26, 13, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = outfit.accent;
      ctx.fillRect(-12, -16, 24, 4.5);
    } else if (outfit.accessory === 'chefhat') {
      // Puffy tall cartoon chef toque
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, -13, -16, 26, 8, 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-10, -24, 9, 0, Math.PI * 2);
      ctx.arc(0, -28, 10.5, 0, Math.PI * 2);
      ctx.arc(10, -24, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (outfit.accessory === 'spacehelmet') {
      // Glossy astronaut bubble visor helmet with goofy antenna
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-4, -18);
      ctx.lineTo(-10, -32);
      ctx.stroke();
      ctx.fillStyle = outfit.accent;
      ctx.beginPath();
      ctx.arc(-10, -33, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(156, 231, 242, 0.34)';
      ctx.beginPath();
      ctx.arc(0, -1, 20.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -1, 21.5, 0, Math.PI * 2);
      ctx.stroke();
      // Glossy reflection arc
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -1, 15.5, Math.PI * 1.15, Math.PI * 1.48);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
    } else if (outfit.accessory === 'piratehat') {
      // Bold tricorn pirate hat with gold trim
      ctx.fillStyle = '#241F2B';
      ctx.beginPath();
      ctx.moveTo(-22, -10);
      ctx.quadraticCurveTo(-8, -32, 2, -26);
      ctx.quadraticCurveTo(14, -30, 22, -10);
      ctx.quadraticCurveTo(0, -6, -22, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-16, -12);
      ctx.quadraticCurveTo(2, -22, 16, -12);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.fillStyle = '#FFF8EB';
      ctx.beginPath();
      ctx.arc(2, -18, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cheek blush & bright expressive eye
    ctx.fillStyle = 'rgba(232, 93, 63, 0.35)';
    ctx.beginPath();
    ctx.ellipse(5, 5, 4, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isCrash) {
      // Cartoon dizzy X eye
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(4, -3);
      ctx.lineTo(10, 3);
      ctx.moveTo(10, -3);
      ctx.lineTo(4, 3);
      ctx.stroke();
    } else {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(7, 0, 2.6, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(8, -1.2, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cheerful determined grin (or gasp on stumble/crash)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (options?.stumble || isCrash) {
      ctx.arc(10, 7, 3, 0, Math.PI * 2);
    } else {
      ctx.arc(8, 6, 4, 0.1, Math.PI * 0.72);
    }
    ctx.stroke();

    // Orbiting cartoon dizzy stars on crash!
    if (isCrash) {
      for (let s = 0; s < 3; s++) {
        const ang = time * 4.5 + (s * Math.PI * 2) / 3;
        const sx = Math.cos(ang) * 20;
        const sy = -24 + Math.sin(ang) * 6;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = '#FFD166';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.lineTo(1.8, -1.5);
        ctx.lineTo(5, 0);
        ctx.lineTo(1.8, 1.5);
        ctx.lineTo(0, 5);
        ctx.lineTo(-1.8, 1.5);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-1.8, -1.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  ctx.restore();

  // Protective Shield Bubble drawn over runner
  if (shieldTimer > 0) {
    const expiring = shieldTimer < 1.6;
    const showRing = !expiring || Math.floor(shieldTimer * 10) % 2 === 0;
    if (showRing) {
      const cy = groundY - yOffset - (isDucking ? 26 : 44);
      const radius = isDucking ? 46 : 54;
      const pulse = 1 + Math.sin(time * 8) * 0.035;
      ctx.save();
      ctx.translate(x, cy);
      ctx.scale(pulse, pulse);

      const shieldGrad = ctx.createRadialGradient(-10, -14, 8, 0, 0, radius);
      shieldGrad.addColorStop(0, 'rgba(224, 251, 255, 0.36)');
      shieldGrad.addColorStop(0.75, 'rgba(86, 214, 232, 0.22)');
      shieldGrad.addColorStop(1, 'rgba(30, 158, 184, 0.55)');
      ctx.fillStyle = shieldGrad;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#E0FBFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, radius - 9, Math.PI * 1.15, Math.PI * 1.48);
      ctx.stroke();
      ctx.restore();
    }
  }
}

export interface DinoAnimOptions {
  state: 'chase' | 'roar' | 'stumble' | 'bite';
  time: number;
}

export function drawDino(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  strideCycle: number,
  jawOpen: number,
  skin: DinoSkin,
  scale = 1,
  anim?: DinoAnimOptions
): void {
  const animState = anim?.state ?? 'chase';
  const time = anim?.time ?? 0;

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(43, 27, 20, 0.28)';
  ctx.beginPath();
  ctx.ellipse(-6, 4, 66, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const bounce =
    animState === 'stumble'
      ? Math.abs(Math.sin(time * 16)) * 5
      : Math.abs(Math.sin(strideCycle)) * 10;
  const legA = Math.sin(strideCycle);
  const legB = Math.sin(strideCycle + Math.PI);
  const tailWag = Math.sin(strideCycle * 0.9) * 8;

  ctx.translate(0, -bounce);
  if (animState === 'stumble') {
    ctx.rotate(-0.12 + Math.sin(time * 22) * 0.03);
  } else if (animState === 'bite') {
    ctx.rotate(0.08);
    ctx.translate(10, 0);
  } else if (animState === 'roar') {
    ctx.rotate(-0.05);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Tail behind body
  ctx.fillStyle = skin.body;
  ctx.beginPath();
  ctx.moveTo(-26, -62);
  ctx.quadraticCurveTo(-78, -68 + tailWag, -118, -84 + tailWag * 1.4);
  ctx.quadraticCurveTo(-82, -38 + tailWag * 0.5, -26, -32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Back leg
  ctx.save();
  ctx.translate(-14, -36);
  ctx.rotate(legB * 0.55);
  ctx.fillStyle = skin.bodyDark;
  drawRoundedRect(ctx, -14, -4, 28, 38, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = skin.bodyDark;
  drawRoundedRect(ctx, -10, 28, 30, 14, 6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Dorsal crests along back & neck
  ctx.fillStyle = skin.crest;
  const crests = [
    [-68, -71 + tailWag * 0.7],
    [-46, -80 + tailWag * 0.3],
    [-24, -89],
    [0, -96],
    [16, -114],
    [22, -132],
  ];
  for (const [cx, cy] of crests) {
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 12);
    ctx.lineTo(cx - 2, cy - 6);
    ctx.lineTo(cx + 10, cy + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Main chunky torso
  ctx.fillStyle = skin.body;
  ctx.beginPath();
  ctx.ellipse(2, -62, 46, 36, -0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Skin pattern markings
  ctx.fillStyle = skin.patternColor;
  if (skin.pattern === 'stripes') {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(-20 + i * 16, -78 - i * 4, 5, 11, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (skin.pattern === 'spots') {
    ctx.beginPath();
    ctx.arc(-18, -70, 7, 0, Math.PI * 2);
    ctx.arc(-2, -78, 5.5, 0, Math.PI * 2);
    ctx.arc(10, -64, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin.pattern === 'cracks') {
    ctx.strokeStyle = skin.patternColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-26, -68);
    ctx.lineTo(-14, -74);
    ctx.lineTo(-8, -62);
    ctx.moveTo(0, -82);
    ctx.lineTo(6, -70);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
  } else if (skin.pattern === 'chevron') {
    ctx.strokeStyle = skin.patternColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-22, -74);
    ctx.lineTo(-14, -64);
    ctx.lineTo(-6, -74);
    ctx.moveTo(0, -80);
    ctx.lineTo(8, -70);
    ctx.lineTo(16, -80);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
  } else if (skin.pattern === 'scales') {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-18 + i * 14, -70 - i * 4, 6, Math.PI, 0);
      ctx.fill();
    }
  } else if (skin.pattern === 'stars') {
    for (const [sx, sy] of [
      [-18, -68],
      [-2, -78],
      [8, -62],
    ]) {
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(sx + 4, sy);
      ctx.lineTo(sx, sy + 6);
      ctx.lineTo(sx - 4, sy);
      ctx.closePath();
      ctx.fill();
    }
  } else if (skin.pattern === 'candystripes') {
    ctx.strokeStyle = '#D92B2B';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-24, -76);
    ctx.lineTo(-10, -56);
    ctx.moveTo(-6, -82);
    ctx.lineTo(8, -62);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-15, -80);
    ctx.lineTo(-1, -60);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
  } else if (skin.pattern === 'flames') {
    for (let i = 0; i < 3; i++) {
      const fx = -24 + i * 16;
      const fy = -64 - i * 4;
      ctx.fillStyle = i % 2 === 0 ? '#FF9E3D' : skin.patternColor;
      ctx.beginPath();
      ctx.moveTo(fx - 7, fy + 8);
      ctx.quadraticCurveTo(fx - 2, fy - 12, fx + 3, fy - 16);
      ctx.quadraticCurveTo(fx + 9, fy - 6, fx + 7, fy + 8);
      ctx.closePath();
      ctx.fill();
    }
  } else if (skin.pattern === 'polka') {
    const polkaColors = ['#FF6B9D', '#FFD166', '#56E0F5', '#FFFFFF'];
    const dots = [
      [-22, -70, 5.5],
      [-8, -78, 6],
      [4, -66, 5],
      [-10, -56, 4.5],
    ];
    dots.forEach(([dx, dy, dr], idx) => {
      ctx.fillStyle = polkaColors[idx % polkaColors.length];
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Warm contrasting belly
  ctx.fillStyle = skin.belly;
  ctx.beginPath();
  ctx.ellipse(18, -50, 26, 22, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Tiny waving cartoon arms
  ctx.save();
  ctx.translate(34, -66);
  ctx.rotate(-0.3 + Math.sin(strideCycle * 1.4) * 0.25);
  ctx.fillStyle = skin.body;
  drawRoundedRect(ctx, -4, -4, 18, 9, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Front leg
  ctx.save();
  ctx.translate(-2, -34);
  ctx.rotate(legA * 0.55);
  ctx.fillStyle = skin.body;
  drawRoundedRect(ctx, -14, -4, 28, 38, 12);
  ctx.fill();
  ctx.stroke();
  drawRoundedRect(ctx, -8, 28, 30, 14, 6);
  ctx.fill();
  ctx.stroke();
  // Cute white claws
  ctx.fillStyle = '#FFF8EB';
  ctx.beginPath();
  ctx.arc(18, 35, 3, 0, Math.PI * 2);
  ctx.arc(23, 36, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Neck + Big friendly-fierce Head
  ctx.save();
  ctx.translate(28 + (animState === 'bite' ? 8 : 0), -98 - (animState === 'roar' ? 5 : 0));
  const headTilt =
    animState === 'roar'
      ? -0.26
      : animState === 'stumble'
        ? -0.18
        : animState === 'bite'
          ? 0.14
          : 0.06 - jawOpen * 0.08;
  ctx.rotate(headTilt);

  // Lower jaw (swings open on roar/chomp)
  ctx.save();
  ctx.translate(4, 10);
  ctx.rotate(jawOpen * (animState === 'bite' ? 0.68 : 0.55));
  ctx.fillStyle = skin.bodyDark;
  drawRoundedRect(ctx, -12, 0, 56, 17, 8);
  ctx.fill();
  ctx.stroke();
  // Lower tiny teeth
  ctx.fillStyle = '#FFF8EB';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(14 + i * 11, 1);
    ctx.lineTo(18 + i * 11, -7);
    ctx.lineTo(22 + i * 11, 1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Upper snout / skull
  ctx.fillStyle = skin.body;
  ctx.beginPath();
  ctx.moveTo(-24, 16);
  ctx.quadraticCurveTo(-28, -28, 12, -28);
  ctx.lineTo(54, -22);
  ctx.quadraticCurveTo(68, -18, 66, 2);
  ctx.quadraticCurveTo(64, 14, 42, 12);
  ctx.lineTo(-10, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Upper teeth
  ctx.fillStyle = '#FFF8EB';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(18 + i * 11, 12);
    ctx.lineTo(22 + i * 11, 21);
    ctx.lineTo(26 + i * 11, 12);
    ctx.closePath();
    ctx.fill();
  }

  // Nostril
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(52, -13, 3, 0, Math.PI * 2);
  ctx.fill();

  // Expressive eye + playful brow
  ctx.fillStyle = animState === 'stumble' ? '#FFFFFF' : skin.eyeIris;
  ctx.beginPath();
  ctx.ellipse(22, -10, animState === 'stumble' ? 10 : 9, animState === 'stumble' ? 11 : 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(25, -9, animState === 'stumble' ? 3 : 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(26.5, -11, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Angled brow reflects chase / roar / stumble / bite mood!
  ctx.strokeStyle = skin.bodyDark;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  if (animState === 'stumble') {
    ctx.moveTo(12, -18);
    ctx.lineTo(31, -24);
  } else if (animState === 'bite') {
    ctx.moveTo(10, -23);
    ctx.lineTo(33, -13);
  } else {
    ctx.moveTo(12, -21);
    ctx.lineTo(31, -16);
  }
  ctx.stroke();

  // Expressive comic cues: roar arcs, stumble sweat drop, bite snap lines
  if (animState === 'roar') {
    const wave = (time * 3.5) % 1;
    ctx.strokeStyle = `rgba(255, 225, 130, ${0.85 - wave * 0.5})`;
    ctx.lineWidth = 4;
    for (let i = 0; i < 2; i++) {
      const r = 18 + i * 16 + wave * 18;
      ctx.beginPath();
      ctx.arc(62, 16, r, -0.55, 0.55);
      ctx.stroke();
    }
  } else if (animState === 'stumble') {
    ctx.fillStyle = '#8FE3F9';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const dropY = -28 + Math.sin(time * 12) * 3;
    ctx.moveTo(2, dropY - 9);
    ctx.quadraticCurveTo(9, dropY + 2, 2, dropY + 6);
    ctx.quadraticCurveTo(-5, dropY + 2, 2, dropY - 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (animState === 'bite') {
    ctx.strokeStyle = 'rgba(255, 248, 235, 0.85)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(72, -2);
    ctx.lineTo(86, -8);
    ctx.moveTo(74, 14);
    ctx.lineTo(88, 18);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  groundY: number,
  time: number,
  rimGlowAlpha = 0,
  rimGlowColor = '#FFF3D1'
): void {
  const bottomY = groundY - obs.yOffset;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (obs.hit) {
    ctx.globalAlpha = 0.4;
  }

  // Subtle pale rim highlight halo behind obstacles in dusk/night/dust/ash so silhouettes always pop
  if (rimGlowAlpha > 0.14 && !obs.hit) {
    ctx.save();
    ctx.globalAlpha = rimGlowAlpha * 0.28;
    ctx.fillStyle = rimGlowColor;
    drawRoundedRect(ctx, obs.x - 5, bottomY - obs.height - 5, obs.width + 10, obs.height + 10, 14);
    ctx.fill();
    ctx.restore();
  }

  if (obs.kind === 'cactus') {
    const count = obs.variant === 0 ? 1 : obs.variant === 1 ? 2 : 3;
    const step = obs.width / count;
    // Shadow
    ctx.fillStyle = 'rgba(43, 27, 20, 0.25)';
    ctx.beginPath();
    ctx.ellipse(obs.x + obs.width / 2, groundY + 4, obs.width * 0.48, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < count; i++) {
      const cx = obs.x + step * (i + 0.5);
      const ch = i === 1 || count === 1 ? obs.height : obs.height * 0.78;
      // Stem
      ctx.fillStyle = '#2F855A';
      drawRoundedRect(ctx, cx - 10, bottomY - ch, 20, ch + 2, 10);
      ctx.fill();
      ctx.stroke();
      // Left arm
      ctx.fillStyle = '#38A169';
      drawRoundedRect(ctx, cx - 22, bottomY - ch * 0.65, 14, 9, 4);
      ctx.fill();
      ctx.stroke();
      drawRoundedRect(ctx, cx - 22, bottomY - ch * 0.85, 9, ch * 0.24, 4);
      ctx.fill();
      ctx.stroke();
      // Coral flower bud on top
      ctx.fillStyle = '#E85D3F';
      ctx.beginPath();
      ctx.arc(cx, bottomY - ch - 3, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Vertical highlight stripe
      ctx.fillStyle = '#68B665';
      ctx.fillRect(cx - 4, bottomY - ch + 8, 4, ch - 18);
    }
  } else if (obs.kind === 'rock') {
    ctx.fillStyle = 'rgba(43, 27, 20, 0.25)';
    ctx.beginPath();
    ctx.ellipse(obs.x + obs.width / 2, groundY + 4, obs.width * 0.48, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7B6D7D';
    ctx.beginPath();
    ctx.moveTo(obs.x, bottomY);
    ctx.lineTo(obs.x + obs.width * 0.16, bottomY - obs.height * 0.78);
    ctx.lineTo(obs.x + obs.width * 0.48, bottomY - obs.height);
    ctx.lineTo(obs.x + obs.width * 0.82, bottomY - obs.height * 0.7);
    ctx.lineTo(obs.x + obs.width, bottomY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sunlit bevel
    ctx.fillStyle = '#9D8FA0';
    ctx.beginPath();
    ctx.moveTo(obs.x + obs.width * 0.16, bottomY - obs.height * 0.78);
    ctx.lineTo(obs.x + obs.width * 0.48, bottomY - obs.height);
    ctx.lineTo(obs.x + obs.width * 0.56, bottomY - obs.height * 0.42);
    ctx.lineTo(obs.x + obs.width * 0.2, bottomY - obs.height * 0.36);
    ctx.closePath();
    ctx.fill();
  } else if (obs.kind === 'fossil') {
    ctx.fillStyle = 'rgba(43, 27, 20, 0.25)';
    ctx.beginPath();
    ctx.ellipse(obs.x + obs.width / 2, groundY + 4, obs.width * 0.46, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Curved bleached ivory ribcage bones
    const ribs = obs.variant === 0 ? 3 : 4;
    for (let i = 0; i < ribs; i++) {
      const rx = obs.x + 12 + i * ((obs.width - 24) / Math.max(1, ribs - 1));
      const rh = obs.height - Math.abs(i - (ribs - 1) / 2) * 8;
      ctx.fillStyle = '#F7EFE2';
      ctx.beginPath();
      ctx.moveTo(rx - 5, bottomY);
      ctx.quadraticCurveTo(rx - 14, bottomY - rh * 0.7, rx + 4, bottomY - rh);
      ctx.quadraticCurveTo(rx + 14, bottomY - rh * 0.65, rx + 5, bottomY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Dirt mound base
    ctx.fillStyle = '#A86135';
    ctx.beginPath();
    ctx.ellipse(obs.x + obs.width / 2, bottomY - 2, obs.width * 0.44, 9, 0, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  } else if (obs.kind === 'log') {
    ctx.fillStyle = 'rgba(43, 27, 20, 0.25)';
    ctx.beginPath();
    ctx.ellipse(obs.x + obs.width / 2, groundY + 4, obs.width * 0.48, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fallen cedar log
    ctx.fillStyle = '#8C5230';
    drawRoundedRect(ctx, obs.x, bottomY - obs.height + 6, obs.width, obs.height - 6, 14);
    ctx.fill();
    ctx.stroke();
    // Wood highlight ridge
    ctx.fillStyle = '#B06E44';
    ctx.fillRect(obs.x + 16, bottomY - obs.height + 12, obs.width - 30, 8);
    // Cut ring end
    ctx.fillStyle = '#E8C698';
    ctx.beginPath();
    ctx.ellipse(obs.x + 12, bottomY - (obs.height - 6) / 2, 10, (obs.height - 8) / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cute orange toadstool mushroom
    ctx.fillStyle = '#FFF8EB';
    ctx.fillRect(obs.x + obs.width * 0.62 - 4, bottomY - obs.height - 2, 8, 10);
    ctx.fillStyle = '#E85D3F';
    ctx.beginPath();
    ctx.arc(obs.x + obs.width * 0.62, bottomY - obs.height, 11, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (obs.kind === 'pterodactyl') {
    const cx = obs.x + obs.width / 2;
    const cy = bottomY - obs.height / 2 + Math.sin(time * 9 + obs.animOffset) * 5;
    const wingY = Math.sin(time * 13 + obs.animOffset) * 18;

    // Ground drop shadow cue directly beneath flying hazard so height is unmistakable
    ctx.fillStyle = 'rgba(43, 27, 20, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 4, 28, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Telegraph wind streak ahead
    ctx.strokeStyle = 'rgba(255, 248, 235, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 48, cy - 4);
    ctx.lineTo(cx - 72, cy - 4);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;

    // Back wing
    ctx.fillStyle = '#D95443';
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy);
    ctx.lineTo(cx + 26, cy - 20 - wingY * 0.7);
    ctx.lineTo(cx + 38, cy - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Body
    ctx.fillStyle = '#4A3F6B';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24, 12, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head crest & sharp orange beak facing left (toward runner)
    ctx.fillStyle = '#F2C14E';
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy - 4);
    ctx.lineTo(cx - 44, cy + 4);
    ctx.lineTo(cx - 16, cy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E85D3F';
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 8);
    ctx.lineTo(cx + 2, cy - 22);
    ctx.lineTo(cx - 2, cy - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front wing
    ctx.fillStyle = '#E85D4A';
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy + 2);
    ctx.lineTo(cx + 12, cy - 28 + wingY);
    ctx.lineTo(cx + 28, cy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Eye
    ctx.fillStyle = '#FFF8EB';
    ctx.beginPath();
    ctx.arc(cx - 18, cy - 1, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(cx - 19, cy - 1, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (obs.kind === 'vine') {
    const cx = obs.x + obs.width / 2;
    const sway = Math.sin(time * 3.5 + obs.animOffset) * 5;
    const topY = -20;

    // Ground shade hint showing clearance gap under vines
    ctx.fillStyle = 'rgba(43, 27, 20, 0.14)';
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 4, obs.width * 0.45, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // High overhanging wooden branch silhouette at top
    ctx.fillStyle = '#6B4226';
    drawRoundedRect(ctx, obs.x - 16, 0, obs.width + 32, 34, 14);
    ctx.fill();
    ctx.stroke();

    // Hanging tangled emerald vine cords down to exact bottomY
    for (let i = -1; i <= 1; i++) {
      const vx = cx + i * 20;
      ctx.strokeStyle = '#1E563B';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(vx, topY + 24);
      ctx.quadraticCurveTo(vx + sway + i * 5, (bottomY + 24) * 0.5, vx + sway * 1.4, bottomY - 12);
      ctx.stroke();

      ctx.strokeStyle = '#38A169';
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    // Leafy cluster at bottom edge (clearly marks "DUCK BELOW HERE")
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillStyle = '#2F855A';
    ctx.beginPath();
    ctx.arc(cx - 18 + sway, bottomY - 22, 18, 0, Math.PI * 2);
    ctx.arc(cx + 18 + sway, bottomY - 24, 17, 0, Math.PI * 2);
    ctx.arc(cx + sway, bottomY - 14, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bright coral jungle blossom accent so bottom edge pops instantly
    ctx.fillStyle = '#F48C2E';
    ctx.beginPath();
    ctx.arc(cx + sway, bottomY - 14, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawCollectible(
  ctx: CanvasRenderingContext2D,
  item: Collectible,
  groundY: number,
  time: number
): void {
  const bobY = Math.sin(item.bobPhase) * 8;
  const sway = item.kind === 'amber' ? Math.sin(item.bobPhase * 0.6 + item.id) * 0.08 : Math.sin(item.bobPhase * 0.72 + item.id) * 0.1;
  const breathe = 1 + Math.sin(item.bobPhase * 0.85 + item.id) * 0.045;
  const cy = groundY - item.yOffset + bobY;
  ctx.save();
  ctx.translate(item.x, cy);
  ctx.rotate(sway);
  ctx.scale(breathe, breathe);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';

  if (item.kind === 'amber') {
    const glow = 0.25 + Math.sin(time * 7 + item.id) * 0.1;
    ctx.fillStyle = `rgba(255, 209, 102, ${glow})`;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    // Faceted golden amber diamond
    ctx.fillStyle = '#F4A236';
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 17);
    ctx.lineTo(-13, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFE17D';
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(6, -1);
    ctx.lineTo(0, 5);
    ctx.lineTo(-6, -1);
    ctx.closePath();
    ctx.fill();
  } else if (item.kind === 'fruit') {
    // Energy Fruit (2x Score Multiplier) — pulsing coral-magenta berry with green crown
    const pulse = 1 + Math.sin(time * 8 + item.id) * 0.1;
    ctx.fillStyle = 'rgba(255, 107, 157, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, 28 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FF5E8E';
    ctx.beginPath();
    ctx.arc(0, 2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Leafy green crown
    ctx.fillStyle = '#48BB78';
    ctx.beginPath();
    ctx.ellipse(-7, -14, 9, 5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(7, -14, 9, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp gloss & "2x" sparkle mark
    ctx.fillStyle = '#FFF8EB';
    ctx.font = '700 12px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2×', 0, 3);
  } else if (item.kind === 'shield') {
    // Protective Shield — turquoise-and-gold shield emblem
    const pulse = 1 + Math.sin(time * 6 + item.id) * 0.08;
    ctx.fillStyle = 'rgba(86, 214, 232, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 29 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#56D6E8';
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(16, -12);
    ctx.quadraticCurveTo(16, 8, 0, 19);
    ctx.quadraticCurveTo(-16, 8, -16, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E0FBFF';
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(9, -7);
    ctx.quadraticCurveTo(9, 4, 0, 11);
    ctx.quadraticCurveTo(-9, 4, -9, -7);
    ctx.closePath();
    ctx.fill();
  } else if (item.kind === 'magnet') {
    // Amber Magnet — emerald/gold horseshoe magnet
    const pulse = 1 + Math.sin(time * 7 + item.id) * 0.09;
    ctx.fillStyle = 'rgba(72, 187, 120, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, 28 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(0, -2, 11, Math.PI, 0, true);
    ctx.stroke();
    ctx.strokeStyle = '#48BB78';
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.arc(0, -2, 11, Math.PI, 0, true);
    ctx.stroke();

    // Magnet pole caps
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.fillStyle = '#FFD166';
    ctx.fillRect(-16, -14, 10, 12);
    ctx.strokeRect(-16, -14, 10, 12);
    ctx.fillRect(6, -14, 10, 12);
    ctx.strokeRect(6, -14, 10, 12);
  } else if (item.kind === 'rocket') {
    // Rocket Dash Boost — blazing angled cartoon rocket
    const pulse = 1 + Math.sin(time * 10 + item.id) * 0.1;
    ctx.fillStyle = 'rgba(255, 123, 41, 0.34)';
    ctx.beginPath();
    ctx.arc(0, 0, 30 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(-Math.PI / 5);
    // Exhaust flame
    ctx.fillStyle = '#FFE17D';
    ctx.beginPath();
    ctx.moveTo(-18, -5);
    ctx.lineTo(-28 - Math.sin(time * 24) * 3, 0);
    ctx.lineTo(-18, 5);
    ctx.closePath();
    ctx.fill();
    // Rocket body
    ctx.fillStyle = '#FFF8EB';
    ctx.beginPath();
    ctx.moveTo(-14, -9);
    ctx.lineTo(6, -9);
    ctx.quadraticCurveTo(20, 0, 6, 9);
    ctx.lineTo(-14, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Coral nose cone & fins
    ctx.fillStyle = '#E85D3F';
    ctx.beginPath();
    ctx.moveTo(6, -9);
    ctx.quadraticCurveTo(22, 0, 6, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#56D6E8';
    ctx.beginPath();
    ctx.arc(-1, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'heart') {
    // Heart Leaf Heal — coral heart cradled by emerald leaves
    const pulse = 1 + Math.sin(time * 8 + item.id) * 0.1;
    ctx.fillStyle = 'rgba(232, 93, 63, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, 28 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#48BB78';
    ctx.beginPath();
    ctx.ellipse(-10, 12, 10, 5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(10, 12, 10, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E85D3F';
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-18, -2, -16, -18, 0, -7);
    ctx.bezierCurveTo(16, -18, 18, -2, 0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'fossil') {
    // Collectible Golden Fossil (collect 3 to Ride the T-Rex!)
    const pulse = 1 + Math.sin(time * 7 + item.id) * 0.1;
    ctx.fillStyle = 'rgba(255, 225, 125, 0.36)';
    ctx.beginPath();
    ctx.arc(0, 0, 30 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Rounded golden-cream fossil medallion
    ctx.fillStyle = '#F7E7C4';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spiral ammonite shell etched in warm amber brown
    ctx.strokeStyle = '#9C5E2B';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 3.1; a += 0.35) {
      const r = 1.6 + a * 1.15;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r;
      if (a === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Little sparkle dot
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.arc(9, -9, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Slow-Mo Fossil Clock — sapphire & gold pocket clock
    const pulse = 1 + Math.sin(time * 6 + item.id) * 0.08;
    ctx.fillStyle = 'rgba(102, 157, 246, 0.3)';
    ctx.beginPath();
    ctx.arc(0, 0, 29 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#669DF6';
    ctx.beginPath();
    ctx.arc(0, 1, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF8EB';
    ctx.beginPath();
    ctx.arc(0, 1, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.lineTo(0, -6);
    ctx.moveTo(0, 1);
    ctx.lineTo(5.5, 3.5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawForegroundPlants(
  ctx: CanvasRenderingContext2D,
  worldLeft: number,
  worldRight: number,
  groundY: number,
  scrollX: number,
  time: number,
  terrainId: TerrainId,
  isWinter: boolean
): void {
  const fgScroll = scrollX * 1.22;
  const step = 195;
  const start = Math.floor(worldLeft / step) * step - (fgScroll % step);
  const darkColor = isWinter
    ? '#2E5670'
    : terrainId === 'volcano'
      ? '#3D2224'
      : terrainId === 'jungle'
        ? '#1F4F32'
        : '#4A2B1D';
  const leafColor = isWinter
    ? '#5C93B2'
    : terrainId === 'volcano'
      ? '#6B332E'
      : terrainId === 'jungle'
        ? '#2E7D4F'
        : '#5C6F38';
  const accentColor = isWinter
    ? '#EEF8FF'
    : terrainId === 'volcano'
      ? '#E85D3F'
      : '#8DB354';

  // Keep lush silhouettes anchored below the active play lane (groundY + 86..bottom)
  const baseY = groundY + 134;
  ctx.save();
  for (let px = start; px < worldRight + step; px += step) {
    const idx = Math.abs(Math.floor((px + fgScroll) / step));
    const sway = Math.sin(time * 2.0 + idx * 1.7) * 4;
    const h = 44 + (idx % 3) * 10;
    ctx.save();
    ctx.translate(px, baseY);

    if (isWinter) {
      // Foreground frosted rounded pine cluster
      ctx.fillStyle = darkColor;
      ctx.beginPath();
      ctx.moveTo(-40, 14);
      ctx.quadraticCurveTo(-20, -h * 0.55, sway * 0.3, -h);
      ctx.quadraticCurveTo(20, -h * 0.55, 40, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-16, -h * 0.44);
      ctx.quadraticCurveTo(-6, -h * 0.72, sway * 0.3, -h);
      ctx.quadraticCurveTo(6, -h * 0.72, 16, -h * 0.44);
      ctx.quadraticCurveTo(0, -h * 0.32, -16, -h * 0.44);
      ctx.closePath();
      ctx.fill();
    } else if (idx % 2 === 0) {
      // Soft rounded cartoon fern fan
      ctx.fillStyle = darkColor;
      for (const b of [-2, -1, 0, 1, 2]) {
        ctx.save();
        ctx.rotate(b * 0.34 + sway * 0.008);
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.56, 10, h * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = leafColor;
      for (const b of [-1, 0, 1]) {
        ctx.save();
        ctx.rotate(b * 0.28 + sway * 0.01);
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.48, 7.5, h * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      // Organic swaying grass blades rising from a cozy bush mound
      ctx.fillStyle = darkColor;
      ctx.beginPath();
      ctx.arc(-20, 4, 24, Math.PI, 0);
      ctx.arc(4, -2, 28, Math.PI, 0);
      ctx.arc(26, 6, 20, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = leafColor;
      ctx.beginPath();
      ctx.arc(-6, -8, 19, Math.PI, 0);
      ctx.arc(16, -4, 15, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-18 + sway * 0.5, -24, 6, 18, -0.32, 0, Math.PI * 2);
      ctx.ellipse(2 + sway * 0.7, -34, 6.5, 22, 0.08, 0, Math.PI * 2);
      ctx.ellipse(22 + sway * 0.4, -22, 5.5, 16, 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(2 + sway * 0.4, -18, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawWeatherOverlay(
  ctx: CanvasRenderingContext2D,
  weather: WeatherState,
  worldLeft: number,
  worldRight: number,
  skyTop: number,
  groundY: number,
  scrollX: number,
  time: number,
  reducedMotion: boolean
): void {
  if (weather.kind === 'clear' || weather.intensity <= 0.04) return;
  const spanW = Math.max(1000, worldRight - worldLeft);
  const spanH = Math.max(420, groundY - skyTop + 80);

  ctx.save();
  // Soft atmospheric haze across scene
  ctx.fillStyle = weather.hazeColor;
  ctx.globalAlpha = weather.hazeAlpha;
  ctx.fillRect(worldLeft, skyTop, spanW, spanH + 140);

  if (weather.kind === 'dust') {
    const streakCount = reducedMotion ? 8 : Math.round(18 * weather.intensity);
    ctx.strokeStyle = '#F5CFA0';
    ctx.lineCap = 'round';
    for (let i = 0; i < streakCount; i++) {
      const speed = reducedMotion ? 160 : 580 + (i % 4) * 140;
      const sx =
        worldLeft +
        (((i * 197 - scrollX * 0.45 - time * speed) % spanW) + spanW) % spanW;
      const sy = skyTop + 40 + ((i * 89 + Math.sin(time * 2 + i) * 18) % Math.max(200, groundY - skyTop));
      ctx.globalAlpha = weather.intensity * (0.24 + (i % 3) * 0.08);
      ctx.lineWidth = 2 + (i % 2) * 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 68 + (i % 3) * 24, sy + 10);
      ctx.stroke();
    }
  } else if (weather.kind === 'ash') {
    const flakeCount = reducedMotion ? 10 : Math.round(28 * weather.intensity);
    for (let i = 0; i < flakeCount; i++) {
      const fall = reducedMotion ? 22 : 52 + (i % 4) * 18;
      const ax =
        worldLeft +
        (((i * 173 - scrollX * 0.25 - time * (38 + (i % 3) * 14)) % spanW) + spanW) % spanW;
      const ay = skyTop + ((i * 101 + time * fall) % spanH);
      const isEmber = i % 5 === 0;
      ctx.fillStyle = isEmber ? '#FFB74D' : '#3C3538';
      ctx.globalAlpha = weather.intensity * (isEmber ? 0.65 : 0.48);
      ctx.beginPath();
      ctx.arc(ax, ay, isEmber ? 2.6 : 2.2 + (i % 3) * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  viewportW: number,
  viewportH: number,
  outfit: RunnerOutfit,
  dinoSkin: DinoSkin,
  vehicle?: RideableItem,
  vehicleSkin?: RideableSkin
): void {
  const { worldWidth, worldHeight, groundY } = GAME_CONFIG;

  ctx.save();
  // Frame full horizontal action cleanly on BOTH wide desktop and tall portrait mobile!
  // On wide screens fit height so characters look bold; on narrow screens cap scale so >= 800 world units remain visible
  const minVisibleWorldW = viewportW < 640 ? 780 : 1080;
  const scaleByH = viewportH / worldHeight;
  const scaleByMinW = viewportW / minVisibleWorldW;
  const scale = Math.max(0.42, Math.min(scaleByH, scaleByMinW));

  const visibleWorldW = viewportW / scale;
  const visibleWorldH = viewportH / scale;
  // Left-aligned with gentle margin so the T-Rex tail at x ~ 40 is never clipped
  const offsetX = viewportW > 960 ? (viewportW - worldWidth * scale) * 0.25 : 0;
  // Place ground nicely above bottom safe area (higher up on tall mobile screens to leave room for touch buttons!)
  const desiredGroundScreenY =
    viewportW < 640
      ? viewportH * 0.68
      : viewportH * 0.81;
  const offsetY = desiredGroundScreenY - groundY * scale;

  const terrain = state.forcedTerrain
    ? getTerrainStatic(state.forcedTerrain)
    : getTerrainBlend(state.score);
  const pal = terrain.palette;
  const lighting = getTimeOfDayLighting(state.elapsedTime);
  const weather = getWeatherState(state.elapsedTime, terrain.currentId);
  const obstacleRimAlpha = Math.min(
    0.9,
    Math.max(lighting.rimGlowAlpha, weather.intensity * 0.55)
  );
  const obstacleRimColor = lighting.nightAmount >= 0.35 ? '#FFF3D1' : '#FFE8B0';

  // Fill entire viewport with blended terrain sky gradient first (no letterbox seams ever!)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, viewportH);
  bgGrad.addColorStop(0, pal.skyTop);
  bgGrad.addColorStop(0.58, pal.skyMid);
  bgGrad.addColorStop(1, pal.groundDeep);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, viewportW, viewportH);

  // Camera shake (trauma squared for punchy decay)
  const shakeAmt = state.shakeTrauma * state.shakeTrauma * 14;
  const shakeX = shakeAmt > 0 ? Math.sin(state.elapsedTime * 57) * shakeAmt : 0;
  const shakeY = shakeAmt > 0 ? Math.cos(state.elapsedTime * 49) * shakeAmt : 0;

  ctx.translate(offsetX + shakeX, offsetY + shakeY);
  ctx.scale(scale, scale);

  const worldLeft = -offsetX / scale - 200;
  const worldRight = worldLeft + visibleWorldW + 460;
  const skyTop = -offsetY / scale - 160;
  const groundBottom = visibleWorldH + Math.abs(offsetY / scale) + 400;

  // 1. Blended Sky Gradient spanning full visible width
  const skyGrad = ctx.createLinearGradient(0, Math.min(-180, skyTop), 0, groundY);
  skyGrad.addColorStop(0, pal.skyTop);
  skyGrad.addColorStop(0.45, pal.skyMid);
  skyGrad.addColorStop(1, pal.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(worldLeft, skyTop, worldRight - worldLeft, groundY - skyTop);

  // 1a. Smooth Day/Sunset/Night sky tint overlay (keeps Christmas Wonderland luminous)
  const skyWashFactor = terrain.isChristmas ? 0.35 : 1;
  if (lighting.skyTintAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = lighting.skyTintAlpha * skyWashFactor;
    ctx.fillStyle = lighting.skyTintColor;
    ctx.fillRect(worldLeft, skyTop, worldRight - worldLeft, groundY - skyTop);
    ctx.restore();
  }

  // 1b. Twinkling Stars for Twilight, Christmas Wonderland, and Night cycle
  const totalStarAlpha = Math.min(1, Math.max(pal.starAmount, lighting.extraStarAlpha * 0.9));
  if (totalStarAlpha > 0.05) {
    for (let i = 0; i < 32; i++) {
      const sx = worldLeft + ((i * 197 + 83) % Math.max(900, worldRight - worldLeft));
      const sy = skyTop + 40 + ((i * 131) % Math.max(120, groundY - skyTop - 180));
      const twinkle = 0.45 + 0.55 * Math.sin(state.elapsedTime * (2.2 + (i % 3)) + i);
      ctx.fillStyle = `rgba(255, 250, 224, ${totalStarAlpha * twinkle * 0.85})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.8 + (i % 2) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 1c. Shimmering Northern Lights Aurora (Glacier & Christmas Wonderland!)
  if (pal.auroraAmount > 0.05) {
    ctx.save();
    ctx.globalAlpha = pal.auroraAmount * 0.34;
    const auroraGrad = ctx.createLinearGradient(worldLeft, 40, worldRight, 190);
    auroraGrad.addColorStop(0, '#56E0F5');
    auroraGrad.addColorStop(0.5, '#59E8A5');
    auroraGrad.addColorStop(1, '#B388FF');
    ctx.strokeStyle = auroraGrad;
    ctx.lineWidth = 42;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let ax = worldLeft; ax <= worldRight; ax += 80) {
      const ay = 108 + Math.sin(ax * 0.0055 + state.elapsedTime * 0.8) * 34;
      if (ax === worldLeft) ctx.moveTo(ax, ay);
      else ctx.lineTo(ax, ay);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 2. Sun arching across the day -> sunset sky, handing off to a glowing Crescent Moon at night
  const sunVisibility = terrain.isChristmas ? 1 : Math.max(0, 1 - lighting.moonAlpha * 1.15);
  if (sunVisibility > 0.02) {
    const sunX = 960 - (lighting.sunArc - 0.35) * 180;
    const sunY = terrain.isChristmas
      ? 148
      : 148 + Math.pow(lighting.sunArc - 0.35, 2) * 260;
    ctx.save();
    ctx.globalAlpha = 0.28 * sunVisibility;
    ctx.fillStyle = lighting.sunsetAmount > 0.25 ? '#FF9B54' : pal.sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 106, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.5 * sunVisibility;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = sunVisibility;
    ctx.fillStyle = lighting.sunsetAmount > 0.3 ? '#FFD166' : pal.sunCore;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (lighting.moonAlpha > 0.04 && !terrain.isChristmas) {
    const moonX = 920;
    const moonY = 128;
    ctx.save();
    ctx.globalAlpha = lighting.moonAlpha * 0.25;
    ctx.fillStyle = '#D9ECFF';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = lighting.moonAlpha;
    ctx.fillStyle = '#FFF9E6';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 36, 0, Math.PI * 2);
    ctx.fill();
    // Crescent shadow cutout
    ctx.fillStyle = '#1E2C59';
    ctx.beginPath();
    ctx.arc(moonX + 13, moonY - 7, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3. Drifting Clouds
  const cloudDrift = state.scrollX * 0.06 + state.elapsedTime * (state.reducedMotion ? 3 : 10);
  const cloudSpecs = [
    { x: 140, y: 112, s: 0.95 },
    { x: 480, y: 74, s: 1.05 },
    { x: 820, y: 148, s: 0.85 },
    { x: 1160, y: 98, s: 1.05 },
  ];
  for (const c of cloudSpecs) {
    const wrappedX = ((c.x - cloudDrift) % (worldWidth + 360) + (worldWidth + 360)) % (worldWidth + 360) - 180;
    drawCloud(ctx, wrappedX, c.y, c.s, pal.cloudFill, pal.cloudShade);
  }

  // 4. Distant Volcano / Snow Peak
  const farOffset = state.scrollX * 0.1;
  const volcanoX = (((1040 - farOffset) % 1900) + 1900) % 1900 - 260;
  drawVolcano(ctx, volcanoX, groundY - 12, state.elapsedTime, pal);

  // Far mountain ridge
  ctx.fillStyle = pal.farPeak;
  ctx.beginPath();
  ctx.moveTo(worldLeft, groundY);
  for (let i = -2; i < 10; i++) {
    const px = i * 260 - (farOffset % 260);
    ctx.lineTo(px + 65, groundY - 115 - (Math.abs(i) % 2) * 35);
    ctx.lineTo(px + 180, groundY - 72);
  }
  ctx.lineTo(worldRight, groundY);
  ctx.closePath();
  ctx.fill();

  // 5. Midground Mesas / Glacier Cliffs
  const mesaOffset = state.scrollX * 0.24;
  const mesaLoop = 1700;
  const mesas = [
    { x: 80, w: 280, h: 165 },
    { x: 520, w: 340, h: 130 },
    { x: 1020, w: 260, h: 185 },
    { x: 1380, w: 250, h: 120 },
  ];
  for (const m of mesas) {
    const mx = (((m.x - mesaOffset) % mesaLoop) + mesaLoop) % mesaLoop - 320;
    drawMesa(ctx, mx, groundY - 8, m.w, m.h, pal.mesaMain, pal.mesaShadow, pal.mesaTop);
  }

  // Rolling valley shelf behind road
  ctx.fillStyle = pal.valleyTop;
  ctx.fillRect(worldLeft, groundY - 26, worldRight - worldLeft, 28);
  ctx.fillStyle = pal.valleyBottom;
  ctx.fillRect(worldLeft, groundY - 10, worldRight - worldLeft, 14);

  // 6. Midground Scenery (cars, ferns/pines, bushes, candy-cane signposts)
  for (const prop of state.scenery) {
    drawSceneryProp(ctx, prop, groundY, state.elapsedTime, terrain.isChristmas, terrain.isWinter);
  }

  // 7. Foreground Running Track (high-contrast biome lane)
  ctx.fillStyle = pal.groundTop;
  ctx.fillRect(worldLeft, groundY, worldRight - worldLeft, 28);
  ctx.fillStyle = pal.groundMid;
  ctx.fillRect(worldLeft, groundY + 26, worldRight - worldLeft, 48);
  ctx.fillStyle = pal.groundDeep;
  ctx.fillRect(worldLeft, groundY + 70, worldRight - worldLeft, groundBottom);

  // Bold ground line so feet placement is unmistakable
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(worldLeft, groundY);
  ctx.lineTo(worldRight, groundY);
  ctx.stroke();

  // Scrolling ground pebbles & sand/snow dashes
  ctx.fillStyle = pal.pebble;
  const pebbleStep = 85;
  const pShift = state.scrollX % pebbleStep;
  const pebbleStart = Math.floor(worldLeft / pebbleStep) * pebbleStep - pShift;
  for (let px = pebbleStart; px < worldRight + 100; px += pebbleStep) {
    const hash = Math.abs(Math.floor((px + state.scrollX) / pebbleStep));
    ctx.beginPath();
    ctx.ellipse(px, groundY + 14 + (hash % 3) * 14, 9 + (hash % 5), 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.dash;
    ctx.fillRect(px + 34, groundY + 28 + (hash % 2) * 12, 16, 4);
    ctx.fillStyle = pal.pebble;
  }

  // Falling cartoon snow for Glacier & Christmas Wonderland
  if (pal.snowAmount > 0.05) {
    const spanW = Math.max(1000, worldRight - worldLeft);
    const flakeCount = Math.round(36 * pal.snowAmount);
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < flakeCount; i++) {
      const fall = state.reducedMotion ? 20 : 85 + (i % 4) * 24;
      const sx =
        worldLeft +
        (((i * 173 - state.scrollX * 0.22 - state.elapsedTime * 32) % spanW) + spanW) % spanW;
      const sy = skyTop + (((i * 97 + state.elapsedTime * fall) % (groundY - skyTop + 40)) + 0);
      ctx.globalAlpha = 0.55 + (i % 3) * 0.14;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5 + (i % 3) * 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Rising warm volcanic embers in Ember Badlands
  if (pal.emberAmount > 0.05 && !state.reducedMotion) {
    const spanW = Math.max(1000, worldRight - worldLeft);
    for (let i = 0; i < 16; i++) {
      const ex = worldLeft + (((i * 211 - state.scrollX * 0.15) % spanW) + spanW) % spanW;
      const ey = groundY - ((i * 73 + state.elapsedTime * (45 + (i % 3) * 18)) % 360);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 214, 102, 0.65)' : 'rgba(255, 112, 67, 0.55)';
      ctx.beginPath();
      ctx.arc(ex, ey, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle biome atmosphere motes: sunlit canyon dust specks, jungle pollen, twilight/night fireflies
  if (!state.reducedMotion && pal.snowAmount < 0.1 && pal.emberAmount < 0.1) {
    const spanW = Math.max(1000, worldRight - worldLeft);
    const isTwilight = terrain.currentId === 'twilight' || pal.starAmount > 0.25;
    const isJungle = terrain.currentId === 'jungle';
    const moteCount = isTwilight ? 14 : 10;
    for (let i = 0; i < moteCount; i++) {
      const driftX = (i * 197 - state.scrollX * (0.14 + (i % 3) * 0.04) - state.elapsedTime * (isTwilight ? 16 : 28)) % spanW;
      const mx = worldLeft + ((driftX % spanW) + spanW) % spanW;
      const waveY = Math.sin(state.elapsedTime * (isTwilight ? 2.4 : 1.5) + i * 1.9) * (isTwilight ? 18 : 10);
      const my = groundY - 46 - ((i * 89) % 240) + waveY;
      if (isTwilight) {
        const pulse = 0.4 + 0.55 * Math.sin(state.elapsedTime * 3.8 + i * 2.3);
        ctx.fillStyle = `rgba(255, 232, 133, ${0.22 * pulse})`;
        ctx.beginPath();
        ctx.arc(mx, my, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 248, 204, ${0.88 * pulse})`;
        ctx.beginPath();
        ctx.arc(mx, my, 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = isJungle ? 'rgba(220, 250, 175, 0.36)' : 'rgba(255, 242, 204, 0.32)';
        ctx.beginPath();
        ctx.arc(mx, my, 2 + (i % 2) * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Speed lines during 2x energy fruit, Rocket Dash, Near-Miss Boost Surge, or Riding T-Rex
  if (
    (state.multiplierTimer > 0 ||
      state.rocketTimer > 0 ||
      state.nearMissBoostTimer > 0 ||
      state.rideTimer > 0) &&
    state.phase === 'playing'
  ) {
    const isHigh = state.rocketTimer > 0 || state.rideTimer > 0;
    ctx.strokeStyle =
      state.rideTimer > 0
        ? 'rgba(255, 214, 102, 0.72)'
        : state.rocketTimer > 0
          ? 'rgba(255, 190, 92, 0.65)'
          : state.nearMissBoostTimer > 0
            ? 'rgba(86, 224, 245, 0.62)'
            : 'rgba(255, 242, 178, 0.52)';
    ctx.lineWidth = isHigh ? 4.2 : 3;
    const count = isHigh ? 10 : 6;
    for (let i = 0; i < count; i++) {
      const ly = 72 + i * 44;
      const lx =
        worldWidth -
        ((state.elapsedTime * (isHigh ? 1480 : 940) + i * 210) % (worldWidth + 240));
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + (isHigh ? 116 : 74), ly);
      ctx.stroke();
    }
  }

  // Soft ambient world wash behind gameplay entities so obstacles ALWAYS stand out brightly
  if (lighting.worldWashAlpha > 0.01 && !terrain.isChristmas) {
    ctx.save();
    ctx.globalAlpha = lighting.worldWashAlpha;
    ctx.fillStyle = lighting.worldWashColor;
    ctx.fillRect(worldLeft, skyTop, worldRight - worldLeft, groundBottom - skyTop);
    ctx.restore();
  }

  // Soft sapphire horizon tint while Slow-Mo is active
  if (state.slowMoTimer > 0 && state.phase === 'playing') {
    ctx.fillStyle = 'rgba(102, 157, 246, 0.14)';
    ctx.fillRect(worldLeft, skyTop, worldRight - worldLeft, groundBottom - skyTop);
  }

  // 7b. Route Choice Segments: High Ledge (bonus amber & risk) + Low Dark Tunnel (safe & dim)
  for (const route of state.routes) {
    drawRouteSegment(ctx, route, groundY, state.elapsedTime);
  }

  // 7c. Interactive Ice Slide patches & Bouncy Spring Pads flush on the track
  for (const haz of state.hazards) {
    if (haz.kind === 'ice_patch') {
      drawIcePatch(ctx, haz, groundY, state.elapsedTime, terrain.isChristmas);
    } else if (haz.kind === 'spring_pad') {
      drawSpringPad(ctx, haz, groundY, state.elapsedTime, terrain.currentId);
    }
  }

  // 8. Obstacles (with crisp rim highlights in sunset/night/weather)
  for (const obs of state.obstacles) {
    drawObstacle(ctx, obs, groundY, state.elapsedTime, obstacleRimAlpha, obstacleRimColor);
  }

  // 8a. Interactive Lava Geysers (telegraphed bubbling -> erupting magma plume -> cooling steam)
  for (const haz of state.hazards) {
    if (haz.kind === 'lava_geyser') {
      drawLavaGeyser(ctx, haz, groundY, state.elapsedTime);
    }
  }

  // 8b. Echo Canyon Roar Shockwaves
  for (const wave of state.shockwaves) {
    if (!wave.hit) {
      drawShockwave(ctx, wave, groundY, state.elapsedTime);
    }
  }

  // 9. Collectibles (Amber, Energy Fruit, Shield, Magnet, Rocket, Heart, Clock, Fossil)
  for (const item of state.pickups) {
    if (!item.collected) {
      drawCollectible(ctx, item, groundY, state.elapsedTime);
    }
  }

  // 10 & 11. Pursuing Dinosaur + Human Runner (OR Turn the Tables: Riding the T-Rex!)
  if (state.rideTimer > 0 && state.phase === 'playing') {
    const rideX = state.player.x - 10;
    // Radiant golden stomp aura around ridden T-Rex
    ctx.save();
    const aura = ctx.createRadialGradient(rideX, groundY - 62, 16, rideX, groundY - 62, 118);
    aura.addColorStop(0, 'rgba(255, 225, 125, 0.52)');
    aura.addColorStop(0.6, 'rgba(255, 140, 66, 0.22)');
    aura.addColorStop(1, 'rgba(255, 214, 102, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(rideX, groundY - 62, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawDino(
      ctx,
      rideX,
      groundY,
      state.dino.strideCycle * 1.15,
      0.38 + Math.sin(state.elapsedTime * 10) * 0.14,
      dinoSkin,
      1.04,
      { state: 'chase', time: state.elapsedTime }
    );
    drawRunner(
      ctx,
      rideX + 4,
      groundY,
      98 + Math.abs(Math.sin(state.dino.strideCycle * 1.15)) * 10,
      state.player.runCycle * 0.2,
      false,
      false,
      1,
      1,
      outfit,
      {
        invulnTimer: 0,
        shieldTimer: state.shieldTimer,
        multiplierTimer: state.multiplierTimer,
        magnetTimer: state.magnetTimer,
        rocketTimer: 0,
        time: state.elapsedTime,
      }
    );
  } else {
    const dinoX = 160 + state.dino.closeness * 102;
    const dinoAnimState =
      state.dino.biteTimer > 0 || state.phase === 'gameover'
        ? 'bite'
        : state.dino.roarTimer > 0
          ? 'roar'
          : state.dino.stumbleTimer > 0
            ? 'stumble'
            : 'chase';
    drawDino(
      ctx,
      dinoX,
      groundY,
      state.dino.strideCycle,
      state.dino.jawOpen,
      dinoSkin,
      state.phase === 'gameover' ? 1.04 : 0.94,
      { state: dinoAnimState, time: state.elapsedTime }
    );

    const activeRide =
      state.vehicleTimer > 0 && state.phase === 'playing' && vehicle && vehicleSkin
        ? vehicle
        : null;
    const riderLift = activeRide ? activeRide.riderOffsetY : 0;

    if (activeRide && vehicleSkin) {
      drawRideable(
        ctx,
        state.player.x,
        groundY,
        state.player.yOffset,
        activeRide,
        vehicleSkin,
        state.elapsedTime,
        state.player.isDucking
      );
    }

    // Crisp downward slam streak lines & aura while performing mid-air fast-fall slam!
    if (state.player.isSlamming && !state.player.isGrounded) {
      const py = groundY - state.player.yOffset - 42;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
      ctx.lineWidth = 4;
      for (let i = -1; i <= 1; i++) {
        const lx = state.player.x + i * 18;
        ctx.beginPath();
        ctx.moveTo(lx, py - 58 - (i === 0 ? 18 : 0));
        ctx.lineTo(lx, py - 4);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(state.player.x - 10, py - 44);
      ctx.lineTo(state.player.x - 10, py + 2);
      ctx.moveTo(state.player.x + 10, py - 44);
      ctx.lineTo(state.player.x + 10, py + 2);
      ctx.stroke();
      ctx.restore();
    }

    drawRunner(
      ctx,
      state.player.x,
      groundY,
      state.player.yOffset + riderLift,
      activeRide ? state.player.runCycle * 0.14 : state.player.runCycle,
      activeRide ? false : state.player.isGrounded,
      state.player.isDucking,
      state.player.squashX,
      state.player.squashY,
      outfit,
      {
        invulnTimer: state.player.invulnTimer,
        flashTimer: state.player.flashTimer,
        shieldTimer: state.shieldTimer,
        multiplierTimer: state.multiplierTimer,
        magnetTimer: state.magnetTimer,
        rocketTimer: state.rocketTimer,
        time: state.elapsedTime,
        stumble: state.player.stumbleTimer > 0,
        crash: state.phase === 'gameover',
      }
    );

    // Crisp icy speed sheen beneath runner boots while sliding across glacial ice
    if ((state.onIce || state.iceSlideTimer > 0) && state.player.isGrounded && state.phase === 'playing') {
      ctx.save();
      ctx.strokeStyle = 'rgba(224, 251, 255, 0.88)';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(state.player.x - 42, groundY - 3);
      ctx.lineTo(state.player.x + 12, groundY - 3);
      ctx.moveTo(state.player.x - 56, groundY - 9);
      ctx.lineTo(state.player.x - 20, groundY - 9);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Low-visibility atmospheric vignette when traveling safely through the Low Dark Tunnel
  if (state.inTunnel && state.phase === 'playing') {
    ctx.save();
    const spot = ctx.createRadialGradient(
      state.player.x,
      groundY - 46,
      58,
      state.player.x,
      groundY - 46,
      360
    );
    spot.addColorStop(0, 'rgba(18, 12, 24, 0)');
    spot.addColorStop(0.55, 'rgba(18, 12, 24, 0.36)');
    spot.addColorStop(1, 'rgba(18, 12, 24, 0.72)');
    ctx.fillStyle = spot;
    ctx.fillRect(worldLeft, skyTop, worldRight - worldLeft, groundBottom - skyTop);
    ctx.restore();
  }

  // 12. Pooled Particles (rings, spinning 4-point stars, directional sparks, diamonds, dust)
  for (const p of state.particles) {
    if (!p.active) continue;
    const progress = 1 - Math.max(0, p.life / p.maxLife);
    const alpha = Math.max(0, 1 - Math.pow(progress, p.shape === 'ring' ? 1.55 : 1.7));
    const scaleEnd = p.scaleEnd ?? (p.shape === 'ring' ? 3.2 : p.shape === 'dust' ? 1.6 : 0.35);
    const scale = 1 + (scaleEnd - 1) * (1 - Math.pow(1 - progress, 2));
    const r = p.size * scale;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    if (p.shape === 'ring') {
      const lw = Math.max(1.5, 5.5 * (1 - progress * 0.72));
      if (p.outline) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = lw + 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = p.color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.shape === 'star') {
      ctx.rotate(p.rot ?? 0);
      const inner = r * 0.34;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r : inner;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fillStyle = p.color;
      ctx.fill();
      if (p.outline) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    } else if (p.shape === 'spark') {
      const angle = Math.abs(p.vx) + Math.abs(p.vy) > 4 ? Math.atan2(p.vy, p.vx) : p.rot ?? 0;
      ctx.rotate(angle);
      const len = Math.max(4, r * 1.45);
      const thick = Math.max(2, r * 0.38);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, len, thick, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'diamond') {
      ctx.rotate((p.rot ?? 0) + Math.PI / 4);
      ctx.fillStyle = p.color;
      ctx.fillRect(-r / 2, -r / 2, r, r);
      if (p.outline) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(-r / 2, -r / 2, r, r);
      }
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 13. Occasional dust storm streaks & volcanic ash weather overlay
  drawWeatherOverlay(
    ctx,
    weather,
    worldLeft,
    worldRight,
    skyTop,
    groundY,
    state.scrollX,
    state.elapsedTime,
    state.reducedMotion
  );

  // 14. Layer 4+ Fast-scrolling foreground plant silhouettes along bottom edge
  drawForegroundPlants(
    ctx,
    worldLeft,
    worldRight,
    groundY,
    state.scrollX,
    state.elapsedTime,
    terrain.currentId,
    terrain.isWinter
  );

  // 15. Floating Score / Status Pops
  for (const pop of state.pops) {
    if (!pop.active) continue;
    const alpha = Math.max(0, pop.life / pop.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 28px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  ctx.restore();
}

function drawRouteSegment(
  ctx: CanvasRenderingContext2D,
  route: RouteSegment,
  groundY: number,
  time: number
): void {
  const deckY = groundY - route.ledgeY;
  ctx.save();

  // Dark cave tunnel backdrop underneath the high ledge (safe & cozy-dim!)
  ctx.fillStyle = 'rgba(30, 20, 32, 0.72)';
  drawRoundedRect(ctx, route.x + 6, deckY + 20, route.width - 12, route.ledgeY - 18, 12);
  ctx.fill();

  // Warm little hanging lanterns inside the tunnel roof
  for (let i = 0; i < 4; i++) {
    const lx = route.x + 88 + i * ((route.width - 176) / 3);
    const ly = deckY + 34;
    const flicker = 0.75 + 0.25 * Math.sin(time * 6 + i * 1.9);
    ctx.fillStyle = `rgba(255, 209, 102, ${0.28 * flicker})`;
    ctx.beginPath();
    ctx.arc(lx, ly, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE17D';
    ctx.beginPath();
    ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timber support pillars framing the tunnel entrance/exit
  ctx.fillStyle = '#6E4226';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.fillRect(route.x + 8, deckY + 18, 18, route.ledgeY - 18);
  ctx.strokeRect(route.x + 8, deckY + 18, 18, route.ledgeY - 18);
  ctx.fillRect(route.x + route.width - 26, deckY + 18, 18, route.ledgeY - 18);
  ctx.strokeRect(route.x + route.width - 26, deckY + 18, 18, route.ledgeY - 18);

  // High sandstone ledge platform deck (high reward, higher risk!)
  ctx.fillStyle = '#D98E4E';
  drawRoundedRect(ctx, route.x, deckY, route.width, 24, 10);
  ctx.fill();
  ctx.stroke();

  // Sunlit top ledge rim
  ctx.fillStyle = '#F7C986';
  drawRoundedRect(ctx, route.x + 6, deckY + 2, route.width - 12, 8, 4);
  ctx.fill();

  // Golden ↑ arrow cue right before ledge entrance inviting players to jump up!
  const bob = Math.sin(time * 6) * 5;
  ctx.fillStyle = '#FFD166';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(route.x - 16, deckY + 12 + bob);
  ctx.lineTo(route.x - 28, deckY + 28 + bob);
  ctx.lineTo(route.x - 20, deckY + 28 + bob);
  ctx.lineTo(route.x - 20, deckY + 42 + bob);
  ctx.lineTo(route.x - 12, deckY + 42 + bob);
  ctx.lineTo(route.x - 12, deckY + 28 + bob);
  ctx.lineTo(route.x - 4, deckY + 28 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawShockwave(
  ctx: CanvasRenderingContext2D,
  wave: Shockwave,
  groundY: number,
  time: number
): void {
  const cx = wave.x + wave.width * 0.5;
  const cy = groundY - wave.yOffset - wave.height * 0.5;
  const pulse = 1 + Math.sin(time * 18 + wave.phase) * 0.08;
  const mainColor = wave.kind === 'low' ? '#FF7B4A' : '#56E0F5';
  const coreColor = wave.kind === 'low' ? '#FFE17D' : '#E0FBFF';

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);

  // Layered glowing Echo Canyon sound rings
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-8, 0, wave.height * 0.56, -0.78, 0.78);
  ctx.stroke();

  ctx.strokeStyle = mainColor;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(-8, 0, wave.height * 0.56, -0.78, 0.78);
  ctx.stroke();

  ctx.strokeStyle = coreColor;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(-18, 0, wave.height * 0.42, -0.68, 0.68);
  ctx.stroke();

  // Clear mini cue label so players instantly read JUMP vs DUCK!
  ctx.font = '700 13px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = coreColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  const label = wave.kind === 'low' ? 'JUMP ↑' : 'DUCK ↓';
  const ly = wave.kind === 'low' ? -wave.height * 0.72 : -wave.height * 0.62;
  ctx.strokeText(label, 0, ly);
  ctx.fillText(label, 0, ly);

  ctx.restore();
}

function drawIcePatch(
  ctx: CanvasRenderingContext2D,
  hazard: BiomeHazard,
  groundY: number,
  time: number,
  isChristmas = false
): void {
  const { x, width, animOffset } = hazard;
  ctx.save();

  // Outer frosted halo on the snow/rock track
  ctx.fillStyle = isChristmas ? 'rgba(244, 63, 94, 0.22)' : 'rgba(124, 232, 255, 0.34)';
  drawRoundedRect(ctx, x - 6, groundY - 6, width + 12, 22, 11);
  ctx.fill();

  // Main crystalline ice slab with crisp cartoon ink outline
  const iceGrad = ctx.createLinearGradient(x, groundY - 4, x, groundY + 14);
  iceGrad.addColorStop(0, '#DFFBFF');
  iceGrad.addColorStop(0.55, isChristmas ? '#99E6FF' : '#7AD9F5');
  iceGrad.addColorStop(1, isChristmas ? '#489EC7' : '#3D9EC7');
  ctx.fillStyle = iceGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, x, groundY - 4, width, 16, 8);
  ctx.fill();
  ctx.stroke();

  // Diagonal glossy specular sheen streaks (plus candy accents on Christmas Gift Ice)
  ctx.save();
  drawRoundedRect(ctx, x + 2, groundY - 2, width - 4, 12, 6);
  ctx.clip();
  const stride = 56;
  const shift = (time * 38) % stride;
  for (let sx = x - 20 + shift; sx < x + width + 24; sx += stride) {
    ctx.fillStyle = isChristmas ? 'rgba(244, 63, 94, 0.36)' : 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.moveTo(sx, groundY + 14);
    ctx.lineTo(sx + 14, groundY - 6);
    ctx.lineTo(sx + 26, groundY - 6);
    ctx.lineTo(sx + 12, groundY + 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Tiny twinkling frost diamonds along the surface
  for (let i = 0; i < 3; i++) {
    const sx = x + width * (0.2 + i * 0.3);
    const twinkle = 0.5 + 0.5 * Math.sin(time * 5 + animOffset + i * 2.1);
    const sy = groundY - 12 - twinkle * 5;
    const r = 3.2 + twinkle * 2.4;
    ctx.fillStyle = isChristmas && i === 1 ? '#FFE066' : '#FFFFFF';
    ctx.strokeStyle = isChristmas && i === 1 ? '#D97706' : '#3D9EC7';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx, sy - r);
    ctx.lineTo(sx + r * 0.7, sy);
    ctx.lineTo(sx, sy + r);
    ctx.lineTo(sx - r * 0.7, sy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawSpringPad(
  ctx: CanvasRenderingContext2D,
  hazard: BiomeHazard,
  groundY: number,
  time: number,
  terrainId: TerrainId
): void {
  const { x, width, animOffset, hit } = hazard;
  const cx = x + width * 0.5;
  const trait = getBiomeTrait(terrainId);
  const pulse = hit ? 8 : Math.sin(time * 5.2 + animOffset) * 2.2;
  const capY = groundY - 22 - pulse;

  ctx.save();

  // Ground shadow base plate
  ctx.fillStyle = '#4A3227';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  drawRoundedRect(ctx, x + 6, groundY - 7, width - 12, 10, 5);
  ctx.fill();
  ctx.stroke();

  // Zigzag steel coil spring beneath the bounce cap
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const coilTop = capY + 10;
  const coilBot = groundY - 5;
  const drawCoil = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 14, coilBot);
    ctx.lineTo(cx + 14, coilBot - (coilBot - coilTop) * 0.32);
    ctx.lineTo(cx - 14, coilBot - (coilBot - coilTop) * 0.66);
    ctx.lineTo(cx + 12, coilTop);
    ctx.stroke();
  };
  drawCoil();
  ctx.strokeStyle = '#DCE4EB';
  ctx.lineWidth = 3.2;
  drawCoil();

  // Bouncy cushion cap tinted to the current biome's accent!
  ctx.fillStyle = hit ? '#FFE066' : trait.accent;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, x + 2, capY, width - 4, 14, 7);
  ctx.fill();
  ctx.stroke();

  // Glossy top rim
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  drawRoundedRect(ctx, x + 10, capY + 2.5, width - 20, 4.5, 2.2);
  ctx.fill();

  // Crisp upward bounce chevron cue floating gently above unhit pads
  if (!hit) {
    const chevY = capY - 8 - Math.abs(Math.sin(time * 4.5 + animOffset)) * 5;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 8, chevY + 4);
    ctx.lineTo(cx, chevY - 3);
    ctx.lineTo(cx + 8, chevY + 4);
    ctx.stroke();
    ctx.strokeStyle = '#FFF8EB';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  ctx.restore();
}

function drawLavaGeyser(
  ctx: CanvasRenderingContext2D,
  hazard: BiomeHazard,
  groundY: number,
  time: number
): void {
  const { x, width, height, animOffset } = hazard;
  const cx = x + width / 2;
  const geyser = getGeyserState(time, animOffset);
  const colH = Math.max(8, height * geyser.heightRatio);

  ctx.save();

  // Soft warning glow ring on ground during telegraph & eruption
  if (geyser.warnRatio > 0.08) {
    const pulse = 1 + Math.sin(time * 16 + animOffset) * 0.14;
    const glowGrad = ctx.createRadialGradient(cx, groundY - 4, 6, cx, groundY - 4, width * 0.92 * pulse);
    glowGrad.addColorStop(0, `rgba(255, 198, 70, ${0.55 * geyser.warnRatio})`);
    glowGrad.addColorStop(0.55, `rgba(255, 92, 42, ${0.32 * geyser.warnRatio})`);
    glowGrad.addColorStop(1, 'rgba(255, 92, 42, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.ellipse(cx, groundY - 2, width * 0.92 * pulse, 24 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Erupting magma plume (cartoon ink-outlined column with bright yellow core!)
  if (geyser.phase === 'erupting' || geyser.heightRatio > 0.18) {
    const topY = groundY - colH;
    const wobble = Math.sin(time * 22 + animOffset) * 4;
    const baseHalf = width * 0.34;
    const tipHalf = width * 0.24 + (geyser.phase === 'erupting' ? 6 : 0);

    // Outer fiery magma shell
    const magGrad = ctx.createLinearGradient(cx, topY, cx, groundY);
    magGrad.addColorStop(0, '#FFF1A8');
    magGrad.addColorStop(0.28, '#FF9E3D');
    magGrad.addColorStop(1, '#D93D26');
    ctx.fillStyle = magGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx - baseHalf, groundY - 4);
    ctx.quadraticCurveTo(cx - baseHalf * 0.72 + wobble, (topY + groundY) * 0.5, cx - tipHalf, topY + 12);
    ctx.quadraticCurveTo(cx, topY - 12 - Math.abs(wobble), cx + tipHalf, topY + 12);
    ctx.quadraticCurveTo(cx + baseHalf * 0.72 - wobble, (topY + groundY) * 0.5, cx + baseHalf, groundY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright incandescent inner core
    ctx.fillStyle = 'rgba(255, 250, 210, 0.85)';
    ctx.beginPath();
    ctx.moveTo(cx - baseHalf * 0.44, groundY - 6);
    ctx.quadraticCurveTo(cx + wobble * 0.4, (topY + groundY) * 0.5, cx, topY + 8);
    ctx.quadraticCurveTo(cx - wobble * 0.4, (topY + groundY) * 0.5, cx + baseHalf * 0.44, groundY - 6);
    ctx.closePath();
    ctx.fill();

    // Crown splash droplets during active eruption
    if (geyser.phase === 'erupting') {
      for (const side of [-1, 1]) {
        const dropX = cx + side * (16 + Math.sin(time * 18 + side) * 5);
        const dropY = topY + 2 + Math.abs(Math.cos(time * 14 + side)) * 8;
        ctx.fillStyle = '#FFE17D';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dropX, dropY, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (geyser.phase === 'bubbling') {
    // Telegraphing magma bubbles rising right inside the crater rim
    for (let b = 0; b < 3; b++) {
      const bp = ((time * 2.1 + animOffset + b * 0.34) % 1);
      const bx = cx + (b - 1) * 12;
      const by = groundY - 8 - bp * (18 + geyser.warnRatio * 14);
      const br = 4.5 + Math.sin(bp * Math.PI) * 3.5;
      ctx.fillStyle = b === 1 ? '#FFE17D' : '#FF7B29';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (geyser.phase === 'cooling') {
    // Wispy safe steam puffs settling over the cooled crater
    for (let s = 0; s < 2; s++) {
      const sp = ((time * 1.4 + s * 0.5) % 1);
      ctx.fillStyle = `rgba(242, 236, 228, ${0.58 * (1 - sp)})`;
      ctx.beginPath();
      ctx.arc(cx + (s === 0 ? -7 : 8), groundY - 14 - sp * 32, 9 + sp * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cracked volcanic stone crater rim
  ctx.fillStyle = '#4A2F2D';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 4, groundY + 6);
  ctx.lineTo(x + 8, groundY - 10);
  ctx.lineTo(x + width - 8, groundY - 10);
  ctx.lineTo(x + width + 4, groundY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing molten pool slit inside vent
  ctx.fillStyle = geyser.phase === 'cooling' ? '#8C4332' : geyser.phase === 'erupting' ? '#FFF1A8' : '#FF7B29';
  ctx.beginPath();
  ctx.ellipse(cx, groundY - 9, width * 0.34, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp mobile-readable warning cue right before eruption
  if (geyser.phase === 'bubbling' && geyser.warnRatio > 0.52) {
    ctx.font = '700 13px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.fillStyle = '#FFE17D';
    ctx.strokeText('! LAVA !', cx, groundY - 34 - Math.sin(time * 20) * 3);
    ctx.fillText('! LAVA !', cx, groundY - 34 - Math.sin(time * 20) * 3);
  }

  ctx.restore();
}

export function drawRideable(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  yOffset: number,
  vehicle: RideableItem,
  skin: RideableSkin,
  time: number,
  isDucking = false
): void {
  const bottomY = groundY - yOffset;
  const bounce = Math.sin(time * 18) * 1.8;
  const spin = time * 18;
  const primary =
    skin.pattern === 'rainbow'
      ? `hsl(${(time * 140) % 360}, 92%, 62%)`
      : skin.primary;
  const secondary =
    skin.pattern === 'rainbow'
      ? `hsl(${(time * 140 + 140) % 360}, 92%, 68%)`
      : skin.secondary;

  ctx.save();
  ctx.translate(x, bottomY + bounce);
  if (isDucking) {
    ctx.rotate(-0.08);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Ground contact shadow
  ctx.fillStyle = 'rgba(43, 27, 20, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4 - bounce + Math.min(20, yOffset * 0.2), 34, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawWheel = (wx: number, wy: number, r: number) => {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(spin);
    ctx.fillStyle = skin.wheel;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF8EB';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, 0);
    ctx.lineTo(r * 0.65, 0);
    ctx.stroke();
    ctx.restore();
  };

  if (vehicle.id === 'skateboard') {
    drawWheel(-20, -7, 7.5);
    drawWheel(20, -7, 7.5);
    // Curved twin-kick deck
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(-36, -24);
    ctx.quadraticCurveTo(-28, -14, -18, -14);
    ctx.lineTo(18, -14);
    ctx.quadraticCurveTo(28, -14, 38, -24);
    ctx.lineTo(35, -30);
    ctx.quadraticCurveTo(24, -22, 16, -22);
    ctx.lineTo(-16, -22);
    ctx.quadraticCurveTo(-24, -22, -33, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Accent racing stripe
    ctx.fillStyle = secondary;
    ctx.fillRect(-16, -20, 32, 4.5);
    if (skin.pattern === 'spots') {
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.arc(-8, -18, 2.5, 0, Math.PI * 2);
      ctx.arc(6, -18, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (vehicle.id === 'scooter') {
    drawWheel(-22, -8, 8);
    drawWheel(24, -8, 8);
    // Foot deck
    ctx.fillStyle = primary;
    drawRoundedRect(ctx, -28, -20, 56, 9, 4.5);
    ctx.fill();
    ctx.stroke();
    // Handlebar stem angled forward
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(22, -16);
    ctx.lineTo(14, -68);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Top handlebar grips
    ctx.fillStyle = primary;
    drawRoundedRect(ctx, 2, -73, 24, 9, 4.5);
    ctx.fill();
    ctx.stroke();
  } else if (vehicle.id === 'unicycle') {
    // Giant goofy spinning wheel!
    drawWheel(0, -19, 19);
    // Center fork post + bouncy seat
    ctx.strokeStyle = primary;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(0, -45);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = secondary;
    drawRoundedRect(ctx, -18, -51, 36, 11, 5.5);
    ctx.fill();
    ctx.stroke();
  } else if (vehicle.id === 'shoppingcart') {
    // Squeaky caster wheels
    drawWheel(-18, -6, 6.5);
    drawWheel(18, -6, 6.5);
    // Lower chassis bar
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-24, -14);
    ctx.lineTo(24, -14);
    ctx.moveTo(-22, -14);
    ctx.lineTo(-28, -56);
    ctx.stroke();
    // Handle bar grip
    ctx.fillStyle = primary;
    drawRoundedRect(ctx, -36, -60, 14, 7, 3);
    ctx.fill();
    ctx.stroke();
    // Basket frame
    ctx.fillStyle = skin.pattern === 'rainbow' ? 'rgba(255,94,142,0.38)' : 'rgba(255,248,235,0.45)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-26, -42);
    ctx.lineTo(30, -42);
    ctx.lineTo(24, -16);
    ctx.lineTo(-20, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Colored top rim & wire grid
    ctx.strokeStyle = primary;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-26, -42);
    ctx.lineTo(30, -42);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    for (let gx = -10; gx <= 18; gx += 12) {
      ctx.beginPath();
      ctx.moveTo(gx, -42);
      ctx.lineTo(gx - 2, -16);
      ctx.stroke();
    }
  } else {
    // Rocket Throne (hilarious porcelain turbo toilet!)
    // Rear twin rocket exhaust flames
    const flameLen = 18 + Math.sin(time * 32) * 6;
    ctx.fillStyle = '#FFE17D';
    ctx.beginPath();
    ctx.moveTo(-28, -28);
    ctx.lineTo(-28 - flameLen, -22);
    ctx.lineTo(-28, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FF7B29';
    ctx.beginPath();
    ctx.moveTo(-26, -25);
    ctx.lineTo(-26 - flameLen * 0.65, -21);
    ctx.lineTo(-26, -17);
    ctx.closePath();
    ctx.fill();
    // Pedestal base
    ctx.fillStyle = secondary;
    drawRoundedRect(ctx, -18, -18, 36, 18, 6);
    ctx.fill();
    ctx.stroke();
    // Porcelain tank backrest
    ctx.fillStyle = primary;
    drawRoundedRect(ctx, -28, -56, 20, 42, 6);
    ctx.fill();
    ctx.stroke();
    // Little flush handle lever!
    ctx.fillStyle = '#FFD166';
    drawRoundedRect(ctx, -34, -46, 10, 5, 2.5);
    ctx.fill();
    ctx.stroke();
    // Bowl body & cozy seat rim
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(-12, -16);
    ctx.quadraticCurveTo(28, -14, 28, -32);
    ctx.lineTo(-12, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = secondary;
    drawRoundedRect(ctx, -16, -37, 46, 8, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Subtle neon glow dots / frost shine for upgraded rideable cosmetics
  if (skin.pattern === 'neon' || skin.pattern === 'gold' || skin.pattern === 'frost') {
    ctx.fillStyle = skin.spark;
    ctx.beginPath();
    ctx.arc(-22, -26 + Math.sin(time * 12) * 3, 3.2, 0, Math.PI * 2);
    ctx.arc(24, -22 + Math.cos(time * 12) * 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
