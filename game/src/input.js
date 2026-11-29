// Keyboard state + one-shot action queue + clickable mouse regions (dock pills,
// pause-menu buttons). Coordinates are in logical 1024x576 space; clicks are
// scaled from the canvas bounding rect.
import { WIDTH, HEIGHT } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESET = 4;
export const ACTION_CPU = 8;
export const ACTION_HITBOX = 16;

const KEY_ACTIONS = {
  Space: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyR: ACTION_RESET,
  KeyC: ACTION_CPU,
  KeyV: ACTION_HITBOX,
};

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let actions = 0;
  const regions = [];
  let clickHandlers = [];

  function codeOf(e) { return e.code; }

  function onKeyDown(e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Semicolon'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) {
      pressed.add(e.code);
      if (KEY_ACTIONS[e.code]) actions |= KEY_ACTIONS[e.code];
    }
    keys.add(e.code);
  }
  function onKeyUp(e) { keys.delete(e.code); }
  function onMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * HEIGHT;
    for (const r of regions) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        r.onClick();
        return;
      }
    }
    for (const h of clickHandlers) h(x, y);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    keys,
    pressed,
    isDown(code) { return keys.has(code); },
    wasPressed(code) { return pressed.has(code); },
    consumePressed(code) { const had = pressed.has(code); pressed.delete(code); return had; },
    takeActions() { const a = actions; actions = 0; return a; },
    endFrame() { pressed.clear(); },
    registerRegion(id, x, y, w, h, onClick) {
      const existing = regions.find((r) => r.id === id);
      if (existing) { Object.assign(existing, { x, y, w, h, onClick }); return; }
      regions.push({ id, x, y, w, h, onClick });
    },
    clearRegions() { regions.length = 0; },
    onCanvasClick(fn) { clickHandlers.push(fn); },
  };
}

// Per-player held/pressed key maps (canonical binding, see SPEC §5.7).
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', guard: 'KeyS',
  light: 'KeyF', heavy: 'KeyG', overclock: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', guard: 'ArrowDown',
  light: 'KeyK', heavy: 'KeyL', overclock: 'Semicolon',
};
