// Archery: a bow and fletched arrows. The bow is crafted at a workbench
// (bent wood and herb-fibre string); arrows are fletched from wood and
// stone, three to a bundle. Click far away from the survivor to loose an
// arrow at that point — it flies straight, hits the first creature in its
// path, and is spent whether it hits or not. Stags are too fast to chase
// down on foot, so only a bow brings one down.
import { BOW_DAMAGE, BOW_RANGE, ARROW_SPEED, ARROW_COOLDOWN, WORLD_WIDTH, WORLD_HEIGHT } from './config.js';

export function createArchery(playerApi, creatures, world, audio) {
  const state = { arrows: [], cooldown: 0 };

  // Loose one arrow toward (targetX, targetY). Returns true when an arrow
  // flies, a message string when it fails for a reason worth telling the
  // player, or false when it fails silently (still on cooldown).
  function shoot(targetX, targetY) {
    const player = playerApi.player;
    if (!player.hasBow) return false;
    if (player.arrows <= 0) return 'No arrows — fletch some (C).';
    if (state.cooldown > 0) return false;
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 10) return false;
    // The click sets the direction; the arrow flies its full range, so a
    // fleeing stag can still be caught — it only outruns a short arrow.
    const nx = dx / distance;
    const ny = dy / distance;
    player.arrows -= 1;
    player.facing = dx >= 0 ? 1 : -1;
    player.swingTimer = 0.3;
    state.cooldown = ARROW_COOLDOWN;
    state.arrows.push({
      x: player.x + nx * 24,
      y: player.y - 8 + ny * 24,
      vx: nx * ARROW_SPEED,
      vy: ny * ARROW_SPEED,
      travelled: 0,
      maxRange: BOW_RANGE,
    });
    audio.bowShoot();
    return true;
  }

  function step(dt, events) {
    state.cooldown = Math.max(0, state.cooldown - dt);
    for (let i = state.arrows.length - 1; i >= 0; i -= 1) {
      const arrow = state.arrows[i];
      const stepX = arrow.vx * dt;
      const stepY = arrow.vy * dt;
      arrow.x += stepX;
      arrow.y += stepY;
      arrow.travelled += Math.hypot(stepX, stepY);
      let hit = null;
      for (const creature of creatures.creatures) {
        if (!creature.alive || creature.kind === 'crow') continue;
        if (Math.hypot(creature.x - arrow.x, creature.y - arrow.y) < creature.radius + 10) { hit = creature; break; }
      }
      if (hit) {
        const killed = creatures.damageCreature(hit, BOW_DAMAGE, playerApi.player.x, playerApi.player.y);
        world.addFloat(hit.x, hit.y - 30, `-${BOW_DAMAGE}`, '#ffd94d');
        audio.hit();
        if (killed && events && events.creatureDown) events.creatureDown(hit);
        state.arrows.splice(i, 1);
        continue;
      }
      if (arrow.travelled >= arrow.maxRange || arrow.x < 20 || arrow.x > WORLD_WIDTH - 20 || arrow.y < 20 || arrow.y > WORLD_HEIGHT - 20) {
        state.arrows.splice(i, 1);
      }
    }
  }

  return { state, shoot, step };
}
