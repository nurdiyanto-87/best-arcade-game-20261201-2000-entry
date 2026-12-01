// Keyboard and pointer input. Held keys give a steering vector; one-shot presses (start,
// restart, pause, dash) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. The pointer steers too: while
// the mouse moves, the ship drifts toward it; a click or Space dashes.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DASH = 4;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Enter']);
const DASH = new Set(['Space', 'ShiftLeft', 'ShiftRight']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  // Pointer position in CSS pixels over the canvas, and when it last moved.
  let pointerX = 0;
  let pointerY = 0;
  let pointerSeen = false;
  let pointerAge = Infinity;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (DASH.has(event.code)) {
      // Space / Shift both starts the game (confirm) and dashes while playing.
      if (!event.repeat) actions |= ACTION_DASH | ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
  });
  target.addEventListener('pointermove', (event) => {
    const rect = target.getBoundingClientRect();
    pointerX = event.clientX - rect.left;
    pointerY = event.clientY - rect.top;
    pointerSeen = true;
    pointerAge = 0;
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    pointerX = event.clientX - rect.left;
    pointerY = event.clientY - rect.top;
    pointerSeen = true;
    pointerAge = 0;
    actions |= ACTION_DASH | ACTION_CONFIRM;
  });

  return {
    /** Steering from the keys: -1, 0 or 1 on each axis. */
    keys() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** Where the pointer is, in canvas CSS pixels, or null when it never moved. */
    pointer() {
      return pointerSeen ? { x: pointerX, y: pointerY, age: pointerAge } : null;
    },
    /** Age the pointer by dt seconds; a still pointer stops steering after a while. */
    agePointer(dt) {
      pointerAge += dt;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
