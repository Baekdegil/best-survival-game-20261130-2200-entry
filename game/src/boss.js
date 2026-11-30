// The alpha wolf: on night 2 a larger, scarred wolf with glowing eyes hunts
// the vale. It is tougher and faster than the pack, it does not fear
// firelight, and killing it drops a pelt — the warm cloak is made from it.
import { ALPHA_WOLF_HEALTH, ALPHA_WOLF_DAMAGE, ALPHA_WOLF_SPEED, ALPHA_WOLF_NIGHT, WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { CREATURE_ALPHA } from './creatures.js';

export function createBoss(creatures) {
  const state = { spawned: false, slain: false };

  function spawnAlpha(day, playerX, playerY) {
    if (state.spawned || day !== ALPHA_WOLF_NIGHT) return null;
    const alpha = creatures.spawn(CREATURE_ALPHA, playerX + 420, playerY - 260);
    alpha.x = Math.max(60, Math.min(WORLD_WIDTH - 60, alpha.x));
    alpha.y = Math.max(60, Math.min(WORLD_HEIGHT - 60, alpha.y));
    alpha.state = 'hunt';
    state.spawned = true;
    return alpha;
  }

  function alphaDrop() {
    return 'pelt';
  }

  return { state, spawnAlpha, alphaDrop, ALPHA_WOLF_HEALTH, ALPHA_WOLF_DAMAGE, ALPHA_WOLF_SPEED };
}
