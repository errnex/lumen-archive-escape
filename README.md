# The Lumen Archive — A Reading-Room Mystery

[![make.fun](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/errnex/lumen-archive-escape/rank.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/errnex/lumen-archive-escape/reward.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)

You stayed too late in the archive, and the archive noticed. A storm has the
harbour, the reading-room door has locked itself politely, and one lamp is
still burning. Read your way out: five lamp-lit rooms, twenty-one linked
puzzles, and a great ledger at the end that knows your name.

Every lock is a different kind of reading. A brass keypad wants the year on
the plaque. Four bright spines — RED, GOLD, TEAL, VIOLET — hide a shelf. A
dial safe wants the minute every clock stopped at. A polished mirror aims
lamplight into a brass eye. A scale wants the ledger's weight in 1s, 2s and
4s. Along the way you carry eighteen things and combine six of them: light a
candle, mend a torn page, oil a crank, polish a mirror, build a star lens,
bind twin keys. Wrong codes are not free — the lamps flicker, a stamp appears
("the archive notices"), and thirty seconds of your twenty minutes burn away.
At the last door you choose: take the ledger into the dawn, or leave the
archive its secret. Both endings are true.

## How to play

- Click a hotspot to examine or search it. The objective line at the top
  always says what the room wants next.
- Click an inventory item to select it, then click where it belongs — or
  click a second item to combine the two.
- Locks open a panel: type the keypad code, pull the books in order, set the
  dials, tilt the mirror, load the scale.
- `H` or the Hint button gives a hint; each puzzle has three, less shy each
  time. `Tab` + `Enter` plays by keyboard, `Esc` pauses.
- You have 20:00 of light. Progress saves automatically in your browser.

## Run it

```
node serve.ts        # then open http://localhost:8080
node test-logic.mjs  # counts + full solution + both endings, asserted
```

Plain static files under `game/` — canvas, no libraries, no network. The
rules live in `game/src/engine.js`, the counted content in
`game/src/data.js`, the hand-drawn rooms in `game/src/art.js`.
