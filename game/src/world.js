// The game's rules and state, with no drawing and no browser in it: the light-ship, the
// drifting prisms and void mines, spawning, collisions, score, combo, lives and waves.
// step() advances one fixed step and returns what happened as bit flags, so the caller can
// react (and play sounds) without the world knowing about screens or sound. Nothing here
// allocates after createWorld returns.
import {
  COMBO, FIELD, LIVES, MINE, POOL_MINES, POOL_PRISMS, POOL_SPARKS, PRISM, SHIP, WAVE,
} from './config.js';

export const EVENT_PRISM = 1;
export const EVENT_NEAR = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;
export const EVENT_DASH = 32;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const ship = {
    x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0,
    angle: -Math.PI / 2, invulnerable: 0, dashTime: 0, dashCooldown: 0,
  };
  const mines = [];
  for (let i = 0; i < POOL_MINES; i += 1) {
    mines.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, radius: 0, phase: 0, counted: false });
  }
  const prisms = [];
  for (let i = 0; i < POOL_PRISMS; i += 1) {
    prisms.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, radius: PRISM.radius, phase: 0 });
  }
  const sparks = [];
  for (let i = 0; i < POOL_SPARKS; i += 1) {
    sparks.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, color: '#ffffff' });
  }
  const state = {
    ship, mines, prisms, sparks,
    score: 0, combo: 0, comboTimer: 0, multiplier: 1,
    lives: LIVES, wave: 1, elapsed: 0,
    mineTimer: 0, prismTimer: 0,
    collected: 0, nearMisses: 0,
    lastDeath: '',
  };

  function reset() {
    ship.x = FIELD.width / 2;
    ship.y = FIELD.height / 2;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.invulnerable = 0;
    ship.dashTime = 0;
    ship.dashCooldown = 0;
    for (const mine of mines) mine.active = false;
    for (const prism of prisms) prism.active = false;
    for (const spark of sparks) spark.active = false;
    state.score = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.multiplier = 1;
    state.lives = LIVES;
    state.wave = 1;
    state.elapsed = 0;
    state.mineTimer = MINE.interval;
    state.prismTimer = 0.4;
    state.collected = 0;
    state.nearMisses = 0;
    state.lastDeath = '';
  }

  function freeMine() {
    for (const mine of mines) if (!mine.active) return mine;
    return null;
  }

  function freePrism() {
    for (const prism of prisms) if (!prism.active) return prism;
    return null;
  }

  function freeSpark() {
    for (const spark of sparks) if (!spark.active) return spark;
    return null;
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const spark = freeSpark();
      if (spark === null) return;
      const angle = random() * Math.PI * 2;
      const power = speed * (0.4 + random() * 0.6);
      spark.active = true;
      spark.x = x;
      spark.y = y;
      spark.vx = Math.cos(angle) * power;
      spark.vy = Math.sin(angle) * power;
      spark.maxLife = 0.4 + random() * 0.4;
      spark.life = spark.maxLife;
      spark.color = color;
    }
  }

  function spawnMine() {
    const mine = freeMine();
    if (mine === null) return;
    // Enter from a random edge, aimed across the field, so the threat always comes from a side.
    const side = Math.floor(random() * 4);
    const margin = 40;
    if (side === 0) { mine.x = -margin; mine.y = random() * FIELD.height; }
    else if (side === 1) { mine.x = FIELD.width + margin; mine.y = random() * FIELD.height; }
    else if (side === 2) { mine.y = -margin; mine.x = random() * FIELD.width; }
    else { mine.y = FIELD.height + margin; mine.x = random() * FIELD.width; }
    const aimX = FIELD.width / 2 + (random() - 0.5) * FIELD.width;
    const aimY = FIELD.height / 2 + (random() - 0.5) * FIELD.height;
    const angle = Math.atan2(aimY - mine.y, aimX - mine.x);
    const speed = MINE.speed + MINE.speedPerWave * (state.wave - 1) + random() * 30;
    mine.vx = Math.cos(angle) * speed;
    mine.vy = Math.sin(angle) * speed;
    mine.radius = MINE.radiusMin + random() * (MINE.radiusMax - MINE.radiusMin);
    mine.phase = random() * Math.PI * 2;
    mine.counted = false;
    mine.active = true;
  }

  function spawnPrism() {
    const prism = freePrism();
    if (prism === null) return;
    prism.x = 80 + random() * (FIELD.width - 160);
    prism.y = 80 + random() * (FIELD.height - 160);
    const angle = random() * Math.PI * 2;
    prism.vx = Math.cos(angle) * PRISM.drift;
    prism.vy = Math.sin(angle) * PRISM.drift;
    prism.phase = random() * Math.PI * 2;
    prism.active = true;
  }

  function activePrisms() {
    let count = 0;
    for (const prism of prisms) if (prism.active) count += 1;
    return count;
  }

  function addCombo() {
    state.combo += 1;
    state.comboTimer = COMBO.window;
    state.multiplier = Math.min(COMBO.maxMultiplier, 1 + Math.floor(state.combo / COMBO.perStep));
  }

  function mineInterval() {
    return Math.max(MINE.minInterval, MINE.interval * MINE.intervalScale ** (state.wave - 1));
  }

  /**
   * One fixed step. `steer` is a unit-ish vector (-1..1 on each axis). `dash` asks for a
   * burst. With `harmless` set (the title screen's backdrop) things drift but nothing
   * touches the ship and nothing scores.
   */
  function step(dt, steer, dash, harmless) {
    let events = 0;
    state.elapsed += dt;
    const wave = Math.min(WAVE.max, 1 + Math.floor(state.elapsed / WAVE.seconds));
    if (wave !== state.wave) {
      state.wave = wave;
      events |= EVENT_WAVE;
    }

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        state.multiplier = 1;
      }
    }
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);
    if (ship.dashCooldown > 0) ship.dashCooldown = Math.max(0, ship.dashCooldown - dt);
    if (ship.dashTime > 0) ship.dashTime = Math.max(0, ship.dashTime - dt);

    if (!harmless && dash && ship.dashCooldown === 0) {
      const speed = Math.hypot(ship.vx, ship.vy);
      const dirX = speed > 1 ? ship.vx / speed : Math.cos(ship.angle);
      const dirY = speed > 1 ? ship.vy / speed : Math.sin(ship.angle);
      ship.vx = dirX * SHIP.dashSpeed;
      ship.vy = dirY * SHIP.dashSpeed;
      ship.dashTime = SHIP.dashTime;
      ship.dashCooldown = SHIP.dashCooldown;
      ship.invulnerable = Math.max(ship.invulnerable, SHIP.dashTime);
      events |= EVENT_DASH;
    }

    if (!harmless) {
      ship.vx += steer.x * SHIP.accel * dt;
      ship.vy += steer.y * SHIP.accel * dt;
      const speed = Math.hypot(ship.vx, ship.vy);
      const cap = ship.dashTime > 0 ? SHIP.dashSpeed : SHIP.maxSpeed;
      if (speed > cap) {
        ship.vx = (ship.vx / speed) * cap;
        ship.vy = (ship.vy / speed) * cap;
      }
      ship.vx *= SHIP.drag ** (dt * 60);
      ship.vy *= SHIP.drag ** (dt * 60);
      ship.x = Math.min(FIELD.width - SHIP.radius, Math.max(SHIP.radius, ship.x + ship.vx * dt));
      ship.y = Math.min(FIELD.height - SHIP.radius, Math.max(SHIP.radius, ship.y + ship.vy * dt));
      if (speed > 40) ship.angle = Math.atan2(ship.vy, ship.vx);
      if (ship.dashTime > 0) burst(ship.x, ship.y, '#5ef2ff', 1, 60);
    }

    state.mineTimer -= dt;
    if (state.mineTimer <= 0) {
      spawnMine();
      state.mineTimer += mineInterval();
    }
    state.prismTimer -= dt;
    if (state.prismTimer <= 0 && activePrisms() < PRISM.maxOnField) {
      spawnPrism();
      state.prismTimer += PRISM.interval + random() * PRISM.intervalJitter;
    }

    for (const prism of prisms) {
      if (!prism.active) continue;
      prism.x += prism.vx * dt;
      prism.y += prism.vy * dt;
      prism.phase += dt * 3;
      if (prism.x < 20 || prism.x > FIELD.width - 20) prism.vx *= -1;
      if (prism.y < 20 || prism.y > FIELD.height - 20) prism.vy *= -1;
      if (harmless) continue;
      if (distance(prism.x, prism.y, ship.x, ship.y) < prism.radius + SHIP.radius) {
        prism.active = false;
        addCombo();
        state.score += PRISM.points * state.multiplier;
        state.collected += 1;
        burst(prism.x, prism.y, '#ff5fd0', 14, 220);
        events |= EVENT_PRISM;
      }
    }

    for (const mine of mines) {
      if (!mine.active) continue;
      mine.phase += dt;
      mine.x += mine.vx * dt + Math.cos(mine.phase * MINE.wobble) * 12 * dt;
      mine.y += mine.vy * dt + Math.sin(mine.phase * MINE.wobble) * 12 * dt;
      if (mine.x < -80 || mine.x > FIELD.width + 80 || mine.y < -80 || mine.y > FIELD.height + 80) {
        mine.active = false;
        continue;
      }
      if (harmless) continue;
      const dist = distance(mine.x, mine.y, ship.x, ship.y);
      if (dist < mine.radius + SHIP.radius) {
        if (ship.invulnerable > 0) continue;
        mine.active = false;
        state.lives -= 1;
        state.combo = 0;
        state.multiplier = 1;
        state.comboTimer = 0;
        state.lastDeath = `A void mine struck your hull on wave ${state.wave}.`;
        ship.invulnerable = SHIP.invulnerable;
        burst(ship.x, ship.y, '#ff3b30', 26, 320);
        // The blast clears nearby mines, so one hit never chains into a second.
        for (const other of mines) {
          if (other.active && distance(other.x, other.y, ship.x, ship.y) < 180) {
            other.active = false;
            burst(other.x, other.y, '#ff8a7a', 8, 160);
          }
        }
        events |= EVENT_HIT;
        if (state.lives === 0) {
          events |= EVENT_OVER;
          break;
        }
        continue;
      }
      if (!mine.counted && dist < mine.radius + MINE.nearMissRadius) {
        mine.counted = true;
        addCombo();
        state.score += MINE.nearMissPoints * state.multiplier;
        state.nearMisses += 1;
        burst(ship.x, ship.y, '#ffe9a8', 6, 140);
        events |= EVENT_NEAR;
      }
    }

    for (const spark of sparks) {
      if (!spark.active) continue;
      spark.life -= dt;
      if (spark.life <= 0) {
        spark.active = false;
        continue;
      }
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vx *= 0.96;
      spark.vy *= 0.96;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
