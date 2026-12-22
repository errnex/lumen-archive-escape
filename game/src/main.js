// The Lumen Archive — browser shell: canvas, input, HUD, lock overlays, sound,
// save. All rules live in engine.js; all content in data.js; all art in art.js.
//
// The screen stays quiet on purpose: seven HUD elements (timer, room + progress
// dots, one objective line, hint, pause, sound, save dot), an 8-slot inventory
// bar, and an examine log of at most three short lines. Everything else is room.

import { ROOMS, STEPS, itemById, roomById } from './data.js';
import {
  newGame, currentStep, progress, noticeStamp, actOnTarget, combine,
  submitLock, chooseEnding, nextHint, tick, serialize, restore,
} from './engine.js';
import { W, H, HOTSPOTS, drawScene } from './art.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
const shot = params.get('shot'); // cover | clock | beam | ending (screenshot presets)

let s = newGame();
let screen = 'title';            // title | play | ending
let paused = false;
let overlay = null;              // keypad | book-order | dial-safe | mirror-beam | weight-balance | choice
let selected = null;             // selected inventory item id
let hover = null;                // hovered hotspot
let log = [];                    // max 3 short lines
let flickerUntil = 0;
let savedAt = 0;
let soundOn = true;
let keypadEntry = '';
let bookSeq = [];
let dial = [0, 0];
let beamAngle = 30;
let weightsOn = [];
let tabIndex = -1;

// ---- screenshot presets: real states, frozen mid-story ----------------------
function applyShot(name) {
  s = newGame(); s.started = true; screen = 'play';
  if (name === 'cover') {
    // Room I, four puzzles solved, keypad next, three items carried.
    s.step = 4; s.room = 'reading';
    s.inventory = ['brass-key', 'lit-candle', 'magnifier'];
    s.secondsLeft = 17 * 60 + 42;
    hover = HOTSPOTS.reading.find((h) => h.target === 'keypad');
    log = ['Candle lit. Your shadow now has company.'];
  } else if (name === 'clock') {
    s.step = 12; s.room = 'clock';
    s.inventory = ['lit-candle', 'magnifier', 'mended-page', 'oiled-crank'];
    s.secondsLeft = 12 * 60 + 5;
    hover = HOTSPOTS.clock.find((h) => h.target === 'safe');
    log = ['The hands shudder to 11:47 — a safe clicks awake.'];
  } else if (name === 'beam') {
    s.step = 15; s.room = 'mirror';
    s.inventory = ['lit-candle', 'polished-mirror', 'prism'];
    s.secondsLeft = 8 * 60 + 31;
    hover = HOTSPOTS.mirror.find((h) => h.target === 'mirror-stand');
    log = ['Polished. It holds the lamplight like a held breath.'];
  } else if (name === 'ending') {
    s.step = 20; s.room = 'vault';
    s.inventory = ['lit-candle', 'star-lens', 'twin-keys'];
    s.secondsLeft = 4 * 60 + 18;
    overlay = 'choice';
    log = ['Two locks, one turning. Dawn is on the other side.'];
  }
}
if (shot) applyShot(shot);

// ---- tiny sound: clicks, a chime, a lamp-buzz. No audio files. --------------
let audio = null;
function tone(freq, dur = 0.12, type = 'sine', gain = 0.05, when = 0) {
  if (!soundOn) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audio.currentTime + when;
    const osc = audio.createOscillator(), g = audio.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(audio.destination);
    osc.start(t0); osc.stop(t0 + dur);
  } catch { /* silence is also a sound */ }
}
const sndClick = () => tone(620, 0.06, 'triangle', 0.03);
const sndSolve = () => { tone(523, 0.18); tone(784, 0.24, 'sine', 0.05, 0.1); };
const sndWrong = () => tone(96, 0.35, 'sawtooth', 0.035);

// ---- save / log --------------------------------------------------------------
function save() {
  if (shot) return;
  try { localStorage.setItem('lumen-archive-save', serialize(s)); savedAt = performance.now(); }
  catch { /* private mode: play on without saving */ }
}
function say(line) {
  if (!line) return;
  log = [...log, line].slice(-3);
  statusEl.textContent = line;
}
function after(result) {
  if (!result) return;
  say(result.line);
  if (result.wrong) { flickerUntil = performance.now() + 1100; sndWrong(); }
  else if (result.ok) { sndSolve(); selected = null; overlay = null; }
  if (result.ending) screen = 'ending';
  save();
}

// ---- drawing helpers ---------------------------------------------------------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function box(x, y, w, h, fillStyle, r = 8) {
  ctx.fillStyle = fillStyle; rr(x, y, w, h, r); ctx.fill();
}
function txt(str, x, y, size, colour = '#f3e5c8', align = 'center', weight = '600', style = '') {
  ctx.fillStyle = colour;
  ctx.font = `${style} ${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function wrap(str, x, y, maxW, size, colour, lh = size * 1.35, align = 'center') {
  ctx.font = `600 ${size}px Georgia, serif`;
  const words = str.split(' '); const lines = []; let line = '';
  for (const w of words) {
    if (ctx.measureText(`${line} ${w}`).width > maxW && line) { lines.push(line); line = w; }
    else line = line ? `${line} ${w}` : w;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => txt(l, x, y + i * lh, size, colour, align));
  return lines.length * lh;
}
const mmss = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

// ---- HUD: exactly seven elements ---------------------------------------------
const hudButtons = [
  { id: 'hint', label: 'Hint', x: 1018, y: 10, w: 74, h: 38 },
  { id: 'pause', label: '❚❚', x: 1100, y: 10, w: 46, h: 38 },
  { id: 'sound', label: '♪', x: 1154, y: 10, w: 46, h: 38 },
];
function drawHud(t) {
  const bar = ctx.createLinearGradient(0, 0, 0, 58);
  bar.addColorStop(0, '#2c1a0c'); bar.addColorStop(1, '#1d1108');
  box(0, 0, W, 58, bar, 0);
  ctx.fillStyle = 'rgba(217,164,65,0.55)'; ctx.fillRect(0, 57, W, 1.5);
  const room = roomById(s.room);
  txt(`${room.numeral} · ${room.name}`, 22, 22, 20, '#f3e5c8', 'left', '700');
  // progress dots: one per puzzle, filled as solved
  for (let i = 0; i < STEPS.length; i++) {
    ctx.fillStyle = i < progress(s) ? '#ffb84d' : 'rgba(243,229,200,0.28)';
    ctx.beginPath(); ctx.arc(26 + i * 13, 45, 3.6, 0, 7); ctx.fill();
  }
  txt(`${progress(s)}/${STEPS.length}`, 26 + STEPS.length * 13 + 6, 45, 14, '#cbb98a', 'left');
  // objective, one line, centre
  const step = currentStep(s);
  const objective = screen === 'ending' ? 'Out, before the storm finished its sentence.'
    : step ? step.objective : '';
  ctx.font = 'italic 600 19px Georgia, serif';
  const shown = ctx.measureText(objective).width > 560
    ? `${objective.slice(0, 58)}…` : objective;
  txt(shown, 640, 29, 19, '#ffe2ae', 'center', '600', 'italic');
  // timer + save dot + buttons
  txt(mmss(Math.max(0, s.secondsLeft)), 958, 29, 24,
    s.secondsLeft < 120 ? '#ff9a7a' : '#f3e5c8', 'center', '700');
  const fresh = performance.now() - savedAt < 2600;
  ctx.fillStyle = fresh ? '#8fd18a' : 'rgba(243,229,200,0.35)';
  ctx.beginPath(); ctx.arc(1004, 29, 5, 0, 7); ctx.fill();
  for (const b of hudButtons) {
    box(b.x, b.y, b.w, b.h, 'rgba(217,164,65,0.16)', 8);
    ctx.strokeStyle = 'rgba(217,164,65,0.6)'; ctx.lineWidth = 1.5;
    rr(b.x, b.y, b.w, b.h, 8); ctx.stroke();
    const label = b.id === 'sound' && !soundOn ? '✕' : b.id === 'pause' && paused ? '▶' : b.label;
    txt(label, b.x + b.w / 2, b.y + b.h / 2 + 1, 17, '#f3e5c8', 'center', '700');
  }
  void t;
}

// ---- inventory bar: 8 slots, drawn icons, labels; log at the right -----------
const SLOT = { x: 22, y: 626, w: 84, h: 80, gap: 10 };
function drawItemIcon(glyph, hue, x, y, s2 = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s2, s2);
  ctx.strokeStyle = hue; ctx.fillStyle = hue; ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (glyph === 'key' || glyph === 'keys') {
    const one = (dx, col) => {
      ctx.strokeStyle = col; ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(dx - 10, -8, 8, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dx - 4, -2); ctx.lineTo(dx + 14, 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dx + 8, 8); ctx.lineTo(dx + 14, 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dx + 13, 13); ctx.lineTo(dx + 19, 9); ctx.stroke();
    };
    if (glyph === 'keys') { one(-6, '#d9a441'); one(8, '#cfd6da'); } else one(0, hue);
  } else if (glyph === 'candle' || glyph === 'flame') {
    box(-7, -4, 14, 22, '#e8dcc0', 3);
    if (glyph === 'flame') {
      ctx.fillStyle = '#ffb84d';
      ctx.beginPath(); ctx.ellipse(0, -13, 6, 10, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff0c0';
      ctx.beginPath(); ctx.ellipse(0, -9, 3, 5, 0, 0, 7); ctx.fill();
    }
  } else if (glyph === 'match') {
    ctx.beginPath(); ctx.moveTo(-12, 14); ctx.lineTo(8, -8); ctx.stroke();
    ctx.fillStyle = '#e05a4e'; ctx.beginPath(); ctx.arc(11, -11, 6, 0, 7); ctx.fill();
  } else if (glyph === 'lens') {
    ctx.beginPath(); ctx.arc(-4, -5, 13, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, 5); ctx.lineTo(16, 16); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-11, 2); ctx.lineTo(-1, -12); ctx.stroke();
  } else if (glyph === 'page') {
    box(-13, -17, 26, 34, hue, 2);
    ctx.strokeStyle = 'rgba(90,70,40,0.7)'; ctx.lineWidth = 1.8;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(-8, -9 + i * 7); ctx.lineTo(8 - (i % 2) * 5, -9 + i * 7); ctx.stroke();
    }
  } else if (glyph === 'pot' || glyph === 'can') {
    box(-13, -8, 26, 24, hue, 5);
    box(-8, -15, 16, 8, '#8a6420', 3);
    if (glyph === 'can') { ctx.beginPath(); ctx.moveTo(10, -10); ctx.lineTo(20, -18); ctx.stroke(); }
  } else if (glyph === 'crank') {
    ctx.beginPath(); ctx.moveTo(-16, 12); ctx.lineTo(-2, 12); ctx.lineTo(-2, -8); ctx.lineTo(12, -8); ctx.stroke();
    ctx.beginPath(); ctx.arc(15, -8, 5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(-16, 12, 5, 0, 7); ctx.fill();
  } else if (glyph === 'shard' || glyph === 'mirror') {
    ctx.beginPath();
    ctx.moveTo(0, -18); ctx.lineTo(14, 4); ctx.lineTo(4, 17); ctx.lineTo(-13, 8); ctx.lineTo(-9, -10);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(6, -12); ctx.stroke();
  } else if (glyph === 'cloth') {
    box(-16, -12, 32, 24, hue, 4);
    ctx.strokeStyle = 'rgba(140,110,70,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-16, -2); ctx.lineTo(16, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-16, 6); ctx.lineTo(16, 6); ctx.stroke();
  } else if (glyph === 'prism') {
    ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(16, 14); ctx.lineTo(-16, 14); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(0, 14); ctx.stroke();
  }
  ctx.restore();
}
function drawInventory() {
  const bar = ctx.createLinearGradient(0, 612, 0, H);
  bar.addColorStop(0, '#241608'); bar.addColorStop(1, '#170d05');
  box(0, 612, W, 108, bar, 0);
  ctx.fillStyle = 'rgba(217,164,65,0.55)'; ctx.fillRect(0, 612, W, 1.5);
  const shown = s.inventory.slice(0, 8);
  for (let i = 0; i < 8; i++) {
    const x = SLOT.x + i * (SLOT.w + SLOT.gap);
    const id = shown[i];
    box(x, SLOT.y, SLOT.w, SLOT.h, id ? 'rgba(255,225,170,0.10)' : 'rgba(255,225,170,0.04)', 10);
    ctx.strokeStyle = id && id === selected ? '#ffb84d' : 'rgba(217,164,65,0.35)';
    ctx.lineWidth = id && id === selected ? 3 : 1.5;
    rr(x, SLOT.y, SLOT.w, SLOT.h, 10); ctx.stroke();
    if (id) {
      const item = itemById(id);
      drawItemIcon(item.glyph, item.hue, x + SLOT.w / 2, SLOT.y + 30);
      const name = item.name.length > 15 ? item.name.replace('Magnifying glass', 'Magnifier').replace('Polished mirror', 'Mirror') : item.name;
      txt(name, x + SLOT.w / 2, SLOT.y + 64, 13.5, '#f3e5c8', 'center', '600');
    }
  }
  // examine log: at most three short lines
  log.forEach((line, i) => {
    ctx.font = 'italic 600 16.5px Georgia, serif';
    const shownLine = ctx.measureText(line).width > 452 ? `${line.slice(0, 54)}…` : line;
    txt(shownLine, 796, 640 + i * 27, 16.5,
      i === log.length - 1 ? '#ffe2ae' : 'rgba(243,229,200,0.55)', 'left', '600', 'italic');
  });
  if (hover && screen === 'play' && !overlay) {
    txt(hover.label, 796, 640 + log.length * 27, 15, 'rgba(255,205,110,0.9)', 'left', '700');
  }
}

// ---- lock overlays: one warm panel, big type, nothing else -------------------
const panel = { x: 390, y: 150, w: 500, h: 400 };
let overlayButtons = [];
function drawPanel(title, sub) {
  ctx.fillStyle = 'rgba(6,14,18,0.62)'; ctx.fillRect(0, 58, W, 554);
  const g = ctx.createLinearGradient(panel.x, panel.y, panel.x, panel.y + panel.h);
  g.addColorStop(0, '#3a2812'); g.addColorStop(1, '#241608');
  box(panel.x, panel.y, panel.w, panel.h, g, 16);
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 2.5;
  rr(panel.x, panel.y, panel.w, panel.h, 16); ctx.stroke();
  txt(title, 640, panel.y + 48, 30, '#ffe2ae', 'center', '700');
  if (sub) wrap(sub, 640, panel.y + 88, 430, 17, 'rgba(243,229,200,0.85)');
  overlayButtons = [{ id: 'close', x: panel.x + panel.w - 52, y: panel.y + 14, w: 38, h: 38 }];
  txt('✕', panel.x + panel.w - 33, panel.y + 34, 18, '#f3e5c8');
}
function button(id, x, y, w, h, label, fillStyle = 'rgba(217,164,65,0.18)', size = 20, colour = '#f3e5c8') {
  box(x, y, w, h, fillStyle, 10);
  ctx.strokeStyle = 'rgba(217,164,65,0.65)'; ctx.lineWidth = 1.8;
  rr(x, y, w, h, 10); ctx.stroke();
  txt(label, x + w / 2, y + h / 2 + 1, size, colour, 'center', '700');
  overlayButtons.push({ id, x, y, w, h });
}
function drawOverlay() {
  if (!overlay) return;
  if (overlay === 'keypad') {
    drawPanel('The brass keypad', 'Four numbers. The room has already told you.');
    box(520, 252, 240, 56, '#10262e', 8);
    txt(keypadEntry.padEnd(4, '·').split('').join('  '), 640, 281, 32, '#ffd98a', 'center', '700');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⏎'].forEach((k, i) => {
      button(`key-${k}`, 528 + (i % 3) * 78, 326 + Math.floor(i / 3) * 56, 66, 46, k, undefined, 22);
    });
  } else if (overlay === 'book-order') {
    drawPanel('Four bright spines', 'Pull them in the catalogue order. Warm to cool.');
    txt(bookSeq.length ? bookSeq.join('  →  ') : '—', 640, 268, 22, '#ffd98a', 'center', '700');
    [['RED', '#c03a36'], ['GOLD', '#d9a441'], ['TEAL', '#1f8a8a'], ['VIOLET', '#7a55a8']]
      .forEach(([name, col], i) => {
        button(`book-${name}`, 452 + i * 98, 308, 86, 168, '', col);
        ctx.save();
        ctx.translate(452 + i * 98 + 43, 392); ctx.rotate(-Math.PI / 2);
        txt(name, 0, 0, 21, '#fff6dd', 'center', '700');
        ctx.restore();
      });
    button('book-reset', 570, 496, 140, 40, 'Start over', undefined, 16);
  } else if (overlay === 'dial-safe') {
    drawPanel('The dial safe', 'The stopped minute, twice told: hour, then minute.');
    [['HOUR', 0], ['MINUTE', 1]].forEach(([label, i]) => {
      const x = 530 + i * 220;
      txt(label, x, 272, 16, '#e8d9b8', 'center', '700');
      button(`dial-${i}-up`, x - 34, 292, 68, 44, '▲');
      box(x - 52, 346, 104, 72, '#10262e', 10);
      txt(String(dial[i]), x, 383, 40, '#ffd98a', 'center', '700');
      button(`dial-${i}-down`, x - 34, 428, 68, 44, '▼');
    });
    button('dial-open', 550, 490, 180, 46, 'Try the safe');
  } else if (overlay === 'mirror-beam') {
    drawPanel('Aim the lamplight', 'Tilt the polished mirror until the beam finds the brass eye.');
    txt(`${beamAngle}°`, 640, 300, 54, '#ffd98a', 'center', '700');
    [15, 30, 45, 60, 75].forEach((a, i) => {
      button(`angle-${a}`, 452 + i * 80, 356, 68, 52, `${a}°`,
        a === beamAngle ? 'rgba(255,184,77,0.4)' : undefined, 19);
    });
    button('beam-try', 545, 446, 190, 50, 'Let it shine');
  } else if (overlay === 'weight-balance') {
    drawPanel('Weigh what you owe', 'The ledger weighs 7. Put weights on the other pan.');
    const total = weightsOn.reduce((n, w) => n + w, 0);
    txt(`ledger 7   ·   pan ${total}`, 640, 282, 26, '#ffd98a', 'center', '700');
    [1, 2, 4].forEach((w, i) => {
      const on = weightsOn.includes(w);
      button(`weight-${w}`, 482 + i * 112, 330, 96, 110, String(w),
        on ? 'rgba(255,184,77,0.45)' : undefined, 40);
      txt(on ? 'on the pan' : 'on the table', 482 + i * 112 + 48, 462, 14, 'rgba(243,229,200,0.8)');
    });
    button('balance-try', 545, 486, 190, 46, 'Let it settle');
  } else if (overlay === 'choice') {
    drawPanel('The great ledger', 'Dawn through the open door. Choose what leaves with you.');
    button('choice-take', 438, 292, 404, 92, '', 'rgba(255,184,77,0.22)');
    txt('Take the ledger into the dawn', 640, 326, 23, '#ffe2ae', 'center', '700');
    txt('Every name in it, read aloud somewhere it matters.', 640, 356, 15.5, 'rgba(243,229,200,0.85)');
    button('choice-leave', 438, 404, 404, 92, '', 'rgba(120,180,190,0.16)');
    txt('Leave the archive its secret', 640, 438, 23, '#d7ecee', 'center', '700');
    txt('Shelve it where the dust was undisturbed.', 640, 468, 15.5, 'rgba(243,229,200,0.85)');
  }
}

// ---- title / pause / ending screens ------------------------------------------
function drawTitle(t) {
  s.room = 'reading';
  drawScene(ctx, { ...s, inventory: ['lit-candle'] }, t, { lamp: 1, shot: true });
  ctx.fillStyle = 'rgba(6,14,18,0.45)'; ctx.fillRect(0, 58, W, 554);
  txt('THE LUMEN ARCHIVE', 640, 196, 62, '#ffe9bc', 'center', '700');
  txt('a reading-room mystery', 640, 246, 26, '#ffd98a', 'center', '600', 'italic');
  wrap('Locked in after closing, in a storm, with one lamp burning. '
     + 'Five rooms, twenty-one puzzles, and a ledger that knows your name. '
     + 'You have twenty minutes of light.',
    640, 300, 620, 19, '#f3e5c8', 27);
  overlayButtons = [];
  button('begin', 540, 412, 200, 56, 'Begin', 'rgba(255,184,77,0.35)', 24);
  let hasSave = false;
  try { hasSave = !!localStorage.getItem('lumen-archive-save'); } catch { /* no save */ }
  if (hasSave) button('continue', 540, 482, 200, 48, 'Continue', undefined, 19);
  txt('Click to look · select an item, then where it belongs · H for a hint',
    640, 566, 16, 'rgba(243,229,200,0.85)');
}
function drawEnding() {
  ctx.fillStyle = 'rgba(6,14,18,0.66)'; ctx.fillRect(0, 58, W, 554);
  const ending = s.ending === 'dawn-archivist'
    ? { name: 'Ending I · The Dawn Archivist',
        text: 'You carry the ledger out into the washed, early light. Every name in it '
            + 'will be read aloud somewhere it matters. Behind you, the lamps go out '
            + 'one by one, like a room finally allowed to sleep.' }
    : { name: 'Ending II · The Kept Secret',
        text: 'You close the ledger, shelve it where the dust was undisturbed, and walk '
            + 'out empty-handed into the dawn. Some rooms keep their readers; this one '
            + 'lets you go, and that is its own kind of trust.' };
  txt(ending.name, 640, 210, 40, '#ffe9bc', 'center', '700');
  wrap(ending.text, 640, 272, 680, 20, '#f3e5c8', 30);
  txt(`Out with ${mmss(Math.max(0, s.secondsLeft))} of light to spare · `
    + `the archive noticed you ${s.notices} time${s.notices === 1 ? '' : 's'}`,
    640, 420, 18, '#ffd98a');
  overlayButtons = [];
  button('again', 545, 462, 190, 52, 'Read it again', 'rgba(255,184,77,0.3)', 19);
}

// ---- frame -------------------------------------------------------------------
function draw(t) {
  const flickering = performance.now() < flickerUntil;
  const lamp = flickering ? 0.35 + 0.4 * Math.abs(Math.sin(t / 45)) : 0.96 + 0.04 * Math.sin(t / 700);
  if (screen === 'title') { drawTitle(t); drawHud(t); drawInventory(); return; }
  drawScene(ctx, s, t, {
    lamp, hover: overlay ? null : hover, shot: !!shot,
    keypadEntry, dialHour: shot === 'clock' ? 11 : dial[0],
    dialMinute: shot === 'clock' ? 47 : dial[1],
    weights: shot === 'ending' ? [1, 2, 4] : weightsOn,
  });
  // the stamp, when the archive has noticed you
  if (s.notices > 0 && !overlay) {
    ctx.save();
    ctx.translate(1052, 128); ctx.rotate(-0.09);
    ctx.strokeStyle = 'rgba(255,150,110,0.75)'; ctx.lineWidth = 2;
    rr(-118, -20, 236, 40, 6); ctx.stroke();
    txt(noticeStamp(s), 0, 1, 16.5, 'rgba(255,170,130,0.95)', 'center', '700', 'italic');
    ctx.restore();
  }
  drawHud(t);
  drawInventory();
  if (overlay) drawOverlay();
  if (screen === 'ending') drawEnding();
  if (paused && screen === 'play') {
    ctx.fillStyle = 'rgba(6,14,18,0.6)'; ctx.fillRect(0, 58, W, 554);
    txt('Paused — the lamp waits with you.', 640, 320, 30, '#ffe9bc', 'center', '700');
    txt('Press ❚❚ or Esc to go on reading.', 640, 362, 18, '#f3e5c8');
  }
  requestAnimationFrame(draw);
}

// ---- input -------------------------------------------------------------------
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
const inside = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

function openLockFor(step) {
  overlay = step.kind === 'choice' ? 'choice' : step.lock;
  keypadEntry = ''; bookSeq = []; dial = [0, 0]; beamAngle = 30; weightsOn = [];
  say(step.objective);
}
function hotspotClick(h) {
  const step = currentStep(s);
  sndClick();
  if (step && step.room === s.room && step.target === h.target
      && (step.kind === 'lock' || step.kind === 'choice')) {
    if (step.kind === 'lock' && step.item && !s.inventory.includes(step.item)) {
      say(`The stand is empty. It wants the ${itemById(step.item).name.toLowerCase()}.`);
      return;
    }
    openLockFor(step);
    return;
  }
  after(actOnTarget(s, h.target, selected));
}
function overlayClick(id) {
  sndClick();
  if (id === 'close') { overlay = null; return; }
  if (id.startsWith('key-')) {
    const k = id.slice(4);
    if (k === 'C') keypadEntry = '';
    else if (k === '⏎') { after(submitLock(s, 'keypad', keypadEntry)); keypadEntry = ''; }
    else if (keypadEntry.length < 4) keypadEntry += k;
  } else if (id.startsWith('book-')) {
    if (id === 'book-reset') bookSeq = [];
    else {
      bookSeq.push(id.slice(5));
      if (bookSeq.length === 4) { after(submitLock(s, 'book-order', [...bookSeq])); bookSeq = []; }
    }
  } else if (id.startsWith('dial-')) {
    if (id === 'dial-open') after(submitLock(s, 'dial-safe', [...dial]));
    else {
      const [, i, dir] = id.split('-');
      const max = i === '0' ? 12 : 59;
      dial[Number(i)] = (dial[Number(i)] + (dir === 'up' ? 1 : max)) % (max + 1);
    }
  } else if (id.startsWith('angle-')) beamAngle = Number(id.slice(6));
  else if (id === 'beam-try') after(submitLock(s, 'mirror-beam', beamAngle));
  else if (id.startsWith('weight-')) {
    const w = Number(id.slice(7));
    weightsOn = weightsOn.includes(w) ? weightsOn.filter((x) => x !== w) : [...weightsOn, w];
  } else if (id === 'balance-try') after(submitLock(s, 'weight-balance', [...weightsOn]));
  else if (id === 'choice-take') after(chooseEnding(s, 'take'));
  else if (id === 'choice-leave') after(chooseEnding(s, 'leave'));
  else if (id === 'begin') {
    s = newGame(); s.started = true; screen = 'play'; log = [];
    say(roomById(s.room).intro); save();
  } else if (id === 'continue') {
    try {
      const restored = restore(localStorage.getItem('lumen-archive-save') ?? '');
      if (restored) { s = restored; s.started = true; screen = s.ending ? 'ending' : 'play'; }
    } catch { /* start fresh below */ }
    if (screen === 'title') { s = newGame(); s.started = true; screen = 'play'; }
    say(roomById(s.room).intro);
  } else if (id === 'again') {
    s = newGame(); s.started = true; screen = 'play'; overlay = null; log = [];
    say(roomById(s.room).intro); save();
  }
}
canvas.addEventListener('pointermove', (e) => {
  if (shot) return;
  const p = toGame(e);
  hover = screen === 'play' && !overlay
    ? (HOTSPOTS[s.room] ?? []).find((h) => inside(p, h)) ?? null : null;
  canvas.style.cursor = hover || overlayButtons.some((b) => inside(p, b)) ? 'pointer' : 'default';
});
canvas.addEventListener('pointerdown', (e) => {
  if (shot) return;
  const p = toGame(e);
  if (screen === 'play' && p.y < 58) {
    const b = hudButtons.find((btn) => inside(p, btn));
    if (!b) return;
    sndClick();
    if (b.id === 'hint') { const h = nextHint(s); say(`Hint ${h.tier}/3 — ${h.text}`); }
    if (b.id === 'pause') paused = !paused;
    if (b.id === 'sound') soundOn = !soundOn;
    return;
  }
  if (paused) { paused = false; return; }
  if (screen !== 'play' || overlay) {
    const b = [...overlayButtons].reverse().find((btn) => inside(p, btn));
    if (b) overlayClick(b.id);
    return;
  }
  // inventory: select, deselect, or combine two items
  if (p.y >= 612) {
    const i = Math.floor((p.x - SLOT.x) / (SLOT.w + SLOT.gap));
    const id = s.inventory.slice(0, 8)[i];
    if (!id || p.x > SLOT.x + i * (SLOT.w + SLOT.gap) + SLOT.w) return;
    sndClick();
    if (!selected) { selected = id; say(`${itemById(id).name} — now where it belongs, or another item.`); }
    else if (selected === id) selected = null;
    else { const r = combine(s, selected, id); if (r.ok) selected = null; after(r); }
    return;
  }
  const h = (HOTSPOTS[s.room] ?? []).find((spot) => inside(p, spot));
  if (h) hotspotClick(h);
});
window.addEventListener('keydown', (e) => {
  if (shot) return;
  if (overlay === 'keypad' && /^[0-9]$/.test(e.key) && keypadEntry.length < 4) {
    keypadEntry += e.key; sndClick(); return;
  }
  if (overlay === 'keypad' && e.key === 'Enter') {
    after(submitLock(s, 'keypad', keypadEntry)); keypadEntry = ''; return;
  }
  if (e.key === 'Escape') { if (overlay) overlay = null; else paused = !paused; return; }
  if (screen !== 'play' || overlay) return;
  if (e.key === 'h' || e.key === 'H') { const h = nextHint(s); say(`Hint ${h.tier}/3 — ${h.text}`); }
  if (e.key === 'Tab') {
    e.preventDefault();
    const spots = HOTSPOTS[s.room] ?? [];
    tabIndex = (tabIndex + 1) % spots.length;
    hover = spots[tabIndex];
    say(hover.label);
  }
  if (e.key === 'Enter' && hover) hotspotClick(hover);
});

// the storm clock: twenty minutes of light
setInterval(() => {
  if (shot || screen !== 'play' || paused || !s.started) return;
  const r = tick(s);
  if (r.expired) { flickerUntil = performance.now() + 1400; say(r.line); sndWrong(); save(); }
}, 1000);

if (!shot) say('Rain on the glass. One lamp still burning.');
requestAnimationFrame(draw);
