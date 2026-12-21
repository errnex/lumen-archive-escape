# The Lumen Archive — 5-Room Escape Room, 21 Linked Puzzles, 3 Endings

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/errnex/lumen-archive-escape/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/errnex/lumen-archive-escape/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)


A point-and-click escape room in a flooded coastal archive lighthouse.
You are locked in at night with the tide rising: **20:00 on the clock**,
five rooms to unlock, and the tide ledger to decide over.

## What is inside (countable)

- **5 rooms**, unlocked in sequence: Reading Room, Chart Room,
  Clock Gallery, Pump Room, Lamp Room — each a hand-drawn Canvas 2D
  scene (rain windows, sea, lamp glow, gears, pipes, Fresnel lens).
- **21 linked puzzles** in one chain: painting digits → desk keypad →
  brass key → cabinet → UV torch combining → UV arrow trail → loose
  floorboard → diary riddle → mirror writing → book order → sliding
  shelf → wall safe code → clock hands → magnet combining → drain
  fishing → toolbox → vent diagram → fuse-box rewiring logic → radio
  word+symbol → lamp colour dial → final door keypad+dial → ledger choice.
- **Inventory with item combining** (UV torch + batteries,
  magnet + string): select an item, click a hotspot to use it.
- **HUD with 8 elements**: tide timer, room name + x/5, puzzles n/21
  with progress pips, 5-room map strip (locked/open/current), tiered
  hint button with count, pause, sound toggle, save indicator, plus an
  objective line and selected-item readout.
- **Tiered hints**: 3 tiers per puzzle (nudge → pointer → answer),
  unlocking progressively.
- **3 endings**: Archivist (take the ledger), Ashes (burn it in the
  lamp), and the Tide ending if the timer runs out.
- **Save/progress**: autosave to localStorage, continue on reload,
  manual save button, N for a new game.
- **Synthesized WebAudio**: clicks, keypad beeps, unlocks, success
  chords, seven bells, radio static, rain ambience. No audio files.
- **Keyboard + mouse**: click hotspots; 1–5 / arrows / A,D switch
  rooms; H hints; I cycle items; P pause; M sound; Esc close panels;
  digits type into keypads.

## Run it

Serve the folder and open the game (ES modules need http, or use the
bundled server):

    node serve.ts
    # then open http://localhost:8080

Screenshot states are deterministic: `game/index.html?shot=1..4&seed=1`.

## Layout

- `game/index.html` + `game/src/*.js` — the game (no network, no
  external assets, Canvas 2D only). Modules: `puzzles.js` (registry),
  `state.js` (pure rules), `rooms.js` (hotspots), `render.js` (scenes,
  HUD, inventory), `modals.js` (lock panels), `audio.js`, `input.js`,
  `shots.js`, `main.js`.
- `main.ts` + `vendor/makefun-game.ts` — make.fun program entry; copies
  `game/` and `screenshots/` to the output and writes `dossier.json`.
- `test-logic.mjs` — Node test that plays the full chain to both
  endings and asserts puzzle count, combos, hint tiers and save/load.
- `screenshots/` — 4 gameplay screenshots, 1280×720.
