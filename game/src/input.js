// Keyboard and mouse: arrows or WASD to drive, Space to brake hard, P to pause,
// Enter to confirm on the title and results screens, R to restart a race.

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'brake',
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  KeyR: ACTION_RESTART,
  Escape: ACTION_PAUSE,
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const listeners = [];

  function onKeyDown(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    e.preventDefault();
    if (!e.repeat) pressed.add(action);
    held.add(action);
  }
  function onKeyUp(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    held.delete(action);
  }
  function onBlur() {
    held.clear();
  }
  function onMouseDown(e) {
    if (e.button === 0) pressed.add(ACTION_CONFIRM);
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);
  listeners.push(['keydown', onKeyDown], ['keyup', onKeyUp], ['blur', onBlur]);

  return {
    /** Driving input for this frame: throttle, brake and steer, each in -1..1. */
    drive() {
      const up = held.has('up');
      const down = held.has('down');
      const left = held.has('left');
      const right = held.has('right');
      return {
        throttle: up ? 1 : 0,
        brake: down || held.has('brake') ? 1 : 0,
        steer: (left ? -1 : 0) + (right ? 1 : 0),
      };
    },
    /** True once for each key or click since the last call. */
    consume(action) {
      if (pressed.has(action)) {
        pressed.delete(action);
        return true;
      }
      return false;
    },
    clear() {
      pressed.clear();
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('mousedown', onMouseDown);
    },
  };
}
