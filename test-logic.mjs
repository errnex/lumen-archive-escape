// test-logic.mjs — headless playthrough of The Lumen Archive.
// Imports the same pure modules the browser game uses and simulates
// solving the full 21-puzzle chain to both escape endings, plus the
// tide ending, hint tiers, item combining and save/load roundtrip.
// Run: node test-logic.mjs

import assert from 'node:assert/strict';
import { COMBOS, PUZZLES, ROOMS } from './game/src/puzzles.js';
import {
  attemptPuzzle, combineItems, createState, currentPuzzle, deserializeState,
  goToRoom, requestHint, roomUnlocked, runSummary, serializeState, tickTimer,
} from './game/src/state.js';

let checks = 0;
function ok(cond, label) {
  assert.ok(cond, label);
  checks += 1;
  console.log(`  ok - ${label}`);
}
function solve(state, id, payload, usedItem) {
  const result = attemptPuzzle(state, id, payload, usedItem);
  assert.ok(result.ok, `${id} should solve: ${result.message}`);
  checks += 1;
  console.log(`  ok - solved ${id} (${state.solved.length}/${PUZZLES.length})`);
  return result;
}

console.log('registry');
ok(PUZZLES.length >= 18, `puzzle count ${PUZZLES.length} >= 18`);
ok(ROOMS.length === 5, 'exactly 5 rooms');
ok(COMBOS.length >= 2, `item combos ${COMBOS.length} >= 2`);
ok(PUZZLES.every((p) => p.hints.length === 3), 'every puzzle has 3 hint tiers');
const ids = new Set(PUZZLES.map((p) => p.id));
ok(ids.size === PUZZLES.length, 'puzzle ids unique');
ok(PUZZLES.every((p) => p.requires.every((r) => ids.has(r))), 'all prerequisites exist');

console.log('gating + wrong answers');
{
  const s = createState(1);
  ok(!attemptPuzzle(s, 'desk_keypad', '1847').ok, 'keypad refuses before painting read');
  ok(!goToRoom(s, 1), 'chart room sealed at start');
  ok(!roomUnlocked(s, 4), 'lamp room sealed at start');
  solve(s, 'painting_digits');
  ok(!attemptPuzzle(s, 'desk_keypad', '0000').ok, 'wrong keypad code rejected');
  ok(!attemptPuzzle(s, 'cabinet_unlock', undefined, 'brass_key').ok,
    'cabinet refuses before key exists');
}

console.log('hint tiers unlock progressively');
{
  const s = createState(1);
  const h1 = requestHint(s);
  const h2 = requestHint(s);
  const h3 = requestHint(s);
  const h4 = requestHint(s);
  ok(h1.tier === 1 && h2.tier === 2 && h3.tier === 3, 'tiers 1 -> 2 -> 3');
  ok(h4.tier === 3, 'tier caps at 3');
  ok(s.hintsUsed === 4, 'hint count tracked');
  ok(h1.message !== h3.message, 'tier 3 says more than tier 1');
}

function playChain(endingChoice) {
  const s = createState(7);
  ok(currentPuzzle(s).id === 'painting_digits', 'objective starts at painting');

  // Room 1: Reading Room
  solve(s, 'painting_digits');
  solve(s, 'desk_keypad', '1847');
  ok(s.inventory.includes('brass_key'), 'brass key in inventory');
  ok(!attemptPuzzle(s, 'cabinet_unlock', undefined, 'string').ok,
    'wrong item on cabinet rejected');
  solve(s, 'cabinet_unlock', undefined, 'brass_key');
  ok(roomUnlocked(s, 1), 'chart room unlocked by cabinet');
  ok(goToRoom(s, 1), 'walk to chart room');

  // Combining #1
  const badCombo = combineItems(s, 'uv_torch', 'string');
  ok(!badCombo.ok, 'torch + string is not a combo');
  const combo1 = combineItems(s, 'batteries', 'uv_torch');
  ok(combo1.ok && combo1.result === 'powered_uv', 'combo: torch + batteries');
  ok(!s.inventory.includes('uv_torch') && s.inventory.includes('powered_uv'),
    'ingredients spent, result held');

  // Room 2: Chart Room
  solve(s, 'uv_arrows', undefined, 'powered_uv');
  solve(s, 'loose_board');
  ok(s.inventory.includes('diary'), 'diary found under board');
  ok(!attemptPuzzle(s, 'diary_riddle', 'MOON').ok, 'wrong riddle word rejected');
  solve(s, 'diary_riddle', 'tide');
  ok(roomUnlocked(s, 2), 'clock gallery unlocked by diary');

  // Room 3 + back to Room 1 secrets
  ok(goToRoom(s, 2), 'walk to clock gallery');
  solve(s, 'mirror_text');
  ok(goToRoom(s, 0), 'walk back to reading room');
  ok(!attemptPuzzle(s, 'book_order', ['GOLD', 'RED', 'TEAL', 'VIOLET']).ok,
    'wrong book order rejected');
  solve(s, 'book_order', ['RED', 'GOLD', 'TEAL', 'VIOLET']);
  solve(s, 'sliding_shelf');
  ok(!attemptPuzzle(s, 'wall_safe', '1847').ok, 'painting year is not the safe code');
  solve(s, 'wall_safe', '0742');
  ok(s.inventory.includes('clock_key'), 'winding key from safe');

  ok(goToRoom(s, 2), 'back to clock gallery');
  ok(!attemptPuzzle(s, 'clock_hands', 11).ok, 'eleven bells rejected');
  solve(s, 'clock_hands', 7);
  ok(s.inventory.includes('magnet'), 'magnet from clock compartment');
  ok(roomUnlocked(s, 3), 'pump room unlocked by clock');

  // Combining #2
  const combo2 = combineItems(s, 'magnet', 'string');
  ok(combo2.ok && combo2.result === 'magnet_string', 'combo: magnet + string');

  // Room 4: Pump Room
  ok(goToRoom(s, 3), 'walk to pump room');
  solve(s, 'drain_key', undefined, 'magnet_string');
  solve(s, 'toolbox_unlock', undefined, 'iron_key');
  ok(s.inventory.includes('screwdriver') && s.inventory.includes('fuse'),
    'screwdriver + fuse from toolbox');
  solve(s, 'vent_note', undefined, 'screwdriver');
  ok(!attemptPuzzle(s, 'fuse_rewire', { LAMP: 'GOLD', RADIO: 'TEAL', PUMP: 'RED' }).ok,
    'scrambled wiring rejected');
  solve(s, 'fuse_rewire', { LAMP: 'RED', RADIO: 'GOLD', PUMP: 'TEAL' });
  ok(roomUnlocked(s, 4), 'lamp room unlocked by power');

  // Room 5: Lamp Room
  ok(goToRoom(s, 4), 'walk to lamp room');
  ok(!attemptPuzzle(s, 'radio_word', { word: 'LUMEN', symbol: 'MOON' }).ok,
    'right word + wrong symbol rejected');
  solve(s, 'radio_word', { word: 'LUMEN', symbol: 'STAR' });
  solve(s, 'color_dial', ['RED', 'GOLD', 'TEAL', 'VIOLET']);
  ok(s.inventory.includes('tide_ledger'), 'tide ledger revealed');
  ok(!attemptPuzzle(s, 'final_door', { code: '1847', symbol: 'WAVE' }).ok,
    'door needs year AND symbol');
  solve(s, 'final_door', { code: '1847', symbol: 'STAR' });

  const end = solve(s, 'ending_choice', endingChoice);
  return { s, end };
}

console.log('full chain -> archivist ending');
{
  const { s, end } = playChain('take');
  ok(end.ending === 'archivist', 'take ledger = archivist ending');
  ok(s.solved.length === PUZZLES.length, `all ${PUZZLES.length} puzzles solved`);
  const summary = runSummary(s);
  ok(summary.roomsUnlocked === 5, 'all 5 rooms unlocked');
  console.log('  summary:', JSON.stringify(summary));
}

console.log('full chain -> ashes ending');
{
  const { s, end } = playChain('burn');
  ok(end.ending === 'ashes', 'burn ledger = ashes ending');
  ok(s.solved.length === PUZZLES.length, `all ${PUZZLES.length} puzzles solved`);
}

console.log('tide ending on timer expiry');
{
  const s = createState(1);
  tickTimer(s, 19 * 60);
  ok(!s.ending, 'still alive at 1:00 left');
  s.paused = true;
  tickTimer(s, 600);
  ok(!s.ending, 'pause holds the tide');
  s.paused = false;
  tickTimer(s, 61);
  ok(s.ending === 'tide', 'timer expiry = tide ending');
}

console.log('save / load roundtrip');
{
  const s = createState(3);
  solve(s, 'painting_digits');
  solve(s, 'desk_keypad', '1847');
  solve(s, 'cabinet_unlock', undefined, 'brass_key');
  combineItems(s, 'uv_torch', 'batteries');
  requestHint(s);
  s.secondsLeft = 754;
  s.roomIndex = 1;
  const json = serializeState(s);
  const restored = deserializeState(json);
  ok(restored.solved.length === s.solved.length, 'solved puzzles survive roundtrip');
  ok(JSON.stringify(restored.inventory) === JSON.stringify(s.inventory),
    'inventory survives roundtrip');
  ok(restored.secondsLeft === 754 && restored.roomIndex === 1, 'timer + room survive');
  ok(restored.hintsUsed === 1, 'hint count survives');
  ok(currentPuzzle(restored).id === 'uv_arrows', 'objective resumes correctly');
  // and the restored game is still playable
  solve(restored, 'uv_arrows', undefined, 'powered_uv');
}

console.log(`\nPASS: ${checks} checks, ${PUZZLES.length} puzzles, 5 rooms, `
  + `${COMBOS.length} combos, 3 endings`);
