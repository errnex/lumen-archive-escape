// state.js — The Lumen Archive game state and rules.
// Pure logic only: no DOM, no canvas, no timers owned here. The browser
// shell (main.js) ticks the clock and draws; the Node test imports this
// module and plays the whole chain headlessly.

import {
  ANSWERS, COMBOS, ENDINGS, ITEMS, PUZZLES, PUZZLE_BY_ID, ROOMS, checkPayload,
} from './puzzles.js';

export const START_SECONDS = 20 * 60; // 20:00 tide timer
export const SAVE_KEY = 'lumen-archive-save-v1';

export function createState(seed = 1) {
  return {
    version: 1,
    seed,
    roomIndex: 0,
    solved: [],          // puzzle ids, in solve order
    inventory: [],       // item ids
    selectedItem: null,
    secondsLeft: START_SECONDS,
    paused: false,
    hintsUsed: 0,
    hintTier: {},        // puzzleId -> tiers revealed (0..3)
    log: [
      'The archive door slams. The tide is coming in — twenty minutes.',
      'Examine the painting above the desk.',
    ],
    ending: null,        // 'archivist' | 'ashes' | 'tide'
    startedAt: null,
    moves: 0,
  };
}

export function isSolved(state, puzzleId) {
  return state.solved.includes(puzzleId);
}

export function solvedCount(state) {
  return state.solved.length;
}

/** First unsolved puzzle in chain order — the current objective. */
export function currentPuzzle(state) {
  return PUZZLES.find((p) => !isSolved(state, p.id)) ?? null;
}

export function objectiveText(state) {
  if (state.ending) return ENDINGS[state.ending].title;
  const p = currentPuzzle(state);
  return p ? p.objective : 'Escape.';
}

/** A room is open once its milestone puzzle is solved (room 1 always). */
export function roomUnlocked(state, roomIndex) {
  const gate = ROOMS[roomIndex].unlockAfter;
  return gate === null || isSolved(state, gate);
}

export function unlockedRoomCount(state) {
  return ROOMS.filter((_, i) => roomUnlocked(state, i)).length;
}

export function hasItem(state, itemId) {
  return state.inventory.includes(itemId);
}

export function addItem(state, itemId) {
  if (ITEMS[itemId] && !hasItem(state, itemId)) state.inventory.push(itemId);
}

export function removeItem(state, itemId) {
  state.inventory = state.inventory.filter((i) => i !== itemId);
  if (state.selectedItem === itemId) state.selectedItem = null;
}

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 40) state.log = state.log.slice(-40);
}

function fail(state, message) {
  pushLog(state, message);
  return { ok: false, message };
}

/**
 * Attempt to solve a puzzle. `payload` carries modal input (a code, a word,
 * a colour sequence, wiring, an ending choice...). Item puzzles require the
 * item to be held; when `usedItem` is given it must be the right one, which
 * is how the UI enforces "select item, then click hotspot".
 * Returns { ok, message, puzzle?, ending? } and mutates state on success.
 */
export function attemptPuzzle(state, puzzleId, payload, usedItem) {
  const puzzle = PUZZLE_BY_ID[puzzleId];
  if (!puzzle) return fail(state, 'Nothing happens.');
  if (state.ending) return fail(state, 'The story is already over.');
  if (isSolved(state, puzzleId)) {
    return { ok: true, already: true, message: puzzle.clue };
  }
  const missing = puzzle.requires.filter((r) => !isSolved(state, r));
  if (missing.length) {
    const first = PUZZLE_BY_ID[missing[0]];
    return fail(state, `Not yet. First: ${first.objective}`);
  }
  if (puzzle.item) {
    if (!hasItem(state, puzzle.item)) {
      return fail(state, `You need the ${ITEMS[puzzle.item].name} for that.`);
    }
    if (usedItem !== undefined && usedItem !== null && usedItem !== puzzle.item) {
      return fail(
        state,
        `The ${ITEMS[usedItem]?.name ?? 'that'} does nothing here. `
        + `Try the ${ITEMS[puzzle.item].name}.`,
      );
    }
  }
  if (puzzleId === 'ending_choice') {
    const choice = String(payload ?? '').toLowerCase();
    if (choice !== 'take' && choice !== 'burn') {
      return fail(state, 'Take the ledger, or burn it. Choose.');
    }
    if (!hasItem(state, 'tide_ledger')) {
      return fail(state, 'You do not hold the tide ledger yet.');
    }
    state.solved.push(puzzleId);
    state.ending = choice === 'take' ? 'archivist' : 'ashes';
    state.moves += 1;
    pushLog(state, ENDINGS[state.ending].title);
    return { ok: true, message: ENDINGS[state.ending].text, puzzle, ending: state.ending };
  }
  if (!checkPayload(puzzleId, payload)) {
    return fail(state, wrongAnswerLine(puzzleId));
  }
  state.solved.push(puzzleId);
  state.moves += 1;
  for (const itemId of puzzle.gives ?? []) addItem(state, itemId);
  pushLog(state, puzzle.clue);
  return { ok: true, message: puzzle.clue, puzzle };
}

function wrongAnswerLine(puzzleId) {
  switch (puzzleId) {
    case 'desk_keypad': return 'The keypad buzzes red. Wrong year.';
    case 'wall_safe': return 'The safe dial spins free. Wrong code.';
    case 'diary_riddle': return 'The diary margin stays blank. Wrong word.';
    case 'book_order': return 'The books thud back. Wrong order — think dusk.';
    case 'clock_hands': return 'The clock chimes flatly. That is not seven bells.';
    case 'fuse_rewire': return 'A spark, a smell of ozone. The wiring is wrong.';
    case 'radio_word': return 'Static. That word and symbol do not match the keeper.';
    case 'color_dial': return 'The lens dims. Wrong colour order.';
    case 'final_door': return 'Bolts hold fast. Year and symbol must both be right.';
    default: return 'That does not work.';
  }
}

/**
 * Combine two inventory items. On a known combo the ingredients are spent,
 * the result is added, and the linked combo puzzle is solved.
 */
export function combineItems(state, itemA, itemB) {
  if (itemA === itemB) return fail(state, 'Combine an item with a different item.');
  const combo = COMBOS.find(
    (c) => (c.a === itemA && c.b === itemB) || (c.a === itemB && c.b === itemA),
  );
  if (!combo) {
    return fail(
      state,
      `The ${ITEMS[itemA]?.name ?? itemA} and ${ITEMS[itemB]?.name ?? itemB} do not combine.`,
    );
  }
  if (!hasItem(state, combo.a) || !hasItem(state, combo.b)) {
    return fail(state, 'You are missing an ingredient for that combination.');
  }
  const gate = attemptPuzzle(state, combo.puzzle);
  if (!gate.ok) return gate;
  removeItem(state, combo.a);
  removeItem(state, combo.b);
  addItem(state, combo.result);
  state.selectedItem = combo.result;
  pushLog(state, combo.message);
  return { ok: true, message: combo.message, result: combo.result };
}

/** Select / deselect an inventory item (UI helper, still pure). */
export function selectItem(state, itemId) {
  state.selectedItem = state.selectedItem === itemId ? null : itemId;
  return state.selectedItem;
}

/**
 * Reveal the next hint tier for the current objective puzzle.
 * Tiers unlock progressively: tier 1 nudge, tier 2 pointer, tier 3 answer.
 */
export function requestHint(state) {
  const puzzle = currentPuzzle(state);
  if (!puzzle) return { ok: false, message: 'No puzzle remains. Escape!' };
  const tier = Math.min(3, (state.hintTier[puzzle.id] ?? 0) + 1);
  state.hintTier[puzzle.id] = tier;
  state.hintsUsed += 1;
  const message = `Hint ${tier}/3 — ${puzzle.hints[tier - 1]}`;
  pushLog(state, message);
  return { ok: true, tier, puzzleId: puzzle.id, message };
}

export function hintTierFor(state, puzzleId) {
  return state.hintTier[puzzleId] ?? 0;
}

/** Move to a room if unlocked. Returns true when the move happened. */
export function goToRoom(state, roomIndex) {
  if (roomIndex < 0 || roomIndex >= ROOMS.length) return false;
  if (!roomUnlocked(state, roomIndex)) {
    pushLog(state, `The ${ROOMS[roomIndex].name} is still sealed.`);
    return false;
  }
  if (state.roomIndex !== roomIndex) {
    state.roomIndex = roomIndex;
    state.moves += 1;
    pushLog(state, `${ROOMS[roomIndex].name}. ${ROOMS[roomIndex].blurb}`);
  }
  return true;
}

/** Advance the tide timer. Expiry is the third ending. */
export function tickTimer(state, seconds) {
  if (state.paused || state.ending) return state.secondsLeft;
  state.secondsLeft = Math.max(0, state.secondsLeft - seconds);
  if (state.secondsLeft <= 0) {
    state.ending = 'tide';
    pushLog(state, ENDINGS.tide.title);
  }
  return state.secondsLeft;
}

export function formatClock(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

/** Score-ish summary for the ending screen and the dossier-minded reader. */
export function runSummary(state) {
  return {
    puzzlesSolved: solvedCount(state),
    puzzlesTotal: PUZZLES.length,
    roomsUnlocked: unlockedRoomCount(state),
    hintsUsed: state.hintsUsed,
    moves: state.moves,
    secondsLeft: Math.ceil(state.secondsLeft),
    ending: state.ending,
  };
}

// ---- save / load (localStorage in the browser, plain objects in tests) ----

export function serializeState(state) {
  return JSON.stringify({
    version: state.version,
    seed: state.seed,
    roomIndex: state.roomIndex,
    solved: [...state.solved],
    inventory: [...state.inventory],
    selectedItem: state.selectedItem,
    secondsLeft: state.secondsLeft,
    hintsUsed: state.hintsUsed,
    hintTier: { ...state.hintTier },
    log: state.log.slice(-12),
    ending: state.ending,
    moves: state.moves,
  });
}

export function deserializeState(json) {
  const raw = typeof json === 'string' ? JSON.parse(json) : json;
  if (!raw || raw.version !== 1) throw new Error('unsupported save');
  const state = createState(raw.seed ?? 1);
  state.roomIndex = Math.min(ROOMS.length - 1, Math.max(0, raw.roomIndex | 0));
  state.solved = (raw.solved ?? []).filter((id) => PUZZLE_BY_ID[id]);
  state.inventory = (raw.inventory ?? []).filter((id) => ITEMS[id]);
  state.selectedItem = ITEMS[raw.selectedItem] ? raw.selectedItem : null;
  state.secondsLeft = Math.min(START_SECONDS, Math.max(0, Number(raw.secondsLeft) || 0));
  state.hintsUsed = raw.hintsUsed | 0;
  state.hintTier = { ...(raw.hintTier ?? {}) };
  state.log = Array.isArray(raw.log) && raw.log.length ? raw.log.slice(-12) : state.log;
  state.ending = ENDINGS[raw.ending] ? raw.ending : null;
  state.moves = raw.moves | 0;
  return state;
}

export function saveToStorage(state, storage) {
  try {
    storage.setItem(SAVE_KEY, serializeState(state));
    return true;
  } catch {
    return false;
  }
}

export function loadFromStorage(storage) {
  try {
    const json = storage.getItem(SAVE_KEY);
    return json ? deserializeState(json) : null;
  } catch {
    return null;
  }
}

export function clearStorage(storage) {
  try { storage.removeItem(SAVE_KEY); } catch { /* storage unavailable */ }
}

export { ANSWERS, ENDINGS, ITEMS, PUZZLES, PUZZLE_BY_ID, ROOMS };
