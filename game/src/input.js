// Keyboard, mouse and touch input. Actions are edge-triggered and drained once
// per frame, so holding a key never double-fires; held keys steer continuously.
export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_DASH = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_RESTART = 32;
export const ACTION_MUTE = 64;

export function createInput(canvas) {
  let actions = 0;
  let jumpHeld = false;
  let slideHeld = false;

  function press(action) {
    actions |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    switch (event.code) {
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        event.preventDefault();
        jumpHeld = true;
        press(ACTION_JUMP | ACTION_CONFIRM);
        break;
      case 'ArrowDown':
      case 'KeyS':
        event.preventDefault();
        slideHeld = true;
        press(ACTION_SLIDE);
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
      case 'KeyX':
        press(ACTION_DASH);
        break;
      case 'Enter':
        press(ACTION_CONFIRM);
        break;
      case 'KeyP':
      case 'Escape':
        press(ACTION_PAUSE);
        break;
      case 'KeyR':
        press(ACTION_RESTART);
        break;
      case 'KeyM':
        press(ACTION_MUTE);
        break;
      default:
        break;
    }
  }

  function onKeyUp(event) {
    switch (event.code) {
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        jumpHeld = false;
        break;
      case 'ArrowDown':
      case 'KeyS':
        slideHeld = false;
        break;
      default:
        break;
    }
  }

  // Click / tap: a tap jumps; a tap low on the screen slides. Buttons on the
  // title and end screens are plain canvas regions the main loop also reads.
  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const y = (event.clientY - rect.top) / rect.height;
    if (y > 0.72) {
      slideHeld = true;
      press(ACTION_SLIDE);
    } else {
      jumpHeld = true;
      press(ACTION_JUMP | ACTION_CONFIRM);
    }
    event.preventDefault();
  }
  function onPointerUp() {
    jumpHeld = false;
    slideHeld = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    jumpHeld() { return jumpHeld; },
    slideHeld() { return slideHeld; },
  };
}
