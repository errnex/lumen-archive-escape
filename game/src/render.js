// The Lumen Archive II - rendering: HUD, SVG room scenes, lock widgets,
// inventory/combine strips, ledger feed, puzzle map, hints/feats/endings panels.
(function () {
  const L = (window.Lumen = window.Lumen || {});
  const D = () => L.DATA;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const itemName = (id) => D().ITEMS.find((i) => i.id === id).name;
  const fmtTime = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  function renderHud(state, ui) {
    const solved = Object.keys(state.solved).length;
    const locks = Object.keys(state.openLocks).length;
    const mode = D().MODES.find((m) => m.id === state.mode);
    const clock = state.mode === 'timed' ? fmtTime(state.timeLeft) + ' left' : fmtTime(state.seconds);
    document.getElementById('hud').innerHTML =
      '<span class="title">The Lumen Archive II</span>' +
      '<span class="stat">Room ' + (state.room + 1) + '/6</span>' +
      '<span class="stat">Puzzles ' + solved + '/36</span>' +
      '<span class="stat">Locks ' + locks + '/24</span>' +
      '<span class="stat">Codes found ' + state.codesFound + '</span>' +
      '<span class="stat">Alarm ' + state.alarm + '/9</span>' +
      '<span id="alarmWrap"><div id="alarmBar" style="width:' + Math.min(100, state.alarm * 11) + '%"></div></span>' +
      '<span class="stat">Time ' + clock + '</span>' +
      '<span class="stat">Score ' + state.score + '</span>' +
      '<span class="stat">' + (state.mode === 'passplay' ? 'Pass&Play P' + (state.turn + 1) + ' turn ' + state.playerScores[0] + '/' + state.playerScores[1] : mode.name) + '</span>' +
      '<button data-act="hint">Hint</button><button data-act="map">Map</button>' +
      '<button data-act="feats">Feats ' + Object.keys(state.feats).length + '/32</button>' +
      '<button data-act="restart">Restart</button>';
    document.getElementById('modes').innerHTML = '<b>Mode:</b> ' + D().MODES.map((m) =>
      '<button data-mode="' + m.id + '" class="' + (m.id === state.mode ? 'on' : '') + '" title="' + esc(m.desc) + '">' + m.name + '</button>').join('') +
      '<span>' + esc(mode.desc) + ' · Keys: digits, Enter=try code, H=hint, M=map · progress auto-saves</span>';
  }

  // One composed SVG scene per room: distinct palette, shelves, dome/planets/prism
  // props, a door with 4 lock plates, and a clue in plain sight.
  function roomSceneSvg(state) {
    const room = D().ROOMS[state.room];
    const [accent, dark, pale] = room.palette;
    let props = '';
    for (let s = 0; s < 4; s++) { // book shelves
      props += '<rect x="' + (30 + s * 150) + '" y="300" width="130" height="190" fill="' + dark + '" stroke="' + accent + '" stroke-width="3"/>';
      for (let b = 0; b < 18; b++) {
        const bx = 38 + s * 150 + (b % 6) * 20, by = 312 + Math.floor(b / 6) * 60;
        props += '<rect x="' + bx + '" y="' + by + '" width="14" height="48" fill="' + ['#c0392b', '#2471a3', '#229954', '#b7950b', '#7d3c98', '#ca6f1e'][(b + s) % 6] + '"/>';
      }
    }
    props += '<circle cx="330" cy="150" r="95" fill="none" stroke="' + accent + '" stroke-width="5"/>' +
      '<circle cx="330" cy="150" r="34" fill="' + accent + '"/>' +
      '<circle cx="255" cy="105" r="15" fill="' + pale + '"/><circle cx="415" cy="120" r="11" fill="' + pale + '"/>' +
      '<circle cx="390" cy="215" r="18" fill="' + accent + '" opacity=".75"/>' +
      '<path d="M60 300 L330 150 L610 300" stroke="' + pale + '" stroke-width="4" stroke-dasharray="9 7" fill="none"/>' +
      '<polygon points="560,90 610,190 510,190" fill="' + pale + '" opacity=".55" stroke="' + accent + '" stroke-width="3"/>' +
      '<rect x="520" y="330" width="120" height="160" fill="#120a02" stroke="' + accent + '" stroke-width="5"/>';
    const roomLocks = D().LOCKS.filter((l) => l.room === room.id);
    roomLocks.forEach((lock, i) => {
      const open = state.openLocks[lock.id];
      props += '<g><rect x="' + (532 + (i % 2) * 54) + '" y="' + (345 + Math.floor(i / 2) * 68) + '" width="46" height="56" rx="7" fill="' +
        (open ? '#14532d' : '#4a1020') + '" stroke="' + (open ? '#7ee787' : '#ff7a5c') + '" stroke-width="3"/>' +
        '<text x="' + (555 + (i % 2) * 54) + '" y="' + (380 + Math.floor(i / 2) * 68) + '" font-size="24" text-anchor="middle" fill="#fff">' +
        (open ? '🔓' : '🔒') + '</text></g>';
    });
    props += '<rect x="36" y="96" width="210" height="54" rx="8" fill="#fff8e1" stroke="' + accent + '" stroke-width="3"/>' +
      '<text x="48" y="120" font-size="17" fill="#3a2408" font-weight="bold">CLUE IN PLAIN SIGHT</text>' +
      '<text x="48" y="142" font-size="15" fill="#3a2408">' + esc(roomLocks[0].clue) + '</text>';
    return '<svg id="scene" viewBox="0 0 680 520" preserveAspectRatio="none" aria-label="' + esc(room.name) + '">' +
      '<rect width="680" height="520" fill="' + dark + '"/>' +
      '<rect width="680" height="300" fill="' + accent + '" opacity=".28"/>' +
      '<rect y="490" width="680" height="30" fill="#0d0802"/>' + props + '</svg>';
  }

  function renderScene(state) {
    const room = D().ROOMS[state.room];
    document.getElementById('sceneBox').className = state.dimmed ? 'dim' : '';
    document.getElementById('roomName').textContent = room.name + (state.dimmed ? ' · lights dimmed by alarm' : '');
    document.getElementById('roomBlurb').textContent = room.blurb;
    document.getElementById('sceneHost').innerHTML = roomSceneSvg(state);
    document.getElementById('hotHost').innerHTML = D().HOTSPOTS.filter((h) => h.room === room.id).map((h) =>
      '<button class="hot' + (state.inspected[h.id] ? ' seen' : '') + '" data-hot="' + h.id +
      '" style="left:' + Math.max(10, Math.min(90, h.x)) + '%;top:' + (h.y + 22) + '%" title="' + esc(h.desc) + '">✦ ' + esc(h.name) + '</button>').join('');
  }

  function lockWidgetHtml(lock, ui) {
    const v = ui.entry;
    let controls = '';
    if (lock.type === 'keypad') {
      controls = '1234567890'.split('').map((d) => '<button class="pad" data-key="' + d + '">' + d + '</button>').join('') +
        '<button class="pad" data-key="C">C</button>';
    } else if (lock.type === 'lever tumbler') {
      controls = [0, 1, 2].map((i) => '<button class="pad" data-lever="' + i + '">' + (v[i] === '1' ? '▼' : '▲') + '<br>' + (v[i] || '0') + '</button>').join('');
    } else if (lock.type === 'symbol rotor' || lock.type === 'cipher wheel') {
      controls = '<button data-cycle="-1">◀ prev word</button><button data-cycle="1">next word ▶</button>';
    } else {
      const step = lock.type === 'light-beam alignment' ? 5 : 1;
      controls = '<button class="pad" data-delta="' + (-step) + '">−</button><button class="pad" data-delta="' + step + '">+</button>' +
        '<span>' + lock.type + (lock.type === 'light-beam alignment' ? ' (degrees)' : lock.type === 'weight balance' ? ' (grams)' : lock.type === 'mirror slide' ? ' (notch)' : '') + '</span>';
    }
    return '<div id="widget"><span id="codeDisplay">' + esc(v || '····') + '</span>' + controls +
      '<button id="tryBtn" data-act="try">Try code ⏎</button></div>';
  }

  function renderLockPanel(state, ui) {
    const step = L.ENGINE.currentStep(state);
    const host = document.getElementById('lockPanel');
    if (state.finished) {
      const ending = D().ENDINGS.find((e) => e.id === state.ending);
      host.innerHTML = '<h2>🏮 ' + ending.name + '</h2><div id="clue">' + esc(ending.cond) +
        ' Final score ' + state.score + ' · alarm ' + state.alarm + ' · hints ' + state.hintsUsed + '.</div>';
      return;
    }
    if (state.patrolLock) {
      const lock = D().LOCKS.find((l) => l.id === state.patrolLock);
      host.innerHTML = '<h2>🚨 Patrol re-locked: ' + esc(lock.name) + '</h2><div id="clue">Re-enter its code (' + esc(lock.type) + ') to proceed. Clue: ' + esc(lock.clue) + '</div>' + lockWidgetHtml(lock, ui);
      return;
    }
    if (!step) { host.innerHTML = '<h2>Done</h2>'; return; }
    const lock = step.lockId ? D().LOCKS.find((l) => l.id === step.lockId) : null;
    host.innerHTML = '<h2>Step ' + (Object.keys(state.solved).length + 1) + '/36: ' + esc(step.title) + '</h2>' +
      '<div id="clue">' + (lock
        ? '🔒 ' + esc(lock.name) + ' · ' + esc(lock.type) + ' · clue: ' + esc(lock.clue) + ' · wrong codes are logged and raise the alarm'
        : step.combineId ? 'Combine in the strip below, or press Do it.' : 'Inspect the room, then do it.') + '</div>' +
      (lock ? lockWidgetHtml(lock, ui) : '<button id="tryBtn" data-act="try">Do it ⏎</button>');
  }

  function renderSteps(state) {
    const now = L.ENGINE.currentStep(state);
    document.getElementById('steps').innerHTML = D().STEPS.map((s, i) =>
      '<div class="' + (state.solved[s.id] ? 'done' : now && now.id === s.id ? 'now' : '') + '">' +
      (state.solved[s.id] ? '✓' : now && now.id === s.id ? '▶' : '·') + ' ' + (i + 1) + '. ' + esc(s.title) + '</div>').join('');
  }

  function renderLedger(state) {
    const lines = state.ledger.slice(-4);
    document.getElementById('ledger').innerHTML = '<b>Wrong-code ledger</b> (' + state.wrongTotal +
      ' wrong · alarm ' + state.alarm + '/9 · 3=lights dim, 6=−2:00, 9=patrol re-locks)<br>' +
      (lines.length ? lines.map(esc).join('<br>') : 'No wrong codes yet. Every rejection will be written here.');
  }

  function renderInventory(state) {
    document.getElementById('inventory').innerHTML = '<b>Inventory ' + state.inventory.length + '/28:</b> ' +
      (state.inventory.length ? state.inventory.map((id) => {
        const it = D().ITEMS.find((i) => i.id === id);
        return '<span class="item' + (it.combo ? ' combo' : '') + '">' + it.icon + ' ' + esc(it.name) + '</span>';
      }).join('') : '<span>nothing yet — solve steps to collect</span>');
    document.getElementById('combines').innerHTML = '<b>Combine strip (10 recipes, ingredients kept):</b> ' +
      D().COMBINES.map((c) => {
        const ready = state.inventory.includes(c.a) && state.inventory.includes(c.b);
        const done = state.combinesDone[c.id];
        return '<button data-combine="' + c.id + '" ' + (ready ? '' : 'disabled') + '>' +
          (done ? '✓ ' : '') + esc(itemName(c.a)) + ' + ' + esc(itemName(c.b)) + ' → ' + esc(itemName(c.c)) + '</button>';
      }).join('');
  }

  function mapOverlayHtml(state) {
    const nodes = D().STEPS.map((s, i) => {
      const x = 50 + (i % 9) * 128, y = 70 + Math.floor(i / 9) * 105;
      const fill = state.solved[s.id] ? '#2e7d32' : '#5a3a10';
      return { s, i, x, y, fill };
    });
    const edges = nodes.slice(1).map((n, i) =>
      '<line x1="' + nodes[i].x + '" y1="' + nodes[i].y + '" x2="' + n.x + '" y2="' + n.y + '" stroke="#f7c948" stroke-width="2.5"/>').join('');
    const circles = nodes.map((n) =>
      '<g><circle cx="' + n.x + '" cy="' + n.y + '" r="27" fill="' + n.fill + '" stroke="#ffd54f" stroke-width="2.5"/>' +
      '<text x="' + n.x + '" y="' + (n.y + 6) + '" font-size="19" font-weight="bold" text-anchor="middle" fill="#fff">' + (n.i + 1) + '</text>' +
      '<text x="' + n.x + '" y="' + (n.y + 46) + '" font-size="11.5" text-anchor="middle" fill="#ffe082">' + esc(n.s.title.slice(0, 20)) + '</text></g>').join('');
    return '<div id="overlay"><h2>🗺 Puzzle link map — 36 steps, ' + Object.keys(state.solved).length +
      ' solved (green), dependency chain left→right, top→bottom</h2>' +
      '<svg viewBox="0 0 1160 470" style="width:100%">' + edges + circles + '</svg>' +
      '<p>Each step unlocks the next; locks, items and combines gate the chain. <button data-act="close">Close ✕</button></p></div>';
  }

  function featsOverlayHtml(state) {
    const step = L.ENGINE.currentStep(state);
    const hintHtml = step ? step.hints.map((h, i) =>
      '<div class="hintTier"><b>Hint tier ' + (i + 1) + '/3</b> (−' + L.ENGINE.HINT_COST[i] + ' score): ' + esc(h) + '</div>').join('') : '';
    return '<div id="overlay"><h2>💡 Tiered hints for: ' + (step ? esc(step.title) : '—') + '</h2>' + hintHtml +
      '<h2>🏆 Feats ' + Object.keys(state.feats).length + '/32</h2><div class="featGrid">' +
      D().FEATS.map((f) => '<div class="feat' + (state.feats[f.id] ? ' got' : '') + '">' +
        (state.feats[f.id] ? '✓ ' : '· ') + esc(f.name) + '</div>').join('') + '</div>' +
      '<h2>🏮 4 endings</h2>' + D().ENDINGS.map((e) =>
        '<div class="endingCard"><b>' + esc(e.name) + '</b> — ' + esc(e.cond) + '</div>').join('') +
      '<p><button data-act="close">Close ✕</button></p></div>';
  }

  function renderAll(state, ui) {
    renderHud(state, ui);
    renderScene(state);
    renderLockPanel(state, ui);
    document.getElementById('message').textContent = state.message;
    renderSteps(state);
    renderLedger(state);
    renderInventory(state);
    document.getElementById('overlayHost').innerHTML =
      ui.overlay === 'map' ? mapOverlayHtml(state) : ui.overlay === 'feats' ? featsOverlayHtml(state) : '';
  }

  L.RENDER = { renderAll, roomSceneSvg, mapOverlayHtml, featsOverlayHtml, fmtTime };
})();
