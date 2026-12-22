// The Lumen Archive — all of the game's counted content lives here, as plain data:
// 5 rooms, 21 linked puzzle steps, 5 lock types, 18 items, 6 inventory combines,
// 3 tiered hints per puzzle, and 2 endings. The engine (engine.js) only interprets
// this table, and test-logic.mjs asserts every count and plays the full solution.

export const TITLE = 'The Lumen Archive';
export const SUBTITLE = 'A Reading-Room Mystery';
export const TIME_LIMIT_SECONDS = 20 * 60; // the storm gives you twenty minutes

export const LOCK_TYPES = [
  { id: 'keypad', name: 'Brass keypad', room: 'reading' },
  { id: 'book-order', name: 'Coloured-book order', room: 'stacks' },
  { id: 'dial-safe', name: 'Dial safe', room: 'clock' },
  { id: 'mirror-beam', name: 'Mirror and light-beam', room: 'mirror' },
  { id: 'weight-balance', name: 'Weight balance', room: 'vault' },
];

export const ROOMS = [
  { id: 'reading', name: 'The Reading Room', numeral: 'I',
    intro: 'Rain on the glass. One lamp still burning. The door has locked itself politely.' },
  { id: 'stacks', name: 'The Catalogue Stacks', numeral: 'II',
    intro: 'Ten thousand spines, and one shelf that is not a shelf.' },
  { id: 'clock', name: 'The Clock Gallery', numeral: 'III',
    intro: 'Every clock stopped at the same minute. One of them is lying.' },
  { id: 'mirror', name: 'The Mirror Room', numeral: 'IV',
    intro: 'A single shaft of lamplight, waiting to be aimed.' },
  { id: 'vault', name: 'The Vault of Ledgers', numeral: 'V',
    intro: 'The last door, the great ledger, and a choice about both.' },
];

// 18 items. `glyph` is the little drawn icon key the renderer uses; `hue` tints it.
export const ITEMS = [
  { id: 'brass-key',      name: 'Brass key',      glyph: 'key',     hue: '#d9a441' },
  { id: 'candle',         name: 'Candle stub',    glyph: 'candle',  hue: '#e8dcc0' },
  { id: 'matches',        name: 'Matches',        glyph: 'match',   hue: '#c96f3b' },
  { id: 'lit-candle',     name: 'Lit candle',     glyph: 'flame',   hue: '#ffb84d' },
  { id: 'magnifier',      name: 'Magnifying glass', glyph: 'lens',  hue: '#9fd8d2' },
  { id: 'torn-page',      name: 'Torn page',      glyph: 'page',    hue: '#e6d7b8' },
  { id: 'glue-pot',       name: 'Glue pot',       glyph: 'pot',     hue: '#b5542f' },
  { id: 'mended-page',    name: 'Mended page',    glyph: 'page',    hue: '#f0e2c4' },
  { id: 'oil-can',        name: 'Oil can',        glyph: 'can',     hue: '#7fa6a0' },
  { id: 'crank',          name: 'Clock crank',    glyph: 'crank',   hue: '#a8a29a' },
  { id: 'oiled-crank',    name: 'Oiled crank',    glyph: 'crank',   hue: '#d9a441' },
  { id: 'silver-key',     name: 'Silver key',     glyph: 'key',     hue: '#cfd6da' },
  { id: 'mirror-shard',   name: 'Mirror shard',   glyph: 'shard',   hue: '#bfe3ea' },
  { id: 'cloth',          name: 'Linen cloth',    glyph: 'cloth',   hue: '#e3d5c2' },
  { id: 'polished-mirror', name: 'Polished mirror', glyph: 'mirror', hue: '#d7f0f2' },
  { id: 'prism',          name: 'Glass prism',    glyph: 'prism',   hue: '#a8d8f0' },
  { id: 'star-lens',      name: 'Star lens',      glyph: 'lens',    hue: '#ffd98a' },
  { id: 'twin-keys',      name: 'Twin keys',      glyph: 'keys',    hue: '#e5c26b' },
];

// 6 inventory combines: select one item, then the other.
export const COMBINES = [
  { id: 'light-candle',   a: 'candle',       b: 'matches',   makes: 'lit-candle',
    line: 'The stub catches. The room leans a little closer.' },
  { id: 'mend-page',      a: 'torn-page',    b: 'glue-pot',  makes: 'mended-page',
    line: 'Glue, patience, and the page is whole again — almost.' },
  { id: 'oil-crank',      a: 'oil-can',      b: 'crank',     makes: 'oiled-crank',
    line: 'One drop on each tooth. It turns like it remembers how.' },
  { id: 'polish-mirror',  a: 'mirror-shard', b: 'cloth',     makes: 'polished-mirror',
    line: 'You polish until the shard shows the lamp, not the dust.' },
  { id: 'make-star-lens', a: 'magnifier',    b: 'prism',     makes: 'star-lens',
    line: 'Prism against lens: tiny writing will have nowhere to hide.' },
  { id: 'bind-twin-keys', a: 'brass-key',    b: 'silver-key', makes: 'twin-keys',
    line: 'Brass and silver on one ring. Two locks, one hand.' },
];

// The 21 linked steps, in solution order. Each step: where it happens, what the
// objective line says, the action that solves it, what it grants, and 3 hints
// that get less shy. Lock steps carry their lock type and answer.
export const STEPS = [
  // ---- Room I · The Reading Room -------------------------------------------
  { id: 'read-plaque', room: 'reading', kind: 'examine', target: 'plaque',
    objective: 'Read the room. Something here is a number in disguise.',
    done: '“FIRST LIT · 1847.” The archive is proud of its birthday.',
    hints: ['The brass plaque by the door is polished by thumbs.',
            'It gives a year. Doors like years.',
            'FIRST LIT · 1847 — remember 1847.'] },
  { id: 'search-desk', room: 'reading', kind: 'search', target: 'desk',
    objective: 'Search the reading desk.',
    grants: ['brass-key', 'matches'],
    done: 'A brass key and a box of matches, under a overdue slip from 1962.',
    hints: ['Drawers in reading rooms are never only drawers.',
            'Try the deep drawer, left side.',
            'Click the desk: brass key and matches.'] },
  { id: 'unlock-cabinet', room: 'reading', kind: 'use', target: 'cabinet', item: 'brass-key',
    objective: 'The glass cabinet wants the brass key.',
    grants: ['candle', 'magnifier', 'torn-page'],
    done: 'Inside: a candle stub, a magnifying glass, and half a page, torn clean.',
    hints: ['Brass fits brass.',
            'Select the brass key, then the cabinet.',
            'Brass key on the glass cabinet.'] },
  { id: 'light-candle', room: 'reading', kind: 'combine', combine: 'light-candle',
    objective: 'The corridor beyond the door will be dark. Make a light.',
    done: 'Candle lit. Your shadow now has company.',
    hints: ['You carry fire and something to burn.',
            'Candle plus matches.',
            'Select the candle, then the matches.'] },
  { id: 'keypad-door', room: 'reading', kind: 'lock', lock: 'keypad', target: 'keypad',
    answer: '1847', opens: 'stacks',
    objective: 'The door wants four numbers. The room has already told you.',
    done: '1847. The lock sighs like an old librarian and lets you through.',
    hints: ['Four digits, and you have seen exactly one year tonight.',
            'The plaque: FIRST LIT.',
            'Type 1847 on the keypad.'] },

  // ---- Room II · The Catalogue Stacks --------------------------------------
  { id: 'book-order', room: 'stacks', kind: 'lock', lock: 'book-order', target: 'books',
    answer: ['RED', 'GOLD', 'TEAL', 'VIOLET'],
    objective: 'Four bright spines stand out: RED, GOLD, TEAL, VIOLET. The catalogue card lists that order.',
    grants: ['glue-pot', 'silver-key'],
    done: 'The shelf swings inward. A glue pot and a silver key, kept like a secret.',
    hints: ['Only four books here are bright. That is not an accident.',
            'Pull them in the catalogue order: warm to cool.',
            'RED, then GOLD, then TEAL, then VIOLET.'] },
  { id: 'mend-page', room: 'stacks', kind: 'combine', combine: 'mend-page',
    objective: 'Mend the torn page before its other half is lost.',
    done: 'The page reads whole again, in a careful old hand.',
    hints: ['Paper, and something sticky.',
            'Torn page plus glue pot.',
            'Select the torn page, then the glue pot.'] },
  { id: 'read-page', room: 'stacks', kind: 'use', target: 'catalogue', item: 'magnifier',
    objective: 'The mended page is written tiny. Read it properly.',
    done: '“The gallery clock stopped at 11:47. Oil the works before you wind.”',
    hints: ['Tiny writing, and you own a lens.',
            'Magnifying glass on the mended page at the catalogue desk.',
            'Select the magnifying glass, then the catalogue desk.'] },
  { id: 'silver-gate', room: 'stacks', kind: 'use', target: 'gate', item: 'silver-key',
    objective: 'A silver lock on the stacks gate.',
    opens: 'clock',
    done: 'Silver turns where brass would not. Clock chimes, very far off.',
    hints: ['Match the metal to the lock.',
            'Silver key, silver gate.',
            'Select the silver key, then the gate.'] },

  // ---- Room III · The Clock Gallery ---------------------------------------
  { id: 'search-clock', room: 'clock', kind: 'search', target: 'clock-case',
    objective: 'Open the great clock’s case.',
    grants: ['crank', 'oil-can'],
    done: 'A winding crank and an oil can, laid out like surgical tools.',
    hints: ['The tall case clock is a cupboard that ticks.',
            'Search the clock case.',
            'Click the great clock: crank and oil can.'] },
  { id: 'oil-crank', room: 'clock', kind: 'combine', combine: 'oil-crank',
    objective: '“Oil the works before you wind.”',
    done: 'Oiled and ready. The page knew its business.',
    hints: ['Dry metal first, force never.',
            'Oil can plus crank.',
            'Select the oil can, then the crank.'] },
  { id: 'wind-clock', room: 'clock', kind: 'use', target: 'great-clock', item: 'oiled-crank',
    objective: 'Wind the great clock back to the minute it stopped: 11:47.',
    done: 'The hands shudder to 11:47 — and somewhere, a safe clicks awake.',
    hints: ['The mended page named a minute.',
            'Oiled crank on the great clock.',
            'Select the oiled crank, then the great clock.'] },
  { id: 'dial-safe', room: 'clock', kind: 'lock', lock: 'dial-safe', target: 'safe',
    answer: [11, 47], opens: 'mirror',
    objective: 'The dial safe wants the stopped minute, twice told: hour, then minute.',
    grants: ['mirror-shard', 'prism'],
    done: '11 — 47. Inside the safe: a mirror shard and a glass prism, wrapped in felt.',
    hints: ['Two dials, one famous minute.',
            'Hour first, then minute.',
            'Set the dials to 11 and 47.'] },

  // ---- Room IV · The Mirror Room ------------------------------------------
  { id: 'search-slope', room: 'mirror', kind: 'search', target: 'writing-slope',
    objective: 'Search the writing slope by the mirror.',
    grants: ['cloth'],
    done: 'A linen cloth, folded with intent.',
    hints: ['Someone left cleaning things by the glass.',
            'Search the writing slope.',
            'Click the writing slope: linen cloth.'] },
  { id: 'polish-mirror', room: 'mirror', kind: 'combine', combine: 'polish-mirror',
    objective: 'The shard is all dust. Make it a mirror again.',
    done: 'Polished. It holds the lamplight like a held breath.',
    hints: ['Glass and cloth are old friends.',
            'Mirror shard plus linen cloth.',
            'Select the mirror shard, then the cloth.'] },
  { id: 'beam-puzzle', room: 'mirror', kind: 'lock', lock: 'mirror-beam', target: 'mirror-stand',
    answer: 45, item: 'polished-mirror',
    objective: 'Set the mirror in the stand and aim the lamplight at the brass eye.',
    done: 'The beam lands true. The brass eye opens, and a niche sighs wide.',
    hints: ['Light turns corners at friendly angles.',
            'Half of a right angle is the friendliest.',
            'Place the mirror and tilt it to 45 degrees.'] },
  { id: 'star-lens-door', room: 'mirror', kind: 'combine', combine: 'make-star-lens',
    objective: 'The niche door is engraved too small to read. Build a better eye.',
    opens: 'vault',
    done: 'Through the star lens: “WEIGH WHAT YOU OWE.” The vault door opens.',
    hints: ['Lens and prism, together, see smaller.',
            'Magnifying glass plus prism.',
            'Select the magnifying glass, then the prism.'] },

  // ---- Room V · The Vault of Ledgers --------------------------------------
  { id: 'balance', room: 'vault', kind: 'lock', lock: 'weight-balance', target: 'scale',
    answer: 7,
    objective: 'The ledger weighs 7. Balance the scale: weights of 1, 2 and 4.',
    done: 'Seven against seven. The drawer under the scale slides open.',
    hints: ['Three weights, one sum.',
            'Use every weight exactly once.',
            '1 + 2 + 4 = 7. Put all three on the pan.'] },
  { id: 'twin-keys', room: 'vault', kind: 'combine', combine: 'bind-twin-keys',
    objective: 'The last door has two keyholes, a hand apart. Bind your keys.',
    done: 'Twin keys on one ring, brass and silver side by side.',
    hints: ['Two keys, two holes, one hand.',
            'Brass key plus silver key.',
            'Select the brass key, then the silver key.'] },
  { id: 'twin-door', room: 'vault', kind: 'use', target: 'twin-door', item: 'twin-keys',
    objective: 'Turn both keys at once.',
    done: 'Two locks, one turning. Dawn is on the other side of this door.',
    hints: ['Both keyholes, together.',
            'Twin keys on the last door.',
            'Select the twin keys, then the door.'] },
  { id: 'final-choice', room: 'vault', kind: 'choice', target: 'ledger',
    objective: 'The great ledger, and the open door. Choose what leaves with you.',
    done: 'You make the choice the archive has been waiting for.',
    hints: ['There is no wrong door here. Only two true ones.',
            'Take the ledger into the dawn — or leave the secret kept.',
            'Click the ledger to take it, or the doorway to leave it.'] },
];

export const ENDINGS = [
  { id: 'dawn-archivist', name: 'Ending I · The Dawn Archivist',
    text: 'You carry the ledger out into the washed, early light. Every name in it '
        + 'will be read aloud somewhere it matters. Behind you, the lamps go out '
        + 'one by one, like a room finally allowed to sleep.' },
  { id: 'kept-secret', name: 'Ending II · The Kept Secret',
    text: 'You close the ledger, shelve it where the dust was undisturbed, and walk '
        + 'out empty-handed into the dawn. Some rooms keep their readers; this one '
        + 'lets you go, and that is its own kind of trust.' },
];

// Wrong codes are noticed. The stamp escalates; the lamps do the rest.
export const NOTICE_STAMPS = [
  'the archive notices',
  'the archive notices again',
  'the lamps lean toward you',
  'the whole room is listening now',
];

export const itemById = (id) => ITEMS.find((i) => i.id === id);
export const stepById = (id) => STEPS.find((s) => s.id === id);
export const roomById = (id) => ROOMS.find((r) => r.id === id);
