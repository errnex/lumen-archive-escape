// main.js — browser shell for The Lumen Archive.
// Owns the canvas, the clock, pointer/keyboard routing, autosave and
// sound triggers. All rules live in state.js / puzzles.js; all drawing
// lives in render.js / modals.js.

import { SoundBank } from './audio.js';
import { attachKeyboard, attachPointer } from './input.js';
import { createModal, drawModal, modalButtons, modalClick, modalKey } from './modals.js';
import { ENDINGS, ITEMS, ROOMS } from './puzzles.js';
import { VIEW, hotspotAt } from './rooms.js';
import {
  COLORS, drawItemIcon, drawScene, fillRR, hudButtons, inventorySlotRect,
  roomTabRect, text, INVENTORY_SLOTS,
} from './render.js';
import { shotPreset } from './shots.js';
import {
  attemptPuzzle, clearStorage, combineItems, createState, currentPuzzle,
  goToRoom, loadFromStorage, objectiveText, pushLog, requestHint, runSummary,
  saveToStorage, selectItem, tickTimer,
} from './state.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const shot = Number(params.get('shot') ?? 0) || 0;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const sound = new SoundBank();

let state;
let modal = null;
const ui = {
  t: 0,
  hoverHotspot: null,
  hoverButton: null,
  hoverSlot: -1,
  hoverModalButton: null,
  soundOn: true,
  savedFlash: false,
  hintPuzzleId: null,
  modal: null,
};

if (shot >= 1 && shot <= 6) {
  const preset = shotPreset(shot, seed);
  state = preset.state;
  modal = preset.modal;
  ui.t = 2.4; // fixed animation phase: deterministic screenshots
} else {
  const saved = loadFromStorage(localStorage);
  if (saved && !saved.ending && saved.solved.length > 0) {
    state = saved;
    pushLog(state, 'Welcome back. The tide kept your place.');
  } else {
    state = createState(seed);
    modal = createModal('intro', state);
  }
}
ui.modal = modal;

function setModal(next) {
  modal = next;
  ui.modal = next;
  ui.hoverModalButton = null;
}

function autosave() {
  if (shot) return;
  if (saveToStorage(state, localStorage)) {
    ui.savedFlash = true;
    setTimeout(() => { ui.savedFlash = false; }, 1600);
  }
}

function announce() {
  if (statusEl) {
    statusEl.textContent = `${ROOMS[state.roomIndex].name}. ${objectiveText(state)} `
      + `${state.solved.length} puzzles solved.`;
  }
}

function afterSolve(result) {
  if (!result.ok) {
    sound.denied();
    return;
  }
  if (result.ending) {
    sound.success();
    sound.bell(3);
  } else if (result.puzzle?.id === 'clock_hands') {
    sound.bell(7);
    sound.unlock();
  } else if (result.puzzle?.id === 'drain_key') {
    sound.splash();
    sound.success();
  } else if (result.puzzle?.id === 'fuse_rewire') {
    sound.spark();
    sound.success();
  } else if (result.puzzle?.id === 'radio_word') {
    sound.radioStatic();
    sound.success();
  } else {
    sound.unlock();
    sound.success();
  }
  autosave();
  announce();
  // Opening the final door flows straight into the ledger choice.
  if (result.puzzle?.id === 'final_door' && !state.ending) {
    setModal(createModal('ending', state));
  }
}

function openHint() {
  const puzzle = currentPuzzle(state);
  if (!puzzle) {
    pushLog(state, 'No puzzle remains. Escape!');
    return;
  }
  ui.hintPuzzleId = puzzle.id;
  if ((state.hintTier[puzzle.id] ?? 0) === 0) requestHint(state);
  setModal(createModal('hint', state));
  sound.click();
}

function handleModalAction(action) {
  if (!action) return;
  if (action.type === 'close') {
    setModal(null);
    sound.click();
    return;
  }
  if (action.type === 'hint') {
    requestHint(state);
    sound.click();
    autosave();
    return;
  }
  if (action.type === 'update') {
    if (action.sound === 'key') sound.keyBeep(action.digit ?? 0);
    else if (action.sound === 'click') sound.click();
    return;
  }
  if (action.type === 'submit') {
    const result = attemptPuzzle(state, action.puzzle, action.payload);
    if (result.ok) {
      setModal(null);
      afterSolve(result);
    } else {
      if (modal) modal.message = result.message;
      sound.denied();
    }
  }
}

function clickInventorySlot(index) {
  const itemId = state.inventory[index];
  if (!itemId) return;
  sound.ensure();
  sound.startRain();
  const selected = state.selectedItem;
  if (selected && selected !== itemId) {
    const result = combineItems(state, selected, itemId);
    if (result.ok) {
      sound.success();
      autosave();
      announce();
      return;
    }
    // Not a combo: fall through and select the newly clicked item instead.
    selectItem(state, itemId);
    state.selectedItem = itemId;
    sound.click();
    return;
  }
  selectItem(state, itemId);
  if (state.selectedItem) pushLog(state, `${ITEMS[itemId].name} — ${ITEMS[itemId].desc}`);
  sound.click();
}

function clickHotspot(hotspot) {
  sound.ensure();
  sound.startRain();
  if (hotspot.modal) {
    // Guard rails: some modals only make sense with their clue/item.
    const guards = {
      keypad: ['painting_digits', 'A four-digit keypad. You need a year first — examine the painting.'],
      books: ['diary_riddle', 'Four coloured books. You need an order — the diary knows it.'],
      clock: ['wall_safe', 'The great clock is unwound. You need its winding key first.'],
      fuse: ['vent_note', 'Crossed wires. Guessing could fry the tower — find the diagram first.'],
      radio: ['fuse_rewire', 'The radio is dead. It needs tower power first.'],
      dial: ['radio_word', 'Coloured glass, but in what order? Listen to the radio first.'],
      door: ['color_dial', 'Keypad and symbol dial. Something is still missing — light the lens.'],
    };
    const guard = guards[hotspot.modal];
    if (guard && !state.solved.includes(guard[0])) {
      pushLog(state, guard[1]);
      sound.denied();
      return;
    }
    setModal(createModal(hotspot.modal, state));
    sound.click();
    return;
  }
  if (hotspot.itemPuzzle) {
    const result = attemptPuzzle(
      state, hotspot.itemPuzzle, undefined, state.selectedItem ?? '__none__',
    );
    if (result.ok && !result.already) afterSolve(result);
    else if (!result.ok) sound.denied();
    else pushLog(state, hotspot.inspect);
    return;
  }
  if (hotspot.puzzle) {
    const result = attemptPuzzle(state, hotspot.puzzle);
    if (result.ok && !result.already) afterSolve(result);
    else if (!result.ok) sound.denied();
    else pushLog(state, hotspot.inspect);
    return;
  }
  pushLog(state, hotspot.inspect);
  sound.click();
}

function onDown(x, y) {
  if (state.ending) {
    // Ending overlay: one big play-again button.
    if (x >= 470 && x <= 810 && y >= 500 && y <= 560) restart();
    return;
  }
  if (modal) {
    handleModalAction(modalClick(modal, x, y));
    return;
  }
  for (const btn of hudButtons()) {
    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
      if (btn.id === 'hint') openHint();
      if (btn.id === 'pause') { state.paused = !state.paused; sound.click(); }
      if (btn.id === 'sound') { ui.soundOn = sound.toggle(); }
      if (btn.id === 'save') { autosave(); pushLog(state, 'Progress saved.'); sound.click(); }
      return;
    }
  }
  for (let i = 0; i < ROOMS.length; i += 1) {
    const r = roomTabRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      if (goToRoom(state, i)) { sound.click(); autosave(); announce(); }
      else sound.denied();
      return;
    }
  }
  for (let i = 0; i < INVENTORY_SLOTS; i += 1) {
    const r = inventorySlotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      clickInventorySlot(i);
      return;
    }
  }
  const hotspot = hotspotAt(ROOMS[state.roomIndex].id, state, x, y);
  if (hotspot) clickHotspot(hotspot);
}

function onMove(x, y) {
  ui.hoverButton = null;
  ui.hoverSlot = -1;
  ui.hoverModalButton = null;
  ui.hoverHotspot = null;
  if (modal) {
    const btn = modalButtons(modal).find(
      (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
    );
    ui.hoverModalButton = btn?.id ?? null;
    canvas.style.cursor = btn ? 'pointer' : 'default';
    return;
  }
  for (const btn of hudButtons()) {
    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
      ui.hoverButton = btn.id;
    }
  }
  for (let i = 0; i < INVENTORY_SLOTS; i += 1) {
    const r = inventorySlotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) ui.hoverSlot = i;
  }
  ui.hoverHotspot = hotspotAt(ROOMS[state.roomIndex].id, state, x, y);
  canvas.style.cursor = (ui.hoverHotspot || ui.hoverButton || ui.hoverSlot >= 0)
    ? 'pointer' : 'default';
}

function restart() {
  clearStorage(localStorage);
  state = createState(seed);
  setModal(createModal('intro', state));
  autosave();
  announce();
}

function onAction(action) {
  if (state.ending) {
    if (action.type === 'confirm' || action.type === 'escape') restart();
    return;
  }
  if (modal) {
    if (action.type === 'escape') { setModal(null); return; }
    if (action.type === 'hint' && modal.kind !== 'hint') { openHint(); return; }
    handleModalAction(modalKey(modal, action));
    return;
  }
  switch (action.type) {
    case 'room':
      if (goToRoom(state, action.index)) { autosave(); announce(); }
      else sound.denied();
      break;
    case 'roomDelta': {
      let next = state.roomIndex + action.delta;
      while (next >= 0 && next < ROOMS.length) {
        if (goToRoom(state, next)) { autosave(); announce(); break; }
        next += action.delta;
      }
      break;
    }
    case 'hint': openHint(); break;
    case 'cycleItem': {
      if (!state.inventory.length) break;
      const idx = state.inventory.indexOf(state.selectedItem);
      state.selectedItem = state.inventory[(idx + 1) % state.inventory.length];
      pushLog(state, `Selected: ${ITEMS[state.selectedItem].name}`);
      sound.click();
      break;
    }
    case 'pause': state.paused = !state.paused; sound.click(); break;
    case 'sound': ui.soundOn = sound.toggle(); break;
    case 'save': autosave(); pushLog(state, 'Progress saved.'); break;
    default: break;
  }
}

attachPointer(canvas, { onDown, onMove, onLeave: () => onMove(-10, -10) });
attachKeyboard({ onAction });
window.addEventListener('keydown', (event) => {
  if ((event.key === 'n' || event.key === 'N') && !shot) restart();
});

// ------------------------------------------------------------------- sizing

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(VIEW.width * scale * dpr);
  canvas.height = Math.round(VIEW.height * scale * dpr);
  canvas.style.width = `${VIEW.width * scale}px`;
  canvas.style.height = `${VIEW.height * scale}px`;
  ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// -------------------------------------------------------------------- loop

function drawEndingOverlay() {
  const ending = ENDINGS[state.ending];
  const summary = runSummary(state);
  ctx.fillStyle = 'rgba(5,10,17,0.72)';
  ctx.fillRect(0, VIEW.sceneY, VIEW.width, VIEW.sceneH);
  fillRR(ctx, 290, 120, 700, 452, 20, '#182635', COLORS.brass);
  drawItemIcon(ctx, 'tide_ledger', 640, 196, 84);
  text(ctx, ending.title, 640, 262, 38, COLORS.paper, 'center', 900);
  const words = ending.text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + word).length > 62 && line) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, 640, 306 + i * 26, 17, COLORS.muted, 'center', 600));
  const statsY = 306 + lines.length * 26 + 18;
  text(ctx,
    `Puzzles ${summary.puzzlesSolved}/${summary.puzzlesTotal} · Rooms ${summary.roomsUnlocked}/5`
    + ` · Hints ${summary.hintsUsed} · Time left ${Math.floor(summary.secondsLeft / 60)}:`
    + `${String(summary.secondsLeft % 60).padStart(2, '0')}`,
    640, statsY, 16.5, '#ffe9a8', 'center', 800);
  fillRR(ctx, 470, 500, 340, 60, 14, '#6e5416', COLORS.brass);
  text(ctx, '↻ PLAY AGAIN (N)', 640, 531, 20, '#ffe9a8', 'center', 900);
}

let last = performance.now();
let saveTimer = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shot) {
    ui.t += dt;
    if (!modal || modal.kind === 'hint') {
      // Timer runs during play and hint-reading, not inside lock panels
      // or the intro — thinking time at a lock is free, wandering is not.
      if (!modal || modal.kind === 'hint') tickTimer(state, dt);
    }
    saveTimer += dt;
    if (saveTimer > 5) { saveTimer = 0; autosave(); }
  }
  drawScene(ctx, state, ui);
  if (modal && !state.ending) drawModal(ctx, modal, state, ui);
  if (state.ending) drawEndingOverlay();
  requestAnimationFrame(frame);
}
announce();
requestAnimationFrame(frame);
