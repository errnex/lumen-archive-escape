// The Lumen Archive — pure game logic, no DOM. The browser shell (main.js) and
// the node test (test-logic.mjs) drive the exact same state machine, so the
// solution the test plays is the solution a player plays.
//
// State: current room, index of the next puzzle step (0..21), inventory ids,
// wrong-code notices, seconds left, hint tier shown for the current puzzle,
// and the ending once chosen. Every action returns { ok, line, ... } where
// `line` is the one short sentence the examine log shows.

import { STEPS, COMBINES, ENDINGS, NOTICE_STAMPS, TIME_LIMIT_SECONDS, itemById } from './data.js';

export function newGame() {
  return {
    room: 'reading',
    step: 0,               // next step to solve; STEPS.length means finished
    inventory: [],
    notices: 0,            // wrong codes, remembered by the archive
    secondsLeft: TIME_LIMIT_SECONDS,
    hintTier: 0,           // 0 = none shown yet for this puzzle, up to 3
    ending: null,
    started: false,
  };
}

export const currentStep = (s) => STEPS[s.step] ?? null;
export const progress = (s) => Math.min(s.step, STEPS.length);
export const noticeStamp = (s) =>
  s.notices === 0 ? '' : NOTICE_STAMPS[Math.min(s.notices - 1, NOTICE_STAMPS.length - 1)];

function grant(s, ids = []) {
  for (const id of ids) if (!s.inventory.includes(id)) s.inventory.push(id);
}

function completeStep(s, step) {
  grant(s, step.grants);
  s.step += 1;
  s.hintTier = 0;
  if (step.opens) s.room = step.opens;
  return { ok: true, line: step.done, solved: step.id, room: s.room };
}

function wrongCode(s, what) {
  s.notices += 1;
  // The archive answers a wrong code with time: thirty seconds, gone.
  s.secondsLeft = Math.max(0, s.secondsLeft - 30);
  return { ok: false, wrong: true, notices: s.notices, stamp: noticeStamp(s),
           line: `${what} — and somewhere, a lamp flickers. ${noticeStamp(s)}.` };
}

const notYet = (line) => ({ ok: false, line });

// Examine / search / use-on-target steps, addressed by hotspot target id.
export function actOnTarget(s, target, selectedItem = null) {
  const step = currentStep(s);
  if (!step) return notYet('The archive is quiet. You are already out.');
  if (step.room !== s.room || step.target !== target) {
    return notYet(flavourFor(target));
  }
  if (step.kind === 'examine' || step.kind === 'search') return completeStep(s, step);
  if (step.kind === 'use') {
    if (selectedItem !== step.item) {
      return notYet(`It wants the ${itemById(step.item).name.toLowerCase()}.`);
    }
    return completeStep(s, step);
  }
  if (step.kind === 'lock' || step.kind === 'choice') {
    return { ok: false, openLock: step.lock ?? 'choice', line: step.objective };
  }
  return notYet(flavourFor(target));
}

// Inventory combine: two item ids, either order.
export function combine(s, a, b) {
  const recipe = COMBINES.find((c) => (c.a === a && c.b === b) || (c.a === b && c.b === a));
  if (!recipe) return notYet('Those two have nothing to say to each other.');
  if (!s.inventory.includes(a) || !s.inventory.includes(b)) {
    return notYet('You are not carrying both of those.');
  }
  const step = currentStep(s);
  if (!step || step.kind !== 'combine' || step.combine !== recipe.id) {
    return notYet('Not yet. The room has an order to it.');
  }
  s.inventory = s.inventory.filter((id) => id !== a && id !== b);
  s.inventory.push(recipe.makes);
  const r = completeStep(s, step);
  return { ...r, line: recipe.line, made: recipe.makes };
}

// Lock submissions. `value` shape depends on the lock type:
// keypad: "1847" · book-order: ["RED",...] · dial-safe: [11,47] ·
// mirror-beam: 45 (degrees) · weight-balance: [1,2,4] (weights on the pan).
export function submitLock(s, lockId, value) {
  const step = currentStep(s);
  if (!step || step.kind !== 'lock' || step.lock !== lockId) {
    return notYet('That lock is not the one in front of you.');
  }
  let right = false;
  if (lockId === 'keypad') right = String(value) === step.answer;
  else if (lockId === 'book-order') right = JSON.stringify(value) === JSON.stringify(step.answer);
  else if (lockId === 'dial-safe') right = JSON.stringify(value) === JSON.stringify(step.answer);
  else if (lockId === 'mirror-beam') {
    if (!s.inventory.includes(step.item)) return notYet('The stand is empty. It wants a mirror.');
    right = Number(value) === step.answer;
  } else if (lockId === 'weight-balance') {
    const total = (Array.isArray(value) ? value : []).reduce((n, w) => n + w, 0);
    right = total === step.answer;
  }
  if (!right) return wrongCode(s, 'Wrong');
  return completeStep(s, step);
}

// The final choice: 'take' the ledger or 'leave' it. Both are real endings.
export function chooseEnding(s, choice) {
  const step = currentStep(s);
  if (!step || step.kind !== 'choice') return notYet('No choice is in front of you yet.');
  const ending = choice === 'take' ? ENDINGS[0] : choice === 'leave' ? ENDINGS[1] : null;
  if (!ending) return notYet('Take the ledger, or leave it. The dawn is waiting.');
  s.ending = ending.id;
  const r = completeStep(s, step);
  return { ...r, ending: ending.id, line: ending.text };
}

// Tiered hints: each press of the hint button goes one tier deeper (max 3).
export function nextHint(s) {
  const step = currentStep(s);
  if (!step) return { tier: 0, text: 'You are out. The hints are resting.' };
  s.hintTier = Math.min(3, s.hintTier + 1);
  return { tier: s.hintTier, text: step.hints[s.hintTier - 1] };
}

// One second of storm. At zero the archive does not end you — it notices you,
// hard, and gives back five minutes at the price of another stamp.
export function tick(s) {
  if (s.ending || !s.started) return { expired: false };
  s.secondsLeft -= 1;
  if (s.secondsLeft > 0) return { expired: false };
  s.notices += 1;
  s.secondsLeft = 5 * 60;
  return { expired: true, stamp: noticeStamp(s),
           line: `The storm takes the last of the light — then relents. ${noticeStamp(s)}.` };
}

export function serialize(s) { return JSON.stringify(s); }
export function restore(json) {
  try {
    const s = JSON.parse(json);
    if (typeof s.step !== 'number' || !Array.isArray(s.inventory)) return null;
    return { ...newGame(), ...s };
  } catch { return null; }
}

// Quiet scenery lines for hotspots that are not the current puzzle.
const FLAVOUR = {
  plaque: '“FIRST LIT · 1847.” Brass, polished by a century of thumbs.',
  desk: 'Ink, blotters, a due-date stamp set to a date that has not happened.',
  cabinet: 'Glass and brass. Whatever was kept here, it was kept kindly.',
  keypad: 'Four brass keys, worn bright. It wants a year, most likely.',
  window: 'Storm over the harbour. The lighthouse counts the seconds for you.',
  painting: 'A reading room, painted from inside a reading room. The lamp in it is lit.',
  books: 'RED, GOLD, TEAL, VIOLET — four spines brighter than their neighbours.',
  catalogue: 'Card drawers, each label in the same careful hand.',
  gate: 'A silver gate between the stacks. It hums very faintly.',
  'clock-case': 'Pendulums at rest, like held notes.',
  'great-clock': 'Stopped at 11:47. So are all the others. So, perhaps, are you.',
  safe: 'A dial safe with two brass dials: hour, and minute.',
  'writing-slope': 'Paper, sealing wax, and a cloth folded with intent.',
  'mirror-stand': 'A stand, a brass eye on the far wall, and lamplight between.',
  scale: 'A ledger on one pan. Weights of 1, 2 and 4 beside the other.',
  'twin-door': 'Two keyholes, a hand apart. Brass and silver.',
  ledger: 'The great ledger. Every reader who ever stayed too late is in it.',
};
export const flavourFor = (target) => FLAVOUR[target] ?? 'Dust, lamplight, and the smell of old paper.';
