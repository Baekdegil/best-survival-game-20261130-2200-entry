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

## v2 (this session)

- Code commit: `5accdfe3e904d4ce5cb574662dcb844d613f7527`
- Anchor re-quoted at session start: `makefun anchor c23664c74a82f4dbdd0d2956276a2b2735ae960a round 34424406`

### Systems added

- **Fishing** (`game/src/fishing.js`, new): pond in the pine grove; fishing
  rod crafted at a workbench (2 wood + 2 herb fibre); press E at the pond's
  edge to cast, press E again during the bite window (1.5 s) to reel in a
  fish. Raw fish +22 hunger, cooked fish at a campfire +40 hunger / +6
  health. Bobber, line and a "BITE! Press E!" callout are drawn in the world.
- **Alpha wolf boss** (`game/src/boss.js`, new; `creatures.js` extended): on
  night 2 a larger alpha (120 HP, 16 damage, speed 215, radius 30) hunts —
  scarred muzzle, glowing red eyes, "ALPHA WOLF" label, and it does not fear
  firelight. Killing it drops a wolf pelt (+50 score).
- **Workbench** (new buildable, 8 wood + 4 stone): unlocks the advanced
  recipes — fishing rod, stone spear (50 damage, 108 range), warm cloak.
  Recipes needing one are gated by proximity and marked "(needs workbench)"
  in the crafting menu.
- **Quests grown 6 → 10**: Build a workbench, Catch your first fish, Slay
  the alpha wolf, Craft the warm cloak.
- **Pine grove micro-biome** (`world.js`): the south-east corner has darker
  pinegrove ground, 18 extra tall pines, and a rocky outcrop of 5 rich stone
  nodes (5 hits, +3 stone per mine). The pond sits at the grove's edge.
- **Berry regrowth**: a picked bush is spent, then sprouts again a day
  (150 s) later; regrowing bushes are drawn as sprouts with a "regrowing…"
  label, so food stays renewable.
- **Warm cloak** (1 pelt + 2 herb at a workbench): halves night and rain
  warmth drain; drawn as a blue-grey cloak on the player. The stone spear is
  drawn in the player's hands when owned. Hotbar grown to 7 slots (6 = fish,
  7 = cooked fish); inventory row now shows fish and pelts.
- **Bug fixed while wiring v2**: in v1 `craft()` spent a building's cost at
  selection time and `placeSelected()` then re-checked `canCraft()`, so
  placing any building via the menu always failed after paying once.
  Buildings now pay on placement only; cancelling costs nothing.

### Tests

- Node logic test (`/tmp/v2test.mjs`): **44 passed, 0 failed** — quest
  count 10; grove tiles/pines/rich rocks present; rich rock +3 stone; berry
  picked → spent with regrowAt ≈ +150 s → alive again after a day;
  rod/spear/cloak locked without a workbench and unlocked with one;
  workbench placeable; rod craft + cast + bite + reel-in = 1 fish; raw fish
  +22 hunger; cooked fish craftable at a fire, +40 hunger; alpha spawns only
  on night 2, 120 HP / 215 speed / radius 30, 3 spear hits to kill, drops
  1 pelt; cloak craftable with pelt; cloak halves night warmth drain
  (80 → 69 in 10 s vs 80 → 58 without); 13 recipes total.
- Demo-flow replication (`/tmp/v2demo.mjs`): torch → rod → fish caught →
  cooked fish, final score 61. **DEMO OK**.
- Browser play-test: Google Chrome 158, `node serve.ts` on localhost:8080.
  Title screen, all four `?shot=` scenes and the scripted `?shot=demo`
  play-through all rendered with zero uncaught exceptions (`#err` empty on
  every load). Demo status in the live browser: score 61, matching the Node
  replication. (The first demo run scored 21 — the rod craft failed for lack
  of wood/herbs after the torch; the demo now gathers 4 wood / 3 herbs first.)
- `main.ts` run twice into separate dirs: outputs byte-identical
  (`diff -r` clean). Dossier 765,528 bytes (< 1.5 MiB); game/ 114,854 bytes,
  13 files (< 48 MiB); no symlinks; no `http(s):` references in `game/`.

### Screenshots (1280×800, real Chrome renders, JPEG)

- `screenshots/1-cover.jpg` (126,742 B) — day at the pond in the pine
  grove: fishing with a bite on, workbench, lit campfire, shelter, wall,
  wolf at the treeline, boar, rich rocks, 4 quests done.
- `screenshots/2-night.jpg` (92,750 B) — night 2, torch lit, the alpha wolf
  (labelled, glowing red eyes) hunting with two pack wolves, cloak + spear.
- `screenshots/3-craft.jpg` (163,079 B) — crafting menu open, all 13
  recipes, workbench-gated rows marked, pond and boar behind.
- `screenshots/4-storm.jpg` (102,115 B) — rain at dusk, walls/spikes/
  workbench, boar charging, warmth 54.

### Fixes made after first screenshots

- Cover camp moved twice: first the campfire sat behind the inventory bar,
  then the workbench label read "ORKBENCH" behind a pine; camp re-placed on
  verified-clear spots (campfire 1380,1040; workbench 1480,1080).
- Workbench label now has a dark backing pill so it reads over trees.
- Warm cloak recipe description shortened so its cost no longer collides
  with the "(needs workbench)" note in the menu.

## Not done by this session (parent's job)

Bundling, `makefun check`, submit — never run here. Usage rows still need
attaching by the parent.
