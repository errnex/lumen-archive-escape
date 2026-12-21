// render.js — Canvas 2D drawing for The Lumen Archive.
// Five hand-drawn room scenes (gradients, shadows, glow, rain, sea),
// the HUD, room map, inventory dock and examine log. No images, no fonts
// beyond the system stack, no network.

import { ITEMS, PUZZLES, ROOMS } from './puzzles.js';
import { VIEW, hotspotsFor } from './rooms.js';
import { formatClock, objectiveText, roomUnlocked, solvedCount } from './state.js';

export const COLORS = {
  ink: '#0d1520', panel: '#16222f', panel2: '#1d2d3f', line: '#33506b',
  brass: '#e8b64c', brassDark: '#9a742a', paper: '#f4ead2', text: '#eef3f7',
  muted: '#9fb4c4', good: '#57c785', bad: '#e4572e', violet: '#8f7bff',
  teal: '#2e9d8f', red: '#c6453c', gold: '#e0a83c',
};

const BOOK_PALETTE = ['#7a3b2e', '#2e5d6b', '#8a6d2f', '#4a3b6b', '#5d6b2e',
  '#6b2e4a', '#2e4a6b', '#93502f', '#3c6b5d', '#71563a'];

/** Deterministic RNG so book spines and rain look the same every frame. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rr(ctx, x, y, w, h, r = 8) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function fillRR(ctx, x, y, w, h, r, fill, stroke) {
  rr(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
}

export function text(ctx, str, x, y, size = 16, color = COLORS.text, align = 'left', weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, maxWidth, size) {
  ctx.font = `500 ${size}px "Segoe UI", system-ui, sans-serif`;
  const words = String(str).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Small brass name plaque under a prop — screenshots should read clearly. */
export function plaque(ctx, label, cx, y, accent = COLORS.brass) {
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(label).width + 22;
  fillRR(ctx, cx - w / 2, y, w, 24, 6, 'rgba(10,18,28,0.88)', accent);
  text(ctx, label, cx, y + 12.5, 13, COLORS.paper, 'center', 700);
}

function shadow(ctx, cx, cy, rx, ry = 12, alpha = 0.35) {
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function glow(ctx, cx, cy, radius, color, alpha = 0.5) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.restore();
}

// ------------------------------------------------------------------ backdrop

function drawBackdrop(ctx, roomIndex, t) {
  const wallTones = [
    ['#2b3a4a', '#1a2634'], ['#2e4038', '#1a2b26'], ['#3a3348', '#221e30'],
    ['#333d42', '#1e262a'], ['#243447', '#121e2c'],
  ][roomIndex];
  const g = ctx.createLinearGradient(0, VIEW.sceneY, 0, VIEW.dockY);
  g.addColorStop(0, wallTones[0]);
  g.addColorStop(0.72, wallTones[1]);
  g.addColorStop(1, '#10161f');
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.sceneY, VIEW.width, VIEW.sceneH);
  // wall panelling
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 2;
  for (let x = 80; x < VIEW.width; x += 160) {
    ctx.strokeRect(x, VIEW.sceneY + 26, 128, 380);
  }
  // wainscot line + floor planks
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 500, VIEW.width, 6);
  const floor = ctx.createLinearGradient(0, 506, 0, VIEW.dockY);
  floor.addColorStop(0, '#4a3626');
  floor.addColorStop(1, '#2a1e14');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 506, VIEW.width, VIEW.dockY - 506);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1.5;
  for (let x = -60; x < VIEW.width + 60; x += 92) {
    ctx.beginPath();
    ctx.moveTo(x, VIEW.dockY);
    ctx.lineTo(x + 40, 506);
    ctx.stroke();
  }
  for (let y = 522; y < VIEW.dockY; y += 22) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW.width, y); ctx.stroke();
  }
  // vignette
  const v = ctx.createRadialGradient(640, 330, 320, 640, 330, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = v;
  ctx.fillRect(0, VIEW.sceneY, VIEW.width, VIEW.sceneH);
  void t;
}

/** Window with night sea, moon, waves and animated rain streaks. */
function drawSeaWindow(ctx, x, y, w, h, t, arched = false) {
  ctx.save();
  rr(ctx, x, y, w, h, arched ? w / 2 : 10);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#0b1c30');
  sky.addColorStop(0.55, '#173650');
  sky.addColorStop(0.56, '#0e2c3f');
  sky.addColorStop(1, '#081a28');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // moon + halo
  glow(ctx, x + w * 0.72, y + h * 0.24, 52, '#cfe4ff', 0.55);
  ctx.fillStyle = '#e8f1fb';
  ctx.beginPath(); ctx.arc(x + w * 0.72, y + h * 0.24, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(160,180,200,0.5)';
  ctx.beginPath(); ctx.arc(x + w * 0.68, y + h * 0.21, 4, 0, Math.PI * 2); ctx.fill();
  // distant lighthouse beam sweep
  const beamA = Math.sin(t * 0.35) * 0.35;
  ctx.save();
  ctx.translate(x + w * 0.16, y + h * 0.5);
  ctx.rotate(beamA);
  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0, 'rgba(255,236,170,0.5)');
  bg.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(w, -16); ctx.lineTo(w, 16); ctx.closePath();
  ctx.fill();
  ctx.restore();
  // waves
  for (let row = 0; row < 4; row += 1) {
    ctx.strokeStyle = `rgba(150,200,230,${0.5 - row * 0.09})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const wy = y + h * (0.62 + row * 0.1);
    for (let px = 0; px <= w; px += 8) {
      const yy = wy + Math.sin(px * 0.06 + t * 2.2 + row * 1.7) * 3.5;
      if (px === 0) ctx.moveTo(x + px, yy); else ctx.lineTo(x + px, yy);
    }
    ctx.stroke();
  }
  // rain streaks on glass
  const rand = rng(77);
  ctx.strokeStyle = 'rgba(190,220,245,0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 42; i += 1) {
    const rx = x + rand() * w;
    const speed = 130 + rand() * 160;
    const ry = y + ((rand() * h + t * speed) % (h + 24)) - 12;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 3, ry + 13);
    ctx.stroke();
  }
  ctx.restore();
  // frame + mullions
  rr(ctx, x, y, w, h, arched ? w / 2 : 10);
  ctx.strokeStyle = '#5a4630';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90,70,48,0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 4); ctx.lineTo(x + w / 2, y + h - 4);
  ctx.moveTo(x + 4, y + h * 0.52); ctx.lineTo(x + w - 4, y + h * 0.52);
  ctx.stroke();
}

function drawBookRow(ctx, x, y, w, h, seed, skip = []) {
  const rand = rng(seed);
  let cx = x;
  let i = 0;
  while (cx < x + w - 14) {
    const bw = 13 + rand() * 15;
    const bh = h * (0.78 + rand() * 0.22);
    if (!skip.includes(i)) {
      const color = BOOK_PALETTE[Math.floor(rand() * BOOK_PALETTE.length)];
      fillRR(ctx, cx, y + h - bh, bw - 2, bh, 2, color, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = 'rgba(244,234,210,0.75)';
      ctx.fillRect(cx + 3, y + h - bh + 8, bw - 8, 3);
      ctx.fillRect(cx + 3, y + h - 14, bw - 8, 3);
    }
    cx += bw;
    i += 1;
  }
}

function drawBookshelf(ctx, x, y, w, h, seed) {
  shadow(ctx, x + w / 2, y + h + 8, w / 2);
  fillRR(ctx, x, y, w, h, 8, '#3d2c1c', '#241a10');
  const rows = 4;
  const rowH = (h - 24) / rows;
  for (let r = 0; r < rows; r += 1) {
    const ry = y + 12 + r * rowH;
    ctx.fillStyle = '#2a1e12';
    ctx.fillRect(x + 10, ry, w - 20, rowH - 10);
    drawBookRow(ctx, x + 14, ry + 4, w - 28, rowH - 18, seed + r * 31);
    ctx.fillStyle = '#54402a';
    ctx.fillRect(x + 8, ry + rowH - 12, w - 16, 7);
  }
}

function drawLampGlow(ctx, cx, cy, t, warm = '#ffd98a') {
  const flicker = 0.9 + Math.sin(t * 9) * 0.04 + Math.sin(t * 23) * 0.03;
  glow(ctx, cx, cy, 190 * flicker, warm, 0.34);
  glow(ctx, cx, cy, 70, warm, 0.5);
}

function drawPadlock(ctx, cx, cy, s = 1, open = false, color = COLORS.brass) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.strokeStyle = '#cfd6dd';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(open ? 10 : 0, -12, 13, Math.PI, open ? Math.PI * 1.75 : Math.PI * 2);
  ctx.stroke();
  fillRR(ctx, -19, -12, 38, 34, 6, color, '#6e5416');
  ctx.fillStyle = '#241a08';
  ctx.beginPath(); ctx.arc(0, 2, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-2.5, 2, 5, 10);
  ctx.restore();
}

function drawCheckBadge(ctx, x, y) {
  ctx.fillStyle = COLORS.good;
  ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#0d2b1a';
  ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x - 1.5, y + 5);
  ctx.lineTo(x + 7, y - 5);
  ctx.stroke();
}

// -------------------------------------------------------------------- rooms

function drawReadingRoom(ctx, state, t) {
  const solved = new Set(state.solved);
  drawSeaWindow(ctx, 296, 92, 112, 168, t);
  plaque(ctx, 'STORM WINDOW', 352, 268);

  // glass cabinet (left)
  shadow(ctx, 171, 522, 112);
  fillRR(ctx, 64, 150, 214, 364, 10, '#2e2114', '#17100a');
  fillRR(ctx, 78, 166, 186, 288, 6, 'rgba(140,190,220,0.13)', '#6b543a');
  // items behind glass
  if (!solved.has('cabinet_unlock')) {
    drawItemIcon(ctx, 'uv_torch', 128, 252, 58);
    drawItemIcon(ctx, 'batteries', 206, 252, 58);
    drawItemIcon(ctx, 'string', 167, 356, 58);
    text(ctx, 'UV TORCH', 128, 296, 12, COLORS.muted, 'center', 700);
    text(ctx, 'BATTERIES', 206, 296, 12, COLORS.muted, 'center', 700);
    text(ctx, 'STRING', 167, 400, 12, COLORS.muted, 'center', 700);
  } else {
    text(ctx, 'EMPTY', 171, 300, 16, COLORS.muted, 'center', 700);
  }
  ctx.fillStyle = '#54402a';
  ctx.fillRect(78, 306, 186, 7);
  ctx.fillRect(78, 412, 186, 7);
  drawPadlock(ctx, 171, 468, 1.05, solved.has('cabinet_unlock'));
  plaque(ctx, solved.has('cabinet_unlock') ? 'CABINET OPEN' : 'CABINET · BRASS LOCK', 171, 516);

  // painting (centre)
  shadow(ctx, 620, 300, 190, 10, 0.3);
  fillRR(ctx, 436, 88, 368, 204, 8, '#6e5416', '#3d2f0e');
  fillRR(ctx, 450, 102, 340, 158, 4, '#10263c', null);
  ctx.save();
  rr(ctx, 450, 102, 340, 158, 4);
  ctx.clip();
  const psky = ctx.createLinearGradient(0, 102, 0, 260);
  psky.addColorStop(0, '#274b6e'); psky.addColorStop(0.6, '#16324e'); psky.addColorStop(1, '#0a2036');
  ctx.fillStyle = psky; ctx.fillRect(450, 102, 340, 158);
  // painted beam
  const bg = ctx.createLinearGradient(600, 140, 790, 120);
  bg.addColorStop(0, 'rgba(255,236,170,0.85)'); bg.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.moveTo(604, 138); ctx.lineTo(790, 104); ctx.lineTo(790, 168); ctx.closePath(); ctx.fill();
  // painted lighthouse tower
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i % 2 ? '#c6453c' : '#eef3f7';
    const tw = 44 - i * 4;
    ctx.fillRect(620 - tw / 2, 226 - i * 19, tw, 19);
  }
  ctx.fillStyle = '#1a2634';
  ctx.fillRect(602, 118, 36, 16);
  glow(ctx, 620, 126, 44, '#ffe9a8', 0.8);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(620, 126, 8, 0, Math.PI * 2); ctx.fill();
  // rocks + waves
  ctx.fillStyle = '#0d1a28';
  ctx.beginPath();
  ctx.moveTo(450, 260); ctx.lineTo(540, 226); ctx.lineTo(640, 240); ctx.lineTo(720, 224); ctx.lineTo(790, 244); ctx.lineTo(790, 260);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(190,220,245,0.8)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    for (let px = 0; px <= 340; px += 10) {
      const yy = 238 + i * 8 + Math.sin(px * 0.05 + i * 2) * 3;
      if (px === 0) ctx.moveTo(450 + px, yy); else ctx.lineTo(450 + px, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
  // brass plate with the year
  fillRR(ctx, 528, 264, 184, 22, 5, '#c9a24a', '#6e5416');
  text(ctx, solved.has('painting_digits') ? 'FIRST LIT · 1847' : 'FIRST LIT · ????',
    620, 275.5, 14, '#241a08', 'center', 800);
  plaque(ctx, 'PAINTING · EXAMINE', 620, 296);

  // desk + keypad
  shadow(ctx, 618, 544, 280);
  drawLampGlow(ctx, 420, 372, t);
  fillRR(ctx, 348, 408, 540, 26, 6, '#5a4230', '#33251a');
  fillRR(ctx, 362, 434, 512, 92, 6, '#43301f', '#241a10');
  // drawers
  for (let i = 0; i < 3; i += 1) {
    const dx = 378 + i * 168;
    fillRR(ctx, dx, 448, 152, 62, 6, '#4e3826', '#2a1e12');
    ctx.fillStyle = COLORS.brass;
    ctx.beginPath(); ctx.arc(dx + 76, 479, 6, 0, Math.PI * 2); ctx.fill();
  }
  // papers, tea, desk lamp
  ctx.save();
  ctx.translate(560, 398); ctx.rotate(-0.06);
  fillRR(ctx, -70, -12, 140, 26, 3, COLORS.paper, '#b8a888');
  ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath(); ctx.moveTo(-58, -4 + i * 7); ctx.lineTo(52 - i * 14, -4 + i * 7); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#2c2c34'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(420, 408); ctx.lineTo(420, 356); ctx.stroke();
  ctx.fillStyle = '#2e7d6b';
  ctx.beginPath(); ctx.moveTo(392, 356); ctx.lineTo(448, 356); ctx.lineTo(436, 330); ctx.lineTo(404, 330); ctx.closePath(); ctx.fill();
  glow(ctx, 420, 360, 60, '#ffe2a0', 0.55);
  // keypad unit on desk
  fillRR(ctx, 748, 330, 128, 96, 10, '#1c2a38', COLORS.brass);
  fillRR(ctx, 762, 342, 100, 26, 5, solved.has('desk_keypad') ? '#1d4a32' : '#0e2c22', '#33506b');
  text(ctx, solved.has('desk_keypad') ? 'OPEN ✓' : '• • • •', 812, 355.5, 16,
    solved.has('desk_keypad') ? '#8ff0b3' : '#57c785', 'center', 800);
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const bx = 766 + c * 34;
      const by = 376 + r * 16;
      fillRR(ctx, bx, by, 28, 13, 3, '#2c4055', '#16222f');
      text(ctx, String(r * 3 + c + 1), bx + 14, by + 7, 10, COLORS.paper, 'center', 700);
    }
  }
  plaque(ctx, 'DESK KEYPAD LOCK', 812, 430);

  // rug
  ctx.save();
  ctx.fillStyle = '#5d2e35';
  ctx.beginPath(); ctx.ellipse(640, 566, 215, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(640, 566, 192, 18, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,190,220,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = -170; px <= 170; px += 10) {
    const yy = 566 + Math.sin(px * 0.05) * 5;
    if (px === -170) ctx.moveTo(640 + px, yy); else ctx.lineTo(640 + px, yy);
  }
  ctx.stroke();
  ctx.restore();

  // bookshelf / sliding shelf / safe (right)
  if (solved.has('sliding_shelf')) {
    // shelf slid left, safe revealed
    drawBookshelf(ctx, 972, 112, 248, 404, 5);
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#000';
    ctx.fillRect(972, 112, 248, 404);
    ctx.restore();
    fillRR(ctx, 1004, 322, 184, 164, 10, '#26313c', '#10161f');
    fillRR(ctx, 1018, 336, 156, 136, 8, '#313f4d', '#171f28');
    ctx.strokeStyle = COLORS.brass; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(1096, 404, 40, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 + (solved.has('wall_safe') ? 0.8 : 0);
      ctx.strokeStyle = COLORS.paper; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(1096 + Math.cos(a) * 32, 404 + Math.sin(a) * 32);
      ctx.lineTo(1096 + Math.cos(a) * 40, 404 + Math.sin(a) * 40);
      ctx.stroke();
    }
    text(ctx, solved.has('wall_safe') ? 'SAFE OPEN' : 'WALL SAFE', 1096, 356, 15,
      solved.has('wall_safe') ? '#8ff0b3' : COLORS.paper, 'center', 800);
    plaque(ctx, 'WALL SAFE · 4-DIGIT', 1096, 490);
  } else {
    drawBookshelf(ctx, 972, 112, 248, 404, 5);
    // the four coloured books, proud of the row
    const cols = [['RED', '#c6453c'], ['GOLD', '#e0a83c'], ['TEAL', '#2e9d8f'], ['VIOLET', '#7a5fb5']];
    cols.forEach(([name, color], i) => {
      const bx = 1004 + i * 50;
      fillRR(ctx, bx, 204, 42, 92, 4, color, 'rgba(0,0,0,0.5)');
      ctx.fillStyle = 'rgba(244,234,210,0.9)';
      ctx.fillRect(bx + 6, 216, 30, 4);
      ctx.fillRect(bx + 6, 276, 30, 4);
      text(ctx, name, bx + 21, 252, 11, '#ffffff', 'center', 800);
    });
    plaque(ctx, 'COLOURED BOOKS · ORDER?', 1096, 304);
    if (solved.has('book_order')) {
      // lever revealed
      ctx.strokeStyle = COLORS.brass; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(1096, 402); ctx.lineTo(1096, 348); ctx.stroke();
      ctx.fillStyle = COLORS.red;
      ctx.beginPath(); ctx.arc(1096, 342, 14, 0, Math.PI * 2); ctx.fill();
      glow(ctx, 1096, 342, 44, '#ffb3a0', 0.5);
      plaque(ctx, 'PULL THE LEVER', 1096, 418);
    }
  }
}

function drawChartRoom(ctx, state, t) {
  const solved = new Set(state.solved);
  // chart tubes shelf (left)
  shadow(ctx, 158, 442, 104);
  fillRR(ctx, 56, 112, 204, 320, 10, '#33271a', '#1c130b');
  const rand = rng(41);
  for (let r = 0; r < 3; r += 1) {
    const ry = 132 + r * 102;
    for (let i = 0; i < 5; i += 1) {
      const cx = 92 + i * 38;
      const g = ctx.createLinearGradient(cx - 14, 0, cx + 14, 0);
      g.addColorStop(0, '#b8a888'); g.addColorStop(0.5, '#f0e4c8'); g.addColorStop(1, '#a8946e');
      ctx.fillStyle = g;
      rr(ctx, cx - 14, ry, 28, 78, 12); ctx.fill();
      ctx.fillStyle = BOOK_PALETTE[Math.floor(rand() * BOOK_PALETTE.length)];
      ctx.fillRect(cx - 14, ry + 30, 28, 9);
    }
    ctx.fillStyle = '#54402a';
    ctx.fillRect(66, ry + 82, 184, 8);
  }
  plaque(ctx, 'CHART TUBES', 158, 438);

  // great sea chart (centre wall)
  shadow(ctx, 640, 316, 280, 10, 0.3);
  fillRR(ctx, 372, 92, 536, 216, 8, '#e9dcbc', '#8a7648');
  ctx.save();
  rr(ctx, 384, 104, 512, 192, 5);
  ctx.clip();
  ctx.fillStyle = '#efe3c2';
  ctx.fillRect(384, 104, 512, 192);
  // coastline blobs
  ctx.fillStyle = '#c9b183';
  const coast = rng(9);
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.ellipse(420 + coast() * 440, 124 + coast() * 150, 34 + coast() * 60, 16 + coast() * 30, coast(), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(90,120,150,0.35)';
  ctx.lineWidth = 1.2;
  for (let gx = 384; gx < 896; gx += 42) { ctx.beginPath(); ctx.moveTo(gx, 104); ctx.lineTo(gx, 296); ctx.stroke(); }
  for (let gy = 104; gy < 296; gy += 42) { ctx.beginPath(); ctx.moveTo(384, gy); ctx.lineTo(896, gy); ctx.stroke(); }
  // plotted route
  ctx.strokeStyle = '#a63d2e';
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 7]);
  ctx.beginPath();
  ctx.moveTo(430, 262);
  ctx.bezierCurveTo(520, 180, 600, 250, 680, 170);
  ctx.bezierCurveTo(740, 116, 800, 150, 852, 128);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#a63d2e';
  [[430, 262], [680, 170], [852, 128]].forEach(([px, py]) => {
    ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
  });
  text(ctx, '✕', 852, 128, 22, '#a63d2e', 'center', 900);
  // compass rose on chart
  drawCompassRose(ctx, 812, 238, 40, '#8a7648');
  text(ctx, 'THE LUMEN REEF', 520, 128, 17, '#5d4a26', 'center', 800);
  text(ctx, 'soundings in fathoms', 520, 150, 12, '#8a7648', 'center', 600);
  // UV arrows once revealed
  if (solved.has('uv_arrows')) {
    glow(ctx, 640, 200, 300, '#8f7bff', 0.22);
    const arrows = [[500, 250, '↑ N'], [580, 210, '→ E'], [660, 210, '→ E'], [720, 258, '↓ S']];
    arrows.forEach(([ax, ay, label]) => {
      fillRR(ctx, ax - 34, ay - 17, 68, 34, 8, 'rgba(80,50,180,0.85)', '#b7a6ff');
      text(ctx, label, ax, ay + 1, 17, '#e6deff', 'center', 900);
    });
  }
  ctx.restore();
  plaque(ctx, solved.has('uv_arrows') ? 'UV ARROWS: N → E → E → S' : 'GREAT SEA CHART · UV?', 640, 312);

  drawSeaWindow(ctx, 1016, 92, 204, 216, t);
  plaque(ctx, 'SEA WINDOW', 1118, 312);

  // globe (left)
  shadow(ctx, 192, 532, 84);
  ctx.strokeStyle = '#6e5416'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(192, 452); ctx.lineTo(192, 516); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(140, 522); ctx.lineTo(244, 522); ctx.stroke();
  const gg = ctx.createRadialGradient(162, 382, 12, 192, 412, 82);
  gg.addColorStop(0, '#7fb3c9'); gg.addColorStop(1, '#2e5d7d');
  ctx.fillStyle = gg;
  ctx.beginPath(); ctx.arc(192, 412, 78, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7d9b5a';
  const land = rng(23);
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.ellipse(140 + land() * 104, 362 + land() * 96, 16 + land() * 26, 10 + land() * 18, land() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(20,40,60,0.4)'; ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath(); ctx.ellipse(192, 412, Math.abs(i) * 26 + 8, 78, 0, 0, Math.PI * 2); ctx.stroke();
  }
  plaque(ctx, 'BRASS GLOBE', 192, 532 - 4);

  // chart table
  shadow(ctx, 640, 532, 320);
  fillRR(ctx, 330, 356, 620, 24, 6, '#5a4630', '#33251a');
  fillRR(ctx, 352, 380, 576, 132, 6, '#43331f', '#241a10');
  // unrolled chart on table
  ctx.save();
  ctx.translate(640, 404); ctx.rotate(-0.02);
  fillRR(ctx, -230, -34, 460, 68, 4, '#efe3c2', '#b8a888');
  ctx.strokeStyle = '#a63d2e'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.moveTo(-200, 18); ctx.bezierCurveTo(-80, -26, 60, 22, 196, -14); ctx.stroke();
  ctx.setLineDash([]);
  drawCompassRose(ctx, 168, 8, 24, '#8a7648');
  ctx.restore();
  // dividers + ruler
  ctx.strokeStyle = COLORS.brass; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(452, 452); ctx.lineTo(428, 500); ctx.moveTo(452, 452); ctx.lineTo(482, 498); ctx.stroke();
  ctx.beginPath(); ctx.arc(452, 450, 7, 0, Math.PI * 2); ctx.fillStyle = COLORS.brass; ctx.fill();
  fillRR(ctx, 700, 462, 170, 16, 3, '#c9a24a', '#8a6d2f');
  for (let i = 0; i < 9; i += 1) {
    ctx.fillStyle = '#5d4a26';
    ctx.fillRect(712 + i * 18, 462, 2, i % 2 ? 7 : 11);
  }
  // diary on table once found
  if (solved.has('loose_board')) {
    ctx.save();
    ctx.translate(650, 414); ctx.rotate(0.05);
    fillRR(ctx, -94, -42, 188, 84, 7, '#8a3b2a', '#4a1f14');
    fillRR(ctx, -82, -32, 164, 64, 5, '#a34a34', null);
    text(ctx, 'KEEPER DIARY', 0, -12, 16, COLORS.paper, 'center', 800);
    text(ctx, solved.has('diary_riddle') ? 'riddle solved ✓' : 'a riddle inside…', 0, 12, 13, '#f0c9a8', 'center', 700);
    ctx.restore();
    plaque(ctx, 'DIARY · RIDDLE', 650, 466);
  } else {
    plaque(ctx, 'CHART TABLE', 640, 466);
  }

  // standing compass (right)
  shadow(ctx, 1082, 534, 92);
  fillRR(ctx, 1022, 486, 120, 40, 6, '#43331f', '#241a10');
  ctx.strokeStyle = '#6e5416'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(1082, 452); ctx.lineTo(1082, 490); ctx.stroke();
  drawCompassRose(ctx, 1082, 428, 76, COLORS.brass, true);
  plaque(ctx, 'COMPASS ROSE', 1082, 532 - 2);

  // loose floorboard
  const lifted = solved.has('loose_board');
  ctx.save();
  ctx.translate(640, 552);
  if (lifted) ctx.rotate(-0.16);
  fillRR(ctx, -128, -22, 256, 44, 5, lifted ? '#6b4e30' : '#54402a', '#2a1e12');
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath(); ctx.moveTo(-120, i * 9); ctx.lineTo(120, i * 9); ctx.stroke();
  }
  ctx.fillStyle = '#cfd6dd';
  [[-112, -14], [112, -14], [-112, 14], [112, 14]].forEach(([nx, ny]) => {
    ctx.beginPath(); ctx.arc(nx, ny, 4, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
  if (lifted) {
    ctx.fillStyle = '#0a0f16';
    ctx.beginPath(); ctx.ellipse(640, 566, 120, 16, 0, 0, Math.PI * 2); ctx.fill();
  }
  plaque(ctx, lifted ? 'BOARD LIFTED · DIARY FOUND' : 'LOOSE FLOORBOARD', 640, 578 - 26);
}

export function drawCompassRose(ctx, cx, cy, r, color, disc = false) {
  if (disc) {
    const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 8, cx, cy, r);
    g.addColorStop(0, '#2c4055'); g.addColorStop(1, '#131e2a');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.stroke();
  }
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const len = i % 2 ? r * 0.55 : r * 0.88;
    const wdt = i % 2 ? 0.1 : 0.16;
    ctx.fillStyle = i === 0 ? COLORS.red : color;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.lineTo(cx + Math.cos(a + wdt) * r * 0.18, cy + Math.sin(a + wdt) * r * 0.18);
    ctx.lineTo(cx + Math.cos(a - wdt) * r * 0.18, cy + Math.sin(a - wdt) * r * 0.18);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = COLORS.paper;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.11, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'N', cx, cy - r * 0.98, Math.max(12, r * 0.3), COLORS.red, 'center', 900);
}

export function drawClockFace(ctx, cx, cy, r, hour, minute, opts = {}) {
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 6, cx, cy, r);
  g.addColorStop(0, '#fbf4df'); g.addColorStop(1, '#e2d3ac');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = opts.rim ?? '#6e5416';
  ctx.lineWidth = Math.max(3, r * 0.09);
  ctx.stroke();
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const big = i % 3 === 0;
    ctx.strokeStyle = '#3d2f14';
    ctx.lineWidth = big ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * (big ? 0.78 : 0.84), cy + Math.sin(a) * r * (big ? 0.78 : 0.84));
    ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    ctx.stroke();
    if (opts.numerals && big) {
      const label = ['III', 'VI', 'IX', 'XII'][i / 3];
      text(ctx, label, cx + Math.cos(a) * r * 0.64, cy + Math.sin(a) * r * 0.64,
        r * 0.22, '#3d2f14', 'center', 800);
    }
  }
  const ha = ((hour % 12) / 12) * Math.PI * 2 - Math.PI / 2;
  const ma = (minute / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#1c2634';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(3, r * 0.09);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * r * 0.52, cy + Math.sin(ha) * r * 0.52); ctx.stroke();
  ctx.lineWidth = Math.max(2, r * 0.055);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ma) * r * 0.78, cy + Math.sin(ma) * r * 0.78); ctx.stroke();
  ctx.fillStyle = COLORS.brass;
  ctx.beginPath(); ctx.arc(cx, cy, Math.max(3, r * 0.09), 0, Math.PI * 2); ctx.fill();
  ctx.lineCap = 'butt';
}

function drawGear(ctx, cx, cy, r, teeth, angle, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  for (let i = 0; i < teeth; i += 1) {
    ctx.save();
    ctx.rotate((i / teeth) * Math.PI * 2);
    ctx.fillRect(-r * 0.14, -r * 1.12, r * 0.28, r * 0.34);
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(10,16,24,0.85)';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = r * 0.16;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
    ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
    ctx.stroke();
  }
  ctx.fillStyle = '#cfd6dd';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawClockGallery(ctx, state, t) {
  const solved = new Set(state.solved);
  // mirror with reversed chalk writing
  shadow(ctx, 202, 442, 100);
  fillRR(ctx, 104, 116, 196, 316, 14, '#6e5416', '#3d2f0e');
  const mg = ctx.createLinearGradient(120, 132, 284, 416);
  mg.addColorStop(0, '#9fc4d8'); mg.addColorStop(0.45, '#5d84a0'); mg.addColorStop(1, '#33506b');
  fillRR(ctx, 120, 132, 164, 284, 10, mg, null);
  ctx.save();
  rr(ctx, 120, 132, 164, 284, 10);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(140, 416); ctx.lineTo(230, 132); ctx.lineTo(276, 132); ctx.lineTo(196, 416);
  ctx.closePath(); ctx.fill();
  // reflected clock ghost
  ctx.globalAlpha = 0.35;
  drawClockFace(ctx, 202, 210, 52, 7, 0, {});
  ctx.globalAlpha = 1;
  // reversed writing (drawn mirrored until read, then plain)
  ctx.save();
  ctx.translate(202, 330);
  if (!solved.has('mirror_text')) ctx.scale(-1, 1);
  text(ctx, 'SEVEN', 0, -18, 30, 'rgba(255,255,255,0.92)', 'center', 900);
  text(ctx, 'BELLS', 0, 18, 30, 'rgba(255,255,255,0.92)', 'center', 900);
  ctx.restore();
  ctx.restore();
  plaque(ctx, solved.has('mirror_text') ? 'MIRROR: SEVEN BELLS' : 'MIRROR · REVERSED WRITING', 202, 438);

  drawSeaWindow(ctx, 330, 92, 124, 214, t, true);
  // ship bell
  shadow(ctx, 402, 492, 66);
  ctx.strokeStyle = '#4a3626'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(346, 348); ctx.lineTo(458, 348); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(356, 348); ctx.lineTo(356, 486); ctx.moveTo(448, 348); ctx.lineTo(448, 486); ctx.stroke();
  const bellG = ctx.createLinearGradient(362, 0, 442, 0);
  bellG.addColorStop(0, '#8a6d2f'); bellG.addColorStop(0.5, '#f0cd7a'); bellG.addColorStop(1, '#8a6d2f');
  ctx.fillStyle = bellG;
  ctx.beginPath();
  ctx.moveTo(402, 356);
  ctx.bezierCurveTo(366, 372, 360, 424, 352, 452);
  ctx.lineTo(452, 452);
  ctx.bezierCurveTo(444, 424, 438, 372, 402, 356);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e5416';
  ctx.fillRect(348, 452, 108, 10);
  ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(402, 462); ctx.lineTo(402, 492); ctx.stroke();
  glow(ctx, 402, 404, 80, '#ffe2a0', 0.3);
  plaque(ctx, 'SHIP BELL', 402, 496);

  // great clock
  shadow(ctx, 640, 532, 118);
  fillRR(ctx, 528, 82, 224, 442, 14, '#3d2c1c', '#1e1409');
  fillRR(ctx, 544, 98, 192, 410, 10, '#4e3826', '#241a10');
  // arched top + finials
  ctx.fillStyle = '#3d2c1c';
  ctx.beginPath(); ctx.arc(640, 98, 96, Math.PI, 0); ctx.fill();
  [556, 640, 724].forEach((fx) => {
    ctx.fillStyle = COLORS.brass;
    ctx.beginPath(); ctx.arc(fx, fx === 640 ? 66 : 88, 10, 0, Math.PI * 2); ctx.fill();
  });
  const clockHour = solved.has('clock_hands') ? 7 : 11;
  const clockMin = solved.has('clock_hands') ? 0 : 47;
  drawLampGlow(ctx, 640, 196, t);
  drawClockFace(ctx, 640, 196, 86, clockHour, clockMin, { numerals: true });
  text(ctx, solved.has('clock_hands') ? '7:00 · SEVEN BELLS ✓' : 'STOPPED · 11:47', 640, 298, 15,
    solved.has('clock_hands') ? '#8ff0b3' : COLORS.paper, 'center', 800);
  // pendulum case
  fillRR(ctx, 576, 318, 128, 150, 8, 'rgba(140,190,220,0.14)', '#6b543a');
  const swing = solved.has('clock_hands') ? Math.sin(t * 2.4) * 0.32 : 0.18;
  ctx.save();
  ctx.translate(640, 326);
  ctx.rotate(swing);
  ctx.strokeStyle = COLORS.brass; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 104); ctx.stroke();
  const pg = ctx.createRadialGradient(-8, 104, 4, 0, 112, 30);
  pg.addColorStop(0, '#f0cd7a'); pg.addColorStop(1, '#9a742a');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.arc(0, 112, 27, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // winding shaft + compartment
  ctx.fillStyle = '#cfd6dd';
  ctx.fillRect(632, 478, 16, 16);
  if (solved.has('clock_hands')) {
    drawItemIcon(ctx, 'magnet', 640, 500, 34);
  }
  plaque(ctx, 'GREAT CLOCK · SET THE HANDS', 640, 528 - 2);

  // nine small clocks
  const times = [[3, 12], [7, 0], [11, 47], [5, 30], [9, 15], [1, 58], [6, 6], [10, 10], [4, 44]];
  times.forEach(([hh, mm], i) => {
    const cx = 862 + (i % 3) * 144;
    const cy = 142 + Math.floor(i / 3) * 0 + (i % 2) * 8;
    void cy;
    const yy = 150 + Math.floor(i / 3) * 62;
    drawClockFace(ctx, cx, yy, i === 4 ? 34 : 28, hh, mm, { rim: i === 1 ? COLORS.good : '#54402a' });
  });
  plaque(ctx, 'NINE SMALL CLOCKS', 1006, 298);

  // gear wall
  fillRR(ctx, 824, 330, 356, 196, 12, 'rgba(16,26,38,0.55)', 'rgba(120,160,190,0.25)');
  const spin = solved.has('fuse_rewire') ? t * 0.7 : t * 0.05;
  drawGear(ctx, 918, 414, 62, 12, spin, '#8a6d2f');
  drawGear(ctx, 1046, 382, 44, 10, -spin * 1.4, '#7d8a96');
  drawGear(ctx, 1086, 470, 52, 11, spin * 1.15, '#6b7f8c');
  drawGear(ctx, 946, 492, 30, 9, -spin * 1.8, '#a8823c');
  plaque(ctx, 'GEAR WALL · LENS DRIVE', 1002, 530 - 2);
}

function drawPumpRoom(ctx, state, t) {
  const solved = new Set(state.solved);
  const powered = solved.has('fuse_rewire');
  // copper pipes along the top
  for (let i = 0; i < 3; i += 1) {
    const py = 108 + i * 26;
    const g = ctx.createLinearGradient(0, py, 0, py + 18);
    g.addColorStop(0, '#d98d5f'); g.addColorStop(0.5, '#a85f36'); g.addColorStop(1, '#6e3c1f');
    ctx.fillStyle = g;
    rr(ctx, 120, py, 560, 18, 9); ctx.fill();
    for (let fx = 190; fx < 680; fx += 122) {
      ctx.fillStyle = '#7d4a26';
      ctx.fillRect(fx, py - 3, 12, 24);
    }
  }
  plaque(ctx, 'COPPER PIPES · LAMP FEED', 400, 184);
  // pressure gauge
  drawClockFace(ctx, 640, 138, 34, powered ? 2 : 10, powered ? 50 : 5, { rim: '#7d8a96' });
  text(ctx, 'PSI', 640, 158, 11, '#3d2f14', 'center', 800);

  // bilge pump machine
  shadow(ctx, 328, 538, 190);
  fillRR(ctx, 150, 238, 356, 292, 16, '#274b57', '#12262e');
  fillRR(ctx, 170, 258, 316, 180, 12, '#31606e', '#1a3842');
  // flywheel
  const spin = powered ? t * 2.6 : t * 0.12;
  drawGear(ctx, 300, 348, 74, 14, spin, '#c9a24a');
  // piston + motor fins
  ctx.fillStyle = '#1d3a44';
  for (let i = 0; i < 6; i += 1) ctx.fillRect(412, 272 + i * 26, 58, 14);
  ctx.strokeStyle = '#cfd6dd'; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(300, 348);
  ctx.lineTo(430, 348 + Math.sin(spin) * (powered ? 26 : 3));
  ctx.stroke();
  // status lamp
  glow(ctx, 452, 462, 46, powered ? '#57c785' : '#e4572e', 0.55);
  ctx.fillStyle = powered ? COLORS.good : COLORS.bad;
  ctx.beginPath(); ctx.arc(452, 462, 12, 0, Math.PI * 2); ctx.fill();
  text(ctx, powered ? 'PUMP POWERED ✓' : 'PUMP DEAD · NO POWER', 328, 462, 16,
    powered ? '#8ff0b3' : '#ffb3a0', 'center', 800);
  text(ctx, 'BILGE PUMP No.2', 328, 282, 15, COLORS.paper, 'center', 800);
  plaque(ctx, 'BILGE PUMP', 328, 534 - 2);

  // valve wheel
  ctx.save();
  ctx.translate(619, 331);
  ctx.rotate(powered ? t * 0.4 : 0.3);
  ctx.strokeStyle = COLORS.red; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 8;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 62, Math.sin(a) * 62); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#7d8a96';
  ctx.beginPath(); ctx.arc(619, 331, 15, 0, Math.PI * 2); ctx.fill();
  plaque(ctx, 'VALVE WHEEL', 619, 418);

  // fuse box
  shadow(ctx, 824, 420, 112);
  fillRR(ctx, 716, 140, 216, 272, 12, '#2c3844', '#141e28');
  fillRR(ctx, 732, 156, 184, 240, 9, '#1a2634', '#0e1620');
  text(ctx, 'FUSE BOX', 824, 178, 17, COLORS.paper, 'center', 900);
  const wires = [
    ['LAMP', COLORS.red, solved.has('fuse_rewire')],
    ['RADIO', COLORS.gold, solved.has('fuse_rewire')],
    ['PUMP', COLORS.teal, solved.has('fuse_rewire')],
  ];
  wires.forEach(([name, color, ok], i) => {
    const wy = 212 + i * 52;
    text(ctx, name, 762, wy, 14, COLORS.paper, 'left', 800);
    ctx.strokeStyle = ok ? color : '#5d6b78';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(836, wy);
    ctx.bezierCurveTo(868, wy - 16, 880, wy + 16, 902, wy);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#cfd6dd';
    ctx.beginPath(); ctx.arc(836, wy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(902, wy, 7, 0, Math.PI * 2); ctx.fill();
    if (ok) text(ctx, '✓', 824, wy + 22, 13, COLORS.good, 'center', 900);
  });
  // fuse slot
  fillRR(ctx, 772, 362, 104, 26, 6, powered ? '#1d4a32' : '#3a2020', COLORS.brass);
  text(ctx, powered ? 'FUSE SEATED ✓' : 'FUSE BLOWN', 824, 375.5, 13,
    powered ? '#8ff0b3' : '#ffb3a0', 'center', 800);
  if (!powered && Math.sin(t * 7) > 0.82) {
    glow(ctx, 870, 230, 42, '#bfe0ff', 0.8);
    text(ctx, '✦', 870, 230, 26, '#dff2ff', 'center', 900);
  }
  plaque(ctx, 'FUSE BOX · REWIRE LOGIC', 824, 416);

  // vent
  fillRR(ctx, 980, 124, 212, 158, 10, '#3c4a56', '#1e2a34');
  for (let i = 0; i < 6; i += 1) {
    fillRR(ctx, 996, 142 + i * 21, 180, 11, 5, '#141e28', null);
  }
  [[992, 136], [1180, 136], [992, 270], [1180, 270]].forEach(([sx, sy]) => {
    ctx.fillStyle = solved.has('vent_note') ? '#57c785' : '#cfd6dd';
    ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#33404c'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(sx - 5, sy); ctx.lineTo(sx + 5, sy); ctx.stroke();
  });
  if (solved.has('vent_note')) {
    fillRR(ctx, 1032, 176, 108, 62, 5, COLORS.paper, '#b8a888');
    text(ctx, 'RED→LAMP', 1086, 194, 13, '#a63d2e', 'center', 800);
    text(ctx, 'GOLD→RADIO', 1086, 212, 13, '#8a6d1f', 'center', 800);
    text(ctx, 'TEAL→PUMP', 1086, 230, 13, '#1f6b5d', 'center', 800);
  }
  plaque(ctx, solved.has('vent_note') ? 'VENT OPEN · WIRE DIAGRAM' : 'VENT · 4 SCREWS', 1086, 286);

  // toolbox
  shadow(ctx, 1028, 544, 138);
  fillRR(ctx, 896, 430, 264, 108, 12, '#a63d2e', '#5d1f16');
  fillRR(ctx, 896, 430, 264, 34, 12, '#c6453c', '#5d1f16');
  ctx.strokeStyle = '#5d1f16'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(1028, 430, 44, Math.PI, 0); ctx.stroke();
  if (solved.has('toolbox_unlock')) {
    drawItemIcon(ctx, 'screwdriver', 972, 500, 46);
    drawItemIcon(ctx, 'fuse', 1064, 500, 46);
    text(ctx, 'OPEN ✓', 1028, 448, 15, '#ffe2a0', 'center', 900);
  } else {
    drawPadlock(ctx, 1028, 486, 1.15, false, '#cfd6dd');
  }
  plaque(ctx, solved.has('toolbox_unlock') ? 'TOOLBOX OPEN' : 'TOOLBOX · IRON LOCK', 1028, 542 - 2);

  // floodwater + drain grate
  const water = ctx.createLinearGradient(0, 500, 0, VIEW.dockY);
  water.addColorStop(0, 'rgba(40,110,140,0.0)');
  water.addColorStop(0.35, 'rgba(40,110,140,0.4)');
  water.addColorStop(1, 'rgba(18,60,86,0.75)');
  ctx.fillStyle = water;
  ctx.fillRect(0, 500, VIEW.width, VIEW.dockY - 500);
  ctx.strokeStyle = 'rgba(170,220,245,0.65)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 3; row += 1) {
    ctx.beginPath();
    const wy = 524 + row * 24;
    for (let px = 0; px <= VIEW.width; px += 12) {
      const yy = wy + Math.sin(px * 0.02 + t * 2.6 + row * 2) * 3;
      if (px === 0) ctx.moveTo(px, yy); else ctx.lineTo(px, yy);
    }
    ctx.stroke();
  }
  // drain
  ctx.fillStyle = '#0a121c';
  ctx.beginPath(); ctx.ellipse(690, 550, 152, 27, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7d8a96'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(690, 550, 152, 27, 0, 0, Math.PI * 2); ctx.stroke();
  for (let i = -5; i <= 5; i += 1) {
    ctx.strokeStyle = '#5d6b78'; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(690 + i * 27, 528);
    ctx.lineTo(690 + i * 27, 572);
    ctx.stroke();
  }
  if (!solved.has('drain_key')) {
    glow(ctx, 716, 556, 36, '#ffe2a0', 0.75);
    drawItemIcon(ctx, 'iron_key', 716, 556, 40);
  } else {
    text(ctx, '✓', 690, 552, 24, COLORS.good, 'center', 900);
  }
  plaque(ctx, solved.has('drain_key') ? 'DRAIN · KEY FISHED ✓' : 'DRAIN · IRON KEY BELOW', 690, 578 - 24);
}

function drawLampRoom(ctx, state, t) {
  const solved = new Set(state.solved);
  const lit = solved.has('color_dial');
  // sea + sky through gallery glass
  const sky = ctx.createLinearGradient(0, VIEW.sceneY, 0, 520);
  sky.addColorStop(0, 'rgba(16,42,66,0.85)');
  sky.addColorStop(0.6, 'rgba(14,44,64,0.75)');
  sky.addColorStop(1, 'rgba(8,26,40,0.9)');
  ctx.fillStyle = sky;
  ctx.fillRect(0, VIEW.sceneY, VIEW.width, 452);
  // glass panes
  ctx.strokeStyle = 'rgba(160,200,225,0.28)';
  ctx.lineWidth = 5;
  for (let x = 106; x < VIEW.width; x += 212) {
    ctx.beginPath(); ctx.moveTo(x, VIEW.sceneY); ctx.lineTo(x, 520); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, 300); ctx.lineTo(VIEW.width, 300); ctx.stroke();
  // moon, waves, rain on glass
  glow(ctx, 180, 150, 90, '#cfe4ff', 0.5);
  ctx.fillStyle = '#e8f1fb';
  ctx.beginPath(); ctx.arc(180, 150, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(150,200,230,0.55)';
  ctx.lineWidth = 2.5;
  for (let row = 0; row < 3; row += 1) {
    ctx.beginPath();
    const wy = 440 + row * 26;
    for (let px = 0; px <= VIEW.width; px += 12) {
      const yy = wy + Math.sin(px * 0.018 + t * 2 + row * 1.9) * 4;
      if (px === 0) ctx.moveTo(px, yy); else ctx.lineTo(px, yy);
    }
    ctx.stroke();
  }
  const rand = rng(99);
  ctx.strokeStyle = 'rgba(190,220,245,0.4)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 60; i += 1) {
    const rx = rand() * VIEW.width;
    const ry = VIEW.sceneY + ((rand() * 452 + t * (140 + rand() * 140)) % 470);
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 13); ctx.stroke();
  }

  // rotating light beams from the lens
  const beamAngle = Math.sin(t * 0.45) * 0.5;
  const beamColors = lit
    ? ['rgba(255,120,90,', 'rgba(255,205,90,', 'rgba(90,220,200,', 'rgba(170,140,255,']
    : ['rgba(255,236,170,'];
  beamColors.forEach((prefix, i) => {
    const a = beamAngle + (lit ? (i - 1.5) * 0.16 : 0);
    ctx.save();
    ctx.translate(640, 230);
    ctx.rotate(a);
    const bg = ctx.createLinearGradient(0, 0, 640, 0);
    bg.addColorStop(0, `${prefix}0.34)`);
    bg.addColorStop(1, `${prefix}0)`);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(640, -72); ctx.lineTo(640, 72); ctx.closePath();
    ctx.fill();
    ctx.rotate(Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(640, -72); ctx.lineTo(640, 72); ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  // great Fresnel lens
  shadow(ctx, 640, 392, 160);
  fillRR(ctx, 528, 376, 224, 26, 8, '#43331f', '#241a10');
  ctx.fillStyle = '#6e5416';
  ctx.fillRect(612, 402, 56, 60);
  for (let i = 0; i < 7; i += 1) {
    const ly = 104 + i * 38;
    const lw = 150 - Math.abs(i - 3) * 16;
    const lg = ctx.createLinearGradient(640 - lw, 0, 640 + lw, 0);
    if (lit) {
      const cols = ['#ff8a70', '#ffd98a', '#8ff0d8', '#c9b8ff'];
      lg.addColorStop(0, cols[i % 4]);
      lg.addColorStop(0.5, '#fff6dd');
      lg.addColorStop(1, cols[(i + 2) % 4]);
    } else {
      lg.addColorStop(0, '#7d94a8'); lg.addColorStop(0.5, '#d8e6ef'); lg.addColorStop(1, '#5d768c');
    }
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.ellipse(640, ly + 18, lw, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,30,10,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  glow(ctx, 640, 230, lit ? 230 : 120, lit ? '#ffd98a' : '#bcd6e8', lit ? 0.55 : 0.3);
  ctx.fillStyle = lit ? '#fff3cf' : '#e8f1fb';
  ctx.beginPath(); ctx.arc(640, 230, lit ? 30 : 20, 0, Math.PI * 2); ctx.fill();
  // lens cage ribs
  ctx.strokeStyle = 'rgba(60,44,20,0.85)';
  ctx.lineWidth = 6;
  [-128, -64, 64, 128].forEach((dx) => {
    ctx.beginPath();
    ctx.moveTo(640 + dx, 96);
    ctx.quadraticCurveTo(640 + dx * 1.22, 230, 640 + dx, 372);
    ctx.stroke();
  });
  plaque(ctx, lit ? 'GREAT LENS LIT ✓' : 'GREAT LENS · DARK', 640, 462 - 56);

  // ledger niche under the lens
  if (solved.has('color_dial')) {
    fillRR(ctx, 552, 404, 176, 96, 10, 'rgba(10,20,30,0.75)', COLORS.brass);
    drawItemIcon(ctx, 'tide_ledger', 640, 444, 64);
    text(ctx, 'TIDE LEDGER', 640, 484, 14, COLORS.paper, 'center', 800);
    plaque(ctx, 'LEDGER FOUND', 640, 504);
  }

  // radio (left)
  shadow(ctx, 240, 520, 142);
  fillRR(ctx, 104, 348, 272, 164, 14, '#4e3826', '#241a10');
  fillRR(ctx, 120, 364, 240, 96, 10, '#2a1e12', null);
  // speaker grille
  ctx.strokeStyle = '#8a6d4a'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath(); ctx.moveTo(136, 380 + i * 14); ctx.lineTo(224, 380 + i * 14); ctx.stroke();
  }
  // tuning dial window
  const powered = solved.has('fuse_rewire');
  fillRR(ctx, 238, 376, 106, 44, 6, powered ? '#f7e3ae' : '#33404c', COLORS.brass);
  if (powered) {
    ctx.strokeStyle = COLORS.red; ctx.lineWidth = 3;
    const needleX = solved.has('radio_word') ? 306 : 262 + Math.sin(t * 1.7) * 14;
    ctx.beginPath(); ctx.moveTo(needleX, 380); ctx.lineTo(needleX, 416); ctx.stroke();
    text(ctx, 'LUMEN', 291, 434, 13, '#8ff0b3', 'center', 900);
  }
  // knobs
  [160, 240, 320].forEach((kx) => {
    const kg = ctx.createRadialGradient(kx - 6, 474, 3, kx, 482, 22);
    kg.addColorStop(0, '#f0cd7a'); kg.addColorStop(1, '#8a6d2f');
    ctx.fillStyle = kg;
    ctx.beginPath(); ctx.arc(kx, 482, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a3608'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(kx, 482); ctx.lineTo(kx + 12, 470); ctx.stroke();
  });
  // antenna + signal arcs
  ctx.strokeStyle = '#cfd6dd'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(340, 352); ctx.lineTo(428, 238); ctx.stroke();
  ctx.fillStyle = COLORS.red;
  ctx.beginPath(); ctx.arc(428, 238, 6, 0, Math.PI * 2); ctx.fill();
  if (powered) {
    ctx.strokeStyle = `rgba(143,240,179,${0.5 + Math.sin(t * 4) * 0.3})`;
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.arc(428, 238, i * 20, -0.9, 0.5);
      ctx.stroke();
    }
  }
  plaque(ctx, solved.has('radio_word') ? 'RADIO: LUMEN ★' : 'RADIO · WORD + SYMBOL', 240, 516);

  // colour dial (right of lens)
  shadow(ctx, 912, 476, 92);
  const dialCols = [['RED', COLORS.red], ['GOLD', COLORS.gold], ['TEAL', COLORS.teal], ['VIOLET', '#7a5fb5']];
  dialCols.forEach(([name, color], i) => {
    const a0 = (i / 4) * Math.PI * 2 - Math.PI / 2;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(912, 380);
    ctx.arc(912, 380, 84, a0, a0 + Math.PI / 2);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#141e28'; ctx.lineWidth = 4; ctx.stroke();
    const mid = a0 + Math.PI / 4;
    text(ctx, name, 912 + Math.cos(mid) * 54, 380 + Math.sin(mid) * 54, 13, '#ffffff', 'center', 900);
  });
  ctx.fillStyle = '#1c2a38';
  ctx.beginPath(); ctx.arc(912, 380, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLORS.brass; ctx.lineWidth = 4; ctx.stroke();
  // pointer
  const pointerA = solved.has('color_dial') ? -Math.PI / 4 : Math.sin(t * 0.8) * 0.4 - Math.PI / 2;
  ctx.strokeStyle = COLORS.paper; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(912, 380);
  ctx.lineTo(912 + Math.cos(pointerA) * 74, 380 + Math.sin(pointerA) * 74);
  ctx.stroke();
  ctx.lineCap = 'butt';
  plaque(ctx, 'LAMP COLOUR DIAL', 912, 472);

  // gallery door (right)
  shadow(ctx, 1126, 546, 108);
  const doorOpen = solved.has('final_door');
  fillRR(ctx, 1024, 112, 204, 428, 12, '#2c3e4e', '#141e28');
  if (doorOpen) {
    const dg = ctx.createLinearGradient(1040, 128, 1212, 524);
    dg.addColorStop(0, '#bfe0f2'); dg.addColorStop(1, '#5d94b8');
    fillRR(ctx, 1040, 128, 172, 396, 9, dg, null);
    glow(ctx, 1126, 300, 190, '#dff2ff', 0.6);
    text(ctx, 'OPEN', 1126, 250, 30, '#123048', 'center', 900);
    text(ctx, 'sea air →', 1126, 292, 18, '#123048', 'center', 800);
  } else {
    fillRR(ctx, 1042, 130, 168, 392, 9, '#36495c', '#1c2a38');
    // porthole
    drawSeaWindow(ctx, 1078, 150, 96, 96, t, true);
    // keypad + symbol dial on the door
    fillRR(ctx, 1062, 282, 128, 92, 9, '#1c2a38', COLORS.brass);
    fillRR(ctx, 1074, 292, 104, 24, 5, '#0e2c22', '#33506b');
    text(ctx, '• • • •', 1126, 304.5, 15, COLORS.good, 'center', 800);
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        fillRR(ctx, 1078 + c * 34, 322 + r * 16, 28, 13, 3, '#2c4055', '#16222f');
      }
    }
    // symbol dial
    ctx.fillStyle = '#1c2a38';
    ctx.beginPath(); ctx.arc(1126, 440, 44, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.brass; ctx.lineWidth = 4; ctx.stroke();
    const symbols = ['★', '≈', '☾', '◆'];
    symbols.forEach((sym, i) => {
      const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
      text(ctx, sym, 1126 + Math.cos(a) * 30, 440 + Math.sin(a) * 30, 19,
        i === 0 ? COLORS.brass : COLORS.muted, 'center', 900);
    });
    text(ctx, '★', 1126, 440, 17, COLORS.paper, 'center', 900);
    drawPadlock(ctx, 1126, 512, 0.9, false);
  }
  plaque(ctx, doorOpen ? 'GALLERY DOOR OPEN ✓' : 'FINAL DOOR · KEYPAD + DIAL', 1126, 544 - 2);

  // railing silhouette
  ctx.strokeStyle = 'rgba(10,18,28,0.9)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(96, 540); ctx.lineTo(856, 540); ctx.stroke();
  ctx.lineWidth = 5;
  for (let x = 120; x <= 856; x += 52) {
    ctx.beginPath(); ctx.moveTo(x, 540); ctx.lineTo(x, 578); ctx.stroke();
  }
}

// --------------------------------------------------------------- item icons

/** Draw an inventory item icon centred at (cx, cy) inside a `size` box. */
export function drawItemIcon(ctx, itemId, cx, cy, size = 52) {
  const item = ITEMS[itemId];
  if (!item) return;
  const s = size / 52;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  const c = item.color;
  switch (item.icon) {
    case 'key': {
      ctx.strokeStyle = c; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(-11, -8, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4, -1); ctx.lineTo(17, 17); ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(10, 10); ctx.lineTo(17, 5);
      ctx.moveTo(16, 16); ctx.lineTo(22, 10);
      ctx.stroke();
      break;
    }
    case 'torch': {
      const lit = itemId === 'powered_uv';
      if (lit) glow(ctx, 14, -14, 34, '#8f7bff', 0.8);
      ctx.save();
      ctx.rotate(-0.6);
      fillRR(ctx, -9, -4, 18, 26, 4, '#33404c', '#141e28');
      fillRR(ctx, -12, -16, 24, 13, 4, lit ? '#8f7bff' : '#5d6b78', '#141e28');
      ctx.fillStyle = lit ? '#e6deff' : '#9fb4c4';
      ctx.beginPath(); ctx.arc(0, -16, 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (lit) {
        ctx.strokeStyle = 'rgba(183,166,255,0.9)'; ctx.lineWidth = 3;
        [[18, -22], [24, -10], [12, -26]].forEach(([lx, ly]) => {
          ctx.beginPath(); ctx.moveTo(8, -14); ctx.lineTo(lx, ly); ctx.stroke();
        });
      }
      break;
    }
    case 'battery': {
      [-11, 9].forEach((dx) => {
        fillRR(ctx, dx - 8, -14, 16, 32, 4, '#2c4055', '#141e28');
        fillRR(ctx, dx - 8, 2, 16, 16, 3, c, null);
        ctx.fillStyle = '#cfd6dd';
        ctx.fillRect(dx - 4, -19, 8, 5);
        text(ctx, '+', dx, -6, 13, '#ffffff', 'center', 900);
      });
      break;
    }
    case 'string': {
      ctx.strokeStyle = c; ctx.lineWidth = 4;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.ellipse(0, -6 + i * 8, 17 - i * 2, 8, 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(14, 12);
      ctx.bezierCurveTo(22, 18, 12, 22, 20, 24);
      ctx.stroke();
      break;
    }
    case 'book': case 'ledger': {
      fillRR(ctx, -16, -20, 32, 40, 4, c, 'rgba(0,0,0,0.5)');
      ctx.fillStyle = 'rgba(244,234,210,0.92)';
      ctx.fillRect(-11, -14, 22, 4);
      ctx.fillRect(-11, -6, 22, 3);
      ctx.fillRect(-11, 8, 22, 3);
      if (itemId === 'tide_ledger') {
        ctx.strokeStyle = '#bfe8dc'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let px = -10; px <= 10; px += 4) {
          const yy = 1 + Math.sin(px * 0.5) * 2.5;
          if (px === -10) ctx.moveTo(px, yy); else ctx.lineTo(px, yy);
        }
        ctx.stroke();
      }
      break;
    }
    case 'magnet': {
      ctx.strokeStyle = c; ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(0, -2, 14, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-14, -2); ctx.lineTo(-14, 12);
      ctx.moveTo(14, -2); ctx.lineTo(14, 12);
      ctx.stroke();
      ctx.fillStyle = '#eef3f7';
      ctx.fillRect(-19.5, 8, 11, 9);
      ctx.fillRect(8.5, 8, 11, 9);
      if (itemId === 'magnet_string') {
        ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.bezierCurveTo(-4, -24, 6, -26, 2, -30);
        ctx.stroke();
      }
      break;
    }
    case 'driver': {
      ctx.save();
      ctx.rotate(0.7);
      fillRR(ctx, -7, -2, 14, 24, 6, c, '#7d4a10');
      ctx.fillStyle = '#cfd6dd';
      ctx.fillRect(-2.5, -22, 5, 20);
      ctx.beginPath();
      ctx.moveTo(-4, -22); ctx.lineTo(4, -22); ctx.lineTo(0, -28);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      break;
    }
    case 'fuse': {
      fillRR(ctx, -20, -8, 40, 16, 7, c, '#8a7a5c');
      ctx.fillStyle = '#9aa5b1';
      ctx.fillRect(-24, -6, 6, 12);
      ctx.fillRect(18, -6, 6, 12);
      ctx.strokeStyle = '#a63d2e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.stroke();
      break;
    }
    case 'note': {
      ctx.save();
      ctx.rotate(-0.08);
      fillRR(ctx, -16, -20, 32, 40, 3, c, '#b8a888');
      const cols = [COLORS.red, COLORS.gold, COLORS.teal];
      cols.forEach((col, i) => {
        ctx.strokeStyle = col; ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-10, -10 + i * 11);
        ctx.bezierCurveTo(-2, -16 + i * 11, 2, -4 + i * 11, 10, -10 + i * 11);
        ctx.stroke();
      });
      ctx.restore();
      break;
    }
    default: {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------- HUD

export function hudButtons() {
  return [
    { id: 'hint', x: 954, y: 8, w: 104, h: 34 },
    { id: 'pause', x: 1066, y: 8, w: 44, h: 34 },
    { id: 'sound', x: 1118, y: 8, w: 74, h: 34 },
    { id: 'save', x: 1200, y: 8, w: 66, h: 34 },
  ];
}

export function roomTabRect(i) {
  return { x: 536 + i * 82, y: 8, w: 76, h: 34 };
}

export function inventorySlotRect(i) {
  return { x: 14 + i * 62, y: 632, w: 56, h: 64 };
}
export const INVENTORY_SLOTS = 10;

function drawHud(ctx, state, ui) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.hudH);
  g.addColorStop(0, '#1d2d3f');
  g.addColorStop(1, '#101a26');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudH);
  ctx.fillStyle = COLORS.brass;
  ctx.fillRect(0, VIEW.hudH - 2, VIEW.width, 2);

  // 1) tide timer
  const urgent = state.secondsLeft <= 180 && !state.ending;
  fillRR(ctx, 14, 8, 132, 34, 8, urgent ? '#4a1f16' : '#0e2c3f', urgent ? COLORS.bad : COLORS.line);
  text(ctx, '🌊', 34, 26, 17, COLORS.text, 'center');
  text(ctx, formatClock(state.secondsLeft), 96, 26, 22,
    urgent ? '#ffb3a0' : '#bfe8ff', 'center', 900);
  if (state.paused) text(ctx, 'PAUSED', 80, 52, 11, COLORS.brass, 'center', 900);

  // 2) room name + x/5
  fillRR(ctx, 154, 8, 216, 34, 8, '#16222f', COLORS.line);
  text(ctx, `${state.roomIndex + 1}/5 · ${ROOMS[state.roomIndex].name.toUpperCase()}`,
    262, 26, 15, COLORS.paper, 'center', 800);

  // 3) puzzles solved n/total + progress pips
  fillRR(ctx, 378, 8, 150, 34, 8, '#16222f', COLORS.line);
  text(ctx, `PUZZLES ${solvedCount(state)}/${PUZZLES.length}`, 453, 20, 15, COLORS.paper, 'center', 800);
  for (let i = 0; i < PUZZLES.length; i += 1) {
    ctx.fillStyle = i < solvedCount(state) ? COLORS.good : '#33506b';
    ctx.beginPath();
    ctx.arc(398 + i * 5.6, 34, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4) room map strip: 5 rooms, locked / unlocked / current
  ROOMS.forEach((room, i) => {
    const r = roomTabRect(i);
    const unlocked = roomUnlocked(state, i);
    const current = i === state.roomIndex;
    fillRR(ctx, r.x, r.y, r.w, r.h, 8,
      current ? '#6e5416' : unlocked ? '#22364a' : '#141e28',
      current ? COLORS.brass : COLORS.line);
    text(ctx, unlocked ? room.short : `🔒 ${room.short}`, r.x + r.w / 2, r.y + 13,
      12, current ? '#ffe9a8' : unlocked ? COLORS.paper : COLORS.muted, 'center', 800);
    text(ctx, unlocked ? (current ? '● here' : 'open') : 'sealed', r.x + r.w / 2, r.y + 27,
      10, current ? '#ffe9a8' : COLORS.muted, 'center', 700);
  });

  // 5) hint (tiered) 6) pause 7) sound 8) save indicator
  const labels = {
    hint: `💡 HINT (${state.hintsUsed})`,
    pause: state.paused ? '▶' : '❚❚',
    sound: ui.soundOn ? '🔊 ON' : '🔇 OFF',
    save: ui.savedFlash ? '✓ SAVED' : '💾 SAVE',
  };
  hudButtons().forEach((b) => {
    const hover = ui.hoverButton === b.id;
    fillRR(ctx, b.x, b.y, b.w, b.h, 8,
      b.id === 'hint' ? (hover ? '#8a6d2f' : '#6e5416') : hover ? '#2c4055' : '#16222f',
      b.id === 'hint' ? COLORS.brass : COLORS.line);
    text(ctx, labels[b.id], b.x + b.w / 2, b.y + b.h / 2 + 1,
      b.id === 'hint' ? 14 : 13, COLORS.paper, 'center', 800);
  });

  // objective line + selected item
  text(ctx, `Objective: ${objectiveText(state)}`, 16, 56, 14.5, '#ffe9a8', 'left', 700);
  const selected = state.selectedItem ? ITEMS[state.selectedItem].name : 'none — click an item, then a hotspot';
  text(ctx, `Selected: ${selected}`, 1264, 56, 13.5, COLORS.muted, 'right', 700);
}

// --------------------------------------------------------------------- dock

function drawDock(ctx, state, ui) {
  const g = ctx.createLinearGradient(0, VIEW.dockY, 0, VIEW.height);
  g.addColorStop(0, '#16222f');
  g.addColorStop(1, '#0d1520');
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.dockY, VIEW.width, VIEW.height - VIEW.dockY);
  ctx.fillStyle = COLORS.brass;
  ctx.fillRect(0, VIEW.dockY, VIEW.width, 2);

  text(ctx, `INVENTORY (${state.inventory.length}) — select item → click hotspot · two items = combine`,
    16, 614, 13, COLORS.muted, 'left', 700);
  for (let i = 0; i < INVENTORY_SLOTS; i += 1) {
    const r = inventorySlotRect(i);
    const itemId = state.inventory[i];
    const selected = itemId && state.selectedItem === itemId;
    const hover = ui.hoverSlot === i;
    fillRR(ctx, r.x, r.y, r.w, r.h, 10,
      selected ? '#4a3a14' : hover ? '#22364a' : '#101a26',
      selected ? COLORS.brass : COLORS.line);
    if (selected) glow(ctx, r.x + 28, r.y + 30, 40, '#ffd98a', 0.4);
    if (itemId) {
      drawItemIcon(ctx, itemId, r.x + 28, r.y + 26, 42);
      const SHORT = {
        brass_key: 'Brass Key', uv_torch: 'UV Torch', batteries: 'Batteries',
        powered_uv: 'UV Torch ✦', string: 'String', diary: 'Diary',
        clock_key: 'Wind Key', magnet: 'Magnet', magnet_string: 'Magnet+Str',
        iron_key: 'Iron Key', screwdriver: 'Driver', fuse: 'Fuse',
        wire_note: 'Diagram', tide_ledger: 'Ledger',
      };
      text(ctx, SHORT[itemId] ?? ITEMS[itemId].name, r.x + 28, r.y + 55, 9, COLORS.paper, 'center', 700);
    } else {
      text(ctx, '·', r.x + 28, r.y + 32, 18, '#33506b', 'center', 800);
    }
  }

  // examine log (last lines, wrapped)
  fillRR(ctx, 648, 604, 616, 104, 10, 'rgba(10,18,28,0.85)', COLORS.line);
  text(ctx, 'EXAMINE LOG', 666, 620, 12, COLORS.brass, 'left', 800);
  const lines = [];
  for (const entry of state.log.slice(-4)) {
    lines.push(...wrapText(ctx, entry, 580, 13.5));
  }
  lines.slice(-4).forEach((line, i, arr) => {
    const isLast = i === arr.length - 1;
    text(ctx, line, 666, 642 + i * 17, 13.5, isLast ? COLORS.text : COLORS.muted, 'left', isLast ? 650 : 500);
  });
}

// -------------------------------------------------------------------- scene

const ROOM_DRAW = [drawReadingRoom, drawChartRoom, drawClockGallery, drawPumpRoom, drawLampRoom];
const MODAL_PUZZLE = {
  keypad: 'desk_keypad', books: 'book_order', safe: 'wall_safe',
  riddle: 'diary_riddle', clock: 'clock_hands', fuse: 'fuse_rewire',
  radio: 'radio_word', dial: 'color_dial', door: 'final_door',
};

export function drawScene(ctx, state, ui) {
  drawBackdrop(ctx, state.roomIndex, ui.t);
  ROOM_DRAW[state.roomIndex](ctx, state, ui.t);

  // hotspot hover outline + name label; solved badges
  const roomId = ROOMS[state.roomIndex].id;
  for (const h of hotspotsFor(roomId, state)) {
    const puzzleId = h.puzzle ?? h.itemPuzzle ?? MODAL_PUZZLE[h.modal];
    if (puzzleId && state.solved.includes(puzzleId)) {
      drawCheckBadge(ctx, h.x + h.w - 6, h.y + 6);
    }
  }
  const hover = ui.hoverHotspot;
  if (hover && !ui.modal) {
    ctx.save();
    ctx.strokeStyle = COLORS.brass;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -ui.t * 30;
    rr(ctx, hover.x - 3, hover.y - 3, hover.w + 6, hover.h + 6, 12);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    plaque(ctx, hover.label.toUpperCase(), hover.x + hover.w / 2,
      Math.max(VIEW.sceneY + 6, hover.y - 32), COLORS.brass);
  }

  drawHud(ctx, state, ui);
  drawDock(ctx, state, ui);

  if (state.paused && !state.ending) {
    ctx.fillStyle = 'rgba(6,12,20,0.55)';
    ctx.fillRect(0, VIEW.sceneY, VIEW.width, VIEW.sceneH);
    text(ctx, '❚❚ PAUSED', 640, 300, 44, COLORS.paper, 'center', 900);
    text(ctx, 'The tide waits for no one — but it waits for you. Press P to resume.',
      640, 344, 17, COLORS.muted, 'center', 600);
  }
}
