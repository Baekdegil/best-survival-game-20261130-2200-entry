// Fishing: the pond in the pine grove. Craft a fishing rod (wood + herb
// fibre) at a workbench, stand at the pond's edge and press E to cast. A
// bite comes after a short wait — press E again while the bobber bobs to
// reel in a fish. Fish restores more hunger than berries, and cooked fish
// at a campfire is the best meal in the vale.
import { FISH_HUNGER } from './config.js';

export const FISHING_CAST_MIN_SECONDS = 2;
export const FISHING_CAST_MAX_SECONDS = 4;
export const FISHING_BITE_WINDOW_SECONDS = 1.5;
export const FISHING_RANGE = 150;

export function createFishing(playerApi, world, audio) {
  const state = {
    fishing: false,
    bite: false,
    castTimer: 0,
    biteTimer: 0,
    bobberX: 0,
    bobberY: 0,
    justCaught: false,
    justEscaped: false,
  };

  function pondDistance(x, y) {
    const pond = world.state.pond;
    return Math.hypot(x - pond.x, y - pond.y) - pond.radius;
  }

  function atPondEdge(x, y) {
    const distance = pondDistance(x, y);
    return distance > -30 && distance < FISHING_RANGE;
  }

  function startFishing() {
    const player = playerApi.player;
    if (!player.hasRod) return 'No fishing rod — craft one at a workbench (C).';
    if (state.fishing) return null;
    if (!atPondEdge(player.x, player.y)) return 'Too far from the pond — stand at the water\'s edge.';
    state.fishing = true;
    state.bite = false;
    state.castTimer = FISHING_CAST_MIN_SECONDS + Math.random() * (FISHING_CAST_MAX_SECONDS - FISHING_CAST_MIN_SECONDS);
    state.biteTimer = 0;
    // The bobber lands just inside the pond, on the player's side.
    const pond = world.state.pond;
    const angle = Math.atan2(player.y - pond.y, player.x - pond.x);
    state.bobberX = pond.x + Math.cos(angle) * (pond.radius - 30);
    state.bobberY = pond.y + Math.sin(angle) * (pond.radius - 30) * 0.72;
    audio.splash();
    return 'Line cast — wait for the bobber to dip, then press E!';
  }

  function reelIn() {
    if (!state.fishing) return null;
    if (!state.bite) {
      state.fishing = false;
      return 'Reeled in too early — the fish never bit.';
    }
    state.fishing = false;
    state.bite = false;
    playerApi.addItem('fish', 1);
    playerApi.player.fishCaught += 1;
    playerApi.player.score += 15;
    state.justCaught = true;
    audio.fishCatch();
    world.addFloat(playerApi.player.x, playerApi.player.y - 30, `+1 fish (+${FISH_HUNGER} hunger)`, '#7ec8e8');
    return 'Caught a fish! Cook it at a campfire for a full meal.';
  }

  function cancel() {
    state.fishing = false;
    state.bite = false;
  }

  function step(dt) {
    if (!state.fishing) return;
    // If the player wanders off, the line is lost.
    if (!atPondEdge(playerApi.player.x, playerApi.player.y)) {
      state.fishing = false;
      state.bite = false;
      state.justEscaped = true;
      return;
    }
    if (!state.bite) {
      state.castTimer -= dt;
      if (state.castTimer <= 0) {
        state.bite = true;
        state.biteTimer = FISHING_BITE_WINDOW_SECONDS;
        audio.splash();
      }
    } else {
      state.biteTimer -= dt;
      if (state.biteTimer <= 0) {
        state.fishing = false;
        state.bite = false;
        state.justEscaped = true;
      }
    }
  }

  return { state, atPondEdge, startFishing, reelIn, cancel, step };
}
