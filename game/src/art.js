// The Lumen Archive — hand-drawn-feel 2D art on one canvas. Every room is a
// single eye-level frame: warm lamp pools on dark teal walls, saturated book
// spines, worn wood, dust in the light. Art is dense; text is not. The only
// words inside a room are clues you are meant to read (a plaque, four bright
// spines, a keypad, two dials, three weights).

export const W = 1280, H = 720;
export const SCENE = { x: 0, y: 58, w: 1280, h: 554 }; // HUD above, inventory below

const BOOK_COLOURS = ['#8e2f35', '#2e6b4f', '#1f7a7a', '#d9a441', '#6b4a8e',
  '#b23a3a', '#2c4a7c', '#a85b2a', '#3f7d5a', '#7a3b5e', '#c2a15a', '#27566b'];

// Deterministic little random, so shelves look the same every visit.
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function fill(c, style, x, y, w, h, r = 0) {
  c.fillStyle = style;
  if (r) { rr(c, x, y, w, h, r); c.fill(); } else c.fillRect(x, y, w, h);
}
function glow(c, x, y, r, strength = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,196,96,${0.55 * strength})`);
  g.addColorStop(0.35, `rgba(255,164,64,${0.28 * strength})`);
  g.addColorStop(1, 'rgba(255,150,50,0)');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function text(c, str, x, y, size, colour = '#f3e5c8', align = 'center', weight = '600') {
  c.fillStyle = colour;
  c.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(str, x, y);
}

// ---- shared room shell -----------------------------------------------------
function shell(c, seed = 7) {
  const wall = c.createLinearGradient(0, 58, 0, 612);
  wall.addColorStop(0, '#1b3a42'); wall.addColorStop(0.6, '#14303a'); wall.addColorStop(1, '#0d222b');
  fill(c, wall, 0, 58, W, 554);
  // wainscot line + panels
  fill(c, '#0a1c23', 0, 452, W, 6);
  const r = rng(seed);
  c.strokeStyle = 'rgba(217,164,65,0.13)'; c.lineWidth = 2;
  for (let x = 40; x < W; x += 160) { c.strokeRect(x, 90, 120, 340); }
  // floorboards, warm worn wood in perspective
  const floor = c.createLinearGradient(0, 458, 0, 612);
  floor.addColorStop(0, '#4a2f1c'); floor.addColorStop(1, '#6b4426');
  fill(c, floor, 0, 458, W, 154);
  c.strokeStyle = 'rgba(30,16,8,0.55)'; c.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    c.beginPath(); c.moveTo(i * 128, 612); c.lineTo(640 + (i - 5) * 74, 458); c.stroke();
  }
  for (let y = 478; y < 612; y += 26) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  void r;
  // rug: oxblood with a brass border, centre of the room
  c.beginPath();
  c.moveTo(330, 612); c.lineTo(950, 612); c.lineTo(860, 492); c.lineTo(420, 492); c.closePath();
  c.fillStyle = '#6e2730'; c.fill();
  c.strokeStyle = '#c9973f'; c.lineWidth = 3; c.stroke();
  c.beginPath();
  c.moveTo(380, 600); c.lineTo(900, 600); c.lineTo(830, 504); c.lineTo(450, 504); c.closePath();
  c.strokeStyle = 'rgba(201,151,63,0.5)'; c.lineWidth = 2; c.stroke();
}

function dust(c, t) {
  const r = rng(99);
  c.fillStyle = 'rgba(255,220,160,0.5)';
  for (let i = 0; i < 46; i++) {
    const x = r() * W, y = 90 + r() * 460;
    const drift = Math.sin(t / 2600 + i * 1.7) * 9;
    c.globalAlpha = 0.12 + 0.25 * (0.5 + 0.5 * Math.sin(t / 900 + i * 2.3));
    c.beginPath(); c.arc(x + drift, y + Math.cos(t / 3200 + i) * 6, 1.6, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}

// A row of book spines: varied heights, saturated cloth colours, gilt bands.
function bookRow(c, x, y, w, h, seed, bright = null) {
  const r = rng(seed);
  let cx = x;
  while (cx < x + w - 14) {
    const bw = 16 + r() * 20, bh = h * (0.82 + r() * 0.18);
    const col = BOOK_COLOURS[Math.floor(r() * BOOK_COLOURS.length)];
    fill(c, col, cx, y + h - bh, bw - 2, bh, 2);
    fill(c, 'rgba(255,225,160,0.75)', cx + 2, y + h - bh + 8, bw - 6, 2);
    fill(c, 'rgba(255,225,160,0.5)', cx + 2, y + h - 14, bw - 6, 2);
    fill(c, 'rgba(0,0,0,0.22)', cx + bw - 5, y + h - bh, 3, bh);
    cx += bw;
  }
  if (bright) { // four named spines standing proud of the row
    const names = [['RED', '#c03a36'], ['GOLD', '#d9a441'], ['TEAL', '#1f8a8a'], ['VIOLET', '#7a55a8']];
    names.forEach(([name, col], i) => {
      const bx = bright.x + i * 58;
      fill(c, col, bx, bright.y, 50, bright.h, 4);
      fill(c, 'rgba(255,240,200,0.9)', bx + 4, bright.y + 12, 42, 3);
      fill(c, 'rgba(255,240,200,0.9)', bx + 4, bright.y + bright.h - 16, 42, 3);
      c.save();
      c.translate(bx + 25, bright.y + bright.h / 2);
      c.rotate(-Math.PI / 2);
      text(c, name, 0, 0, 19, '#fff6dd', 'center', '700');
      c.restore();
    });
  }
}

function shelfUnit(c, x, y, w, h, seed, rows = 4, bright = null) {
  fill(c, '#3c2513', x - 8, y - 8, w + 16, h + 16, 6);
  fill(c, '#54341c', x, y, w, h, 3);
  const rh = h / rows;
  for (let i = 0; i < rows; i++) {
    const ry = y + i * rh;
    fill(c, '#241608', x + 6, ry + 4, w - 12, rh - 10);
    bookRow(c, x + 10, ry + 8, w - 20, rh - 20, seed + i * 31,
      bright && i === bright.row ? { x: x + bright.dx, y: ry + 10, h: rh - 24 } : null);
    fill(c, '#6b4426', x + 2, ry + rh - 8, w - 4, 8, 2);
  }
  const shade = c.createLinearGradient(x, y, x + w, y);
  shade.addColorStop(0, 'rgba(0,0,0,0.35)'); shade.addColorStop(0.5, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.3)');
  fill(c, shade, x, y, w, h);
}

function lamp(c, x, y, s = 1, strength = 1) {
  glow(c, x, y - 34 * s, 230 * s, strength);
  // stem, shade (emerald glass, brass rim), warm bulb
  fill(c, '#8a6420', x - 4 * s, y - 30 * s, 8 * s, 34 * s);
  fill(c, '#6e4f16', x - 26 * s, y + 2 * s, 52 * s, 8 * s, 4 * s);
  c.beginPath();
  c.moveTo(x - 52 * s, y - 26 * s); c.quadraticCurveTo(x, y - 78 * s, x + 52 * s, y - 26 * s);
  c.closePath();
  const shade = c.createLinearGradient(x - 52 * s, y, x + 52 * s, y);
  shade.addColorStop(0, '#14532d'); shade.addColorStop(0.5, '#2e7d4f'); shade.addColorStop(1, '#0f4023');
  c.fillStyle = shade; c.fill();
  c.strokeStyle = '#d9a441'; c.lineWidth = 3 * s; c.stroke();
  const bulb = c.createRadialGradient(x, y - 24 * s, 0, x, y - 24 * s, 34 * s);
  bulb.addColorStop(0, `rgba(255,236,180,${0.95 * strength})`);
  bulb.addColorStop(1, 'rgba(255,180,80,0)');
  c.fillStyle = bulb;
  c.beginPath(); c.ellipse(x, y - 22 * s, 46 * s, 20 * s, 0, 0, 7); c.fill();
}

function stormWindow(c, x, y, w, h, t) {
  // arched window: night storm, moon, lighthouse beam over black water
  c.save();
  c.beginPath();
  c.moveTo(x, y + h); c.lineTo(x, y + w / 2);
  c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  c.lineTo(x + w, y + h); c.closePath(); c.clip();
  const sky = c.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#0b2233'); sky.addColorStop(0.7, '#16394d'); sky.addColorStop(1, '#0a1a26');
  fill(c, sky, x, y, w, h);
  // moon behind cloud
  glow(c, x + w * 0.72, y + 74, 90, 0.5);
  c.fillStyle = '#f4ead0';
  c.beginPath(); c.arc(x + w * 0.72, y + 74, 30, 0, 7); c.fill();
  c.fillStyle = 'rgba(16,42,58,0.85)';
  c.beginPath(); c.ellipse(x + w * 0.6, y + 88, 86, 24, 0, 0, 7); c.fill();
  c.beginPath(); c.ellipse(x + w * 0.85, y + 52, 70, 20, 0, 0, 7); c.fill();
  // sea + lighthouse silhouette with a sweeping beam
  fill(c, '#08161f', x, y + h - 84, w, 84);
  c.strokeStyle = 'rgba(180,220,235,0.35)'; c.lineWidth = 2;
  const r = rng(5);
  for (let i = 0; i < 9; i++) {
    const wy = y + h - 70 + r() * 56, wx = x + r() * (w - 50);
    c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + 26 + r() * 30, wy); c.stroke();
  }
  const lx = x + w * 0.2, ly = y + h - 84;
  c.fillStyle = '#0d0f12';
  c.beginPath();
  c.moveTo(lx - 17, ly); c.lineTo(lx - 10, ly - 118); c.lineTo(lx + 10, ly - 118); c.lineTo(lx + 17, ly);
  c.closePath(); c.fill();
  fill(c, '#e8e2d2', lx - 13, ly - 84, 26, 15);
  fill(c, '#0d0f12', lx - 12, ly - 140, 24, 22, 3);
  const beamA = Math.sin(t / 2400) * 0.22;
  c.save(); c.translate(lx, ly - 129); c.rotate(beamA);
  const beam = c.createLinearGradient(0, 0, w * 0.95, 0);
  beam.addColorStop(0, 'rgba(255,240,190,0.75)'); beam.addColorStop(1, 'rgba(255,240,190,0)');
  c.fillStyle = beam;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.95, -34); c.lineTo(w * 0.95, 40); c.closePath(); c.fill();
  c.restore();
  c.fillStyle = '#ffe9a8';
  c.beginPath(); c.arc(lx, ly - 129, 7, 0, 7); c.fill();
  // rain, slanted
  c.strokeStyle = 'rgba(190,220,235,0.4)'; c.lineWidth = 1.6;
  const rr2 = rng(17);
  for (let i = 0; i < 70; i++) {
    const rx = x + rr2() * w, ry = y + ((rr2() * h + t / 6) % h);
    c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 7, ry + 20); c.stroke();
  }
  c.restore();
  // frame + mullions
  c.strokeStyle = '#4a2f1c'; c.lineWidth = 12;
  c.beginPath();
  c.moveTo(x, y + h); c.lineTo(x, y + w / 2);
  c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  c.lineTo(x + w, y + h); c.stroke();
  c.lineWidth = 6;
  c.beginPath(); c.moveTo(x + w / 2, y + 6); c.lineTo(x + w / 2, y + h); c.stroke();
  c.beginPath(); c.moveTo(x + 4, y + h * 0.52); c.lineTo(x + w - 4, y + h * 0.52); c.stroke();
  fill(c, '#54341c', x - 14, y + h, w + 28, 14, 3);
}

function painting(c, x, y, w, h) {
  fill(c, '#8a6420', x - 8, y - 8, w + 16, h + 16, 4);
  fill(c, '#12303c', x, y, w, h);
  // a tiny reading room inside the painting, its lamp lit
  fill(c, '#3c2513', x + w * 0.56, y + 12, w * 0.4, h - 36, 3);
  bookRow(c, x + w * 0.58, y + 18, w * 0.36, h * 0.34, 41);
  bookRow(c, x + w * 0.58, y + h * 0.56, w * 0.36, h * 0.34, 43);
  glow(c, x + w * 0.34, y + h * 0.52, 52, 0.9);
  fill(c, '#2e7d4f', x + w * 0.24, y + h * 0.44, w * 0.2, 12, 6);
  fill(c, '#3c2513', x + w * 0.12, y + h * 0.72, w * 0.44, 8);
  fill(c, '#0d222b', x + 12, y + 12, w * 0.2, h * 0.5, 8);
  c.fillStyle = '#f4ead0';
  c.beginPath(); c.arc(x + 12 + w * 0.13, y + 30, 8, 0, 7); c.fill();
}

function door(c, x, y, w, h, opts = {}) {
  fill(c, '#2c1a0c', x - 10, y - 10, w + 20, h + 10, 6);
  const wood = c.createLinearGradient(x, y, x + w, y);
  wood.addColorStop(0, '#5a3a20'); wood.addColorStop(0.5, '#6e4828'); wood.addColorStop(1, '#4a2f1a');
  fill(c, wood, x, y, w, h, 4);
  c.strokeStyle = 'rgba(217,164,65,0.45)'; c.lineWidth = 3;
  c.strokeRect(x + 18, y + 22, w - 36, h * 0.4);
  c.strokeRect(x + 18, y + h * 0.55, w - 36, h * 0.36);
  if (opts.dawn) { // light under and around the last door
    glow(c, x + w / 2, y + h, w, 0.8);
    fill(c, 'rgba(255,214,140,0.9)', x + 4, y + h - 5, w - 8, 5);
    fill(c, 'rgba(255,214,140,0.55)', x + w / 2 - 2, y + 6, 4, h - 12);
  }
  // knob(s)
  const knob = (kx, ky, col) => {
    c.fillStyle = col; c.beginPath(); c.arc(kx, ky, 11, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath(); c.arc(kx - 3, ky - 3, 3.5, 0, 7); c.fill();
  };
  if (opts.twin) { knob(x + w / 2 - 34, y + h * 0.52, '#d9a441'); knob(x + w / 2 + 34, y + h * 0.52, '#cfd6da'); }
  else knob(x + w - 30, y + h * 0.52, '#d9a441');
}

function keypad(c, x, y, entered = '') {
  fill(c, '#241608', x - 6, y - 6, 104, 172, 10);
  const brass = c.createLinearGradient(x, y, x + 92, y + 160);
  brass.addColorStop(0, '#c9973f'); brass.addColorStop(1, '#8a6420');
  fill(c, brass, x, y, 92, 160, 8);
  fill(c, '#10262e', x + 10, y + 10, 72, 30, 4);
  text(c, entered.padEnd(4, '·').split('').join(' '), x + 46, y + 26, 21, '#ffd98a', 'center', '700');
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⏎'];
  keys.forEach((k, i) => {
    const kx = x + 10 + (i % 3) * 26, ky = y + 50 + Math.floor(i / 3) * 27;
    fill(c, '#2c1a0c', kx, ky, 22, 22, 4);
    text(c, k, kx + 11, ky + 12, 14, '#f3e5c8', 'center', '700');
  });
}

function desk(c, x, y, w) {
  // top, body, drawers; papers and a stack of books live on it
  fill(c, '#3c2513', x, y + 26, w, 96, 4);
  fill(c, '#6e4828', x - 14, y, w + 28, 30, 5);
  fill(c, 'rgba(255,210,140,0.18)', x - 14, y, w + 28, 8, 4);
  for (const dx of [x + 22, x + w - 150]) {
    fill(c, '#54341c', dx, y + 42, 128, 64, 4);
    c.strokeStyle = 'rgba(217,164,65,0.5)'; c.lineWidth = 2; c.strokeRect(dx + 6, y + 48, 116, 52);
    c.fillStyle = '#d9a441'; c.beginPath(); c.arc(dx + 64, y + 74, 6, 0, 7); c.fill();
  }
  // papers
  c.save(); c.translate(x + w * 0.34, y - 4); c.rotate(-0.06);
  fill(c, '#efe3c6', -52, -8, 104, 16, 2);
  c.strokeStyle = 'rgba(90,70,40,0.6)'; c.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-42, -3 + i * 5); c.lineTo(38 - i * 14, -3 + i * 5); c.stroke(); }
  c.restore();
  // book stack
  const stack = [['#8e2f35', 96], ['#1f7a7a', 84], ['#d9a441', 70]];
  stack.forEach(([col, bw], i) => fill(c, col, x + w - 60 - bw / 2, y - 14 - i * 15, bw, 14, 3));
}

function clockFace(c, x, y, r, hour, minute, label = '') {
  c.fillStyle = '#2c1a0c'; c.beginPath(); c.arc(x, y, r + 9, 0, 7); c.fill();
  c.fillStyle = '#d9a441'; c.beginPath(); c.arc(x, y, r + 4, 0, 7); c.fill();
  c.fillStyle = '#f2e7cd'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.fillStyle = '#3a2a16';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.beginPath();
    c.arc(x + Math.sin(a) * r * 0.84, y - Math.cos(a) * r * 0.84, i % 3 === 0 ? 4 : 2, 0, 7);
    c.fill();
  }
  const ha = ((hour % 12) + minute / 60) / 12 * Math.PI * 2;
  const ma = minute / 60 * Math.PI * 2;
  c.strokeStyle = '#241608'; c.lineCap = 'round';
  c.lineWidth = Math.max(4, r * 0.07);
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ha) * r * 0.52, y - Math.cos(ha) * r * 0.52); c.stroke();
  c.lineWidth = Math.max(3, r * 0.045);
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ma) * r * 0.78, y - Math.cos(ma) * r * 0.78); c.stroke();
  c.fillStyle = '#8a6420'; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill();
  if (label) text(c, label, x, y + r + 26, 17, '#e8d9b8');
}

function highlight(c, box, t) {
  const pulse = 0.65 + 0.35 * Math.sin(t / 280);
  c.strokeStyle = `rgba(255,205,110,${pulse})`;
  c.lineWidth = 3.5;
  rr(c, box.x - 5, box.y - 5, box.w + 10, box.h + 10, 10); c.stroke();
  glow(c, box.x + box.w / 2, box.y + box.h / 2, Math.max(box.w, box.h) * 0.75, 0.35 * pulse);
}

// Hotspots per room (scene coordinates). `label` is the hover tooltip.
export const HOTSPOTS = {
  reading: [
    { target: 'window', label: 'Storm window', x: 64, y: 104, w: 252, h: 356 },
    { target: 'painting', label: 'Painting', x: 356, y: 98, w: 226, h: 166 },
    { target: 'plaque', label: 'Brass plaque', x: 380, y: 292, w: 198, h: 58 },
    { target: 'desk', label: 'Reading desk', x: 300, y: 462, w: 380, h: 138 },
    { target: 'keypad', label: 'Brass keypad', x: 742, y: 286, w: 104, h: 172 },
    { target: 'cabinet', label: 'Glass cabinet', x: 918, y: 420, w: 300, h: 142 },
    { target: 'books', label: 'Bookshelf', x: 918, y: 92, w: 300, h: 318 },
  ],
  stacks: [
    { target: 'books', label: 'Four bright spines', x: 430, y: 196, w: 420, h: 118 },
    { target: 'catalogue', label: 'Catalogue desk', x: 420, y: 440, w: 440, h: 150 },
    { target: 'gate', label: 'Silver gate', x: 1010, y: 130, w: 200, h: 432 },
    { target: 'window', label: 'High window', x: 96, y: 104, w: 180, h: 300 },
  ],
  clock: [
    { target: 'clock-case', label: 'Clock case', x: 120, y: 150, w: 210, h: 412 },
    { target: 'great-clock', label: 'The great clock', x: 470, y: 110, w: 340, h: 452 },
    { target: 'safe', label: 'Dial safe', x: 920, y: 300, w: 270, h: 262 },
    { target: 'painting', label: 'Stopped clocks', x: 880, y: 104, w: 320, h: 150 },
  ],
  mirror: [
    { target: 'writing-slope', label: 'Writing slope', x: 120, y: 440, w: 320, h: 150 },
    { target: 'mirror-stand', label: 'Mirror stand', x: 540, y: 250, w: 220, h: 312 },
    { target: 'window', label: 'Storm window', x: 950, y: 104, w: 240, h: 340 },
    { target: 'books', label: 'Bookshelf', x: 90, y: 110, w: 260, h: 300 },
  ],
  vault: [
    { target: 'scale', label: 'Ledger scale', x: 110, y: 300, w: 380, h: 262 },
    { target: 'twin-door', label: 'The last door', x: 520, y: 104, w: 240, h: 458 },
    { target: 'ledger', label: 'The great ledger', x: 880, y: 360, w: 300, h: 202 },
    { target: 'books', label: 'Ledger shelves', x: 880, y: 104, w: 320, h: 230 },
  ],
};

// ---- the five rooms ---------------------------------------------------------
function roomReading(c, s, t, o) {
  shell(c, 7);
  stormWindow(c, 70, 110, 240, 350, t);
  painting(c, 364, 106, 210, 150);
  // plaque, the clue in plain sight
  fill(c, '#8a6420', 380, 292, 198, 58, 6);
  fill(c, '#c9973f', 386, 298, 186, 46, 4);
  text(c, 'FIRST LIT · 1847', 479, 322, 23, '#2c1a0c', 'center', '700');
  door(c, 612, 118, 150, 444);
  keypad(c, 748, 292, o.keypadEntry ?? '');
  shelfUnit(c, 926, 100, 284, 308, 23, 3);
  // glass cabinet under the shelf
  fill(c, '#3c2513', 918, 420, 300, 142, 5);
  fill(c, 'rgba(150,210,215,0.16)', 932, 432, 272, 96, 4);
  c.strokeStyle = '#8a6420'; c.lineWidth = 3; c.strokeRect(932, 432, 272, 96);
  c.beginPath(); c.moveTo(1068, 432); c.lineTo(1068, 528); c.stroke();
  bookRow(c, 946, 452, 240, 68, 77);
  c.fillStyle = '#d9a441';
  c.beginPath(); c.arc(1056, 482, 6, 0, 7); c.fill();
  c.beginPath(); c.arc(1080, 482, 6, 0, 7); c.fill();
  desk(c, 316, 478, 348);
  lamp(c, 452, 470, 1.15, o.lamp);
  // a lit candle on the desk once you have made one (cover shot included)
  if (s.inventory.includes('lit-candle') || o.shot) {
    glow(c, 548, 442, 90, 0.8 * o.lamp);
    fill(c, '#e8dcc0', 540, 448, 16, 30, 3);
    c.fillStyle = '#ffb84d';
    c.beginPath(); c.ellipse(548, 440, 6, 11 + Math.sin(t / 140) * 2, 0, 0, 7); c.fill();
    c.fillStyle = '#fff0c0';
    c.beginPath(); c.ellipse(548, 444, 3, 6, 0, 0, 7); c.fill();
  }
}

function roomStacks(c, s, t, o) {
  shell(c, 11);
  shelfUnit(c, 60, 96, 300, 466, 31, 5);
  shelfUnit(c, 400, 96, 480, 330, 47, 3, { row: 1, dx: 104 });
  // catalogue card on the middle shelf edge
  fill(c, '#efe3c6', 566, 330, 148, 40, 3);
  text(c, 'RED · GOLD · TEAL · VIOLET', 640, 351, 14.5, '#5a3a20', 'center', '700');
  // silver gate, right
  fill(c, '#1c2b33', 1018, 138, 184, 424);
  c.strokeStyle = '#aeb9be'; c.lineWidth = 7;
  for (let x = 1042; x <= 1180; x += 34) { c.beginPath(); c.moveTo(x, 146); c.lineTo(x, 554); c.stroke(); }
  c.lineWidth = 9;
  c.beginPath(); c.moveTo(1018, 250); c.lineTo(1202, 250); c.stroke();
  c.beginPath(); c.moveTo(1018, 452); c.lineTo(1202, 452); c.stroke();
  c.fillStyle = '#cfd6da'; c.beginPath(); c.arc(1036, 356, 15, 0, 7); c.fill();
  fill(c, '#5a6a70', 1031, 350, 10, 13, 3);
  desk(c, 452, 470, 376);
  lamp(c, 640, 462, 1.1, o.lamp);
  // card catalogue drawers under the desk top
  for (let i = 0; i < 4; i++) {
    fill(c, '#efe3c6', 486 + i * 84, 512, 66, 26, 2);
    text(c, 'Aa–Zz', 519 + i * 84, 526, 13, '#5a3a20');
  }
}

function roomClock(c, s, t, o) {
  shell(c, 13);
  // tall case clock, left
  fill(c, '#3c2513', 132, 150, 186, 412, 6);
  fill(c, '#54341c', 146, 164, 158, 384, 4);
  clockFace(c, 225, 252, 62, 11, 47);
  fill(c, 'rgba(150,210,215,0.14)', 172, 340, 106, 188, 4);
  c.strokeStyle = '#8a6420'; c.lineWidth = 3; c.strokeRect(172, 340, 106, 188);
  c.strokeStyle = '#d9a441'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(225, 352); c.lineTo(225 + Math.sin(t / 1000) * 4, 486); c.stroke();
  c.fillStyle = '#d9a441'; c.beginPath(); c.arc(225 + Math.sin(t / 1000) * 4, 498, 20, 0, 7); c.fill();
  // the great clock, centre — stopped at 11:47 like all the others
  fill(c, '#2c1a0c', 486, 104, 308, 458, 10);
  fill(c, '#54341c', 502, 120, 276, 426, 6);
  clockFace(c, 640, 300, 128, 11, 47);
  text(c, '11 : 47', 640, 478, 30, '#ffd98a', 'center', '700');
  fill(c, '#3c2513', 566, 504, 148, 30, 4);
  c.fillStyle = '#d9a441'; c.beginPath(); c.arc(640, 519, 7, 0, 7); c.fill();
  // wall of smaller stopped clocks
  clockFace(c, 930, 178, 44, 11, 47);
  clockFace(c, 1046, 166, 36, 11, 47);
  clockFace(c, 1146, 186, 48, 11, 47);
  // dial safe, right: two brass dials, hour and minute
  fill(c, '#22303a', 928, 308, 254, 254, 10);
  c.strokeStyle = '#8a6420'; c.lineWidth = 4; rr(c, 928, 308, 254, 254, 10); c.stroke();
  const dial = (x, y, val, label) => {
    c.fillStyle = '#c9973f'; c.beginPath(); c.arc(x, y, 52, 0, 7); c.fill();
    c.fillStyle = '#10262e'; c.beginPath(); c.arc(x, y, 42, 0, 7); c.fill();
    text(c, String(val), x, y + 1, 36, '#ffd98a', 'center', '700');
    text(c, label, x, y + 74, 15, '#e8d9b8');
    c.fillStyle = '#f3e5c8';
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      c.beginPath(); c.arc(x + Math.sin(a) * 47, y - Math.cos(a) * 47, 2.2, 0, 7); c.fill();
    }
  };
  dial(1000, 412, o.dialHour ?? 11, 'HOUR');
  dial(1112, 412, o.dialMinute ?? 47, 'MINUTE');
  fill(c, '#8a6420', 1032, 508, 48, 14, 6);
  fill(c, '#3c2513', 812, 512, 88, 52, 4);
  fill(c, '#54341c', 804, 504, 104, 12, 3);
  lamp(c, 856, 500, 0.9, o.lamp);
}

function roomMirror(c, s, t, o) {
  shell(c, 19);
  shelfUnit(c, 96, 118, 248, 292, 53, 3);
  stormWindow(c, 958, 112, 228, 332, t);
  // writing slope, left foreground
  desk(c, 140, 468, 300);
  c.save(); c.translate(336, 456); c.rotate(-0.13);
  fill(c, '#6e4828', -96, -14, 192, 26, 4);
  fill(c, '#efe3c6', -78, -20, 156, 18, 2);
  c.restore();
  lamp(c, 182, 452, 1.05, o.lamp);
  // the beam: lamp -> mirror -> brass eye
  const mirrorOn = s.inventory.includes('polished-mirror') || o.shot;
  const mx = 650, my = 330;
  if (mirrorOn) {
    const beam = (x1, y1, x2, y2) => {
      const g = c.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, 'rgba(255,226,150,0.95)'); g.addColorStop(1, 'rgba(255,190,90,0.55)');
      c.strokeStyle = g; c.lineCap = 'round';
      c.lineWidth = 13; c.globalAlpha = 0.35;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      c.lineWidth = 5; c.globalAlpha = 0.95;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      c.globalAlpha = 1;
    };
    beam(200, 424, mx, my);
    beam(mx, my, 884, 238);
    glow(c, mx, my, 110, 0.8 * o.lamp);
    glow(c, 884, 238, 80, 0.9 * o.lamp);
  }
  // mirror stand
  fill(c, '#3c2513', mx - 12, my + 60, 24, 168);
  fill(c, '#54341c', mx - 74, my + 224, 148, 16, 4);
  c.save(); c.translate(mx, my); c.rotate(-Math.PI / 4);
  fill(c, '#8a6420', -66, -66, 132, 132, 10);
  const glass = c.createLinearGradient(-58, -58, 58, 58);
  glass.addColorStop(0, '#eaf6f8'); glass.addColorStop(0.5, '#a8ccd4'); glass.addColorStop(1, '#d7ecee');
  fill(c, mirrorOn ? glass : '#33505a', -56, -56, 112, 112, 6);
  if (mirrorOn) {
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(-40, 34); c.lineTo(18, -44); c.stroke();
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(-14, 44); c.lineTo(40, -30); c.stroke();
  }
  c.restore();
  if (mirrorOn) text(c, '45°', mx + 4, my + 196, 24, '#ffd98a', 'center', '700');
  // brass eye on the wall, opened by the beam
  c.fillStyle = '#c9973f'; c.beginPath(); c.arc(884, 238, 34, 0, 7); c.fill();
  c.fillStyle = mirrorOn ? '#ffe9a8' : '#10262e';
  c.beginPath(); c.ellipse(884, 238, 22, mirrorOn ? 13 : 4, 0, 0, 7); c.fill();
  c.fillStyle = '#241608'; c.beginPath(); c.arc(884, 238, 6, 0, 7); c.fill();
  // prism on a plinth, catching colour
  fill(c, '#3c2513', 806, 470, 90, 92, 4);
  c.beginPath();
  c.moveTo(851, 388); c.lineTo(892, 466); c.lineTo(810, 466); c.closePath();
  const prism = c.createLinearGradient(810, 388, 892, 466);
  prism.addColorStop(0, 'rgba(190,230,245,0.95)'); prism.addColorStop(1, 'rgba(120,180,220,0.75)');
  c.fillStyle = prism; c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2; c.stroke();
  const rainbow = ['#e05a4e', '#e89b3c', '#e8d44d', '#4fae62', '#4d7fc9'];
  rainbow.forEach((col, i) => {
    c.strokeStyle = col; c.globalAlpha = 0.55; c.lineWidth = 4;
    c.beginPath(); c.moveTo(880, 446 + i * 4); c.lineTo(946, 470 + i * 9); c.stroke();
  });
  c.globalAlpha = 1;
}

function roomVault(c, s, t, o) {
  shell(c, 29);
  shelfUnit(c, 888, 112, 304, 222, 61, 2);
  door(c, 540, 112, 200, 450, { twin: true, dawn: true });
  text(c, 'BRASS · SILVER', 640, 86, 17, '#e8d9b8', 'center', '700');
  // the great ledger on a lectern, right
  fill(c, '#3c2513', 996, 470, 28, 92);
  fill(c, '#54341c', 936, 556, 148, 14, 4);
  c.save(); c.translate(1010, 428); c.rotate(-0.1);
  fill(c, '#6e2730', -118, -34, 236, 76, 6);
  fill(c, '#efe3c6', -106, -26, 100, 60, 3);
  fill(c, '#f6ecd4', 6, -26, 100, 60, 3);
  c.strokeStyle = 'rgba(90,70,40,0.65)'; c.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    c.beginPath(); c.moveTo(-94, -12 + i * 13); c.lineTo(-20 - (i % 2) * 22, -12 + i * 13); c.stroke();
    c.beginPath(); c.moveTo(18, -12 + i * 13); c.lineTo(92 - (i % 2) * 18, -12 + i * 13); c.stroke();
  }
  c.strokeStyle = '#c9973f'; c.lineWidth = 3; c.strokeRect(-118, -34, 236, 76);
  c.restore();
  glow(c, 1010, 420, 150, 0.55 * o.lamp);
  // ledger scale, left: ledger pan vs weights 1 · 2 · 4
  const sx = 300, sy = 330;
  fill(c, '#54341c', sx - 16, sy, 32, 196);
  fill(c, '#3c2513', sx - 92, sy + 192, 184, 18, 4);
  c.strokeStyle = '#c9973f'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(sx - 168, sy + 6); c.lineTo(sx + 168, sy + 6); c.stroke();
  c.fillStyle = '#d9a441'; c.beginPath(); c.arc(sx, sy + 6, 13, 0, 7); c.fill();
  const pan = (px, draw) => {
    c.strokeStyle = 'rgba(217,164,65,0.85)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(px, sy + 8); c.lineTo(px - 56, sy + 92); c.stroke();
    c.beginPath(); c.moveTo(px, sy + 8); c.lineTo(px + 56, sy + 92); c.stroke();
    c.beginPath(); c.ellipse(px, sy + 96, 72, 15, 0, 0, Math.PI); c.closePath();
    c.fillStyle = '#a87c2a'; c.fill();
    draw(px, sy + 92);
  };
  pan(sx - 168, (px, py) => { // the ledger, weighing 7
    fill(c, '#6e2730', px - 46, py - 40, 92, 40, 4);
    fill(c, '#efe3c6', px - 40, py - 34, 80, 8, 2);
    text(c, '7', px, py - 58, 26, '#ffd98a', 'center', '700');
  });
  pan(sx + 168, (px, py) => { // weights on the pan
    const on = o.weights ?? [1, 2, 4];
    const spots = { 1: [-44, 30, 34], 2: [-8, 38, 44], 4: [34, 46, 56] };
    for (const wgt of [1, 2, 4]) {
      const [dx, ww, hh] = spots[wgt];
      const placed = on.includes(wgt);
      const wx = placed ? px + dx : sx + 60 + wgt * 34;
      const wy = placed ? py - hh : 566 - hh;
      fill(c, placed ? '#8a6420' : '#5a4a30', wx - ww / 2, wy, ww, hh, 5);
      fill(c, '#d9a441', wx - 8, wy - 9, 16, 10, 4);
      text(c, String(wgt), wx, wy + hh / 2 + 1, 20, '#fff0c8', 'center', '700');
    }
  });
  lamp(c, 150, 576, 0.85, o.lamp);
}

// Draw the current room. `o`: { lamp (0..1 flicker), hover (hotspot|null),
// keypadEntry, dialHour, dialMinute, weights, shot (preset screenshot state) }
export function drawScene(c, s, t, o = {}) {
  const opts = { lamp: 1, ...o };
  const rooms = { reading: roomReading, stacks: roomStacks, clock: roomClock,
                  mirror: roomMirror, vault: roomVault };
  (rooms[s.room] ?? roomReading)(c, s, t, opts);
  dust(c, t);
  // vignette: the corners of the room stay in shadow
  const v = c.createRadialGradient(640, 340, 380, 640, 340, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,10,14,0.55)');
  fill(c, v, 0, 58, W, 554);
  if (opts.hover) highlight(c, opts.hover, t);
}
