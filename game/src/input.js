// Keyboard and mouse input for Sky Courier. One object holds everything the
// flight model reads each frame; the game never touches events directly.
export const keys = {
  up: false,
  down: false,
  left: false,
  right: false,
  flaps: false,
  pause: false,
  restart: false,
  start: false,
};

export const mouse = {
  x: 640,
  y: 360,
  inside: false,
  boost: false, // held mouse button = throttle boost
};

const KEY_MAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'flaps',
  KeyP: 'pause',
  KeyR: 'restart',
  Enter: 'start',
};

export function attachInput(canvas) {
  window.addEventListener('keydown', (event) => {
    const name = KEY_MAP[event.code];
    if (!name) return;
    event.preventDefault();
    if (event.repeat) return;
    keys[name] = true;
  });
  window.addEventListener('keyup', (event) => {
    const name = KEY_MAP[event.code];
    if (!name) return;
    keys[name] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) mouse.boost = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.boost = false;
  });
  // Keep the page from scrolling when the pilot flies with arrows or space.
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
}

export function consume(name) {
  if (!keys[name]) return false;
  keys[name] = false;
  return true;
}
