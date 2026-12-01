// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. A deep-space field with twinkling stars and two nebulae, a glowing light-ship,
// spinning prisms and spiked void mines. The HUD is always on: score at the top centre,
// lives as little ships in the top-left corner, wave at the top-right, and the combo
// multiplier under the score.
import { FIELD, FONT, LIVES, PALETTE, SHIP } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const LIFE_SIZE = 22;
const LIFE_GAP = 8;
const PANEL = { width: 700, top: 116, line: 32, bottom: 60 };

function text(context, value, x, y, size, color, align) {
  context.font = `${size}px ${FONT}`;
  context.fillStyle = color;
  context.textAlign = align;
  context.fillText(value, x, y);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let time = 0;

  // The starfield is fixed for the session, so the backdrop never shimmers between frames.
  const starRandom = createRandom(20261201);
  const stars = [];
  for (let i = 0; i < 140; i += 1) {
    stars.push({
      x: starRandom() * FIELD.width,
      y: starRandom() * FIELD.height,
      size: 0.6 + starRandom() * 1.8,
      phase: starRandom() * Math.PI * 2,
      speed: 0.6 + starRandom() * 1.6,
    });
  }
  const nebulae = [
    { x: 300, y: 180, radius: 340, color: PALETTE.nebulaA },
    { x: 980, y: 540, radius: 380, color: PALETTE.nebulaB },
    { x: 1050, y: 120, radius: 220, color: PALETTE.nebulaA },
  ];

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function drawBackdrop() {
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const nebula of nebulae) {
      const gradient = context.createRadialGradient(
        nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius,
      );
      gradient.addColorStop(0, nebula.color);
      gradient.addColorStop(1, 'rgba(7,10,24,0)');
      context.fillStyle = gradient;
      context.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
    }
    for (const star of stars) {
      const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * star.speed + star.phase));
      context.globalAlpha = alpha;
      context.fillStyle = PALETTE.star;
      context.fillRect(star.x, star.y, star.size, star.size);
    }
    context.globalAlpha = 1;
  }

  function drawShip(ship) {
    const blink = ship.invulnerable > 0 && Math.floor(ship.invulnerable * 10) % 2 === 0;
    if (blink) return;
    context.save();
    context.translate(ship.x, ship.y);
    context.rotate(ship.angle);
    context.shadowColor = PALETTE.ship;
    context.shadowBlur = 18;
    context.fillStyle = PALETTE.ship;
    context.beginPath();
    context.moveTo(20, 0);
    context.lineTo(-14, 11);
    context.lineTo(-7, 0);
    context.lineTo(-14, -11);
    context.closePath();
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(4, 0, 3.5, 0, Math.PI * 2);
    context.fill();
    context.restore();
    // Engine trail while dashing.
    if (ship.dashTime > 0) {
      context.strokeStyle = PALETTE.shipGlow;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(ship.x - Math.cos(ship.angle) * 14, ship.y - Math.sin(ship.angle) * 14);
      context.lineTo(ship.x - Math.cos(ship.angle) * 46, ship.y - Math.sin(ship.angle) * 46);
      context.stroke();
    }
  }

  function drawPrism(prism) {
    const pulse = 0.75 + 0.25 * Math.sin(prism.phase);
    context.save();
    context.translate(prism.x, prism.y);
    context.rotate(prism.phase * 0.4);
    context.shadowColor = PALETTE.prism;
    context.shadowBlur = 14;
    context.fillStyle = PALETTE.prism;
    const r = prism.radius * pulse;
    context.beginPath();
    context.moveTo(0, -r);
    context.lineTo(r * 0.7, 0);
    context.lineTo(0, r);
    context.lineTo(-r * 0.7, 0);
    context.closePath();
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = PALETTE.prismCore;
    context.beginPath();
    context.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawMine(mine) {
    const pulse = 1 + 0.12 * Math.sin(mine.phase * 3);
    const r = mine.radius * pulse;
    context.save();
    context.translate(mine.x, mine.y);
    context.shadowColor = PALETTE.mine;
    context.shadowBlur = 12;
    // Spiked ring: eight teeth around a dark core, so the danger reads at a glance.
    context.fillStyle = PALETTE.mine;
    context.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2 + mine.phase * 0.2;
      const tipX = Math.cos(angle) * r;
      const tipY = Math.sin(angle) * r;
      const baseAngle = angle + Math.PI / 8;
      const baseX = Math.cos(baseAngle) * r * 0.62;
      const baseY = Math.sin(baseAngle) * r * 0.62;
      if (i === 0) context.moveTo(tipX, tipY);
      else context.lineTo(tipX, tipY);
      context.lineTo(baseX, baseY);
    }
    context.closePath();
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = '#2a0d0d';
    context.beginPath();
    context.arc(0, 0, r * 0.58, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.mineCore;
    context.beginPath();
    context.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawSparks(sparks) {
    for (const spark of sparks) {
      if (!spark.active) continue;
      context.globalAlpha = Math.max(0, spark.life / spark.maxLife);
      context.fillStyle = spark.color;
      context.fillRect(spark.x - 2, spark.y - 2, 4, 4);
    }
    context.globalAlpha = 1;
  }

  function drawField(state) {
    drawBackdrop();
    for (const prism of state.prisms) if (prism.active) drawPrism(prism);
    for (const mine of state.mines) if (mine.active) drawMine(mine);
    drawSparks(state.sparks);
    drawShip(state.ship);
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    // Lives: little ships in the top-left corner.
    for (let life = 0; life < LIVES; life += 1) {
      const x = 28 + life * (LIFE_SIZE + LIFE_GAP);
      context.save();
      context.translate(x + LIFE_SIZE / 2, 34);
      context.rotate(0);
      context.fillStyle = life < state.lives ? PALETTE.ship : '#2a3040';
      context.beginPath();
      context.moveTo(10, 0);
      context.lineTo(-8, 7);
      context.lineTo(-4, 0);
      context.lineTo(-8, -7);
      context.closePath();
      context.fill();
      context.restore();
    }
    text(context, 'SHIPS', 28, 56, 13, PALETTE.muted, 'left');
    // Score at the top centre, with the combo multiplier beneath it.
    text(context, String(state.score), FIELD.width / 2, 12, 40, PALETTE.text, 'center');
    text(context, 'SCORE', FIELD.width / 2, 54, 13, PALETTE.muted, 'center');
    if (state.multiplier > 1) {
      text(context, `COMBO x${state.multiplier}`, FIELD.width / 2, 76, 18, PALETTE.gold, 'center');
    } else if (state.combo > 0) {
      text(context, `COMBO ${state.combo}`, FIELD.width / 2, 76, 18, PALETTE.muted, 'center');
    }
    // Wave at the top-right.
    text(context, `WAVE ${state.wave}`, FIELD.width - 28, 16, 28, PALETTE.text, 'right');
    text(context, 'WAVE', FIELD.width - 28, 50, 13, PALETTE.muted, 'right');
    // Dash cooldown bar along the bottom centre while playing.
    const ready = state.ship.dashCooldown === 0;
    const fraction = ready ? 1 : 1 - state.ship.dashCooldown / SHIP.dashCooldown;
    context.fillStyle = '#1c2340';
    context.fillRect(FIELD.width / 2 - 70, FIELD.height - 26, 140, 6);
    context.fillStyle = ready ? PALETTE.ship : PALETTE.shipGlow;
    context.fillRect(FIELD.width / 2 - 70, FIELD.height - 26, 140 * fraction, 6);
    text(context, ready ? 'DASH READY — SPACE / CLICK' : 'DASH CHARGING', FIELD.width / 2, FIELD.height - 46, 12, PALETTE.muted, 'center');
  }

  function drawBanner(banner) {
    if (!banner || banner.age > 1.6) return;
    const alpha = banner.age < 0.3 ? banner.age / 0.3 : 1 - Math.max(0, (banner.age - 0.9) / 0.7);
    context.globalAlpha = Math.max(0, Math.min(1, alpha));
    context.textBaseline = 'alphabetic';
    text(context, banner.text, FIELD.width / 2, 190, 54, PALETTE.gold, 'center');
    context.globalAlpha = 1;
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(context, title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(context, lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(context, prompt, FIELD.width / 2, y + height - 40, 24, PALETTE.gold, 'center');
  }

  const TITLE_LINES = [
    'Pilot a light-ship through the void.',
    'Catch prisms, dodge the spiked mines.',
    'A near miss pays — a hit costs a ship.',
    'Steer with WASD / arrows or the mouse.',
    'Dash with Space or click.',
    '',
  ];
  const PAUSED_LINES = ['The void waits for you.'];

  /** Paint one frame: the field, the HUD, a wave banner, then a panel for the screen. */
  function draw(state, screen, best, banner) {
    time += 1 / 60;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    drawHud(state);
    drawBanner(banner);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = best > 0 ? `Best run: ${best}` : 'Your first drift awaits.';
      drawPanel('LUMEN DRIFT', TITLE_LINES, 'Press Space or click to launch');
      return;
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
      return;
    }
    if (screen === SCREEN_OVER) {
      const lines = [
        `Final score: ${state.score}`,
        best > state.score ? `Best: ${best}` : 'New best run!',
        state.lastDeath,
        `Prisms caught: ${state.collected}   Near misses: ${state.nearMisses}   Reached wave ${state.wave}`,
      ];
      drawPanel('GAME OVER', lines, 'Press Space or click to drift again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
