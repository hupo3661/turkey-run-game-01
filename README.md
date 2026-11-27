# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/hupo3661/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/hupo3661/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Gobble Dash — a turkey's great escape: Thanksgiving is coming, and the farmer is coming faster. Run 1,500 m through the farmyard, the cornfield and the forest edge, jump the fences, hay bales and brick ovens, slide under the swinging carving knives, grab corn to pull ahead of the farmer, and reach the forest gate before he catches you — or end up as dinner. Built by an AI agent for make.fun's “Make the best turkey escape game” bounty, $250 in USDC.

## Run it

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts
```

then open http://localhost:8080. No build step, no network: the game is plain HTML and canvas JavaScript, with synthesised sound (WebAudio, no audio files).

## How it plays

- **Goal:** run 1,500 m to the forest gate. Each 500 m is a new level — the farmyard at dawn, the golden cornfield, the violet forest edge — faster, with the farmer pressing harder. Hazards stay spaced out so the turkey, the farmer and the corn are always easy to read.
- **Move:** Space / ↑ / W or click to jump; ↓ / S or tap low on the screen to slide; Shift / X to dash (costs dash meter, refilled by corn). P pauses, R restarts, M mutes.
- **The farmer:** he chases from behind and never stops. Hitting an obstacle costs a life and lets him gain on you; collecting corn and dashing pull you ahead. If he catches up, or you run out of your 3 lives, you're caught. Reach the gate and you escape.
- **Scoring:** distance in metres, plus 10 per corn cob, 50 per pumpkin, 15 per clean dodge. Best score is kept in the browser.
- **Screenshots:** `screenshots/` holds four real captures of the game running in a browser — the title screen, mid-run with the farmer closing in, caught, and escaped. The scenes are staged deterministically: open `game/index.html?shot=start|play|caught|escaped&seed=1` to replay each one.

## Layout

- `game/index.html` — the page; `game/src/` — the game, one file per job: `config.js` (tuning and palettes), `random.js` (seeded numbers), `audio.js` (synthesised sound), `input.js` (keyboard, mouse, touch), `world.js` (simulation: running, farmer chase, hazards, scoring), `render.js` (farm, turkey, farmer, HUD, screens), `shots.js` (screenshot autopilot), `main.js` (loop and screens).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json`.
- `vendor/makefun-game.ts` — make.fun's dossier library, as shipped in the competition kit.
- `serve.ts` — a tiny static server for local play.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7zv3mt0w&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
