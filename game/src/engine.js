// The Lumen Archive II - pure game engine: state, locks, wrong-code ledger,
// alarm thresholds, combines, hints, modes, feats, endings. No DOM here.
(function () {
  const L = (typeof window !== 'undefined' ? (window.Lumen = window.Lumen || {}) : {});
  const D = () => L.DATA;
  const HINT_COST = [10, 25, 50];

  function createState(modeId) {
    return {
      mode: modeId || 'story', room: 0, solved: {}, openLocks: {}, inventory: [],
      ledger: [], attempts: {}, alarm: 0, score: 0, hintsUsed: 0, hintTier: {},
      combinesDone: {}, feats: {}, codesFound: 0, seconds: 0, timeLeft: 1200,
      dimmed: false, timerPenalised: false, patrolLock: null, finished: false,
      ending: null, turn: 0, playerScores: [0, 0], wrongTotal: 0, inspected: {},
      message: 'The archive door sealed at dawn. Read the dome plaque.',
    };
  }

  function currentStep(state) {
    return D().STEPS.find((s) => !state.solved[s.id]) || null;
  }
  function roomIndexOf(step) { return D().ROOMS.findIndex((r) => r.id === step.room); }
  function hasItem(state, id) { return state.inventory.includes(id); }
  function giveItem(state, id) { if (id && !hasItem(state, id)) state.inventory.push(id); }
  function addScore(state, points) {
    state.score += points;
    if (state.mode === 'passplay') state.playerScores[state.turn] += points;
  }

  function awardFeats(state) {
    const solved = Object.keys(state.solved).length;
    const locks = Object.keys(state.openLocks).length;
    const items = state.inventory.length;
    const room = currentStep(state) ? roomIndexOf(currentStep(state)) : 5;
    const checks = [
      solved >= 1, locks >= 1, !!state.openLocks.lock0, !!state.openLocks.lock1, !!state.openLocks.lock2, !!state.openLocks.lock3,
      !!state.openLocks.lock4, !!state.openLocks.lock5, !!state.openLocks.lock6, !!state.openLocks.lock7,
      Object.keys(state.combinesDone).length >= 1, room >= 1, room >= 2, room >= 3, room >= 4, room >= 5,
      solved >= 10, solved >= 20, solved >= 30, solved >= 36, locks >= 5, locks >= 12, locks >= 24,
      items >= 5, items >= 12, items >= 20, Object.keys(state.combinesDone).length >= 10,
      state.wrongTotal === 0 && solved >= 6, state.wrongTotal >= 5,
      state.hintsUsed === 0 && room >= 1, state.finished && state.seconds < 600, state.finished,
    ];
    checks.forEach((ok, i) => { if (ok) state.feats['feat' + i] = true; });
  }

  // Alarm thresholds: 3 dims the lights, 6 burns 2:00 off the clock,
  // 9 sends the Archivist on patrol to re-lock your last opened lock.
  function applyAlarmThresholds(state) {
    const events = [];
    if (state.alarm >= 3 && !state.dimmed) {
      state.dimmed = true;
      events.push('ALARM 3: the room lights dim. Clues are harder to read.');
    }
    if (state.alarm >= 6 && !state.timerPenalised) {
      state.timerPenalised = true;
      state.timeLeft = Math.max(0, state.timeLeft - 120);
      state.seconds += 120;
      events.push('ALARM 6: the Archivist burns 2:00 off your clock.');
    }
    if (state.alarm >= 9 && !state.patrolLock) {
      const opened = Object.keys(state.openLocks);
      if (opened.length) {
        state.patrolLock = opened[opened.length - 1];
        delete state.openLocks[state.patrolLock];
        const lock = D().LOCKS.find((l) => l.id === state.patrolLock);
        events.push('ALARM 9: Archivist patrol re-locks ' + lock.name + '. Re-enter its code to proceed.');
      }
    }
    return events;
  }

  function logWrongCode(state, lock, entered) {
    state.attempts[lock.id] = (state.attempts[lock.id] || 0) + 1;
    state.wrongTotal += 1;
    const rise = state.mode === 'hardcore' ? 2 : 1;
    state.alarm += rise;
    addScore(state, -15);
    const line = 'code ' + entered + ' rejected at ' + lock.name + ' — attempt ' + state.attempts[lock.id] + ' · alarm ' + state.alarm;
    state.ledger.push(line);
    const events = applyAlarmThresholds(state);
    state.message = line + (events.length ? ' ' + events.join(' ') : '');
    awardFeats(state);
    return { ok: false, line, events };
  }

  function tryCombine(state, combineId) {
    const recipe = D().COMBINES.find((c) => c.id === combineId);
    if (!recipe) return { ok: false, why: 'no such recipe' };
    if (!hasItem(state, recipe.a) || !hasItem(state, recipe.b)) return { ok: false, why: 'missing ingredient' };
    // Ingredients are archive tools: kept, not consumed, so all 10 recipes stay reachable.
    giveItem(state, recipe.c);
    state.combinesDone[recipe.id] = true;
    const name = (id) => D().ITEMS.find((i) => i.id === id).name;
    state.message = 'Combined ' + name(recipe.a) + ' + ' + name(recipe.b) + ' -> ' + name(recipe.c) + ' (ingredients kept).';
    awardFeats(state);
    return { ok: true };
  }
  function tryAllCombines(state) {
    let made = 0;
    for (const c of D().COMBINES) if (!state.combinesDone[c.id] && tryCombine(state, c.id).ok) made++;
    return made;
  }

  function finishGame(state) {
    state.finished = true;
    if (state.alarm >= 9) state.ending = 'bargain';
    else if (state.alarm < 3 && state.hintsUsed < 5) state.ending = 'dawn';
    else if (state.inventory.length >= 12) state.ending = 'keeper';
    else state.ending = 'dim';
    addScore(state, Math.max(0, 600 - state.seconds) + state.inventory.length * 10);
    awardFeats(state);
  }

  // Attempt the current step. answer is the widget value for lock steps.
  function attemptStep(state, answer) {
    if (state.finished) return { ok: false, why: 'finished' };
    if (state.patrolLock) {
      const lock = D().LOCKS.find((l) => l.id === state.patrolLock);
      if (String(answer).toUpperCase() === lock.code.toUpperCase()) {
        state.openLocks[lock.id] = true;
        state.patrolLock = null;
        state.message = 'Patrol lock ' + lock.name + ' re-opened. The Archivist moves on.';
        return { ok: true, patrol: true };
      }
      return logWrongCode(state, lock, String(answer || '∅'));
    }
    const step = currentStep(state);
    if (!step) return { ok: false, why: 'no step' };
    if (step.needsItem && !hasItem(state, step.needsItem)) {
      state.message = 'You need the ' + D().ITEMS.find((i) => i.id === step.needsItem).name + ' first.';
      return { ok: false, why: 'needs item' };
    }
    if (step.lockId) {
      const lock = D().LOCKS.find((l) => l.id === step.lockId);
      if (String(answer || '').toUpperCase() !== lock.code.toUpperCase()) {
        return logWrongCode(state, lock, String(answer || '∅'));
      }
      state.openLocks[lock.id] = true;
      state.codesFound += 1;
    }
    if (step.combineId) {
      const r = tryCombine(state, step.combineId);
      if (!r.ok) { state.message = 'Combine failed: ' + r.why + '. Find both ingredients first.'; return r; }
    }
    state.solved[step.id] = true;
    giveItem(state, step.gives);
    addScore(state, 100);
    const next = currentStep(state);
    state.room = next ? roomIndexOf(next) : 5;
    state.message = 'Solved: ' + step.title + (step.gives ? ' — got ' + D().ITEMS.find((i) => i.id === step.gives).name : '') + '.';
    if (state.mode === 'passplay') state.turn = 1 - state.turn;
    if (!next) finishGame(state);
    awardFeats(state);
    return { ok: true, step };
  }

  function useHint(state) {
    if (state.mode === 'hardcore') { state.message = 'Hardcore: no hints. The archive keeps its secrets.'; return null; }
    const step = currentStep(state);
    if (!step) return null;
    const tier = Math.min(2, state.hintTier[step.id] || 0);
    state.hintTier[step.id] = tier + 1;
    state.hintsUsed += 1;
    addScore(state, -HINT_COST[tier]);
    state.message = 'Hint tier ' + (tier + 1) + '/3 (-' + HINT_COST[tier] + '): ' + step.hints[tier];
    return { tier: tier + 1, text: step.hints[tier], cost: HINT_COST[tier] };
  }

  function tick(state, dtSeconds) {
    if (state.finished) return;
    state.seconds += dtSeconds;
    if (state.mode === 'timed') {
      state.timeLeft = Math.max(0, state.timeLeft - dtSeconds);
      if (state.timeLeft <= 0) { state.finished = true; state.ending = 'dim'; state.message = 'Time. The archive seals itself in shadow.'; }
    }
  }

  function inspectHotspot(state, hotspotId) {
    const h = D().HOTSPOTS.find((x) => x.id === hotspotId);
    if (!h) return null;
    state.inspected[h.id] = true;
    state.message = h.name + ': ' + h.desc;
    return h;
  }

  L.ENGINE = { createState, currentStep, attemptStep, tryCombine, tryAllCombines, useHint, tick, inspectHotspot, applyAlarmThresholds, HINT_COST };
  if (typeof module !== 'undefined' && module.exports) module.exports = L.ENGINE;
})();
