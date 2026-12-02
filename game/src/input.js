// input.js — keyboard state (WASD + arrows) and the mouse: menu buttons
// are DOM, so clicks are plain DOM events; this module only tracks the
// keys the driving loop reads, plus the one-shot keys (mute, restart,
// back to menu) the main loop polls each frame.

const keys = new Set();
let mutedToggle = false;
let restartPressed = false;
let menuPressed = false;

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function initInput() {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);
    if (e.code === 'KeyM') mutedToggle = true;
    if (e.code === 'KeyR') restartPressed = true;
    if (e.code === 'Escape') menuPressed = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
}

// Driving input for this frame: -1..1 steering, throttle, brake.
export function readDrive() {
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');
  const up = keys.has('ArrowUp') || keys.has('KeyW');
  const down = keys.has('ArrowDown') || keys.has('KeyS');
  return {
    steer: (left ? -1 : 0) + (right ? 1 : 0),
    throttle: up,
    brake: down,
  };
}

export function takeMuteToggle() {
  const v = mutedToggle;
  mutedToggle = false;
  return v;
}
export function takeRestart() {
  const v = restartPressed;
  restartPressed = false;
  return v;
}
export function takeMenu() {
  const v = menuPressed;
  menuPressed = false;
  return v;
}
