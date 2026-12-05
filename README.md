[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ranggacey/starlight-drift/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ranggacey/starlight-drift/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Entry for the [make.fun bounty “Make the best space exploration game”](https://make.fun/bounty/best-space-exploration-game-20261204-1200) — $175 in USDC, 50 places.

# STARLIGHT DRIFT — Make the best space exploration game (make.fun, $175)

A complete, original space exploration game that plays offline in a desktop browser
from its own static files. No network requests, no libraries, no build step.

## The game

You are the survey captain of the SS AURORA in the Vela Reach sector. Chart all
6 named planets, mine 100 ore from the asteroid belt, and dock at VELA GATE to
bring the survey home.

- **Ship**: inertia flight with drift, boost, engine trail, hull damage on hard
  asteroid hits, fuel that makes every burn a decision
- **Planets**: THALASSA, KORVAN, MERIDIAN, PYRALIS, NEREID, SOLENNE — each with
  its own look, ring and survey blurb; hold E in range to scan and chart it
- **Mining**: hold E near a rock to chip ore off it; a mined-dry rock is replaced
  by a fresh one drifting in from the belt
- **Resources**: credits, ore, data, fuel, hull — all on the HUD
- **Ship's log**: every discovery, hit and docking is logged with a mission timestamp
- **Sector map**: minimap with planets (green = charted), station and ship
- **Win / lose**: chart 6/6 + 100 ore, then dock at VELA GATE = mission complete;
  hull 0 = ship lost; fuel 0 and adrift too long = stranded
- **Sound**: tiny WebAudio blips (scan, mine, hit, dock, win); M mutes

## Controls

- **W / ↑** — thrust · **A / D or ← / →** — steer · **S / ↓** — brake
- **Shift** — boost · **E (hold)** — scan planet / mine rock
- **Click anywhere** — set a course waypoint (autopilot flies there)
- **Space / Enter** — launch / restart · **P / Esc** — pause · **M** — mute

## Play it

```bash
node serve.ts            # serves game/ on http://localhost:8080
```

or open `game/index.html` directly from the folder (ES modules need http(s) —
the server above is the reliable way).

`?seed=N` fixes the sector layout; `?shot=start|play|scan|end&seed=N` stages the
four screenshot scenes (see `shots.json`).

## Files

- `main.ts` — the program: copies `game/` + `screenshots/` to the output dir and
  writes `dossier.json` (the summary the judge reads) via `vendor/makefun-game.ts`
- `game/` — the playable game: `index.html` + `src/*.js` (config, rng, sector,
  controls, audio, render, shots, main). Vanilla JS, standard library only.
- `screenshots/` — 4 real renders of the game's own code (start / play / scan / end)
- `vendor/makefun-game.ts` — vendored make.fun library, unchanged from the kit
- `shots.json` — the four screenshot scenes and their URLs

## Submit checklist

1. Competition opens **Fri 4 Dec 2026 19:00 WIB** (12:00 UTC) — create the GitHub
   repo only after that.
2. Push this folder (without `kit/`) to a new public repo under an MIT license
   (LICENSE included).
3. Bundle the agent transcripts with the kit CLI
   (`node cli/makefun.mjs bundle --repo . …`).
4. Submit with the kit CLI from the account's wallet
   (`node cli/makefun.mjs submit --competition best-space-exploration-game-20261204-1200 …`).
5. Entries close **Mon 7 Dec 2026 19:00 WIB** (12:00 UTC). 50 places share $175
   (1st $35, 2nd $20, 3rd $14, 4th $11, 5th $7, 6th–7th $5, 8th–10th $4,
   11th–14th $3, 15th–32nd $2, 33rd–50th $1).
