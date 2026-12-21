// The Lumen Archive II - world data: 6 rooms, 36 steps, 24 locks, 8 lock types,
// 28 items, 10 combines, 48 hotspots, 4 modes, 4 endings, 32 feats. Pure data, no DOM.
(function () {
  const L = (typeof window !== 'undefined' ? (window.Lumen = window.Lumen || {}) : {});

  const LOCK_TYPES = ['keypad', 'dial', 'symbol rotor', 'lever tumbler', 'mirror slide', 'cipher wheel', 'weight balance', 'light-beam alignment'];

  const ROOMS = [
    { id: 'atrium', name: '1 · Glass Atrium', palette: ['#f7c948', '#7a4a12', '#fff3d6'], blurb: 'Morning light through a cracked dome. The archive door sealed at dawn.' },
    { id: 'stacks', name: '2 · Index Stacks', palette: ['#2ec4b6', '#0b3b39', '#e0fff8'], blurb: 'Card catalogues hum. Every drawer remembers a reader.' },
    { id: 'orrery', name: '3 · Orrery Gallery', palette: ['#b388ff', '#2a1650', '#f1e8ff'], blurb: 'Brass planets turn above a floor of painted stars.' },
    { id: 'darkroom', name: '4 · Prism Darkroom', palette: ['#ff7a90', '#4a1020', '#ffe6ea'], blurb: 'Red lamps, silver plates, light kept like bottled weather.' },
    { id: 'vault', name: '5 · Meridian Vault', palette: ['#64b5f6', '#0d2b4d', '#e3f2fd'], blurb: 'A meridian line of inlaid gold crosses the cold floor.' },
    { id: 'lantern', name: '6 · Lantern Crown', palette: ['#ffd54f', '#5d4037', '#fff8e1'], blurb: 'The great lantern waits. Light it, and the archive lets you go.' },
  ];

  // 28 items: 18 found in rooms + 10 combine results (marked combo:true).
  const ITEM_NAMES = [
    'brass key', 'lens shard', 'wax tablet', 'iron crank', 'star chart', 'silver coin',
    'glass prism', 'copper wire', 'oil flask', 'ivory token', 'tuning fork', 'magnet bar',
    'parchment strip', 'amber bead', 'clock spring', 'mirror disc', 'salt pouch', 'flint striker',
    'focused lens', 'wired crank', 'etched tablet', 'charged prism', 'oiled spring',
    'token of noon', 'resonant magnet', 'map of meridians', 'amber lantern', 'dawn key',
  ];
  const ITEMS = ITEM_NAMES.map((name, i) => ({ id: 'item' + i, name, combo: i >= 18, icon: ['⚿','◐','▤','⚙','✦','◎','△','∿','⚱','⬟','Ψ','⊂','☰','●','≋','◑','✿','✧','◉','⚙','▦','◆','≋','☀','⊃','✚','🏮','⚿'][i] }));

  // 10 combine recipes: A + B -> C (indices into ITEMS; results are items 18..27).
  const COMBINES = [
    [1, 6, 18], [3, 7, 19], [2, 17, 20], [6, 13, 21], [8, 14, 22],
    [5, 9, 23], [10, 11, 24], [4, 12, 25], [13, 16, 26], [0, 15, 27],
  ].map(([a, b, c], i) => ({ id: 'combine' + i, a: 'item' + a, b: 'item' + b, c: 'item' + c }));

  // 24 locks, 4 per room, cycling all 8 types three times. Codes are what the
  // type-specific widget must produce; clues in the room spell them out.
  const LOCK_DEFS = [
    ['Atrium gate keypad', '1847', 'Dome plaque: archive founded 1847'],
    ['Sun dial ring', '7', 'Shadow falls on the seventh mark'],
    ['Owl symbol rotor', 'OWL', 'Three owls carved over the door'],
    ['Catalogue lever tumbler', '101', 'Drawers A and C stand open, B shut'],
    ['Stacks mirror slide', '3', 'Slide the mirror to notch three'],
    ['Cipher wheel of tides', 'LUX', 'Cipher strip decodes to LUX (light)'],
    ['Balance of returns', '12', 'Twelve returned books balance the beam'],
    ['Beam over the stacks', '45', 'Beam angle chalked: forty-five degrees'],
    ['Orrery keypad', '365', 'One year of turns: 365'],
    ['Planet dial', '9', 'Nine brass planets on the arms'],
    ['Comet symbol rotor', 'SUN', 'Comet tail points at SUN'],
    ['Eclipse lever tumbler', '010', 'Only the middle lever is down'],
    ['Darkroom mirror slide', '5', 'Fifth notch catches the red lamp'],
    ['Silver cipher wheel', 'ARG', 'Plate label: ARG, silver in cipher'],
    ['Chemical balance', '8', 'Eight grams of fixer, no more'],
    ['Prism beam alignment', '60', 'Sixty degrees splits the beam'],
    ['Vault keypad', '0000', 'Meridian zero: 0000'],
    ['Longitude dial', '0', 'Dial rests at longitude zero'],
    ['Zodiac symbol rotor', 'LEO', 'Leo is circled on the vault chart'],
    ['Meridian lever tumbler', '111', 'All three meridian levers down'],
    ['Crown mirror slide', '2', 'Second notch aims at the lantern'],
    ['Dawn cipher wheel', 'EOS', 'EOS, dawn, on the crown wheel'],
    ['Lantern weight balance', '21', 'Twenty-one candles weigh the crown'],
    ['Final beam alignment', '90', 'Ninety degrees: straight up to dawn'],
  ];
  const LOCKS = LOCK_DEFS.map(([name, code, clue], i) => ({
    id: 'lock' + i, name, code, clue,
    type: LOCK_TYPES[i % 8], room: ROOMS[Math.floor(i / 4)].id,
  }));

  // 36 puzzle steps, 6 per room, in dependency order. lockIndex -1 = inspect/collect/combine step.
  // gives: item index or -1. needsItem: item index or -1. combineIndex for combine steps.
  const STEP_DEFS = [
    ['Read the dome plaque', -1, 2, -1], ['Open the atrium gate', 0, -1, -1], ['Take the brass key', -1, 0, -1],
    ['Turn the sun dial', 1, 1, -1], ['Set the owl rotor', 2, 4, -1], ['Work the catalogue levers', 3, 3, -1],
    ['Slide the stacks mirror', 4, 6, -1], ['Decode the tide cipher', 5, 5, -1], ['Balance the returns', 6, 9, -1],
    ['Aim the stack beam', 7, 7, -1], ['Combine lens + prism', -1, -1, -1, 0], ['Pocket the parchment strip', -1, 12, -1],
    ['Key the orrery year', 8, 8, -1], ['Dial nine planets', 9, 14, -1], ['Rotor to SUN', 10, 15, -1],
    ['Eclipse levers', 11, 13, -1], ['Combine crank + wire', -1, -1, -1, 1], ['Take the tuning fork', -1, 10, -1],
    ['Darkroom mirror notch', 12, 17, -1], ['Silver cipher ARG', 13, 11, -1], ['Weigh the fixer', 14, -1, -1],
    ['Split the prism beam', 15, -1, -1], ['Combine tablet + flint', -1, -1, -1, 2], ['Take the salt pouch', -1, 16, -1],
    ['Vault meridian zero', 16, -1, -1], ['Longitude dial to zero', 17, -1, -1], ['Zodiac rotor LEO', 18, -1, -1],
    ['Meridian levers down', 19, -1, -1], ['Combine prism + amber', -1, -1, -1, 3], ['Check the sealed drawers', -1, -1, -1],
    ['Crown mirror notch', 20, -1, -1], ['Dawn cipher EOS', 21, -1, -1], ['Weigh twenty-one candles', 22, -1, -1],
    ['Combine key + mirror disc', -1, -1, -1, 9], ['Final beam to dawn', 23, -1, -1], ['Light the great lantern', -1, -1, 27],
  ];
  const STEPS = STEP_DEFS.map((d, i) => ({
    id: 'step' + i, title: d[0], room: ROOMS[Math.floor(i / 6)].id,
    lockId: d[1] >= 0 ? 'lock' + d[1] : null,
    gives: d[2] >= 0 ? 'item' + d[2] : null,
    needsItem: d[3] >= 0 ? 'item' + d[3] : null,
    combineId: d[4] !== undefined ? 'combine' + d[4] : null,
    after: i === 0 ? null : 'step' + (i - 1),
    hints: [
      'Nudge: look again at ' + ROOMS[Math.floor(i / 6)].name.split('· ')[1] + ' — the clue is in plain sight.',
      'Method: ' + (d[1] >= 0 ? LOCKS[d[1]].clue + '.' : d[4] !== undefined ? 'Use the combine strip: pick both ingredients, then Combine.' : 'Inspect the glowing hotspot, then act on this step.'),
      'Answer: ' + (d[1] >= 0 ? 'set the ' + LOCKS[d[1]].type + ' to ' + LOCKS[d[1]].code + '.' : 'this step needs no code — just do it once unlocked.'),
    ],
  }));

  const HOTSPOT_WORDS = [
    ['cracked dome', 'Dust falls in a shaft of morning light.'], ['founding plaque', '1847, and a list of first readers.'], ['owl carvings', 'Three owls, all watching the gate.'], ['sun shadow', 'The shadow creeps toward mark seven.'], ['coat hooks', 'One scarf, still warm.'], ['ticket stub', 'Admit one archivist, dawn shift.'], ['potted fern', 'Watered by a careful hand.'], ['gate hinges', 'Oiled, silent, heavy.'],
    ['card catalogue', 'Drawers A and C open, B shut.'], ['return trolley', 'Twelve books wait to be shelved.'], ['cipher strip', 'It decodes one word: LUX.'], ['mirror rail', 'Notches worn bright at three.'], ['reading lamp', 'Green shade, warm bulb.'], ['ladder', 'It rolls the whole length of the stacks.'], ['inkwell', 'Blue-black, half full.'], ['chalk angle', '45 degrees, chalked on the beam housing.'],
    ['brass planets', 'Nine of them, turning slowly.'], ['comet model', 'Its tail points at the word SUN.'], ['eclipse shutters', 'Only the middle shutter is down.'], ['star floor', 'Painted stars, scuffed by shoes.'], ['year counter', '365 turns, then it clicks.'], ['armillary ring', 'Cold brass, perfect circles.'], ['telescope', 'Aimed at a painted ceiling star.'], ['planet labels', 'Hand-lettered, fading.'],
    ['red lamp', 'Everything here is the colour of embers.'], ['silver plates', 'Labelled ARG in a careful hand.'], ['fixer tray', 'Eight grams, the label insists.'], ['prism bench', 'Sixty degrees splits white to rainbow.'], ['drying line', 'Prints of light, hanging.'], ['mirror rail', 'The fifth notch is polished bright.'], ['chemical shelf', 'Bottles ranked by danger.'], ['dark curtain', 'Double-layered, light-tight.'],
    ['meridian line', 'Gold inlay, running true north.'], ['longitude dial', 'It wants to rest at zero.'], ['zodiac chart', 'LEO is circled in red.'], ['vault door', 'Three levers, all must fall.'], ['candle stubs', 'Counted and kept.'], ['cold floor', 'Your breath fogs here.'], ['sealed drawers', 'Names of readers, sealed for a century.'], ['zero plaque', 'Meridian zero: 0000.'],
    ['great lantern', 'Unlit for a hundred dawns.'], ['candle ring', 'Twenty-one candles, weighed true.'], ['dawn wheel', 'EOS is cut into its rim.'], ['crown mirror', 'Second notch aims at the wick.'], ['beam housing', 'Ninety degrees is straight up.'], ['roof hatch', 'Dawn is leaking around its edges.'], ['archivist desk', 'A ledger of every wrong code ever tried.'], ['final plaque', 'Light answers light.'],
  ];
  const HOTSPOTS = HOTSPOT_WORDS.map(([name, desc], i) => ({
    id: 'hot' + i, name, desc, room: ROOMS[Math.floor(i / 8)].id,
    x: 6 + (i % 8) * 12, y: 18 + ((i * 37) % 55),
  }));

  const MODES = [
    { id: 'story', name: 'Story', desc: 'No clock. Hints cost score, alarm still bites.' },
    { id: 'timed', name: 'Timed 20:00', desc: 'Twenty minutes on the clock, then the archive seals.' },
    { id: 'hardcore', name: 'Hardcore', desc: 'No hints at all. Every wrong code raises alarm x2.' },
    { id: 'passplay', name: 'Pass-and-Play', desc: 'Two players alternate turns; per-player score is kept.' },
  ];

  const ENDINGS = [
    { id: 'dawn', name: 'Dawn Archivist', cond: 'Finish with alarm under 3 and under 5 hints used.' },
    { id: 'keeper', name: 'Keeper of Light', cond: 'Finish carrying 12 or more items.' },
    { id: 'dim', name: 'Dim Escape', cond: 'Finish any other way — out, but in shadow.' },
    { id: 'bargain', name: "Patrol's Bargain", cond: 'Finish after alarm reached 9: the Archivist lets you go, for a price.' },
  ];

  const FEAT_NAMES = [
    'First step', 'First lock', 'Gate opener', 'Dial turner', 'Rotor reader', 'Lever hand',
    'Mirror slider', 'Cipher breaker', 'Balancer', 'Beam aimer', 'First combine', 'Room 2 reached',
    'Room 3 reached', 'Room 4 reached', 'Room 5 reached', 'Room 6 reached', 'Ten steps', 'Twenty steps',
    'Thirty steps', 'All 36 steps', 'Five locks', 'Twelve locks', 'All 24 locks', 'Five items',
    'Twelve items', 'Twenty items', 'All combines tried', 'Clean hands (no wrong code)', 'Ledger keeper (5 wrong logged)',
    'Hint-free room', 'Speed reader (under 10:00)', 'Lantern lighter',
  ];
  const FEATS = FEAT_NAMES.map((name, i) => ({ id: 'feat' + i, name }));

  L.DATA = { LOCK_TYPES, ROOMS, ITEMS, COMBINES, LOCKS, STEPS, HOTSPOTS, MODES, ENDINGS, FEATS };
  if (typeof module !== 'undefined' && module.exports) module.exports = L.DATA;
})();
