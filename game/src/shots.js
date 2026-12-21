// shots.js — deterministic mid-game states for screenshots (?shot=1..4).
// Each preset plays the real puzzle chain through state.js (no fake flags),
// then opens the modal a player would be looking at. Cover = shot 1:
// Reading Room mid-play with the keypad open, HUD and inventory visible.

import { ANSWERS } from './puzzles.js';
import { attemptPuzzle, combineItems, createState } from './state.js';
import { createModal } from './modals.js';

function play(state, steps) {
  for (const step of steps) {
    if (step.combine) {
      const [a, b] = step.combine;
      const result = combineItems(state, a, b);
      if (!result.ok) throw new Error(`shot preset combine ${a}+${b}: ${result.message}`);
    } else {
      const result = attemptPuzzle(state, step.puzzle, ANSWERS[step.puzzle]);
      if (!result.ok) throw new Error(`shot preset ${step.puzzle}: ${result.message}`);
    }
  }
  return state;
}

const CHAIN = {
  toCabinet: [
    { puzzle: 'painting_digits' },
    { puzzle: 'desk_keypad' },
    { puzzle: 'cabinet_unlock' },
  ],
  toDiary: [
    { combine: ['uv_torch', 'batteries'] },
    { puzzle: 'uv_arrows' },
    { puzzle: 'loose_board' },
    { puzzle: 'diary_riddle' },
  ],
  toClock: [
    { puzzle: 'mirror_text' },
    { puzzle: 'book_order' },
    { puzzle: 'sliding_shelf' },
    { puzzle: 'wall_safe' },
  ],
  toPump: [
    { puzzle: 'clock_hands' },
    { combine: ['magnet', 'string'] },
    { puzzle: 'drain_key' },
    { puzzle: 'toolbox_unlock' },
    { puzzle: 'vent_note' },
  ],
  toLamp: [
    { puzzle: 'fuse_rewire' },
    { puzzle: 'radio_word' },
    { puzzle: 'color_dial' },
    { puzzle: 'final_door' },
  ],
};

export function shotPreset(n, seed = 1) {
  const state = createState(seed);
  let modal = null;
  if (n === 1) {
    // Cover: Reading Room mid-play — painting year read, desk keypad
    // opened, cabinet looted, UV torch combined and selected. Full room,
    // HUD, inventory and locks all visible; no panel covering the scene.
    play(state, [...CHAIN.toCabinet, { combine: ['uv_torch', 'batteries'] }]);
    state.roomIndex = 0;
    state.secondsLeft = 16 * 60 + 48;
    state.hintsUsed = 1;
    state.selectedItem = 'powered_uv';
    modal = null;
  } else if (n === 2) {
    // Clock Gallery: mirror read, safe opened, setting the great clock.
    play(state, [...CHAIN.toCabinet, ...CHAIN.toDiary, ...CHAIN.toClock]);
    state.roomIndex = 2;
    state.secondsLeft = 13 * 60 + 7;
    state.hintsUsed = 2;
    state.selectedItem = 'clock_key';
    modal = createModal('clock', state);
    modal.hour = 6;
  } else if (n === 3) {
    // Pump Room: drain fished, toolbox open, rewiring the fuse box.
    play(state, [...CHAIN.toCabinet, ...CHAIN.toDiary, ...CHAIN.toClock,
      { puzzle: 'clock_hands' }, { combine: ['magnet', 'string'] },
      { puzzle: 'drain_key' }, { puzzle: 'toolbox_unlock' }, { puzzle: 'vent_note' }]);
    state.roomIndex = 3;
    state.secondsLeft = 8 * 60 + 41;
    state.hintsUsed = 3;
    state.selectedItem = 'fuse';
    modal = createModal('fuse', state);
    modal.wiring = { LAMP: 'RED', RADIO: 'TEAL', PUMP: 'GOLD' };
  } else if (n === 4) {
    // Lamp Room: lens lit, door open, ledger choice on screen.
    play(state, [...CHAIN.toCabinet, ...CHAIN.toDiary, ...CHAIN.toClock,
      ...CHAIN.toPump, ...CHAIN.toLamp]);
    state.roomIndex = 4;
    state.secondsLeft = 4 * 60 + 52;
    state.hintsUsed = 3;
    state.selectedItem = 'tide_ledger';
    modal = createModal('ending', state);
  } else if (n === 5) {
    // Extra QA state: Chart Room, UV arrows revealed, diary riddle open.
    play(state, [...CHAIN.toCabinet, { combine: ['uv_torch', 'batteries'] },
      { puzzle: 'uv_arrows' }, { puzzle: 'loose_board' }]);
    state.roomIndex = 1;
    state.secondsLeft = 15 * 60 + 3;
    state.selectedItem = 'diary';
    modal = createModal('riddle', state);
  } else if (n === 6) {
    // Extra QA state: Lamp Room lit, final door keypad+dial open.
    play(state, [...CHAIN.toCabinet, ...CHAIN.toDiary, ...CHAIN.toClock,
      ...CHAIN.toPump, { puzzle: 'fuse_rewire' }, { puzzle: 'radio_word' },
      { puzzle: 'color_dial' }]);
    state.roomIndex = 4;
    state.secondsLeft = 6 * 60 + 19;
    state.selectedItem = 'tide_ledger';
    modal = createModal('door', state);
    modal.entry = '184';
    modal.symbol = 'STAR';
  } else {
    return null;
  }
  state.paused = false;
  return { state, modal };
}
