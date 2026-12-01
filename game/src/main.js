// Emberfall Vale — the game loop. Wires input, world, creatures, player,
// crafting and rendering together, runs the day/night clock, the quests, the
// night wolf spawns and the screen flow (title, play, pause, game over).
import { VIEW_WIDTH, VIEW_HEIGHT, WORLD_WIDTH, WORLD_HEIGHT, GAME_TITLE, QUESTS, RECIPES, HOUND_INTERCEPT_RANGE } from './config.js';
import { createWorld } from './world.js';
import { createCreatures } from './creatures.js';
import { createPlayer } from './player.js';
import { createCrafting } from './crafting.js';
import { createFishing } from './fishing.js';
import { createWater } from './water.js';
import { createFarming } from './farming.js';
import { createArchery } from './archery.js';
import { createBoss } from './boss.js';
import { createCompanion } from './companion.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER } from './render.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const audio = createAudio();
const input = createInput(canvas);
const renderer = createRenderer(canvas);

window.addEventListener('error', (event) => {
  const err = document.getElementById('err');
  if (err) err.textContent = `ERROR: ${event.message} at ${event.filename}:${event.lineno}`;
  document.title = `ERROR: ${event.message}`;
});

function createGame() {
  const world = createWorld();
  const creatures = createCreatures();
  creatures.seedHerd();
  const playerApi = createPlayer(world);
  const crafting = createCrafting(playerApi, world, audio);
  const fishing = createFishing(playerApi, world, audio);
  const water = createWater(playerApi, world, audio);
  const farming = createFarming(playerApi, world, audio);
  const archery = createArchery(playerApi, creatures, world, audio);
  const boss = createBoss(creatures);
  const companion = createCompanion(playerApi, creatures, world, audio);
  const game = {
    world,
    creatures,
    playerApi,
    player: playerApi.player,
    crafting,
    fishing,
    water,
    farming,
    archery,
    boss,
    companion,
    camera: { x: 0, y: 0 },
    messages: [],
    quests: QUESTS.map((quest) => ({ ...quest, done: false })),
    screen: SCREEN_TITLE,
    showHelp: false,
    nightSpawnedDay: 0,
    cookedOnce: false,
    over: false,
    addMessage(text) {
      game.messages.push({ text, life: 6 });
      if (game.messages.length > 4) game.messages.shift();
    },
    completeQuest(id, text) {
      const quest = game.quests.find((q) => q.id === id);
      if (quest && !quest.done) {
        quest.done = true;
        game.player.score += 20;
        game.addMessage(`Quest done: ${text}`);
        audio.questDone();
      }
    },
  };
  return game;
}

let game = createGame();

function updateCamera() {
  game.camera.x = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, game.player.x - VIEW_WIDTH / 2));
  game.camera.y = Math.max(0, Math.min(WORLD_HEIGHT - VIEW_HEIGHT, game.player.y - VIEW_HEIGHT / 2));
}

function checkQuests() {
  const p = game.player;
  if (p.woodGathered >= 5) game.completeQuest('wood5', 'Gather 5 wood');
  if (game.world.state.buildings.some((b) => b.kind === 'campfire')) game.completeQuest('fire', 'Light your first campfire');
  if (game.world.state.buildings.some((b) => b.kind === 'shelter') && game.world.state.day <= 2) game.completeQuest('shelter', 'Build a shelter before night 2');
  if (game.cookedOnce) game.completeQuest('cook', 'Cook a meal at the fire');
  if (p.wolvesDrivenOff >= 1) game.completeQuest('wolf', 'Drive off a wolf');
  if (game.world.state.day >= 3) game.completeQuest('day3', 'Survive to day 3');
  if (game.world.state.buildings.some((b) => b.kind === 'workbench')) game.completeQuest('workbench', 'Build a workbench');
  if (p.fishCaught >= 1) game.completeQuest('fish', 'Catch your first fish');
  if (p.alphaSlain >= 1) game.completeQuest('alpha', 'Slay the alpha wolf');
  if (p.hasCloak) game.completeQuest('cloak', 'Craft the warm cloak');
  if (p.drankPond) game.completeQuest('drink', 'Drink from the pond');
  if (game.farming.state.plantedOnce) game.completeQuest('plant', 'Plant your first crop');
  if (p.deerSlain >= 1) game.completeQuest('deer', 'Hunt a deer');
  if (game.world.state.buildings.some((b) => b.kind === 'torchPost')) game.completeQuest('torchPost', 'Build a torch post');
  if (p.hasBow) game.completeQuest('bow', 'Craft a hunting bow');
  if (p.arrowsFletched >= 3) game.completeQuest('arrows', 'Fletch a bundle of arrows');
  if (p.stagSlain >= 1) game.completeQuest('stag', 'Bring down a stag');
  if (p.hasCollar) game.completeQuest('collar', 'Craft a hound collar');
  if (game.companion.state.hound !== null) game.completeQuest('tame', 'Tame a wolf into your hound');
  if (game.companion.state.houndKills >= 1) game.completeQuest('houndKill', 'Your hound brings down a wolf');
}

function useHotbar(slot) {
  const p = game.player;
  p.hotbar = slot;
  if (slot === 2) {
    if (game.playerApi.eatBerries(audio)) game.addMessage('Ate berries (+12 hunger).');
    else game.addMessage('No berries — pick a berry bush.');
  } else if (slot === 3) {
    if (game.playerApi.eatCookedMeat(audio)) game.addMessage('Ate cooked meat (+34 hunger).');
    else game.addMessage('No cooked meat — cook raw meat at a campfire.');
  } else if (slot === 4) {
    if (game.playerApi.useBandage(audio)) game.addMessage('Bandage applied (+30 health).');
    else game.addMessage('No bandages — craft one from 2 herbs (C).');
  } else if (slot === 5) {
    if (game.playerApi.eatFish(audio)) game.addMessage('Ate raw fish (+22 hunger).');
    else game.addMessage('No fish — cast a line at the pond (E).');
  } else if (slot === 6) {
    if (game.playerApi.eatCookedFish(audio)) game.addMessage('Ate cooked fish (+40 hunger).');
    else game.addMessage('No cooked fish — cook a fish at a campfire.');
  } else if (slot === 7) {
    game.addMessage(game.water.drinkFromWaterskin());
  } else if (slot === 8) {
    if (game.playerApi.eatCookedVenison(audio)) game.addMessage('Ate cooked venison (+44 hunger).');
    else if (game.playerApi.eatVenison(audio)) game.addMessage('Ate raw venison (+26 hunger).');
    else game.addMessage('No venison — hunt a deer, cook it at a campfire.');
  } else if (slot === 1) {
    if (p.hasTorch) {
      p.torchLit = !p.torchLit;
      game.addMessage(p.torchLit ? 'Torch lit.' : 'Torch put out.');
    } else game.addMessage('No torch yet — craft one (C).');
  }
}

function craftMenuClick(mouseX, mouseY) {
  const panelW = 560;
  const panelH = 740;
  const px = VIEW_WIDTH / 2 - panelW / 2;
  const py = VIEW_HEIGHT / 2 - panelH / 2;
  const keys = Object.keys(RECIPES);
  for (let i = 0; i < keys.length; i += 1) {
    const y = py + 84 + i * 30;
    if (mouseX >= px + 24 && mouseX <= px + panelW - 24 && mouseY >= y && mouseY <= y + 28) {
      const key = keys[i];
      const before = game.cookedOnce;
      const ok = game.crafting.craft(key);
      if (key === 'cookedMeat' && ok) game.cookedOnce = true;
      if (ok) game.addMessage(game.crafting.state.message);
      else game.addMessage(game.crafting.state.message || 'Cannot craft that.');
      if (!before && game.cookedOnce) checkQuests();
      return true;
    }
  }
  return false;
}

function stepGame(dt) {
  const clock = game.world.step(dt);
  if (clock.crossedDawn) {
    game.addMessage(`Day ${game.world.state.day} breaks over the vale.`);
    audio.dayBreak();
    // A new deer wanders in at dawn while the herd is thin.
    if (game.creatures.creatures.filter((c) => c.kind === 'deer' && c.alive).length < 2) game.creatures.spawnDeer();
    // A stag wanders in at dawn while none is left — the hunt goes on.
    if (game.creatures.creatures.filter((c) => c.kind === 'stag' && c.alive).length < 1) game.creatures.spawnStag();
  }
  const move = input.moveVector();
  const status = game.playerApi.step(dt, move, game.world, game.creatures, audio);
  game.fishing.step(dt);
  if (game.fishing.state.justCaught) {
    game.fishing.state.justCaught = false;
    game.addMessage('Caught a fish! Cook it at a campfire for a full meal.');
    checkQuests();
  }
  if (game.fishing.state.justEscaped) {
    game.fishing.state.justEscaped = false;
    game.addMessage('The fish got away — cast again.');
  }
  // Shared by melee kills, spike kills and arrow kills: drops, score and
  // quests for whatever went down.
  function creatureDown(creature) {
    game.player.score += 25;
    if (creature.kind === 'wolf') game.player.wolvesDrivenOff += 1;
    if (creature.kind === 'alpha') {
      game.player.alphaSlain += 1;
      game.player.score += 50;
      game.playerApi.addItem('pelt', 1);
      game.addMessage('The alpha wolf falls! Its pelt is yours — craft a warm cloak.');
      checkQuests();
    }
    if (creature.kind === 'boar') game.playerApi.addItem('meat', 2);
    if (creature.kind === 'deer') { game.player.deerSlain += 1; game.playerApi.addItem('venison', 2); checkQuests(); }
    if (creature.kind === 'bear') {
      game.player.bearSlain += 1;
      game.player.score += 50;
      game.playerApi.addItem('hide', 2);
      game.addMessage('The bear falls! Two thick hides — and the vale is safer tonight.');
      checkQuests();
    }
    if (creature.kind === 'stag') {
      game.player.stagSlain += 1;
      game.player.score += 25;
      game.playerApi.addItem('venison', 3);
      game.playerApi.addItem('hide', 1);
      game.addMessage('The stag falls! Three venison and a hide — the bow earns its keep.');
      checkQuests();
    }
    game.world.addFloat(creature.x, creature.y - 30, creature.kind === 'boar' ? '+2 meat' : creature.kind === 'alpha' ? '+1 wolf pelt!' : creature.kind === 'deer' ? '+2 venison' : creature.kind === 'bear' ? '+2 bear hide!' : creature.kind === 'stag' ? '+3 venison +1 hide!' : 'Wolf driven off!', '#ffd94d');
  }
  game.creatures.step(dt, game.player, game.world, {
    crowCaw() { audio.crowCaw(); },
    spikeHit(creature) { game.world.addFloat(creature.x, creature.y - 30, 'Spikes!', '#e5484d'); audio.hit(); },
    creatureDown,
    creatureAttack(creature, damage) {
      // A hound close by takes the bite for its survivor.
      const hound = game.companion.state.hound;
      if (hound !== null && hound.state !== 'down' && Math.hypot(hound.x - game.player.x, hound.y - game.player.y) <= HOUND_INTERCEPT_RANGE) {
        const downed = game.companion.takeHit(damage);
        game.companion.state.houndSaves += 1;
        game.world.burst(hound.x, hound.y - 10, '#d94f4f', 8);
        audio.wolfBite();
        game.addMessage(downed ? 'Your hound takes the bite — and goes down! Feed it meat (E).' : 'Your hound takes the bite for you!');
        return;
      }
      game.player.health = Math.max(0, game.player.health - damage);
      game.world.burst(game.player.x, game.player.y - 10, '#d94f4f', 8);
      audio.wolfBite();
      game.addMessage(creature.kind === 'alpha' ? 'The alpha wolf mauls you!' : creature.kind === 'bear' ? 'The bear mauls you — get to the fire!' : creature.kind === 'wolf' ? 'A wolf bites you!' : 'The boar charges you!');
    },
  });
  game.archery.step(dt, { creatureDown });
  game.companion.step(dt, { creatureDown });
  if (game.world.isNight() && game.nightSpawnedDay !== game.world.state.day) {
    game.nightSpawnedDay = game.world.state.day;
    game.creatures.spawnNightWolves(game.world.state.day, game.player.x, game.player.y);
    game.addMessage('Howls in the dark — wolves are hunting!');
    audio.wolfHowl();
  }
  // Night 2 brings the alpha wolf: bigger, faster, and unafraid of fire.
  if (game.world.isNight() && game.world.state.day === 2 && !game.boss.state.spawned) {
    game.boss.spawnAlpha(2, game.player.x, game.player.y);
    game.addMessage('A huge shape moves at the treeline — the ALPHA WOLF hunts tonight!');
    audio.wolfHowl();
  }
  // From night 3 a bear prowls the vale — slow, very strong, worth two hides.
  if (game.world.isNight() && game.world.state.day >= 3) {
    const bear = game.creatures.spawnBear(game.world.state.day, game.player.x, game.player.y);
    if (bear) {
      game.addMessage('A BEAR lumbers out of the dark — it does not fear fire!');
      audio.wolfHowl();
    }
  }
  for (let i = game.messages.length - 1; i >= 0; i -= 1) {
    game.messages[i].life -= dt;
    if (game.messages[i].life <= 0) game.messages.splice(i, 1);
  }
  checkQuests();
  if (game.player.health <= 0 && !game.over) {
    game.over = true;
    game.screen = SCREEN_OVER;
    audio.gameOver();
    audio.setFireLevel(0);
  }
  updateCamera();
}

function handleKeys() {
  if (input.wasPressed('Enter')) {
    audio.unlock();
    if (game.screen === SCREEN_TITLE) { game.screen = SCREEN_PLAY; game.addMessage('Survive 3 days. Gather wood, light a fire before dark.'); }
    else if (game.screen === SCREEN_OVER) { game = createGame(); game.screen = SCREEN_PLAY; }
  }
  if (input.wasPressed('Escape')) {
    if (game.showHelp) game.showHelp = false;
    else if (game.crafting.state.open) { game.crafting.state.open = false; game.crafting.state.selectedBuild = null; }
    else if (game.screen === SCREEN_PLAY) game.screen = SCREEN_PAUSE;
    else if (game.screen === SCREEN_PAUSE) game.screen = SCREEN_PLAY;
  }
  if (input.wasPressed('KeyH') && game.screen === SCREEN_PLAY) game.showHelp = !game.showHelp;
  if (input.wasPressed('KeyM')) { const muted = audio.toggleMute(); game.addMessage(muted ? 'Sound muted.' : 'Sound on.'); }
  if (game.screen === SCREEN_OVER && input.wasPressed('KeyR')) { game = createGame(); game.screen = SCREEN_PLAY; }
  if (game.screen !== SCREEN_PLAY || game.showHelp) return;
  if (input.wasPressed('KeyC')) {
    game.crafting.state.open = !game.crafting.state.open;
    game.crafting.state.tab = 'craft';
    if (!game.crafting.state.open) game.crafting.state.selectedBuild = null;
    audio.unlock();
  }
  if (input.wasPressed('KeyB')) {
    game.crafting.state.open = !game.crafting.state.open;
    game.crafting.state.tab = 'build';
    game.crafting.state.selectedBuild = 'campfire';
    audio.unlock();
  }
  if (input.wasPressed('KeyE')) {
    // Fishing comes first at the pond: cast, or reel in on a bite.
    if (game.fishing.state.fishing) {
      const result = game.fishing.reelIn();
      if (result) game.addMessage(result);
      checkQuests();
    } else if (game.water.atPondEdge(game.player.x, game.player.y)) {
      // At the pond: drink or fill the waterskin — unless you hold a rod,
      // in which case E belongs to fishing.
      const drinkResult = game.water.interactAtPond();
      if (drinkResult !== null) {
        game.addMessage(drinkResult);
        checkQuests();
      } else if (game.player.hasRod) {
        const result = game.fishing.startFishing();
        if (result) game.addMessage(result);
      } else {
        const gathered = game.playerApi.gatherNearest(game.world, audio);
        if (gathered === null) game.addMessage('Nothing to gather here — move closer to a tree, rock or bush.');
      }
    } else {
      // Your hound takes E before the chest: tame a wolf, feed a hurt
      // hound, or revive a downed one.
      const houndResult = game.companion.interact();
      if (houndResult !== null) {
        game.addMessage(houndResult);
        checkQuests();
      } else {
      // A storage chest nearby takes E before gathering: store food in it,
      // or take stored food back out.
      const chestResult = game.world.interactChest(game.playerApi);
      if (chestResult !== null) {
        game.addMessage(chestResult);
        checkQuests();
      } else if (game.player.hasHoe) {
        const farmResult = game.farming.interact();
        if (farmResult !== null) {
          game.addMessage(farmResult);
          checkQuests();
        } else {
          const gathered = game.playerApi.gatherNearest(game.world, audio);
          if (gathered === null) {
            const attacked = game.playerApi.attackNearest(game.creatures, audio);
            if (attacked === null) game.addMessage('Nothing to gather here — move closer to a tree, rock or bush.');
          }
        }
      } else {
        const gathered = game.playerApi.gatherNearest(game.world, audio);
        if (gathered === null) {
          const attacked = game.playerApi.attackNearest(game.creatures, audio);
          if (attacked === null) game.addMessage('Nothing to gather here — move closer to a tree, rock or bush.');
        }
      }
      }
    }
  }
  if (input.wasPressed('Space')) game.playerApi.attackNearest(game.creatures, audio);
  const digits = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'];
  for (let i = 0; i < digits.length; i += 1) {
    if (input.wasPressed(digits[i])) useHotbar(i);
  }
}

function handleMouse() {
  const mouseWorldX = input.mouse.x + game.camera.x;
  const mouseWorldY = input.mouse.y + game.camera.y;
  input.mouse.worldX = mouseWorldX;
  input.mouse.worldY = mouseWorldY;
  game.crafting.updateGhost(mouseWorldX, mouseWorldY);
  if (game.screen === SCREEN_TITLE) {
    if (input.consumeClick()) { audio.unlock(); game.screen = SCREEN_PLAY; game.addMessage('Survive 3 days. Gather wood, light a fire before dark.'); }
    input.consumeRightClick();
    return;
  }
  if (game.screen !== SCREEN_PLAY) { input.consumeClick(); input.consumeRightClick(); return; }
  if (game.crafting.state.open) {
    if (input.consumeClick()) craftMenuClick(input.mouse.x, input.mouse.y);
    input.consumeRightClick();
    return;
  }
  if (game.crafting.state.selectedBuild !== null) {
    if (input.consumeClick()) {
      if (game.crafting.placeSelected(mouseWorldX, mouseWorldY)) game.addMessage(game.crafting.state.message);
      else game.addMessage(game.crafting.state.message);
    }
    if (input.consumeRightClick()) game.crafting.state.selectedBuild = null;
    return;
  }
  if (input.consumeClick()) {
    audio.unlock();
    const attacked = game.playerApi.attackNearest(game.creatures, audio);
    if (attacked === null) {
      // A far click with a bow looses an arrow at that point; a near click
      // gathers, as before.
      const clickDistance = Math.hypot(mouseWorldX - game.player.x, mouseWorldY - game.player.y);
      if (clickDistance > 150 && game.player.hasBow) {
        const shot = game.archery.shoot(mouseWorldX, mouseWorldY);
        if (typeof shot === 'string') game.addMessage(shot);
      } else game.playerApi.gatherNearest(game.world, audio);
    }
  }
  input.consumeRightClick();
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  handleKeys();
  handleMouse();
  if (game.screen === SCREEN_PLAY && !game.showHelp && !game.crafting.state.open) stepGame(dt);
  else if (game.screen === SCREEN_PLAY && game.crafting.state.open) {
    // The world keeps turning while you craft — night does not wait.
    game.world.step(dt);
    updateCamera();
  }
  renderer.render(game, game.screen);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Deterministic screenshot staging is in shots.js; import it lazily so the
// live game never pays for it.
if (shotName) {
  import('./shots.js').then(({ stageShot }) => {
    game.screen = SCREEN_PLAY;
    stageShot(shotName, game, { stepGame, updateCamera, checkQuests });
    updateCamera();
    renderer.render(game, SCREEN_PLAY);
    document.title = `${GAME_TITLE} — shot ${shotName}`;
  });
} else {
  updateCamera();
  requestAnimationFrame(frame);
}
