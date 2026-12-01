// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  accel: 1500,
  maxSpeed: 420,
  drag: 0.92,
  dashSpeed: 900,
  dashTime: 0.22,
  dashCooldown: 1.2,
  invulnerable: 2.0,
};

export const LIVES = 3;

export const PRISM = {
  radius: 13,
  points: 25,
  drift: 24,
  interval: 1.1,
  intervalJitter: 0.6,
  maxOnField: 6,
};

export const MINE = {
  radiusMin: 15,
  radiusMax: 26,
  speed: 90,
  speedPerWave: 16,
  wobble: 0.9,
  interval: 1.5,
  intervalScale: 0.88,
  minInterval: 0.45,
  nearMissRadius: 78,
  nearMissPoints: 10,
};

/** Seconds of play per wave; speeds and spawn rates stop growing at the last wave. */
export const WAVE = { seconds: 15, max: 12 };

/** A combo step every 4 pickups or near-misses; the multiplier caps at x8. */
export const COMBO = { perStep: 4, maxMultiplier: 8, window: 4.0 };

/** How many sparks and drifting things can exist at once; pools are allocated once, at boot. */
export const POOL_MINES = 40;
export const POOL_PRISMS = 12;
export const POOL_SPARKS = 160;

export const PALETTE = {
  backdrop: '#070a18',
  nebulaA: '#1b1440',
  nebulaB: '#0c2b3d',
  star: '#cdd8ff',
  ship: '#5ef2ff',
  shipGlow: '#1fb6d4',
  prism: '#ff5fd0',
  prismCore: '#ffd7f2',
  mine: '#ff3b30',
  mineCore: '#ff8a7a',
  spark: '#ffe9a8',
  panel: '#10142a',
  panelEdge: '#2c3a6e',
  text: '#f2f5ff',
  muted: '#9aa5c8',
  danger: '#ff5a4e',
  gold: '#ffd166',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lumen-drift.best';
