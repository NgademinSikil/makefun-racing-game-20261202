// NEON COAST GP — keyboard and mouse. Arrows or WASD drive, Space starts,
// P pauses, R restarts, M mutes. Holding the mouse button steers toward
// the pointer; a click confirms on the title and results screens.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let pointerDown = false;
  let pointerX = 0;

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'KeyR') actions |= ACTION_RESTART;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onPointerDown(event) {
    pointerDown = true;
    pointerX = event.clientX;
    actions |= ACTION_CONFIRM;
  }

  function onPointerMove(event) {
    pointerX = event.clientX;
  }

  function onPointerUp() {
    pointerDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  /** Steering, throttle and brake right now, from keys and pointer. */
  function drive() {
    let steer = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) steer -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) steer += 1;
    if (pointerDown) {
      const rect = canvas.getBoundingClientRect();
      const centre = rect.left + rect.width / 2;
      steer = Math.min(1, Math.max(-1, (pointerX - centre) / (rect.width * 0.22)));
    }
    return {
      steer,
      throttle: keys.has('ArrowUp') || keys.has('KeyW') || pointerDown ? 1 : 0,
      brake: keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0,
    };
  }

  /** One-shot actions since the last call; each is reported once. */
  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { drive, takeActions };
}
