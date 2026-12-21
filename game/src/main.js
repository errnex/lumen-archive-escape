// The Lumen Archive II - boot, input (mouse + keyboard), WebAudio beeps,
// localStorage save/resume, timer, and deterministic screenshot presets (?shot=).
(function () {
  const L = window.Lumen;
  const D = L.DATA, E = L.ENGINE;
  const WORDS = ['OWL', 'LUX', 'SUN', 'ARG', 'LEO', 'EOS', 'MOON', 'STAR', 'DAWN', 'KEY'];
  let state = E.createState('story');
  const ui = { entry: '', overlay: null, wordIndex: 6 };
  let audio = null;

  function beep(freq, ms) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = freq; o.type = 'sine';
      g.gain.setValueAtTime(0.12, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000);
      o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + ms / 1000);
    } catch (e) { /* sound is optional */ }
  }

  function save() { try { localStorage.setItem('lumen-archive-ii', JSON.stringify(state)); } catch (e) {} }
  function load() {
    try {
      const raw = localStorage.getItem('lumen-archive-ii');
      if (raw) { state = Object.assign(E.createState('story'), JSON.parse(raw)); return true; }
    } catch (e) {}
    return false;
  }
  function draw() { L.RENDER.renderAll(state, ui); }
  function resetEntryForStep() {
    const step = E.currentStep(state);
    const lock = state.patrolLock ? D.LOCKS.find((l) => l.id === state.patrolLock)
      : step && step.lockId ? D.LOCKS.find((l) => l.id === step.lockId) : null;
    ui.entry = !lock ? '' : lock.type === 'lever tumbler' ? '000'
      : (lock.type === 'symbol rotor' || lock.type === 'cipher wheel') ? WORDS[ui.wordIndex] : '0';
    if (lock && lock.type === 'keypad') ui.entry = '';
  }
  function act(fn) { fn(); resetEntryForStep(); save(); draw(); }

  function tryCurrent() {
    const before = Object.keys(state.solved).length;
    const r = E.attemptStep(state, ui.entry);
    beep(r.ok ? 880 : 180, r.ok ? 160 : 260);
    if (r.ok && Object.keys(state.solved).length > before) setTimeout(() => beep(1320, 160), 140);
    resetEntryForStep(); save(); draw();
  }

  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('button');
    if (!t) return;
    if (t.dataset.mode) act(() => { state = E.createState(t.dataset.mode); ui.overlay = null; });
    else if (t.dataset.hot) act(() => { E.inspectHotspot(state, t.dataset.hot); beep(660, 70); });
    else if (t.dataset.combine) act(() => { E.tryCombine(state, t.dataset.combine); beep(990, 120); });
    else if (t.dataset.key !== undefined) { ui.entry = t.dataset.key === 'C' ? '' : (ui.entry + t.dataset.key).slice(0, 6); beep(520, 50); draw(); }
    else if (t.dataset.lever !== undefined) {
      const a = ui.entry.split(''); a[+t.dataset.lever] = a[+t.dataset.lever] === '1' ? '0' : '1';
      ui.entry = a.join(''); beep(440, 60); draw();
    } else if (t.dataset.cycle) { ui.wordIndex = (ui.wordIndex + (+t.dataset.cycle) + WORDS.length) % WORDS.length; ui.entry = WORDS[ui.wordIndex]; beep(580, 60); draw(); }
    else if (t.dataset.delta) { ui.entry = String(Math.max(0, (parseInt(ui.entry, 10) || 0) + (+t.dataset.delta))); beep(500, 50); draw(); }
    else if (t.dataset.act === 'try') tryCurrent();
    else if (t.dataset.act === 'hint') act(() => { E.useHint(state); ui.overlay = 'feats'; });
    else if (t.dataset.act === 'map') { ui.overlay = ui.overlay === 'map' ? null : 'map'; draw(); }
    else if (t.dataset.act === 'feats') { ui.overlay = ui.overlay === 'feats' ? null : 'feats'; draw(); }
    else if (t.dataset.act === 'close') { ui.overlay = null; draw(); }
    else if (t.dataset.act === 'save') { save(); state.message = 'Saved. Reload the page and your progress resumes.'; draw(); }
    else if (t.dataset.act === 'restart') act(() => { state = E.createState(state.mode); ui.overlay = null; });
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') tryCurrent();
    else if (/^[0-9]$/.test(ev.key)) { ui.entry = (ui.entry === '0' ? ev.key : ui.entry + ev.key).slice(0, 6); draw(); }
    else if (ev.key === 'Backspace') { ui.entry = ui.entry.slice(0, -1); draw(); }
    else if (ev.key.toLowerCase() === 'h') act(() => { E.useHint(state); ui.overlay = 'feats'; });
    else if (ev.key.toLowerCase() === 'm') { ui.overlay = ui.overlay === 'map' ? null : 'map'; draw(); }
    else if (ev.key === 'Escape') { ui.overlay = null; draw(); }
  });

  setInterval(() => { if (!ui.shot) { E.tick(state, 1); draw(); } }, 1000);

  // Deterministic screenshot presets: real engine play, no faked state.
  function solveSteps(n) {
    for (let i = 0; i < n; i++) {
      E.tryAllCombines(state);
      const step = E.currentStep(state);
      if (!step) break;
      const lock = step.lockId ? D.LOCKS.find((l) => l.id === step.lockId) : null;
      E.attemptStep(state, lock ? lock.code : '');
    }
  }
  function wrongCode(code) {
    const step = E.currentStep(state);
    if (step && step.lockId) E.attemptStep(state, code);
  }
  const shot = new URLSearchParams(location.search).get('shot');
  if (shot) {
    ui.shot = shot;
    state = E.createState(shot === 'cover' ? 'passplay' : 'story');
    if (shot === 'cover') {          // mid-game room 3: HUD, inventory, open locks, ledger
      solveSteps(14); wrongCode('999'); E.useHint(state); state.seconds = 754;
      state.message = 'Room 3/6 · 14/36 puzzles · combine strip ready · every wrong code is logged below.';
    } else if (shot === 'map') { solveSteps(17); ui.overlay = 'map'; }
    else if (shot === 'ledger') {     // lock mid-failure: ledger + alarm + dimmed lights
      solveSteps(8); wrongCode('4719'); wrongCode('4719'); wrongCode('0001'); wrongCode('1234');
    } else if (shot === 'hints') { solveSteps(20); E.useHint(state); ui.overlay = 'feats'; }
    resetEntryForStep();
  } else if (!load()) {
    state = E.createState('story');
    resetEntryForStep();
  } else resetEntryForStep();
  draw();
})();
