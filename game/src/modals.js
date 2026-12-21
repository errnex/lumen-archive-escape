// modals.js — zoom-panel puzzles for The Lumen Archive.
// Clicking a lock, dial, safe, shelf, clock, fuse box, radio or the final
// door opens one of these panels over the room. Each modal owns its input
// state; submitting returns a payload that state.js validates.

import {
  BOOK_COLORS, FUSE_TERMINALS, PUZZLE_BY_ID, RADIO_SYMBOLS, RADIO_WORDS,
  RIDDLE_CHOICES, WIRE_COLORS,
} from './puzzles.js';
import { COLORS, drawClockFace, drawItemIcon, fillRR, rr, text } from './render.js';

export const MODAL_PUZZLE = {
  keypad: 'desk_keypad',
  safe: 'wall_safe',
  riddle: 'diary_riddle',
  books: 'book_order',
  clock: 'clock_hands',
  fuse: 'fuse_rewire',
  radio: 'radio_word',
  dial: 'color_dial',
  door: 'final_door',
  ending: 'ending_choice',
};

const COLOR_HEX = {
  RED: '#c6453c', GOLD: '#e0a83c', TEAL: '#2e9d8f', VIOLET: '#7a5fb5',
};
const SYMBOL_GLYPH = { STAR: '★', WAVE: '≈', MOON: '☾', KEY: '◆' };

export function createModal(kind, state) {
  const base = { kind, entry: '', sequence: [], message: '' };
  switch (kind) {
    case 'clock':
      return { ...base, hour: state.solved.includes('clock_hands') ? 7 : 11 };
    case 'fuse':
      // scrambled wiring the player must correct per the vent diagram
      return { ...base, wiring: { LAMP: 'GOLD', RADIO: 'TEAL', PUMP: 'RED' } };
    case 'radio':
      return { ...base, word: 'TIDE', symbol: 'WAVE' };
    case 'door':
      return { ...base, symbol: 'WAVE' };
    default:
      return base;
  }
}

function panelRect(kind) {
  if (kind === 'ending' || kind === 'intro') return { x: 300, y: 104, w: 680, h: 452 };
  if (kind === 'door') return { x: 330, y: 88, w: 620, h: 484 };
  if (kind === 'fuse' || kind === 'radio') return { x: 330, y: 100, w: 620, h: 460 };
  return { x: 360, y: 104, w: 560, h: 452 };
}

/** All clickable buttons of the open modal, in canvas coordinates. */
export function modalButtons(modal) {
  const p = panelRect(modal.kind);
  const btns = [{ id: 'close', x: p.x + p.w - 52, y: p.y + 14, w: 38, h: 38, label: '✕' }];
  const cx = p.x + p.w / 2;
  const add = (id, x, y, w, h, label, extra = {}) => btns.push({ id, x, y, w, h, label, ...extra });

  if (modal.kind === 'keypad' || modal.kind === 'safe' || modal.kind === 'door') {
    const top = modal.kind === 'door' ? p.y + 262 : p.y + 158;
    const rowH = modal.kind === 'door' ? 44 : 46;
    const gap = modal.kind === 'door' ? 50 : 54;
    '123456789'.split('').forEach((d, i) => {
      add(`digit:${d}`, cx - 132 + (i % 3) * 92, top + Math.floor(i / 3) * gap, 80, rowH, d);
    });
    add('clear', cx - 132, top + gap * 3, 80, rowH, 'C');
    add('digit:0', cx - 40, top + gap * 3, 80, rowH, '0');
    add('back', cx + 52, top + gap * 3, 80, rowH, '⌫');
    if (modal.kind === 'door') {
      RADIO_SYMBOLS.forEach((sym, i) => {
        add(`symbol:${sym}`, cx - 216 + i * 112, p.y + 120, 100, 50,
          `${SYMBOL_GLYPH[sym]} ${sym}`, { active: modal.symbol === sym });
      });
      add('submit', cx + 168, top, 132, gap * 3 + rowH, 'OPEN\nDOOR');
    } else {
      add('submit', p.x + 60, p.y + p.h - 66, p.w - 120, 48,
        modal.kind === 'keypad' ? 'UNLOCK DRAWER' : 'OPEN SAFE');
    }
  } else if (modal.kind === 'riddle') {
    RIDDLE_CHOICES.forEach((word, i) => {
      add(`choice:${word}`, cx - 240 + (i % 2) * 248, p.y + 252 + Math.floor(i / 2) * 76, 232, 62, word);
    });
  } else if (modal.kind === 'books' || modal.kind === 'dial') {
    BOOK_COLORS.forEach((color, i) => {
      add(`color:${color}`, cx - 248 + i * 128, p.y + 196, 112, 118, color, { color });
    });
    add('resetSeq', cx - 248, p.y + p.h - 66, 200, 48, 'RESET ORDER');
    add('submit', cx + 48, p.y + p.h - 66, 200, 48,
      modal.kind === 'books' ? 'SHELVE BOOKS' : 'TURN THE DIAL');
  } else if (modal.kind === 'clock') {
    add('hourDown', cx - 196, p.y + 300, 84, 62, '− 1h');
    add('hourUp', cx + 112, p.y + 300, 84, 62, '+ 1h');
    add('submit', cx - 170, p.y + p.h - 66, 340, 48, 'WIND + SET HANDS');
  } else if (modal.kind === 'fuse') {
    FUSE_TERMINALS.forEach((term, i) => {
      add(`wire:${term}`, cx + 60, p.y + 150 + i * 84, 190, 60,
        `${modal.wiring[term]} WIRE`, { color: modal.wiring[term] });
    });
    add('submit', cx - 190, p.y + p.h - 66, 380, 48, 'SEAT FUSE + CONNECT POWER');
  } else if (modal.kind === 'radio') {
    RADIO_WORDS.forEach((word, i) => {
      add(`word:${word}`, cx - 272 + i * 140, p.y + 196, 128, 56, word,
        { active: modal.word === word });
    });
    RADIO_SYMBOLS.forEach((sym, i) => {
      add(`symbol:${sym}`, cx - 272 + i * 140, p.y + 292, 128, 56,
        `${SYMBOL_GLYPH[sym]} ${sym}`, { active: modal.symbol === sym });
    });
    add('submit', cx - 170, p.y + p.h - 66, 340, 48, 'TUNE + LISTEN');
  } else if (modal.kind === 'ending') {
    add('ending:take', cx - 292, p.y + 268, 276, 104, 'TAKE THE LEDGER');
    add('ending:burn', cx + 16, p.y + 268, 276, 104, 'BURN IT IN THE LAMP');
  } else if (modal.kind === 'hint') {
    add('revealHint', cx - 170, p.y + p.h - 66, 340, 48, 'REVEAL NEXT HINT TIER');
  } else if (modal.kind === 'intro') {
    add('close', cx - 170, p.y + p.h - 70, 340, 52, 'BEGIN THE ESCAPE');
    btns.shift(); // no corner ✕ on the intro; the begin button closes it
  }
  return btns;
}

/**
 * Handle a click inside a modal. Returns an action for main.js:
 *   { type:'close' } | { type:'submit', puzzle, payload } |
 *   { type:'hint' } | { type:'update' } | null (missed every button)
 */
export function modalClick(modal, x, y) {
  const btn = modalButtons(modal).find(
    (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
  );
  if (!btn) return null;
  const [verb, arg] = btn.id.split(':');
  switch (verb) {
    case 'close': return { type: 'close' };
    case 'digit':
      if (modal.entry.length < 4) modal.entry += arg;
      return { type: 'update', sound: 'key', digit: Number(arg) };
    case 'clear': modal.entry = ''; return { type: 'update' };
    case 'back': modal.entry = modal.entry.slice(0, -1); return { type: 'update' };
    case 'choice':
      return { type: 'submit', puzzle: 'diary_riddle', payload: arg };
    case 'color':
      if (modal.sequence.length < 4) modal.sequence.push(arg);
      return { type: 'update', sound: 'click' };
    case 'resetSeq': modal.sequence = []; return { type: 'update' };
    case 'hourUp': modal.hour = (modal.hour % 12) + 1; return { type: 'update', sound: 'click' };
    case 'hourDown': modal.hour = ((modal.hour + 10) % 12) + 1; return { type: 'update', sound: 'click' };
    case 'wire': {
      const idx = WIRE_COLORS.indexOf(modal.wiring[arg]);
      modal.wiring[arg] = WIRE_COLORS[(idx + 1) % WIRE_COLORS.length];
      return { type: 'update', sound: 'click' };
    }
    case 'word': modal.word = arg; return { type: 'update', sound: 'click' };
    case 'symbol': modal.symbol = arg; return { type: 'update', sound: 'click' };
    case 'ending':
      return { type: 'submit', puzzle: 'ending_choice', payload: arg };
    case 'revealHint': return { type: 'hint' };
    case 'submit': return submitAction(modal);
    default: return { type: 'update' };
  }
}

function submitAction(modal) {
  switch (modal.kind) {
    case 'keypad': return { type: 'submit', puzzle: 'desk_keypad', payload: modal.entry };
    case 'safe': return { type: 'submit', puzzle: 'wall_safe', payload: modal.entry };
    case 'books': return { type: 'submit', puzzle: 'book_order', payload: [...modal.sequence] };
    case 'dial': return { type: 'submit', puzzle: 'color_dial', payload: [...modal.sequence] };
    case 'clock': return { type: 'submit', puzzle: 'clock_hands', payload: modal.hour };
    case 'fuse': return { type: 'submit', puzzle: 'fuse_rewire', payload: { ...modal.wiring } };
    case 'radio':
      return { type: 'submit', puzzle: 'radio_word', payload: { word: modal.word, symbol: modal.symbol } };
    case 'door':
      return { type: 'submit', puzzle: 'final_door', payload: { code: modal.entry, symbol: modal.symbol } };
    default: return { type: 'close' };
  }
}

/** Keyboard support inside modals: digits, backspace, enter. */
export function modalKey(modal, action) {
  if (action.type === 'digit' && 'entry' in modal && modal.entry.length < 4) {
    modal.entry += action.digit;
    return { type: 'update', sound: 'key', digit: Number(action.digit) };
  }
  if (action.type === 'backspace' && modal.entry) {
    modal.entry = modal.entry.slice(0, -1);
    return { type: 'update' };
  }
  if (action.type === 'confirm') return submitAction(modal);
  return null;
}

// ------------------------------------------------------------------- drawing

const TITLES = {
  keypad: ['DESK KEYPAD LOCK', 'Four digits. The painting knows the year.'],
  safe: ['WALL SAFE', 'Bells first, then the dog-eared page.'],
  riddle: ['KEEPER DIARY — RIDDLE', '\u201CI rise twice a day and never climb.\nI drown the steps and keep the time.\u201D'],
  books: ['COLOURED BOOKS', 'Shelve them in the diary\u2019s order: the colours of dusk.'],
  clock: ['GREAT CLOCK', 'Wind it with the square key. Set seven bells.'],
  fuse: ['FUSE BOX — REWIRING', 'Diagram: RED→LAMP · GOLD→RADIO · TEAL→PUMP.\nClick a wire to cycle its colour.'],
  radio: ['RADIO — WORD + SYMBOL', 'The keeper\u2019s call repeats through static.\nPick the word and its mark.'],
  dial: ['LAMP COLOUR DIAL', 'Turn the coloured glass through the colours of dusk.'],
  door: ['FINAL DOOR — KEYPAD + DIAL', 'The first-lit year, and the radio\u2019s symbol.'],
  ending: ['THE LEDGER CHOICE', 'The door is open. The boat is below.\nThe tide ledger is in your hands.'],
  hint: ['TIERED HINTS', 'Each tier says more. Tier 3 is the answer.'],
  intro: ['THE LUMEN ARCHIVE', ''],
};

export function drawModal(ctx, modal, state, ui) {
  const p = panelRect(modal.kind);
  ctx.fillStyle = 'rgba(5,10,17,0.42)';
  ctx.fillRect(0, 68, 1280, 524);
  // panel with brass edge + corner rivets
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 10;
  fillRR(ctx, p.x, p.y, p.w, p.h, 18, '#182635', COLORS.brass);
  ctx.restore();
  ctx.strokeStyle = 'rgba(232,182,76,0.35)';
  ctx.lineWidth = 1.5;
  rr(ctx, p.x + 9, p.y + 9, p.w - 18, p.h - 18, 13);
  ctx.stroke();
  [[p.x + 22, p.y + 22], [p.x + p.w - 22, p.y + 22],
   [p.x + 22, p.y + p.h - 22], [p.x + p.w - 22, p.y + p.h - 22]].forEach(([rx, ry]) => {
    ctx.fillStyle = COLORS.brass;
    ctx.beginPath(); ctx.arc(rx, ry, 5, 0, Math.PI * 2); ctx.fill();
  });

  const [title, subtitle] = TITLES[modal.kind] ?? ['LOCK', ''];
  const cx = p.x + p.w / 2;
  text(ctx, title, cx, p.y + 40, 27, COLORS.paper, 'center', 900);
  subtitle.split('\n').forEach((line, i) => {
    text(ctx, line, cx, p.y + 72 + i * 22, 15.5, COLORS.muted, 'center', 600);
  });

  drawModalBody(ctx, modal, state, ui, p, cx);
  if (modal.message) {
    text(ctx, modal.message, cx, p.y + p.h - 84, 15, '#ffb3a0', 'center', 700);
  }
  for (const btn of modalButtons(modal)) drawModalButton(ctx, btn, ui);
}

function drawModalButton(ctx, btn, ui) {
  const hover = ui.hoverModalButton === btn.id;
  let fill = hover ? '#2c4a66' : '#22364a';
  let stroke = COLORS.line;
  let labelColor = COLORS.paper;
  if (btn.color) {
    fill = COLOR_HEX[btn.color];
    stroke = 'rgba(0,0,0,0.55)';
    labelColor = '#ffffff';
  }
  if (btn.active) { fill = '#6e5416'; stroke = COLORS.brass; labelColor = '#ffe9a8'; }
  if (btn.id === 'submit' || btn.id === 'revealHint') {
    fill = hover ? '#8a6d2f' : '#6e5416';
    stroke = COLORS.brass;
    labelColor = '#ffe9a8';
  }
  if (btn.id.startsWith('ending:')) {
    fill = btn.id === 'ending:take' ? '#1d4a3e' : '#5d2a16';
    stroke = btn.id === 'ending:take' ? COLORS.teal : '#e07a5f';
  }
  if (hover) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,217,138,0.55)';
    ctx.shadowBlur = 16;
    fillRR(ctx, btn.x, btn.y, btn.w, btn.h, 12, fill, stroke);
    ctx.restore();
  } else {
    fillRR(ctx, btn.x, btn.y, btn.w, btn.h, 12, fill, stroke);
  }
  const lines = String(btn.label).split('\n');
  lines.forEach((line, i) => {
    text(ctx, line, btn.x + btn.w / 2,
      btn.y + btn.h / 2 + (i - (lines.length - 1) / 2) * 24 + 1,
      btn.h >= 100 ? 20 : btn.w <= 84 ? 20 : 16.5, labelColor, 'center', 850);
  });
  if (btn.id.startsWith('ending:')) {
    drawItemIcon(ctx, 'tide_ledger', btn.x + btn.w / 2, btn.y + 30, 44);
  }
}

function drawEntryDisplay(ctx, modal, cx, y, label) {
  fillRR(ctx, cx - 150, y, 300, 54, 10, '#0e2c22', COLORS.brass);
  const shown = modal.entry.padEnd(4, '•').split('').join('  ');
  text(ctx, shown, cx, y + 28, 30, '#8ff0b3', 'center', 900);
  text(ctx, label, cx, y - 14, 12.5, COLORS.muted, 'center', 700);
}

function drawSequenceSlots(ctx, modal, cx, y) {
  for (let i = 0; i < 4; i += 1) {
    const color = modal.sequence[i];
    const sx = cx - 150 + i * 78;
    fillRR(ctx, sx, y, 66, 52, 10,
      color ? COLOR_HEX[color] : '#101a26', color ? '#ffffff' : COLORS.line);
    text(ctx, color ?? `${i + 1}`, sx + 33, y + 27, color ? 13 : 17,
      color ? '#ffffff' : COLORS.muted, 'center', 850);
    if (i < 3) text(ctx, '→', sx + 72, y + 27, 17, COLORS.muted, 'center', 800);
  }
}

function drawModalBody(ctx, modal, state, ui, p, cx) {
  switch (modal.kind) {
    case 'keypad':
      drawItemIcon(ctx, 'brass_key', cx - 210, p.y + 128, 52);
      text(ctx, 'inside: a brass key?', cx - 210, p.y + 162, 12.5, COLORS.muted, 'center', 600);
      drawEntryDisplay(ctx, modal, cx + 40, p.y + 100, 'ENTER THE YEAR');
      break;
    case 'safe':
      drawEntryDisplay(ctx, modal, cx, p.y + 100, 'BELLS + PAGE = 4 DIGITS');
      text(ctx, '🔔 ×7   ·   diary p.42', cx, p.y + 150, 15, COLORS.muted, 'center', 700);
      break;
    case 'door':
      drawEntryDisplay(ctx, modal, cx, p.y + 192, 'YEAR CODE');
      text(ctx, 'SYMBOL DIAL', cx, p.y + 106, 12.5, COLORS.muted, 'center', 700);
      break;
    case 'riddle':
      drawItemIcon(ctx, 'diary', cx, p.y + 168, 84);
      text(ctx, 'What am I?', cx, p.y + 226, 17, COLORS.paper, 'center', 800);
      break;
    case 'books':
    case 'dial':
      drawSequenceSlots(ctx, modal, cx, p.y + 128);
      text(ctx, modal.kind === 'books' ? 'click books in order' : 'click colours in order',
        cx, p.y + 112, 12.5, COLORS.muted, 'center', 700);
      break;
    case 'clock':
      drawClockFace(ctx, cx, p.y + 208, 88, modal.hour, 0, { numerals: true });
      text(ctx, `${modal.hour}:00`, cx, p.y + 322, 26, COLORS.paper, 'center', 900);
      drawItemIcon(ctx, 'clock_key', cx - 210, p.y + 208, 56);
      text(ctx, 'winding key', cx - 210, p.y + 248, 12.5, COLORS.muted, 'center', 600);
      break;
    case 'fuse': {
      drawItemIcon(ctx, 'wire_note', p.x + 92, p.y + 196, 64);
      text(ctx, 'diagram', p.x + 92, p.y + 240, 12.5, COLORS.muted, 'center', 600);
      drawItemIcon(ctx, 'fuse', p.x + 92, p.y + 300, 64);
      text(ctx, 'new fuse', p.x + 92, p.y + 340, 12.5, COLORS.muted, 'center', 600);
      FUSE_TERMINALS.forEach((term, i) => {
        const wy = p.y + 180 + i * 84;
        text(ctx, term, cx - 60, wy, 19, COLORS.paper, 'right', 900);
        ctx.strokeStyle = COLOR_HEX[modal.wiring[term]];
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 44, wy);
        ctx.bezierCurveTo(cx - 10, wy - 18, cx + 26, wy + 18, cx + 60, wy);
        ctx.stroke();
        ctx.lineCap = 'butt';
        ctx.fillStyle = '#cfd6dd';
        ctx.beginPath(); ctx.arc(cx - 44, wy, 8, 0, Math.PI * 2); ctx.fill();
      });
      break;
    }
    case 'radio':
      text(ctx, 'CALL WORD', cx, p.y + 178, 13, COLORS.muted, 'center', 800);
      text(ctx, 'SYMBOL MARK', cx, p.y + 274, 13, COLORS.muted, 'center', 800);
      text(ctx, '“…repeat… mark of the…”', cx, p.y + 140, 16, '#8ff0b3', 'center', 700);
      break;
    case 'ending':
      drawItemIcon(ctx, 'tide_ledger', cx, p.y + 196, 96);
      text(ctx, 'ARCHIVIST ending — proof survives', cx - 154, p.y + 392, 14.5, '#8ff0d8', 'center', 700);
      text(ctx, 'ASHES ending — the past burns', cx + 154, p.y + 392, 14.5, '#ffb3a0', 'center', 700);
      break;
    case 'hint': {
      const puzzle = PUZZLE_BY_ID[ui.hintPuzzleId];
      const tier = state.hintTier[ui.hintPuzzleId] ?? 0;
      if (puzzle) {
        text(ctx, `Objective: ${puzzle.objective}`, cx, p.y + 118, 15.5, '#ffe9a8', 'center', 700);
        for (let i = 0; i < 3; i += 1) {
          const hy = p.y + 158 + i * 72;
          const revealed = i < tier;
          fillRR(ctx, p.x + 56, hy, p.w - 112, 60, 10,
            revealed ? '#22364a' : '#101a26', revealed ? COLORS.brass : COLORS.line);
          text(ctx, `TIER ${i + 1}`, p.x + 86, hy + 30, 13,
            revealed ? COLORS.brass : COLORS.muted, 'left', 900);
          text(ctx, revealed ? puzzle.hints[i] : '🔒 locked — reveal to read',
            p.x + 160, hy + 30, 14.5, revealed ? COLORS.text : COLORS.muted, 'left', 600);
        }
      }
      break;
    }
    case 'intro': {
      text(ctx, 'A flooded coastal archive. A lighthouse. Twenty minutes of tide.',
        cx, p.y + 92, 17, COLORS.paper, 'center', 700);
      const rows = [
        ['5 ROOMS', 'Reading · Chart · Clock Gallery · Pump · Lamp'],
        ['21 LINKED PUZZLES', 'keypads, UV ink, book order, safe code, clock, magnet fishing, fuse logic, radio, colour dial'],
        ['INVENTORY + COMBINING', 'select an item, click a hotspot · UV torch+batteries, magnet+string'],
        ['2 ENDINGS + TIDE', 'take the ledger, burn it — or let the timer drown the archive'],
        ['CONTROLS', 'click hotspots · 1–5 / ← → rooms · H hints · I items · P pause · M sound · Esc close'],
      ];
      rows.forEach(([k, v], i) => {
        const ry = p.y + 136 + i * 46;
        fillRR(ctx, p.x + 48, ry - 19, p.w - 96, 40, 9, '#101a26', COLORS.line);
        text(ctx, k, p.x + 68, ry + 1, 14, COLORS.brass, 'left', 900);
        text(ctx, v, p.x + 252, ry + 1, 13.5, COLORS.text, 'left', 600);
      });
      break;
    }
    default:
      break;
  }
}
