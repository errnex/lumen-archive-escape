// The Lumen Archive — logic test (node, standard library only).
// Asserts the counted content the title promises (5 rooms, 21 linked puzzles,
// 5 lock types, 18 items, 6 combines, 3 hints each, 2 endings), plays the full
// solution through the real engine twice (once per ending), and checks the
// wrong-code consequence escalates. Run: node test-logic.mjs

import assert from 'node:assert/strict';
import { ROOMS, STEPS, ITEMS, COMBINES, LOCK_TYPES, ENDINGS, TIME_LIMIT_SECONDS } from './game/src/data.js';
import {
  newGame, currentStep, progress, noticeStamp, actOnTarget, combine,
  submitLock, chooseEnding, nextHint, tick, serialize, restore,
} from './game/src/engine.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

// ---- the counts in the title are true in the data ---------------------------
ok(ROOMS.length === 5, '5 rooms');
ok(STEPS.length === 21, '21 linked puzzle steps');
ok(LOCK_TYPES.length === 5, '5 lock types');
ok(ITEMS.length === 18, '18 items');
ok(COMBINES.length === 6, '6 inventory combines');
ok(ENDINGS.length === 2, '2 endings');
ok(TIME_LIMIT_SECONDS === 20 * 60, 'timer is 20:00');
ok(STEPS.every((st) => st.hints.length === 3), '3 tiered hints per puzzle');
ok(new Set(STEPS.map((st) => st.id)).size === 21, 'step ids unique');
ok(new Set(ITEMS.map((i) => i.id)).size === 18, 'item ids unique');
ok(LOCK_TYPES.map((l) => l.id).join() === 'keypad,book-order,dial-safe,mirror-beam,weight-balance',
  'the five locks: keypad, book order, dial safe, mirror beam, weight balance');
for (const room of ROOMS) {
  ok(STEPS.some((st) => st.room === room.id), `room ${room.id} has puzzles`);
}
for (const c of COMBINES) {
  ok(ITEMS.some((i) => i.id === c.makes), `combine ${c.id} makes a real item`);
}

// ---- play the whole game, exactly as a player would -------------------------
function playThrough(choice) {
  const s = newGame();
  s.started = true;
  const must = (r, what) => { ok(r.ok, `${what}: ${r.line}`); return r; };

  // Room I · The Reading Room
  must(actOnTarget(s, 'plaque'), 'read plaque');
  must(actOnTarget(s, 'desk'), 'search desk');
  ok(s.inventory.includes('brass-key') && s.inventory.includes('matches'), 'desk grants key+matches');
  must(actOnTarget(s, 'cabinet', 'brass-key'), 'unlock cabinet');
  must(combine(s, 'candle', 'matches'), 'light candle');
  ok(s.inventory.includes('lit-candle'), 'lit candle carried');
  must(submitLock(s, 'keypad', '1847'), 'keypad 1847');
  ok(s.room === 'stacks', 'keypad opens the stacks');

  // Room II · The Catalogue Stacks
  must(submitLock(s, 'book-order', ['RED', 'GOLD', 'TEAL', 'VIOLET']), 'book order');
  must(combine(s, 'torn-page', 'glue-pot'), 'mend page');
  must(actOnTarget(s, 'catalogue', 'magnifier'), 'read mended page');
  must(actOnTarget(s, 'gate', 'silver-key'), 'silver gate');
  ok(s.room === 'clock', 'gate opens the clock gallery');

  // Room III · The Clock Gallery
  must(actOnTarget(s, 'clock-case'), 'search clock case');
  must(combine(s, 'oil-can', 'crank'), 'oil crank');
  must(actOnTarget(s, 'great-clock', 'oiled-crank'), 'wind clock');
  must(submitLock(s, 'dial-safe', [11, 47]), 'dial safe 11/47');
  ok(s.room === 'mirror', 'safe opens the mirror room');

  // Room IV · The Mirror Room
  must(actOnTarget(s, 'writing-slope'), 'search writing slope');
  must(combine(s, 'mirror-shard', 'cloth'), 'polish mirror');
  must(submitLock(s, 'mirror-beam', 45), 'beam at 45 degrees');
  must(combine(s, 'magnifier', 'prism'), 'make star lens');
  ok(s.room === 'vault', 'star lens opens the vault');

  // Room V · The Vault of Ledgers
  must(submitLock(s, 'weight-balance', [1, 2, 4]), 'balance 1+2+4=7');
  must(combine(s, 'brass-key', 'silver-key'), 'bind twin keys');
  must(actOnTarget(s, 'twin-door', 'twin-keys'), 'twin door');
  const end = must(chooseEnding(s, choice), `ending: ${choice}`);
  ok(progress(s) === 21, 'all 21 puzzles solved');
  ok(currentStep(s) === null, 'no step remains');
  return { s, end };
}

const a = playThrough('take');
ok(a.s.ending === 'dawn-archivist', 'ending I reachable (take the ledger)');
const b = playThrough('leave');
ok(b.s.ending === 'kept-secret', 'ending II reachable (leave the secret)');

// ---- wrong codes: the archive notices, harder each time ---------------------
{
  const s = newGame(); s.started = true;
  actOnTarget(s, 'plaque'); actOnTarget(s, 'desk');
  actOnTarget(s, 'cabinet', 'brass-key'); combine(s, 'matches', 'candle');
  const before = s.secondsLeft;
  const w1 = submitLock(s, 'keypad', '0000');
  ok(!w1.ok && w1.wrong && s.notices === 1, 'first wrong code noticed');
  ok(noticeStamp(s) === 'the archive notices', 'first stamp');
  ok(s.secondsLeft === before - 30, 'wrong code costs 30 seconds');
  submitLock(s, 'keypad', '1234');
  ok(noticeStamp(s) === 'the archive notices again', 'second stamp escalates');
  submitLock(s, 'keypad', '9999');
  ok(noticeStamp(s) === 'the lamps lean toward you', 'third stamp escalates further');
  ok(progress(s) === 4, 'wrong codes never advance the puzzle');
  ok(submitLock(s, 'keypad', '1847').ok, 'right code still works after wrong ones');
}

// ---- hints, timer, save ------------------------------------------------------
{
  const s = newGame(); s.started = true;
  ok(nextHint(s).tier === 1 && nextHint(s).tier === 2 && nextHint(s).tier === 3, 'hints tier 1-2-3');
  ok(nextHint(s).tier === 3, 'hints stop at tier 3');
  actOnTarget(s, 'plaque');
  ok(s.hintTier === 0, 'hint tier resets on the next puzzle');

  s.secondsLeft = 1;
  const expired = tick(s);
  ok(expired.expired && s.secondsLeft === 300 && s.notices === 1,
    'timer expiry: noticed, five minutes returned');

  const restored = restore(serialize(s));
  ok(restored.step === s.step && restored.room === s.room, 'save/restore round-trips');
  ok(restore('not json') === null, 'corrupt save rejected');
}

// ---- out-of-order play is refused, not crashed -------------------------------
{
  const s = newGame(); s.started = true;
  ok(!submitLock(s, 'keypad', '1847').ok, 'keypad before its turn refused');
  ok(!combine(s, 'candle', 'matches').ok, 'combine without items refused');
  ok(!chooseEnding(s, 'take').ok, 'ending before the choice refused');
  ok(actOnTarget(s, 'window').line.length > 0, 'scenery answers with flavour');
}

console.log(`PASS — ${checks} checks: 5 rooms, 21 steps, 5 locks, 18 items, `
  + '6 combines, 2 endings, full solution x2, wrong-code escalation, hints, timer, save.');
