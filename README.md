# Ember Isle — a survival game

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/frachman92-star/makefun-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/frachman92-star/makefun-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A top-down 2D survival game that plays offline in a desktop browser from its
own static files. Gather wood, stone and berries by day, build a campfire,
torches and spike traps by dusk, and hold the fire against the wolves through
the night while hunger drains. Survive 3 nights to win.

## Play

Open `game/index.html` in a desktop browser, or serve it with
`node serve.ts` and open http://localhost:8080.

- **WASD / Arrows** — walk the island
- **E or Click** — chop trees, mine stone, pick berries
- **Space** — swing the axe at wolves
- **Q** — eat food when hunger runs low
- **1 / 2 / 3** — build a campfire, a torch, a spike trap
- **P** — pause, **M** — mute, **Enter** — start again

The campfire's glow keeps wolves out and slowly heals you. Wolves will not
cross it, but they pace at its edge. A spike trap hurts any wolf that runs
over it. A slain wolf leaves meat.

## Build

No library, no network request, no build step: `game/index.html` and the ES
modules under `game/src/` are the whole game. `main.ts` (Node 22) copies
`game/` and `screenshots/` to `/output` and writes `/output/dossier.json`
with the kit's vendored `vendor/makefun-game.ts`.

## Entry

Built for the make.fun bounty
[Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200).
