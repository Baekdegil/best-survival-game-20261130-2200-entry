// Thirst and water: a fifth survival meter. Thirst drains over time and
// dehydration costs health; drink straight from the pond with E at the
// water's edge, or craft a waterskin at a workbench to carry pond water
// and drink from it anywhere with hotbar 8.
import { WATERSKIN_CAPACITY, WATERSKIN_THIRST_PER_DRINK } from './config.js';
import { FISHING_RANGE } from './fishing.js';

export function createWater(playerApi, world, audio) {
  function pondDistance(x, y) {
    const pond = world.state.pond;
    return Math.hypot(x - pond.x, y - pond.y) - pond.radius;
  }

  function atPondEdge(x, y) {
    const distance = pondDistance(x, y);
    return distance > -30 && distance < FISHING_RANGE;
  }

  // E at the pond: fill the waterskin if you carry one that is not full,
  // otherwise drink straight from the pond — unless you hold a rod, in
  // which case E belongs to fishing and this returns null.
  function interactAtPond() {
    const player = playerApi.player;
    if (!atPondEdge(player.x, player.y)) return null;
    if (player.hasWaterskin && player.waterskinWater < WATERSKIN_CAPACITY) {
      player.waterskinWater = WATERSKIN_CAPACITY;
      player.thirst = 100;
      player.drankPond = true;
      player.score += 5;
      audio.splash();
      world.addFloat(player.x, player.y - 30, 'Waterskin filled — drank deep', '#7ec8e8');
      return 'Waterskin filled at the pond — thirst restored.';
    }
    if (player.hasRod) return null;
    player.thirst = 100;
    player.drankPond = true;
    player.score += 5;
    audio.splash();
    world.addFloat(player.x, player.y - 30, 'Drank from the pond', '#7ec8e8');
    return 'You drink from the pond. Thirst restored.';
  }

  function drinkFromWaterskin() {
    const player = playerApi.player;
    if (!player.hasWaterskin) return 'No waterskin — craft one at a workbench (C).';
    if (player.waterskinWater <= 0) return 'Waterskin is empty — refill it at the pond (E).';
    player.waterskinWater -= 1;
    player.thirst = Math.min(100, player.thirst + WATERSKIN_THIRST_PER_DRINK);
    audio.eat();
    return `Drank from the waterskin (+${WATERSKIN_THIRST_PER_DRINK} thirst, ${player.waterskinWater} left).`;
  }

  return { atPondEdge, interactAtPond, drinkFromWaterskin };
}
