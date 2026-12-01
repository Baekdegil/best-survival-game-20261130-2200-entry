// Crafting and building: recipes turn gathered wood, stone, berries and herbs
// into the things that answer the night — fire, light, walls, food, medicine.
// Building places a ghost on the grid with the mouse and spends the cost.
import { RECIPES, ARROWS_PER_CRAFT } from './config.js';

export function createCrafting(playerApi, world, audio) {
  const state = { open: false, tab: 'craft', selectedBuild: null, ghostX: 0, ghostY: 0, ghostValid: false, message: '' };

  function nearWorkbench() {
    for (const building of world.state.buildings) {
      if (building.kind === 'workbench' && Math.hypot(building.x - playerApi.player.x, building.y - playerApi.player.y) <= 320) return true;
    }
    return false;
  }

  function canCraft(key) {
    const recipe = RECIPES[key];
    if (!recipe) return false;
    if (!playerApi.hasResources(recipe.cost)) return false;
    if (recipe.needsFire) {
      const fire = world.nearestFire(playerApi.player.x, playerApi.player.y);
      if (fire === null || fire.distance > 260) return false;
    }
    if (recipe.needsWorkbench && !nearWorkbench()) return false;
    return true;
  }

  function craft(key) {
    const recipe = RECIPES[key];
    if (!recipe) return false;
    if (!canCraft(key)) {
      if (recipe.needsWorkbench && playerApi.hasResources(recipe.cost) && !nearWorkbench()) { state.message = 'That needs a workbench nearby — build one (B).'; return false; }
      state.message = 'Not enough resources — gather more first.'; return false;
    }
    if (recipe.build) {
      // Buildings pay on placement, not on selection — the cost is spent in
      // placeSelected, so cancelling costs nothing.
      state.selectedBuild = key;
      state.tab = 'build';
      state.message = `Placing ${recipe.name} — click the ground to build it.`;
      return true;
    }
    playerApi.spendResources(recipe.cost);
    if (key === 'torch') {
      playerApi.player.hasTorch = true;
      playerApi.player.torchLit = true;
      state.message = 'Torch lit — it follows you into the dark.';
    } else if (key === 'stoneAxe') {
      playerApi.player.hasAxe = true;
      state.message = 'Stone axe crafted — chops faster, hits harder.';
    } else if (key === 'fishingRod') {
      playerApi.player.hasRod = true;
      state.message = 'Fishing rod crafted — head to the pond and press E.';
    } else if (key === 'stoneSpear') {
      playerApi.player.hasSpear = true;
      state.message = 'Stone spear crafted — longer reach, 50 damage.';
    } else if (key === 'warmCloak') {
      playerApi.player.hasCloak = true;
      state.message = 'Warm cloak crafted — the night cold bites half as hard.';
    } else if (key === 'houndCollar') {
      playerApi.player.hasCollar = true;
      state.message = 'Hound collar crafted — offer 2 meat to a wild wolf (E).';
    } else if (key === 'bow') {
      playerApi.player.hasBow = true;
      state.message = 'Hunting bow crafted — click far away to loose an arrow.';
    } else if (key === 'arrows') {
      playerApi.player.arrows += ARROWS_PER_CRAFT;
      playerApi.player.arrowsFletched += ARROWS_PER_CRAFT;
      state.message = `Fletched ${ARROWS_PER_CRAFT} arrows — ${playerApi.player.arrows} in the quiver.`;
    } else if (key === 'waterskin') {
      playerApi.player.hasWaterskin = true;
      playerApi.player.waterskinWater = 0;
      state.message = 'Waterskin crafted — fill it at the pond (E), drink with 8.';
    } else if (key === 'hoe') {
      playerApi.player.hasHoe = true;
      state.message = 'Stone hoe crafted — till soil with E, then plant seeds.';
    } else if (key === 'cookedVenison') {
      playerApi.addItem('cookedVenison', 1);
      state.message = 'Cooked venison — restores 44 hunger.';
    } else if (key === 'cookedFish') {
      playerApi.addItem('cookedFish', 1);
      state.message = 'Cooked fish — restores 40 hunger.';
    } else if (key === 'cookedMeat') {
      playerApi.addItem('cookedMeat', 1);
      state.message = 'Cooked meat — restores 34 hunger.';
    } else if (key === 'bandage') {
      playerApi.addItem('bandage', 1);
      state.message = 'Herbal bandage crafted — restores 30 health.';
    }
    playerApi.player.score += 10;
    audio.craft();
    return true;
  }

  function placeSelected(mouseWorldX, mouseWorldY) {
    const key = state.selectedBuild;
    if (key === null) return false;
    const recipe = RECIPES[key];
    if (!recipe || !recipe.build) return false;
    if (!canCraft(key)) { state.message = 'Not enough resources for that.'; state.selectedBuild = null; return false; }
    const gx = Math.round(mouseWorldX / 48) * 48;
    const gy = Math.round(mouseWorldY / 48) * 48;
    if (world.buildingAt(gx, gy, 60) !== null) { state.message = 'Too close to another building.'; return false; }
    const distance = Math.hypot(gx - playerApi.player.x, gy - playerApi.player.y);
    if (distance > 320) { state.message = 'Too far away — build closer to yourself.'; return false; }
    playerApi.spendResources(recipe.cost);
    world.addBuilding(recipe.build, gx, gy);
    playerApi.player.score += 15;
    audio.build();
    state.message = `${recipe.name} built!`;
    if (recipe.build === 'campfire') world.state.campfireLit = true;
    state.selectedBuild = null;
    return true;
  }

  function updateGhost(mouseWorldX, mouseWorldY) {
    if (state.selectedBuild === null) { state.ghostValid = false; return; }
    const gx = Math.round(mouseWorldX / 48) * 48;
    const gy = Math.round(mouseWorldY / 48) * 48;
    state.ghostX = gx;
    state.ghostY = gy;
    const distance = Math.hypot(gx - playerApi.player.x, gy - playerApi.player.y);
    state.ghostValid = distance <= 320 && world.buildingAt(gx, gy, 60) === null && canCraft(state.selectedBuild);
  }

  return { state, canCraft, craft, placeSelected, updateGhost };
}
