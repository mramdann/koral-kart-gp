// Keyboard and mouse. Held keys become { throttle, brake, steer, drift }; single presses (item, pause,
// menu moves, clicks) wait in a queue until the loop takes them, so none is lost between frames.

const HELD = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  drift: ['Space', 'ShiftLeft', 'ShiftRight'], back: ['KeyC'],
};
const PRESSED = {
  KeyE: 'item', ControlLeft: 'item', ControlRight: 'item', KeyX: 'item', Enter: 'confirm', NumpadEnter: 'confirm',
  KeyP: 'pause', Escape: 'pause', KeyM: 'mute', KeyR: 'restart', KeyT: 'title',
  ArrowLeft: 'previous', KeyA: 'previous', ArrowRight: 'next', KeyD: 'next', ArrowUp: 'harder', KeyW: 'harder', ArrowDown: 'easier', KeyS: 'easier', Tab: 'nextEvent',
};

export function createInput(canvas) {
  const down = new Set();
  const presses = [];
  const mouse = { x: 0.5, y: 0.5, go: false, drift: false, used: false };
  const drive = { throttle: 0, brake: 0, steer: 0, drift: false, useItem: false };

  window.addEventListener('keydown', (event) => {
    const known = event.code in PRESSED || Object.values(HELD).some((codes) => codes.includes(event.code));
    if (!known || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (event.repeat) return;
    down.add(event.code);
    mouse.used = false;
    if (event.code in PRESSED) presses.push({ kind: PRESSED[event.code] });
  });
  window.addEventListener('keyup', (event) => down.delete(event.code));
  // Keys let go while the window is away never report it.
  window.addEventListener('blur', () => {
    down.clear();
    mouse.go = false;
    mouse.drift = false;
  });

  const point = (event) => {
    mouse.x = event.clientX / window.innerWidth;
    mouse.y = event.clientY / window.innerHeight;
  };
  canvas.addEventListener('pointermove', point);
  canvas.addEventListener('pointerdown', (event) => {
    point(event);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    if (event.button === 0) {
      presses.push({ kind: 'click', x: mouse.x, y: mouse.y });
      mouse.go = true;
      mouse.used = true;
    } else if (event.button === 1) presses.push({ kind: 'item' });
    else if (event.button === 2) mouse.drift = true;
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) mouse.go = false;
    if (event.button === 2) mouse.drift = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  let wheelRest = 0;
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    if (event.timeStamp - wheelRest > 250) presses.push({ kind: 'item' });
    wheelRest = event.timeStamp;
  }, { passive: false });

  const holding = (name) => HELD[name].some((code) => down.has(code));

  return {
    /** The driving input right now; `useItem` is set by the loop from the queued presses. */
    drive() {
      drive.throttle = holding('up') || mouse.go ? 1 : 0;
      drive.brake = holding('down') ? 1 : 0;
      drive.steer = (holding('right') ? 1 : 0) - (holding('left') ? 1 : 0);
      if (drive.steer === 0 && mouse.used && mouse.go) drive.steer = Math.max(-1, Math.min(1, (mouse.x - 0.5) * 3.4));
      drive.drift = holding('drift') || mouse.drift;
      return drive;
    },
    lookingBack: () => holding('back'),
    pointer: mouse,
    /** Everything pressed since the last call. */
    takePresses: () => presses.splice(0),
  };
}
