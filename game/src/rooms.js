// rooms.js — hotspot layout for the five rooms of The Lumen Archive.
// Coordinates are in the 1280x720 logical canvas. The scene band is
// y 68..592 (HUD above, inventory/log below). render.js draws each prop
// inside its hotspot rect, so what the player sees is what they can click.

export const VIEW = { width: 1280, height: 720, hudH: 68, sceneY: 68, sceneH: 524, dockY: 592 };

// modal: which modal a click opens (see modals.js)
// puzzle: puzzle attempted on click when there is no modal
// itemPuzzle: puzzle that needs the selected inventory item used on it
// visibleWhen / hiddenWhen: puzzle ids gating the hotspot's existence
export const HOTSPOTS = {
  reading: [
    {
      id: 'window', label: 'Storm Window', x: 296, y: 92, w: 112, h: 168,
      inspect: 'Rain, black sea, and the tide already over the causeway. No way out but up.',
    },
    {
      id: 'painting', label: 'Lighthouse Painting', x: 436, y: 88, w: 368, h: 204,
      puzzle: 'painting_digits',
      inspect: 'A lighthouse in a gale. Brass plate: FIRST LIT 1847.',
    },
    {
      id: 'cabinet', label: 'Glass Cabinet (brass lock)', x: 64, y: 150, w: 214, h: 364,
      itemPuzzle: 'cabinet_unlock',
      inspect: 'Behind glass: a UV torch, batteries, waxed string. Brass lock.',
    },
    {
      id: 'desk', label: 'Keeper Desk', x: 348, y: 408, w: 540, h: 128,
      inspect: 'Charts, a cold cup of tea, and one locked drawer with a keypad.',
    },
    {
      id: 'keypad', label: 'Desk Keypad Lock', x: 748, y: 330, w: 128, h: 96,
      modal: 'keypad',
      inspect: 'Four-digit keypad on the desk drawer.',
    },
    {
      id: 'bookshelf', label: 'Bookshelf', x: 972, y: 112, w: 248, h: 404,
      inspect: 'A century of tide tables. Four coloured books sit proud of the row.',
    },
    {
      id: 'books', label: 'Coloured Books R G T V', x: 992, y: 196, w: 208, h: 104,
      modal: 'books',
      inspect: 'RED, GOLD, TEAL and VIOLET spines, shelved in the wrong order.',
    },
    {
      id: 'lever', label: 'Shelf Lever', x: 1016, y: 330, w: 160, h: 84,
      puzzle: 'sliding_shelf', visibleWhen: 'book_order', hiddenWhen: 'sliding_shelf',
      inspect: 'A brass lever, revealed behind the coloured books.',
    },
    {
      id: 'safe', label: 'Wall Safe (4-digit)', x: 1004, y: 322, w: 184, h: 164,
      modal: 'safe', visibleWhen: 'sliding_shelf',
      inspect: 'A wall safe behind the sliding shelf. Four-digit dial.',
    },
    {
      id: 'rug', label: 'Tide Rug', x: 430, y: 548, w: 420, h: 40,
      inspect: 'Woven waves. Damp at the edges already.',
    },
  ],
  chart: [
    {
      id: 'shelves', label: 'Chart Tubes', x: 56, y: 112, w: 204, h: 320,
      inspect: 'Rolled charts for every reef between here and the mainland.',
    },
    {
      id: 'chart', label: 'Great Sea Chart', x: 372, y: 92, w: 536, h: 216,
      itemPuzzle: 'uv_arrows',
      inspect: 'Routes, soundings, a compass rose. Something is written between the lines.',
    },
    {
      id: 'window', label: 'Sea Window', x: 1016, y: 92, w: 204, h: 216,
      inspect: 'Waves break over the rocks below. The tide is winning.',
    },
    {
      id: 'globe', label: 'Brass Globe', x: 108, y: 330, w: 168, h: 196,
      inspect: 'The globe spins to a stop with the archive at the top. Of course.',
    },
    {
      id: 'table', label: 'Chart Table', x: 330, y: 356, w: 620, h: 168,
      inspect: 'Dividers, parallel rulers, and a half-finished course to safety.',
    },
    {
      id: 'diary', label: 'Keeper Diary (riddle)', x: 556, y: 372, w: 188, h: 84,
      modal: 'riddle', visibleWhen: 'loose_board',
      inspect: 'The keeper\u2019s diary. A riddle is inked inside the cover.',
    },
    {
      id: 'compass', label: 'Compass Rose', x: 984, y: 348, w: 196, h: 180,
      inspect: 'The needle trembles north. North, east, east, south — a course, or a clue.',
    },
    {
      id: 'board', label: 'Loose Floorboard', x: 512, y: 528, w: 256, h: 48,
      puzzle: 'loose_board',
      inspect: 'One board sits proud, its nails bright where they were pulled.',
    },
  ],
  clock: [
    {
      id: 'mirror', label: 'Gallery Mirror', x: 104, y: 116, w: 196, h: 316,
      puzzle: 'mirror_text',
      inspect: 'Chalk writing, reversed: read it in the glass.',
    },
    {
      id: 'window', label: 'Arched Window', x: 330, y: 92, w: 124, h: 214,
      inspect: 'Lightning over the bay. Somewhere below, water finds the stairs.',
    },
    {
      id: 'bell', label: 'Ship Bell', x: 336, y: 336, w: 132, h: 150,
      inspect: 'Seven bells is the keeper\u2019s watch-change. The rope is frayed.',
    },
    {
      id: 'greatclock', label: 'Great Clock (set hands)', x: 528, y: 82, w: 224, h: 442,
      modal: 'clock',
      inspect: 'Stopped, unwound, square winding shaft. Its compartment is shut.',
    },
    {
      id: 'smallclocks', label: 'Nine Small Clocks', x: 792, y: 96, w: 428, h: 196,
      inspect: 'Nine clocks, nine time zones, one of them ticking backwards.',
    },
    {
      id: 'gears', label: 'Gear Wall', x: 824, y: 330, w: 356, h: 196,
      inspect: 'Exposed gears drive the lens rotation — when there is power.',
    },
  ],
  pump: [
    {
      id: 'pump', label: 'Bilge Pump', x: 150, y: 238, w: 356, h: 292,
      inspect: 'The pump coughs and dies. It needs power, like everything here.',
    },
    {
      id: 'valve', label: 'Valve Wheel', x: 540, y: 252, w: 158, h: 158,
      inspect: 'The valve wheel turns, but the pipes only groan.',
    },
    {
      id: 'fusebox', label: 'Fuse Box (rewire)', x: 716, y: 140, w: 216, h: 272,
      modal: 'fuse',
      inspect: 'Crossed wires, a blown fuse, three labelled terminals.',
    },
    {
      id: 'vent', label: 'Wall Vent (screwed)', x: 980, y: 124, w: 212, h: 158,
      itemPuzzle: 'vent_note',
      inspect: 'Four flat-head screws. Something paper-white behind the slats.',
    },
    {
      id: 'toolbox', label: 'Red Toolbox (iron lock)', x: 896, y: 430, w: 264, h: 108,
      itemPuzzle: 'toolbox_unlock',
      inspect: 'A red toolbox with an iron padlock.',
    },
    {
      id: 'drain', label: 'Drain Grate (deep)', x: 540, y: 522, w: 300, h: 56,
      itemPuzzle: 'drain_key',
      inspect: 'Black water under the grate. Something iron glints down there.',
    },
    {
      id: 'pipes', label: 'Copper Pipes', x: 120, y: 96, w: 560, h: 84,
      inspect: 'Copper pipes sweat seawater. One is labelled LAMP FEED.',
    },
  ],
  lamp: [
    {
      id: 'radio', label: 'Radio (word + symbol)', x: 104, y: 348, w: 272, h: 164,
      modal: 'radio',
      inspect: 'A valve radio, warm now that power is back. One frequency is marked.',
    },
    {
      id: 'lens', label: 'Great Lens', x: 488, y: 84, w: 304, h: 292,
      inspect: 'Fresnel rings of glass, taller than you. It wants coloured light.',
    },
    {
      id: 'dial', label: 'Lamp Colour Dial', x: 824, y: 292, w: 176, h: 176,
      modal: 'dial',
      inspect: 'A dial of coloured glass: RED, GOLD, TEAL, VIOLET.',
    },
    {
      id: 'ledger', label: 'Tide Ledger Niche', x: 552, y: 404, w: 176, h: 96,
      inspect: 'The niche the coloured light opened. The tide ledger rests inside.',
      visibleWhen: 'color_dial',
    },
    {
      id: 'door', label: 'Gallery Door (keypad + dial)', x: 1024, y: 112, w: 204, h: 428,
      modal: 'door',
      inspect: 'Steel door to the gallery deck: a keypad and a symbol dial.',
    },
    {
      id: 'railing', label: 'Gallery Railing', x: 96, y: 528, w: 760, h: 44,
      inspect: 'Beyond the glass: the deck, the davit, and your boat below.',
    },
  ],
};

export function hotspotsFor(roomId, state) {
  const solved = new Set(state.solved);
  return (HOTSPOTS[roomId] ?? []).filter((h) => {
    if (h.visibleWhen && !solved.has(h.visibleWhen)) return false;
    if (h.hiddenWhen && solved.has(h.hiddenWhen)) return false;
    return true;
  });
}

export function hotspotAt(roomId, state, x, y) {
  // Later entries win: small interactive props sit above big furniture.
  const list = hotspotsFor(roomId, state);
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const h = list[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}
