// puzzles.js — The Lumen Archive puzzle registry.
// Pure data + pure validation helpers. No DOM, no canvas: this module is
// imported both by the browser game and by the Node logic test, so every
// rule that decides whether a puzzle is solved lives here or in state.js.
//
// The chain is deliberately linked: every solved puzzle either hands over an
// item, reveals a clue another puzzle needs, or unlocks the next room.
//   Reading Room -> Chart Room -> Clock Gallery -> Pump Room -> Lamp Room

export const ROOMS = [
  {
    id: 'reading',
    name: 'Reading Room',
    short: 'READING',
    unlockAfter: null,
    blurb: 'Rain hammers the glass. The tide ledger is somewhere above you.',
  },
  {
    id: 'chart',
    name: 'Chart Room',
    short: 'CHART',
    unlockAfter: 'cabinet_unlock',
    blurb: 'Sea charts, a compass rose, and ink that only shows in ultraviolet.',
  },
  {
    id: 'clock',
    name: 'Clock Gallery',
    short: 'CLOCK',
    unlockAfter: 'diary_riddle',
    blurb: 'Nine clocks, one mirror, and the smell of machine oil.',
  },
  {
    id: 'pump',
    name: 'Pump Room',
    short: 'PUMP',
    unlockAfter: 'clock_hands',
    blurb: 'Floodwater slaps the drain grate. Something iron glints below.',
  },
  {
    id: 'lamp',
    name: 'Lamp Room',
    short: 'LAMP',
    unlockAfter: 'fuse_rewire',
    blurb: 'The great lens, the radio, and the door to the gallery deck.',
  },
];

export const ITEMS = {
  brass_key:      { name: 'Brass Key',      icon: 'key',     color: '#e8b64c', desc: 'A heavy brass key stamped ARCHIVE.' },
  uv_torch:       { name: 'UV Torch',       icon: 'torch',   color: '#8f7bff', desc: 'An ultraviolet torch. Dead without batteries.' },
  batteries:      { name: 'Batteries',      icon: 'battery', color: '#57c785', desc: 'Two fat cells, still warm from the cabinet.' },
  powered_uv:     { name: 'UV Torch (lit)', icon: 'torch',   color: '#b7a6ff', desc: 'The UV torch, humming with violet light.' },
  string:         { name: 'Waxed String',   icon: 'string',  color: '#d9c9a3', desc: 'Three metres of waxed chart string.' },
  diary:          { name: 'Keeper Diary',   icon: 'book',    color: '#b5543c', desc: 'The last keeper\u2019s diary, swollen with damp.' },
  clock_key:      { name: 'Winding Key',    icon: 'key',     color: '#cfd6dd', desc: 'A square-shaft winding key from the wall safe.' },
  magnet:         { name: 'Horseshoe Magnet', icon: 'magnet', color: '#d64545', desc: 'Strong enough to lift a key through floodwater.' },
  magnet_string:  { name: 'Magnet on String', icon: 'magnet', color: '#e07a5f', desc: 'Magnet tied to waxed string. A fishing rig for iron.' },
  iron_key:       { name: 'Iron Key',       icon: 'key',     color: '#9aa5b1', desc: 'Fished from the drain. Smells of rust and brine.' },
  screwdriver:    { name: 'Screwdriver',    icon: 'driver',  color: '#f2a541', desc: 'Flat-head, from the locked toolbox.' },
  fuse:           { name: 'Ceramic Fuse',   icon: 'fuse',    color: '#e8e3d5', desc: 'A spare ceramic fuse, unblown.' },
  wire_note:      { name: 'Wire Diagram',   icon: 'note',    color: '#f4ead2', desc: 'Behind the vent: which wire feeds which terminal.' },
  tide_ledger:    { name: 'Tide Ledger',    icon: 'ledger',  color: '#2e7d6b', desc: 'Every tide since 1847. Proof, or kindling.' },
};

// Item combinations: select one item, click the other in the inventory bar.
export const COMBOS = [
  {
    a: 'uv_torch', b: 'batteries', result: 'powered_uv', puzzle: 'combine_uv',
    message: 'Cells click home. The UV torch flares violet.',
  },
  {
    a: 'magnet', b: 'string', result: 'magnet_string', puzzle: 'combine_magnet',
    message: 'You tie the magnet to the waxed string. A fishing rig for iron.',
  },
];

// The 21 linked puzzles, in chain order. `requires` lists puzzle ids that
// must be solved first; `item` is an inventory item that must be held;
// `gives` items land in the inventory on solve; `consumes` items are spent.
export const PUZZLES = [
  {
    id: 'painting_digits', room: 'reading', title: 'Painting Digits',
    objective: 'Examine the lighthouse painting above the desk.',
    requires: [],
    clue: 'Beneath the painted light, a brass plate reads: FIRST LIT 1847.',
    hints: [
      'The big painting over the desk is more than decoration.',
      'Click the painting and read the brass plate under the frame.',
      'The plate says FIRST LIT 1847. Four digits, in that order.',
    ],
  },
  {
    id: 'desk_keypad', room: 'reading', title: 'Desk Keypad Lock',
    objective: 'Open the desk drawer: enter the year the light was first lit.',
    requires: ['painting_digits'], gives: ['brass_key'],
    clue: 'The drawer clicks open: a brass key stamped ARCHIVE.',
    hints: [
      'The desk drawer has a four-digit keypad.',
      'The painting gave you a year. Years have four digits.',
      'Enter 1-8-4-7 on the desk keypad.',
    ],
  },
  {
    id: 'cabinet_unlock', room: 'reading', title: 'Cabinet Lock',
    objective: 'Unlock the glass cabinet with the brass key.',
    requires: ['desk_keypad'], item: 'brass_key',
    gives: ['uv_torch', 'batteries', 'string'],
    clue: 'Inside: a UV torch, two batteries, and waxed string. The Chart Room door sighs open.',
    hints: [
      'Something in this room is locked with a brass lock.',
      'Select the Brass Key, then click the glass cabinet.',
      'Brass Key on the cabinet. Take the torch, batteries and string.',
    ],
  },
  {
    id: 'combine_uv', room: 'reading', title: 'Power the UV Torch',
    objective: 'Combine the UV torch with the batteries.',
    requires: ['cabinet_unlock'], combo: true,
    clue: 'Violet light. Invisible ink has nowhere left to hide.',
    hints: [
      'The torch is dead. What powers a torch?',
      'Select the UV Torch, then click the Batteries in your inventory.',
      'UV Torch + Batteries = a lit UV torch. Combining items is allowed.',
    ],
  },
  {
    id: 'uv_arrows', room: 'chart', title: 'UV Arrow Trail',
    objective: 'Shine the UV torch on the great sea chart.',
    requires: ['combine_uv'], item: 'powered_uv',
    clue: 'Under UV, arrows crawl across the chart: NORTH, EAST, EAST, SOUTH — ending at the floorboards.',
    hints: [
      'Keepers hid notes in ink only ultraviolet can read.',
      'Select the lit UV Torch and click the great sea chart.',
      'UV Torch on the chart. Follow the arrows to the loose board.',
    ],
  },
  {
    id: 'loose_board', room: 'chart', title: 'Loose Floorboard',
    objective: 'Pry up the loose floorboard the arrows point to.',
    requires: ['uv_arrows'], gives: ['diary'],
    clue: 'Under the board: the keeper\u2019s diary, wrapped in oilcloth.',
    hints: [
      'The arrows ended somewhere low.',
      'One floorboard near the chart table sits proud of the rest.',
      'Click the loose floorboard and take the diary.',
    ],
  },
  {
    id: 'diary_riddle', room: 'chart', title: 'Diary Riddle',
    objective: 'Read the diary and answer its riddle.',
    requires: ['loose_board'], item: 'diary',
    clue: '\u201CI rise twice a day and never climb. I drown the steps and keep the time.\u201D — THE TIDE. Margin note: shelve by the colours of dusk: RED, GOLD, TEAL, VIOLET. Page 42 is dog-eared. The Clock Gallery door unlocks.',
    hints: [
      'Open the diary. The keeper loved riddles.',
      'It rises twice a day, drowns steps, and this whole archive fears it.',
      'The answer is TIDE. Note the colour order and page 42.',
    ],
  },
  {
    id: 'mirror_text', room: 'clock', title: 'Mirror Writing',
    objective: 'Read the writing reversed in the gallery mirror.',
    requires: ['diary_riddle'],
    clue: 'Reversed in the mirror, chalked on the far wall: SEVEN BELLS. A bell count, and a time.',
    hints: [
      'Someone wrote on the wall backwards. Why?',
      'Stand at the mirror and read the reflection.',
      'The mirror shows SEVEN BELLS. Remember the number seven.',
    ],
  },
  {
    id: 'book_order', room: 'reading', title: 'Book Order',
    objective: 'Shelve the four coloured books in the diary\u2019s order.',
    requires: ['diary_riddle'],
    clue: 'RED, GOLD, TEAL, VIOLET. Behind the books, something heavy shifts.',
    hints: [
      'Four coloured books on the reading shelf are out of place.',
      'The diary margin gave an order: the colours of dusk.',
      'Click the books RED, then GOLD, then TEAL, then VIOLET.',
    ],
  },
  {
    id: 'sliding_shelf', room: 'reading', title: 'Sliding Shelf',
    objective: 'Pull the lever behind the coloured books.',
    requires: ['book_order'],
    clue: 'The whole shelf slides aside on brass rails. A wall safe stares out.',
    hints: [
      'The book order woke a mechanism.',
      'There is a lever where the books were.',
      'Click the lever. The shelf slides; a wall safe appears.',
    ],
  },
  {
    id: 'wall_safe', room: 'reading', title: 'Wall Safe Code',
    objective: 'Open the wall safe: bells first, then the dog-eared page.',
    requires: ['sliding_shelf', 'mirror_text'], gives: ['clock_key'],
    clue: '0-7-4-2. Inside the safe: a square-shaft winding key.',
    hints: [
      'Four digits. Two clues you already carry.',
      'The mirror gave a bell count; the diary gave a page.',
      'Seven bells, page forty-two: enter 0-7-4-2.',
    ],
  },
  {
    id: 'clock_hands', room: 'clock', title: 'Set the Great Clock',
    objective: 'Wind the great clock and set its hands to seven bells.',
    requires: ['wall_safe'], item: 'clock_key', gives: ['magnet'],
    clue: 'Seven strikes. A compartment springs open: a horseshoe magnet. Below, the Pump Room seal breaks.',
    hints: [
      'The great clock is stopped and unwound.',
      'Use the Winding Key on the great clock, then set the hour.',
      'Wind it and set the hands to 7:00 — seven bells.',
    ],
  },
  {
    id: 'combine_magnet', room: 'pump', title: 'Magnet on String',
    objective: 'Tie the magnet to the waxed string.',
    requires: ['clock_hands'], combo: true,
    clue: 'A fishing rig for iron, ready to lower into dark water.',
    hints: [
      'The drain is too deep for fingers.',
      'You still carry the waxed string from the cabinet.',
      'Select the Magnet, click the String. Combine them.',
    ],
  },
  {
    id: 'drain_key', room: 'pump', title: 'Fish the Drain',
    objective: 'Lower the magnet on string into the drain grate.',
    requires: ['combine_magnet'], item: 'magnet_string', gives: ['iron_key'],
    clue: 'The magnet clunks onto something iron. Up comes a rusty key.',
    hints: [
      'Something iron glints under the drain grate.',
      'Select the Magnet on String and click the drain.',
      'Fish the drain with the magnet rig. Take the iron key.',
    ],
  },
  {
    id: 'toolbox_unlock', room: 'pump', title: 'Toolbox Lock',
    objective: 'Unlock the red toolbox with the iron key.',
    requires: ['drain_key'], item: 'iron_key',
    gives: ['screwdriver', 'fuse'],
    clue: 'Inside the toolbox: a flat-head screwdriver and a ceramic fuse.',
    hints: [
      'A red toolbox, an iron lock, an iron key.',
      'Select the Iron Key, click the toolbox.',
      'Iron Key on the toolbox. Take screwdriver and fuse.',
    ],
  },
  {
    id: 'vent_note', room: 'pump', title: 'Vent Screws',
    objective: 'Unscrew the wall vent with the screwdriver.',
    requires: ['toolbox_unlock'], item: 'screwdriver', gives: ['wire_note'],
    clue: 'Behind the vent, a taped diagram: RED feeds LAMP, GOLD feeds RADIO, TEAL feeds PUMP.',
    hints: [
      'Four screws hold the vent. You own a screwdriver now.',
      'Select the Screwdriver and click the vent.',
      'Unscrew the vent. Read the wire diagram carefully.',
    ],
  },
  {
    id: 'fuse_rewire', room: 'pump', title: 'Fuse Box Logic',
    objective: 'Rewire the fuse box per the diagram and seat the fuse.',
    requires: ['vent_note'], item: 'fuse',
    clue: 'RED-LAMP, GOLD-RADIO, TEAL-PUMP. The fuse seats with a thunk. Power floods the tower; the Lamp Room unlocks.',
    hints: [
      'The fuse box wires are crossed and its fuse is blown.',
      'The diagram says which colour feeds which terminal.',
      'Wire RED to LAMP, GOLD to RADIO, TEAL to PUMP, with the new fuse.',
    ],
  },
  {
    id: 'radio_word', room: 'lamp', title: 'Radio Word + Symbol',
    objective: 'Tune the powered radio: find the keeper\u2019s call word and symbol.',
    requires: ['fuse_rewire'],
    clue: 'Through static: \u201C…LUMEN… repeat, LUMEN, mark of the STAR…\u201D The door dial wants that word\u2019s symbol.',
    hints: [
      'Power is back. The radio can finally speak.',
      'Tune the radio and listen for a word and a mark.',
      'The call word is LUMEN; the symbol is the STAR.',
    ],
  },
  {
    id: 'color_dial', room: 'lamp', title: 'Lamp Colour Dial',
    objective: 'Turn the lamp colour dial through the colours of dusk.',
    requires: ['radio_word'], gives: ['tide_ledger'],
    clue: 'RED, GOLD, TEAL, VIOLET — the lens blooms and a niche opens: the tide ledger itself.',
    hints: [
      'The lamp dial turns through coloured glass.',
      'You have used this colour order once already, on books.',
      'Dial RED, GOLD, TEAL, VIOLET. Take the tide ledger.',
    ],
  },
  {
    id: 'final_door', room: 'lamp', title: 'Final Door: Keypad + Dial',
    objective: 'Open the gallery door: the first-lit year, and the radio\u2019s symbol.',
    requires: ['color_dial'],
    clue: '1-8-4-7 and the STAR. Bolts roll back. Cold sea air rushes in.',
    hints: [
      'The last door wants a year and a symbol together.',
      'The painting gave the year; the radio gave the symbol.',
      'Enter 1847 and turn the dial to the STAR.',
    ],
  },
  {
    id: 'ending_choice', room: 'lamp', title: 'The Ledger Choice',
    objective: 'Escape — and decide what happens to the tide ledger.',
    requires: ['final_door'],
    clue: 'The gallery deck, the boat below, and one heavy book in your hands.',
    hints: [
      'The door is open. Only the ledger remains undecided.',
      'Carry it out as proof, or feed it to the lamp flame.',
      'Choose: TAKE the ledger, or BURN it. Both are escapes.',
    ],
  },
];

export const PUZZLE_BY_ID = Object.fromEntries(PUZZLES.map((p) => [p.id, p]));
export const TOTAL_PUZZLES = PUZZLES.length;

// Accepted answers for payload puzzles. Kept beside the registry so the
// browser modals and the Node test validate against the same truth.
export const ANSWERS = {
  desk_keypad: '1847',
  diary_riddle: 'TIDE',
  book_order: ['RED', 'GOLD', 'TEAL', 'VIOLET'],
  wall_safe: '0742',
  clock_hands: 7,
  fuse_rewire: { LAMP: 'RED', RADIO: 'GOLD', PUMP: 'TEAL' },
  radio_word: { word: 'LUMEN', symbol: 'STAR' },
  color_dial: ['RED', 'GOLD', 'TEAL', 'VIOLET'],
  final_door: { code: '1847', symbol: 'STAR' },
};

export const BOOK_COLORS = ['RED', 'GOLD', 'TEAL', 'VIOLET'];
export const WIRE_COLORS = ['RED', 'GOLD', 'TEAL'];
export const FUSE_TERMINALS = ['LAMP', 'RADIO', 'PUMP'];
export const RADIO_WORDS = ['TIDE', 'LUMEN', 'BELL', 'ARCHIVE'];
export const RADIO_SYMBOLS = ['STAR', 'WAVE', 'MOON', 'KEY'];
export const RIDDLE_CHOICES = ['TIDE', 'MOON', 'WIND', 'BELL'];

export const ENDINGS = {
  archivist: {
    title: 'ARCHIVIST ENDING',
    text: 'You row out with the tide ledger dry under your coat. '
      + 'Every tide since 1847 survives the flood — and so does the truth '
      + 'about who locked the archive door.',
  },
  ashes: {
    title: 'ASHES ENDING',
    text: 'The ledger catches in the lamp flame and the great lens throws '
      + 'its light one last time. Some tides are better left unrecorded. '
      + 'You row out free, and lighter.',
  },
  tide: {
    title: 'THE TIDE ENDING',
    text: 'The water reaches the lamp room stair. The archive keeps its '
      + 'secrets, and the light goes out on schedule — as it always has.',
  },
};

/** Sequence equality for colour-order payloads (case-insensitive). */
export function sameSequence(given, expected) {
  if (!Array.isArray(given) || given.length !== expected.length) return false;
  return given.every((v, i) => String(v).toUpperCase() === expected[i]);
}

/** Validate the payload of a puzzle that takes one. Returns true/false. */
export function checkPayload(puzzleId, payload) {
  const answer = ANSWERS[puzzleId];
  if (answer === undefined) return true; // click / item puzzles: no payload
  if (payload === undefined || payload === null) return false;
  if (Array.isArray(answer)) return sameSequence(payload, answer);
  if (typeof answer === 'object') {
    return Object.entries(answer).every(
      ([k, v]) => String(payload[k] ?? '').toUpperCase() === String(v).toUpperCase(),
    );
  }
  if (typeof answer === 'number') return Number(payload) === answer;
  return String(payload).trim().toUpperCase() === String(answer).toUpperCase();
}
