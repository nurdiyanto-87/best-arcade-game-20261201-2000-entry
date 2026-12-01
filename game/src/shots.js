// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot (seek the
// nearest prism, flee any mine that gets close, dash clear when one is right on top of the
// ship), so the frame is what a short game really looks like and the same seed always gives
// the same frame.
import { FIELD, SHIP, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;
/**
 * How close, in pixels, a mine must be before the autopilot flees it: the play scene's
 * pilot keeps a wide berth and survives; the end scene's only reacts at the last moment,
 * so it is caught out once the mines speed up, as a hurried player is.
 */
const FLEE_PLAY = 170;
const FLEE_END = 70;
const SAMPLE = 1 / 30;

/** The steering vector the autopilot wants: toward the nearest prism, away from near mines. */
function autopilot(state, fleeRadius) {
  const ship = state.ship;
  let steerX = 0;
  let steerY = 0;
  let prism = null;
  for (const candidate of state.prisms) {
    if (!candidate.active) continue;
    if (prism === null || candidate.y > prism.y) prism = candidate;
  }
  if (prism !== null) {
    const dx = prism.x - ship.x;
    const dy = prism.y - ship.y;
    const dist = Math.hypot(dx, dy) || 1;
    steerX += (dx / dist) * 0.7;
    steerY += (dy / dist) * 0.7;
  } else {
    steerX += (FIELD.width / 2 - ship.x) / FIELD.width;
    steerY += (FIELD.height / 2 - ship.y) / FIELD.height;
  }
  for (const mine of state.mines) {
    if (!mine.active) continue;
    const dx = ship.x - mine.x;
    const dy = ship.y - mine.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < fleeRadius) {
      const strength = (1 - dist / fleeRadius) * 2.2;
      steerX += (dx / dist) * strength;
      steerY += (dy / dist) * strength;
    }
  }
  const length = Math.hypot(steerX, steerY) || 1;
  const clamped = Math.min(1, Math.hypot(steerX, steerY));
  return { x: (steerX / length) * clamped, y: (steerY / length) * clamped };
}

/** Dash when a mine is about to touch the ship and the autopilot is fleeing it. */
function shouldDash(state) {
  const ship = state.ship;
  if (ship.dashCooldown > 0) return false;
  for (const mine of state.mines) {
    if (!mine.active) continue;
    const dist = Math.hypot(mine.x - ship.x, mine.y - ship.y);
    if (dist < mine.radius + SHIP.radius + 26) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { x: 0, y: 0 }, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const flee = name === 'end' ? FLEE_END : FLEE_PLAY;
  const dashing = name !== 'end';
  for (let index = 0; index < limit / STEP; index += 1) {
    const steer = autopilot(world.state, flee);
    const dash = dashing && shouldDash(world.state);
    if (world.step(STEP, steer, dash, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
