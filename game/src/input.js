// input.js — pointer and keyboard routing for The Lumen Archive.
// Translates raw DOM events into logical 1280x720 canvas coordinates and
// named actions; main.js decides what each action does.

import { VIEW } from './rooms.js';

/** Map a pointer event to logical canvas coordinates. */
export function pointerToLogical(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
  const y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
  return { x, y };
}

export function attachPointer(canvas, handlers) {
  canvas.addEventListener('pointermove', (event) => {
    const p = pointerToLogical(canvas, event);
    handlers.onMove?.(p.x, p.y);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = pointerToLogical(canvas, event);
    handlers.onDown?.(p.x, p.y);
  });
  canvas.addEventListener('pointerleave', () => handlers.onLeave?.());
}

/**
 * Keyboard map:
 *   1-5 / ArrowLeft / ArrowRight / A / D  switch room (unlocked only)
 *   H hint, I inventory focus (cycle selection), P or Space pause,
 *   M sound, S save now, Esc close modal, Enter confirm modal
 */
export function keyAction(event) {
  const key = event.key;
  if (key >= '1' && key <= '5') return { type: 'room', index: Number(key) - 1 };
  switch (key) {
    case 'ArrowLeft': case 'a': case 'A': return { type: 'roomDelta', delta: -1 };
    case 'ArrowRight': case 'd': case 'D': return { type: 'roomDelta', delta: 1 };
    case 'h': case 'H': return { type: 'hint' };
    case 'i': case 'I': return { type: 'cycleItem' };
    case 'p': case 'P': case ' ': return { type: 'pause' };
    case 'm': case 'M': return { type: 'sound' };
    case 's': case 'S': return { type: 'save' };
    case 'Escape': return { type: 'escape' };
    case 'Enter': return { type: 'confirm' };
    case 'Backspace': return { type: 'backspace' };
    default:
      if (/^[0-9]$/.test(key)) return { type: 'digit', digit: key };
      return null;
  }
}

export function attachKeyboard(handlers) {
  window.addEventListener('keydown', (event) => {
    const action = keyAction(event);
    if (!action) return;
    if (action.type === 'pause' || action.type === 'backspace') event.preventDefault();
    handlers.onAction?.(action);
  });
}
