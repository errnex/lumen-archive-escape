# The Lumen Archive II — 6 rooms, 36 puzzle steps, 24 locks, 8 lock types, 28 items, 10 combines, 48 hotspots, 4 modes, 4 endings; every wrong code raises the alarm

[![make.fun](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/errnex/lumen-archive-escape/rank.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/errnex/lumen-archive-escape/reward.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)

A complete browser escape room in a light-archive / observatory library. The
archive door sealed at dawn; work through six rooms, light the great lantern,
and get out before the Archivist's patrol catches up with your mistakes.

## Counted mechanics (all verified by `node test-logic.mjs`, 34 checks)

- 6 rooms, each with its own palette and SVG scene
- 36 puzzle steps in a dependency chain (6 per room)
- 24 locks across 8 lock types: keypad, dial, symbol rotor, lever tumbler,
  mirror slide, cipher wheel, weight balance, light-beam alignment
- 28 inventory items and 10 combine recipes (A + B -> C, visible combine strip)
- 48 inspectable hotspots with one-line descriptions
- Wrong-code ledger: every rejected code is logged on screen with its attempt
  count; the alarm meter rises per wrong code and triggers consequences at
  thresholds — alarm 3 dims the room lights, alarm 6 burns 2:00 off the
  clock, alarm 9 sends the Archivist on patrol to re-lock your last lock
- 4 modes: Story, Timed (20:00 countdown), Hardcore (no hints, alarm x2),
  Pass-and-Play (2 players alternate turns, per-player score)
- Tiered hints: 3 tiers per puzzle step (nudge, method, answer), hint use
  costs score (-10 / -25 / -50)
- 4 endings with distinct end cards and unlock conditions (time, alarm,
  hints, items carried)
- 32 feats/achievements tracked and shown
- On-screen puzzle link map (36 nodes, dependency edges, solved state coloured)
- HUD: room x/6, puzzles x/36, locks x/24, codes found, alarm meter, timer,
  score, mode, inventory strip, hint/map/feats buttons, ledger feed
- Save/resume via localStorage, restart, WebAudio beeps, keyboard support
  (digits, Enter, H for hint, M for map), no external assets

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser. Screenshot presets used for
`screenshots/` are `?shot=cover`, `?shot=map`, `?shot=ledger`, `?shot=hints`
(real engine play, deterministic).

## Hand in / verify

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # copies game/ + screenshots/, writes dossier.json
node test-logic.mjs                                   # counts, solution path, alarm, determinism
```

Source is split by job: `game/src/data.js` (world data), `game/src/engine.js`
(pure logic: locks, ledger, alarm, combines, hints, modes, feats, endings),
`game/src/render.js` (HUD, scenes, widgets, map), `game/src/main.js` (input,
sound, save, screenshot presets). MIT licensed.
