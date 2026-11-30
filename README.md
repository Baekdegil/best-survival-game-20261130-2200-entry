![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)
![rank](https://make.fun/badge/best-survival-game-20261130-2200/Baekdegil/best-survival-game-20261130-2200-entry/rank.svg)
![reward](https://make.fun/badge/best-survival-game-20261130-2200/Baekdegil/best-survival-game-20261130-2200-entry/reward.svg)

# Emberfall Vale — a survival game

Entry for the [make.fun bounty "Make the best survival game"](https://make.fun/bounty/best-survival-game-20261130-2200).

A lone survivor in a wild valley. Gather wood, stone, berries and herbs, craft
a torch and a stone axe, light a campfire before night falls, build a shelter,
walls and spike traps — and survive the wolves that hunt after dark. Survive
3 days to win the vale.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and play in desktop Chrome. No network request is made;
every script, sound and image is a file under `game/` or drawn in code.

- **Move:** WASD or arrow keys. **Sprint:** hold Shift (costs stamina).
- **Gather:** click a tree, rock, berry bush or herb patch nearby (or press E).
- **Attack:** Space or click a wolf or boar. The axe is your friend.
- **Craft:** press C — torch, stone axe, cooked meat, herbal bandages.
- **Build:** press B — campfire, lean-to shelter, wooden walls, spike traps.
  Click the ground to place the ghost on the grid.
- **Eat:** press 3 for berries, 4 for cooked meat. **Heal:** press 5.
- **Pause:** Esc. **Help:** H. **Mute:** M. **Restart after death:** R.

## Survival systems

- **Day/night cycle** with a sun/moon dial: wolves spawn and hunt at night,
  and firelight keeps them back.
- **Health, hunger, warmth and stamina:** hunger drains constantly, cold bites
  at night and in the rain, and being fed and warm near shelter heals you.
- **Gathering → crafting → danger:** wood and stone become a campfire, walls
  and spikes; herbs become bandages; raw meat cooks at the fire.
- **Weather:** rain, fog at dawn and dusk, wind-blown leaves.
- **Creatures:** grey wolves (night hunters), brown boars (charge when
  cornered, drop meat), black crows (circle overhead, peck at berries).
- **Quests:** six milestones from "Gather 5 wood" to "Survive to day 3",
  plus a score and a day counter.

## Layout

- `game/index.html` — the page; `game/src/main.js` — the game loop.
- `game/src/config.js` — tuning; `random.js` — seeded RNG (fixed world seed,
  so every run and screenshot reproduces); `world.js` — terrain, resources,
  buildings, clock and weather; `creatures.js` — wolf, boar and crow AI;
  `player.js` — movement, gathering, vitals and inventory; `crafting.js` —
  recipes and building placement; `render.js` — canvas drawing, lighting,
  HUD and menus; `audio.js` — WebAudio sounds synthesised in code;
  `input.js` — keyboard and mouse; `shots.js` — deterministic screenshot scenes.
- `main.ts` — the hand-in program (Node 22 stdlib only): copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — 1-cover (day camp), 2-night (torch-lit wolves),
  3-craft (crafting menu), 4-storm (rain at dusk), all real renders of this
  game's code in desktop Chrome at 1280×800.

## Licence

MIT — see `LICENSE`.
