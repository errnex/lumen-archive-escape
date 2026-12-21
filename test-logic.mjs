// Logic tests for The Lumen Archive II: every counted claim, a full simulated
// solution path, wrong-code ledger + alarm thresholds, deterministic hand-in.
// Run: node test-logic.mjs   (exit 1 on any failure)
import { readFileSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const sandbox = { window: {}, console };
vm.createContext(sandbox);
for (const f of ['game/src/data.js', 'game/src/engine.js']) {
  vm.runInContext(readFileSync(join(here, f), 'utf8'), sandbox, { filename: f });
}
const D = sandbox.window.Lumen.DATA, E = sandbox.window.Lumen.ENGINE;

let pass = 0, fail = 0;
const check = (name, cond, extra = '') => {
  if (cond) { pass++; console.log('PASS ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('FAIL ' + name + (extra ? ' = ' + extra : '')); }
};

check('rooms', D.ROOMS.length === 6, D.ROOMS.length);
check('puzzle steps', D.STEPS.length === 36, D.STEPS.length);
check('steps per room 6x6', D.ROOMS.every((r) => D.STEPS.filter((s) => s.room === r.id).length === 6));
check('locks', D.LOCKS.length === 24, D.LOCKS.length);
check('lock types', new Set(D.LOCKS.map((l) => l.type)).size === 8, [...new Set(D.LOCKS.map((l) => l.type))].join(','));
check('items', D.ITEMS.length === 28, D.ITEMS.length);
check('combines', D.COMBINES.length === 10, D.COMBINES.length);
check('hotspots', D.HOTSPOTS.length === 48, D.HOTSPOTS.length);
check('hotspots have descriptions', D.HOTSPOTS.every((h) => h.desc.length > 8));
check('modes', D.MODES.length === 4, D.MODES.map((m) => m.id).join(','));
check('endings', D.ENDINGS.length === 4, D.ENDINGS.map((e) => e.id).join(','));
check('feats', D.FEATS.length === 32, D.FEATS.length);
check('hint tiers 3 per step', D.STEPS.every((s) => s.hints.length === 3), '36x3=108');
check('dependency chain linked', D.STEPS.every((s, i) => i === 0 ? s.after === null : s.after === 'step' + (i - 1)));
check('every lock used by a step', D.LOCKS.every((l) => D.STEPS.some((s) => s.lockId === l.id)));

// Full solution path simulation
const st = E.createState('story');
let guard = 0;
while (!st.finished && guard++ < 200) {
  E.tryAllCombines(st);
  const step = E.currentStep(st);
  if (!step) break;
  const lock = step.lockId ? D.LOCKS.find((l) => l.id === step.lockId) : null;
  const r = E.attemptStep(st, lock ? lock.code : '');
  if (!r.ok) { check('solution step ' + step.id, false, JSON.stringify(r)); break; }
}
check('full solution path finishes', st.finished === true, 'guard=' + guard);
check('all 36 solved', Object.keys(st.solved).length === 36, Object.keys(st.solved).length);
check('all 24 locks open', Object.keys(st.openLocks).length === 24, Object.keys(st.openLocks).length);
check('all 10 combines done', Object.keys(st.combinesDone).length === 10, Object.keys(st.combinesDone).length);
check('inventory >= 24 items at end', st.inventory.length >= 24, st.inventory.length);
check('ending assigned', ['dawn', 'keeper', 'dim', 'bargain'].includes(st.ending), st.ending);
check('feats earned >= 25', Object.keys(st.feats).length >= 25, Object.keys(st.feats).length);

// Wrong-code ledger + alarm thresholds (3 dim, 6 timer, 9 patrol re-lock)
const w = E.createState('timed');
E.attemptStep(w, ''); // step0 inspect
for (let i = 0; i < 3; i++) E.attemptStep(w, '9999');
check('ledger logs wrong codes', w.ledger.length === 3 && /code 9999 rejected.*attempt 3/.test(w.ledger[2]), w.ledger[2]);
check('alarm 3 dims lights', w.alarm === 3 && w.dimmed === true, 'alarm=' + w.alarm);
for (let i = 0; i < 3; i++) E.attemptStep(w, '8888');
check('alarm 6 timer penalty -120s', w.alarm === 6 && w.timerPenalised && w.timeLeft === 1080, 'timeLeft=' + w.timeLeft);
E.attemptStep(w, '1847'); // open gate correctly
for (let i = 0; i < 3; i++) { // next lock is step3; walk there first
  const s = E.currentStep(w);
  if (s && !s.lockId) E.attemptStep(w, '');
}
for (let i = 0; i < 3; i++) E.attemptStep(w, '42');
check('alarm 9 patrol re-locks', w.alarm >= 9 && w.patrolLock !== null, 'alarm=' + w.alarm + ' patrol=' + w.patrolLock);
const patrol = D.LOCKS.find((l) => l.id === w.patrolLock);
const cleared = E.attemptStep(w, patrol.code);
check('patrol lock re-enterable', cleared.ok === true && w.patrolLock === null);

// Modes: hardcore no hints + alarm x2; pass-and-play alternates; timed clock
const h = E.createState('hardcore');
check('hardcore hints blocked', E.useHint(h) === null);
E.attemptStep(h, ''); E.attemptStep(h, '0000');
check('hardcore alarm x2', h.alarm === 2, h.alarm);
const p = E.createState('passplay');
E.attemptStep(p, '');
check('passplay turn alternates + per-player score', p.turn === 1 && p.playerScores[0] === 100, JSON.stringify(p.playerScores));
const t = E.createState('timed'); E.tick(t, 60);
check('timed countdown', t.timeLeft === 1140, t.timeLeft);
const hintState = E.createState('story');
const h1 = E.useHint(hintState), h2 = E.useHint(hintState), h3 = E.useHint(hintState);
check('hint tiers escalate with cost', h1.tier === 1 && h2.tier === 2 && h3.tier === 3 && hintState.score === -85, 'score=' + hintState.score);

// Deterministic hand-in: run main.ts twice, byte-identical dossier
function hashTree(dir) {
  const parts = [];
  const walk = (d, rel) => {
    for (const name of readdirSync(d).sort()) {
      const full = join(d, name), r = rel ? rel + '/' + name : name;
      if (statSync(full).isDirectory()) walk(full, r);
      else parts.push(r + ':' + createHash('sha256').update(readFileSync(full)).digest('hex'));
    }
  };
  walk(dir, '');
  return createHash('sha256').update(parts.join('\n')).digest('hex');
}
const tmpBase = process.env.TMPDIR || join(here, '.tmp-test');
const out1 = mkdtempSync(join(tmpBase, 'lumen-out1-'));
const out2 = mkdtempSync(join(tmpBase, 'lumen-out2-'));
for (const out of [out1, out2]) {
  execFileSync(process.execPath, [join(here, 'main.ts')], { env: { ...process.env, MAKEFUN_OUTPUT_DIR: out }, stdio: 'pipe' });
}
check('deterministic output (2 runs byte-identical)', hashTree(out1) === hashTree(out2), hashTree(out1).slice(0, 16));
const dossier = JSON.parse(readFileSync(join(out1, 'dossier.json'), 'utf8'));
check('dossier written', !!dossier, Object.keys(dossier).join(',').slice(0, 80));

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
