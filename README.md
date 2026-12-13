# DAWNLINE — a day on the lake

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/fulede9394/makefun-dawnline/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/fulede9394/makefun-dawnline/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A complete fishing game in the browser: one dawn-to-dusk day on a quiet lake,
cast after cast, with every catch logged and sold before the light goes.

## How to play

- **Aim** with the mouse (or ←/→). The dotted arc shows where the bobber will land.
- **Hold SPACE** (or mouse button) to charge the cast, release to throw.
- Fish shadows cruise toward the bobber. When the **!** pops, press SPACE to hook.
- **Fight:** hold SPACE to reel the fish toward the dock, ease off when the
  tension gauge climbs into the red — push it too far and the line snaps;
  give too much slack and the fish runs for the reeds.
- Every landed fish goes in **Today's Log** with its weight and sale price;
  the panel keeps the day's running worth and your best catch.
- Each cast takes time. At 18:00 the lake closes: spend the day's earnings
  on better bait (**1** Garden Worm, **2** River Shrimp $25, **3** Copper
  Spoon $60 — better bait bites faster and draws rarer fish), then fish
  tomorrow. A Golden Koi is worth $60/kg, if the lake feels generous.

## Run

Static files, no build step, no network: serve `game/` with any static
server and open `index.html` in desktop Chrome, e.g.
`python3 -m http.server -d game 8080`.

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies the
game and screenshots out and writes `dossier.json`.
