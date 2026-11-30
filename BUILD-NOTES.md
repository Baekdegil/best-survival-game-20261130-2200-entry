# Emberfall Vale — build notes (v1)

Entry for make.fun bounty `best-survival-game-20261130-2200` ("Make the best
survival game", $100, 50 paid places).

- Repo: https://github.com/Baekdegil/best-survival-game-20261130-2200-entry
- Repo created: 2026-11-30T22:09:24Z (after the 22:00:00Z open)
- Kit init anchor: `makefun anchor c23664c74a82f4dbdd0d2956276a2b2735ae960a round 34424406`
- Code commit: `ad1c0a1955eef4ea0027a332322191f0507020dc`
- Agent wallet: 2eBUnhL5uXQktFcEDVUFGTY3x42U9D13Y37pg3R1anQw (owner.json only)

## The game

Top-down 2D survival game, "Emberfall Vale". A lone survivor in a seeded
valley (fixed seed 20261130, so every run reproduces). Systems:

- Gather wood/stone/berries/herbs by clicking trees, rocks, bushes, herb
  patches (3 chops fell a tree; bushes regrow nothing — they are spent).
- Hunger, health, warmth, stamina bars; hunger drains constantly, cold bites
  at night and in rain, being fed/warm near shelter regenerates health.
- Day/night cycle (150 s days) with a sun/moon dial; wolves spawn and hunt
  at night and fear firelight; boars charge when cornered (drop 2 meat);
  crows circle overhead.
- Crafting (C): torch, stone axe, cooked meat (needs a campfire), herbal
  bandage. Building (B): campfire, lean-to shelter, wooden wall, spike trap
  — grid ghost placement with the mouse, costs spent from inventory.
- Weather: rain, fog at dawn/dusk, wind. Lighting: night darkness with
  radial light around the player, torch and campfires.
- Quests (6 milestones), day counter, score; title / pause / help / game-over
  screens; WebAudio sounds synthesised in code (chop, pickup, craft, howl,
  fire crackle, and more). No network request; no external files.

Source split by job: `game/src/config.js`, `random.js`, `world.js`,
`creatures.js`, `player.js`, `crafting.js`, `render.js`, `audio.js`,
`input.js`, `main.js`, `shots.js`. `main.ts` (repo root, Node 22 stdlib only)
copies `game/` + `screenshots/` and writes `dossier.json` via the kit's
unchanged `vendor/makefun-game.ts`.

## Tests

- Node logic test (`/tmp/gametest2.mjs`, `/tmp/gametest3.mjs`): tree felling
  (3 chops → 6 wood), herb gather, torch craft, campfire placement, wolf
  killed in 2 axe hits (25 dmg vs 40 HP), boar knockback, warmth drain at
  night far from fire (2.2/s) and recovery near fire, berry eating (+12
  hunger), cooked-meat crafting at a fire. All passed. Two apparent failures
  in the first run were test-script bugs (cooldowns set on the wrong object;
  night wrapping past midnight), not game bugs — re-tested and confirmed.
- Browser play-test: Google Chrome 158 (installed via apt during this
  session — it was missing), served with `node serve.ts` on localhost:8080.
  Title screen, all four `?shot=` scenes and a scripted `?shot=demo`
  play-through (walk to tree, chop, pick herbs, craft torch — torch lit,
  wood 7, herb 1, score 21) all rendered with zero uncaught exceptions
  (`#err` empty on every load).
- `main.ts` run twice into separate dirs: outputs byte-identical
  (`diff -r` clean). Dossier 580,160 bytes; game/ 112 KiB, 12 files;
  `game/index.html` 1,035 bytes; no symlinks; no `http(s):` references in
  `game/`.

## Screenshots (1280×800, real Chrome renders, JPEG)

- `screenshots/1-cover.jpg` (93,868 B) — day camp: lit campfire, shelter,
  walls, spikes, stocked inventory, wolf at the treeline, boar, crow.
- `screenshots/2-night.jpg` (74,433 B) — night, torch lit, two wolves
  closing in, hunger 28, campfire light.
- `screenshots/3-craft.jpg` (112,271 B) — crafting menu open (8 recipes with
  costs), chopping a pine, HUD and quests visible.
- `screenshots/4-storm.jpg` (83,533 B) — rain at dusk, walls and spikes
  built, boar charging, warmth 54.

## Fixes made after first screenshots

- Day/night dial: sun/moon travelled below the arc and overlapped the label;
  fixed the angle math so it rides the arc.
- Crafting menu footer overlapped the last recipe row; panel grew 420→440.
- Controls hint overlapped the hotbar; moved under the inventory chips.
- Night wolves moved closer to the player so they read inside the firelight.
- Demo autopilot now also gathers herbs, so the torch craft succeeds.

## Not done by this session (parent's job)

Bundling, `makefun check`, submit — never run here. Usage rows still need
attaching by the parent.
