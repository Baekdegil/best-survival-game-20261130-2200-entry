// Farming: till soil plots with a stone hoe, plant berry or herb seeds
// gathered from bushes, and harvest a renewable crop a day later. A plot
// is tilled empty, then planted, then sprouting, then grown and ready to
// harvest — harvesting leaves the tilled plot behind so it can be sown
// again. Berry crops give 3 berries, herb crops give 2 herbs.
import { CROP_GROW_SECONDS, CROP_STAGE_SECONDS } from './config.js';

export const PLOT_TILL_RANGE = 70;
export const PLOT_SPACING = 64;

export function createFarming(playerApi, world, audio) {
  const state = { plots: [], plantedOnce: false };

  function plotAt(x, y, range) {
    let best = null;
    let bestDistance = Infinity;
    for (const plot of state.plots) {
      const distance = Math.hypot(plot.x - x, plot.y - y);
      if (distance < range && distance < bestDistance) { bestDistance = distance; best = plot; }
    }
    return best;
  }

  function plotStage(plot) {
    const age = world.state.elapsed - plot.plantedAt;
    if (plot.seed === null) return -1;
    if (age >= CROP_GROW_SECONDS) return 2;
    if (age >= CROP_STAGE_SECONDS) return 1;
    return 0;
  }

  function groundClear(x, y) {
    const pond = world.state.pond;
    if (Math.hypot(x - pond.x, y - pond.y) < pond.radius + 20) return false;
    if (world.buildingAt(x, y, 60) !== null) return false;
    if (plotAt(x, y, PLOT_SPACING) !== null) return false;
    const resource = world.resourceAt(x, y, 50);
    if (resource !== null) return false;
    return true;
  }

  // E with a hoe: harvest a grown crop, plant a seed in a tilled plot, or
  // till a fresh plot on clear ground. Returns a message, or null when
  // there is nothing farmable here.
  function interact() {
    const player = playerApi.player;
    if (!player.hasHoe) return null;
    const plot = plotAt(player.x, player.y, PLOT_TILL_RANGE);
    if (plot !== null) {
      if (plot.seed !== null && plotStage(plot) === 2) {
        const kind = plot.seed;
        plot.seed = null;
        plot.plantedAt = 0;
        if (kind === 'seedBerry') {
          playerApi.addItem('berry', 3);
          player.score += 5;
          world.addFloat(plot.x, plot.y - 30, '+3 berries', '#ff7a9e');
          audio.pickup();
          return 'Harvested berries from your crop (+3).';
        }
        playerApi.addItem('herb', 2);
        player.score += 5;
        world.addFloat(plot.x, plot.y - 30, '+2 herbs', '#9fe870');
        audio.pickup();
        return 'Harvested herbs from your crop (+2).';
      }
      if (plot.seed === null) {
        let seed = null;
        if (player.inventory.seedBerry > 0) seed = 'seedBerry';
        else if (player.inventory.seedHerb > 0) seed = 'seedHerb';
        if (seed === null) return 'Tilled plot — you need seeds. Berry bushes and herb patches drop them.';
        player.inventory[seed] -= 1;
        plot.seed = seed;
        plot.plantedAt = world.state.elapsed;
        state.plantedOnce = true;
        player.score += 10;
        audio.pickup();
        world.addFloat(plot.x, plot.y - 30, seed === 'seedBerry' ? 'Berries planted' : 'Herbs planted', '#9fe870');
        return seed === 'seedBerry' ? 'Planted berry seeds — they grow over a day.' : 'Planted herb seeds — they grow over a day.';
      }
      return 'Crop is still growing — give it time.';
    }
    if (!groundClear(player.x, player.y)) return null;
    const plotX = Math.round(player.x / 48) * 48;
    const plotY = Math.round(player.y / 48) * 48;
    if (!groundClear(plotX, plotY)) return null;
    state.plots.push({ x: plotX, y: plotY, seed: null, plantedAt: 0 });
    player.score += 5;
    audio.chop();
    world.addFloat(plotX, plotY - 30, 'Soil tilled', '#c98f4e');
    return 'Soil tilled — plant a seed here (E) with seeds in your pack.';
  }

  // Stage a plot directly (used by the deterministic screenshot scenes).
  function stagePlot(x, y, seed, ageSeconds) {
    const plot = { x, y, seed, plantedAt: world.state.elapsed - ageSeconds };
    state.plots.push(plot);
    if (seed !== null) state.plantedOnce = true;
    return plot;
  }

  return { state, plotAt, plotStage, interact, stagePlot };
}
