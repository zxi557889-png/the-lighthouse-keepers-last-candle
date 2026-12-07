// Keyboard and pointer input. The canvas keeps its own logical coordinates (1280x720), so
// a click anywhere in the window maps to the same game point whatever the window's size.
// One-shot presses (hint, dismiss, pause, restart) are queued as bit flags and taken once by
// the loop, so a press between two frames is never lost and never counted twice.

export const ACTION_HINT = 1;
export const ACTION_DISMISS = 2;
export const ACTION_RESTART = 4;
export const ACTION_TAB = 8;

const HINT_KEYS = new Set(['KeyH']);
const DISMISS_KEYS = new Set(['Space', 'Enter']);
const RESTART_KEYS = new Set(['KeyR']);
const TAB_KEYS = new Set(['Tab']);
const DESELECT_KEYS = new Set(['Escape']);

export function createInput(canvas, toLogical) {
  let actions = 0;
  let pointer = { x: 0, y: 0, inside: false };
  let clicked = null;
  let rightClicked = false;

  window.addEventListener('keydown', (event) => {
    if (TAB_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_TAB;
      event.preventDefault();
      return;
    }
    if (HINT_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HINT;
    } else if (DISMISS_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_DISMISS;
    } else if (RESTART_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (DESELECT_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_DISMISS;
    } else {
      return;
    }
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    pointer = { ...toLogical(event.clientX, event.clientY), inside: true };
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button === 2) {
      rightClicked = true;
      return;
    }
    clicked = toLogical(event.clientX, event.clientY);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** Where the pointer is now, in logical pixels, and whether it is over the canvas. */
    pointer() {
      return pointer;
    },
    /** The click since the last call, in logical pixels, or null. */
    takeClick() {
      const taken = clicked;
      clicked = null;
      return taken;
    },
    /** Whether the right mouse button was pressed since the last call (deselects an item). */
    takeRightClick() {
      const taken = rightClicked;
      rightClicked = false;
      return taken;
    },
    /** The one-shot key presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
