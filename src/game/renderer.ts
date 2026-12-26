import type { DinoSkin, RunnerOutfit } from './catalog';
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

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255, 250, 236, 0.92)';
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.arc(26, -12, 30, 0, Math.PI * 2);
  ctx.arc(60, -4, 24, 0, Math.PI * 2);
  ctx.arc(82, 6, 17, 0, Math.PI * 2);
  ctx.arc(-20, 8, 16, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  // Soft warm peach underside
  ctx.fillStyle = 'rgba(247, 198, 150, 0.45)';
  ctx.beginPath();
  ctx.roundRect(-34, 8, 130, 14, 7);
  ctx.fill();
  ctx.restore();
}

function drawVolcano(ctx: CanvasRenderingContext2D, x: number, groundY: number, time: number): void {
  ctx.save();
  ctx.translate(x, groundY);

  // Drifting stylized steam puffs
  for (let i = 0; i < 4; i++) {
    const t = ((time * 0.28 + i * 0.25) % 1);
    const puffX = -8 + t * 88 + Math.sin(time + i * 2) * 8;
    const puffY = -286 - t * 92;
    const radius = 16 + t * 28;
    ctx.fillStyle = `rgba(255, 242, 224, ${(1 - t) * 0.55})`;
    ctx.beginPath();
    ctx.arc(puffX, puffY, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Volcano silhouette body
  ctx.fillStyle = '#73617C';
  ctx.beginPath();
  ctx.moveTo(-210, 0);
  ctx.quadraticCurveTo(-90, -140, -46, -278);
  ctx.lineTo(44, -278);
  ctx.quadraticCurveTo(96, -138, 220, 0);
  ctx.closePath();
  ctx.fill();

  // Warm sunlit side highlight
  ctx.fillStyle = '#8C748F';
  ctx.beginPath();
  ctx.moveTo(-46, -278);
  ctx.lineTo(6, -278);
  ctx.lineTo(36, 0);
  ctx.lineTo(-140, 0);
  ctx.quadraticCurveTo(-76, -125, -46, -278);
  ctx.closePath();
  ctx.fill();

  // Subtle lava rim & drip
  ctx.fillStyle = '#E85D3F';
  ctx.beginPath();
  ctx.ellipse(-1, -278, 45, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-18, -274);
  ctx.quadraticCurveTo(-14, -242, -8, -238);
  ctx.quadraticCurveTo(-2, -236, -4, -274);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFD166';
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
  time: number
): void {
  if (prop.kind === 'car') {
    drawSceneryCar(ctx, prop, groundY);
    return;
  }

  ctx.save();
  ctx.translate(prop.x, groundY - 8);
  ctx.scale(prop.scale, prop.scale);

  if (prop.kind === 'fern') {
    const sway = Math.sin(time * 2.2 + prop.id) * 0.05;
    ctx.rotate(sway);
    const greens = ['#3C8D5E', '#54A367', '#2D734F'];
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
    ctx.fillStyle = '#4B915E';
    ctx.beginPath();
    ctx.arc(-18, -12, 16, 0, Math.PI * 2);
    ctx.arc(0, -22, 22, 0, Math.PI * 2);
    ctx.arc(20, -12, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6DB46F';
    ctx.beginPath();
    ctx.arc(-4, -27, 13, 0, Math.PI * 2);
    ctx.fill();
    // Little warm blossoms
    if (prop.colorIndex % 2 === 0) {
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
    time?: number;
    stumble?: boolean;
  }
): void {
  const time = options?.time ?? 0;
  const invulnTimer = options?.invulnTimer ?? 0;
  const flashTimer = options?.flashTimer ?? 0;
  const shieldTimer = options?.shieldTimer ?? 0;
  const multiplierTimer = options?.multiplierTimer ?? 0;

  // Ground contact shadow stays anchored on the trail and shrinks while jumping
  const shadowScale = Math.max(0.38, 1 - yOffset / 260);
  ctx.save();
  ctx.fillStyle = 'rgba(43, 27, 20, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, groundY + 4, (isDucking ? 34 : 26) * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Blink softly during stumble invulnerability
  const blinkAlpha =
    invulnTimer > 0 && Math.floor(invulnTimer * 14) % 2 === 0 ? 0.55 : 1;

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

  ctx.scale(squashX, squashY);

  // Expressive bounce & lean
  const legSwing = isGrounded ? Math.sin(runCycle) : 0.65;
  const oppSwing = isGrounded ? Math.sin(runCycle + Math.PI) : -0.5;
  const bob = isGrounded && !isDucking ? Math.abs(Math.sin(runCycle)) * 6 : 0;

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
    }

    // Cheek blush & bright expressive eye
    ctx.fillStyle = 'rgba(232, 93, 63, 0.35)';
    ctx.beginPath();
    ctx.ellipse(5, 5, 4, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(7, 0, 2.6, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(8, -1.2, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Cheerful determined grin (or gasp on stumble)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (options?.stumble) {
      ctx.arc(10, 7, 3, 0, Math.PI * 2);
    } else {
      ctx.arc(8, 6, 4, 0.1, Math.PI * 0.72);
    }
    ctx.stroke();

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

export function drawDino(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  strideCycle: number,
  jawOpen: number,
  skin: DinoSkin,
  scale = 1
): void {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(43, 27, 20, 0.28)';
  ctx.beginPath();
  ctx.ellipse(-6, 4, 66, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const bounce = Math.abs(Math.sin(strideCycle)) * 10;
  const legA = Math.sin(strideCycle);
  const legB = Math.sin(strideCycle + Math.PI);
  const tailWag = Math.sin(strideCycle * 0.9) * 8;

  ctx.translate(0, -bounce);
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
  ctx.translate(28, -98);
  ctx.rotate(0.06 - jawOpen * 0.08);

  // Lower jaw (swings open on roar/chomp)
  ctx.save();
  ctx.translate(4, 10);
  ctx.rotate(jawOpen * 0.55);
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
  ctx.fillStyle = skin.eyeIris;
  ctx.beginPath();
  ctx.ellipse(22, -10, 9, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(25, -9, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(26.5, -11, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Angled determined brow
  ctx.strokeStyle = skin.bodyDark;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(12, -21);
  ctx.lineTo(31, -16);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  groundY: number,
  time: number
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
  const cy = groundY - item.yOffset + Math.sin(item.bobPhase) * 7;
  ctx.save();
  ctx.translate(item.x, cy);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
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
  } else {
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
  }

  ctx.restore();
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  viewportW: number,
  viewportH: number,
  outfit: RunnerOutfit,
  dinoSkin: DinoSkin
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

  // Fill entire viewport with warm sky gradient first (no letterbox seams ever!)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, viewportH);
  bgGrad.addColorStop(0, '#6BC0C9');
  bgGrad.addColorStop(0.58, '#FFD8A8');
  bgGrad.addColorStop(1, '#A65D2E');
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

  // 1. Warm sunlit sky gradient spanning full visible width
  const skyGrad = ctx.createLinearGradient(0, Math.min(-180, skyTop), 0, groundY);
  skyGrad.addColorStop(0, '#6EC1CA');
  skyGrad.addColorStop(0.45, '#F5C486');
  skyGrad.addColorStop(1, '#FFE1B5');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(worldLeft, skyTop, worldRight - worldLeft, groundY - skyTop);

  // 2. Cream Sun disk with warm rings
  const sunX = 960;
  const sunY = 148;
  ctx.fillStyle = 'rgba(255, 245, 214, 0.28)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 106, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 245, 214, 0.5)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 78, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFF5D6';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 54, 0, Math.PI * 2);
  ctx.fill();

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
    drawCloud(ctx, wrappedX, c.y, c.s);
  }

  // 4. Distant Volcano & Peaks (placed off-center so Title sky stays calm)
  const farOffset = state.scrollX * 0.1;
  const volcanoX = (((1040 - farOffset) % 1900) + 1900) % 1900 - 260;
  drawVolcano(ctx, volcanoX, groundY - 12, state.elapsedTime);

  // Far teal mountain ridge
  ctx.fillStyle = '#56949B';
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

  // 5. Midground Terracotta Canyon Mesas
  const mesaOffset = state.scrollX * 0.24;
  const mesaLoop = 1700;
  const mesas = [
    { x: 80, w: 280, h: 165, c: '#D87551', s: '#B8543B', t: '#EAA16F' },
    { x: 520, w: 340, h: 130, c: '#C96144', s: '#A34730', t: '#E39063' },
    { x: 1020, w: 260, h: 185, c: '#DD7B55', s: '#BA573C', t: '#F0AE7C' },
    { x: 1380, w: 250, h: 120, c: '#C96446', s: '#A84B32', t: '#E59666' },
  ];
  for (const m of mesas) {
    const mx = (((m.x - mesaOffset) % mesaLoop) + mesaLoop) % mesaLoop - 320;
    drawMesa(ctx, mx, groundY - 8, m.w, m.h, m.c, m.s, m.t);
  }

  // Rolling warm valley grass shelf behind road
  ctx.fillStyle = '#89B058';
  ctx.fillRect(worldLeft, groundY - 26, worldRight - worldLeft, 28);
  ctx.fillStyle = '#6B9244';
  ctx.fillRect(worldLeft, groundY - 10, worldRight - worldLeft, 14);

  // 6. Midground Scenery (abandoned vintage parked cars, ferns, bushes, trail signs)
  for (const prop of state.scenery) {
    drawSceneryProp(ctx, prop, groundY, state.elapsedTime);
  }

  // 7. Foreground Running Track (high-contrast sandstone lane)
  ctx.fillStyle = '#E5AE62';
  ctx.fillRect(worldLeft, groundY, worldRight - worldLeft, 28);
  ctx.fillStyle = '#C97B40';
  ctx.fillRect(worldLeft, groundY + 26, worldRight - worldLeft, 48);
  ctx.fillStyle = '#A65D2E';
  ctx.fillRect(worldLeft, groundY + 70, worldRight - worldLeft, groundBottom);

  // Bold ground line so feet placement is unmistakable
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(worldLeft, groundY);
  ctx.lineTo(worldRight, groundY);
  ctx.stroke();

  // Scrolling ground pebbles & sand dashes
  ctx.fillStyle = '#9C582B';
  const pebbleStep = 85;
  const pShift = state.scrollX % pebbleStep;
  const pebbleStart = Math.floor(worldLeft / pebbleStep) * pebbleStep - pShift;
  for (let px = pebbleStart; px < worldRight + 100; px += pebbleStep) {
    const hash = Math.abs(Math.floor((px + state.scrollX) / pebbleStep));
    ctx.beginPath();
    ctx.ellipse(px, groundY + 14 + (hash % 3) * 14, 9 + (hash % 5), 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#B86A3B';
    ctx.fillRect(px + 34, groundY + 28 + (hash % 2) * 12, 16, 4);
    ctx.fillStyle = '#9C582B';
  }

  // Speed lines during 2x energy fruit boost
  if (state.multiplierTimer > 0 && state.phase === 'playing') {
    ctx.strokeStyle = 'rgba(255, 242, 178, 0.52)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const ly = 120 + i * 62;
      const lx = worldWidth - ((state.elapsedTime * 900 + i * 240) % (worldWidth + 240));
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 72, ly);
      ctx.stroke();
    }
  }

  // 8. Obstacles
  for (const obs of state.obstacles) {
    drawObstacle(ctx, obs, groundY, state.elapsedTime);
  }

  // 9. Collectibles (Amber, Energy Fruit, Shield)
  for (const item of state.pickups) {
    if (!item.collected) {
      drawCollectible(ctx, item, groundY, state.elapsedTime);
    }
  }

  // 10. Pursuing Dinosaur (entire tail & snout stay inside viewport on all screens!)
  const dinoX = 160 + state.dino.closeness * 102;
  drawDino(
    ctx,
    dinoX,
    groundY,
    state.dino.strideCycle,
    state.dino.jawOpen,
    dinoSkin,
    state.phase === 'gameover' ? 1.04 : 0.94
  );

  // 11. Human Runner
  drawRunner(
    ctx,
    state.player.x,
    groundY,
    state.player.yOffset,
    state.player.runCycle,
    state.player.isGrounded,
    state.player.isDucking,
    state.player.squashX,
    state.player.squashY,
    outfit,
    {
      invulnTimer: state.player.invulnTimer,
      flashTimer: state.player.flashTimer,
      shieldTimer: state.shieldTimer,
      multiplierTimer: state.multiplierTimer,
      time: state.elapsedTime,
      stumble: state.player.stumbleTimer > 0 || state.phase === 'gameover',
    }
  );

  // 12. Pooled Particles
  for (const p of state.particles) {
    if (!p.active) continue;
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.translate(p.x, p.y);
    if (p.shape === 'diamond') {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * (p.shape === 'dust' ? 1 + (1 - alpha) * 0.6 : 1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 13. Floating Score / Status Pops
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
