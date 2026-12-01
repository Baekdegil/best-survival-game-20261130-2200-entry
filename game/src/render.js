// Everything the eye sees: the valley, the creatures, the survivor, the
// day/night light, the weather, and a HUD drawn in the same wood-and-parchment
// art as the world. One canvas, no images — every sprite is drawn in code.
import { VIEW_WIDTH, VIEW_HEIGHT, TILE, WORLD_WIDTH, WORLD_HEIGHT, GAME_TITLE, GAME_SUBTITLE, RECIPES, RESOURCE_NAMES, QUESTS } from './config.js';
import { KIND_TREE, KIND_ROCK, KIND_BERRY, KIND_HERB } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

function hashNoise(x, y) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function drawBar(ctx, x, y, w, h, fraction, fill, label, icon) {
  ctx.fillStyle = 'rgba(20,16,10,0.72)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = '#3a2c1c';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  const inner = Math.max(0, Math.min(1, fraction)) * w;
  if (inner > 4) { roundRect(ctx, x, y, inner, h, 5); ctx.fill(); }
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label} ${Math.round(fraction * 100)}`, x + 8, y + h / 2 + 1);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW_WIDTH;
  lightCanvas.height = VIEW_HEIGHT;
  const lightCtx = lightCanvas.getContext('2d');

  function drawGround(camera, world) {
    const startX = Math.max(0, Math.floor(camera.x / TILE));
    const endX = Math.min(world.state.cols - 1, Math.ceil((camera.x + VIEW_WIDTH) / TILE));
    const startY = Math.max(0, Math.floor(camera.y / TILE));
    const endY = Math.min(world.state.rows - 1, Math.ceil((camera.y + VIEW_HEIGHT) / TILE));
    for (let ty = startY; ty <= endY; ty += 1) {
      for (let tx = startX; tx <= endX; tx += 1) {
        const type = world.state.ground[ty][tx];
        const px = tx * TILE - camera.x;
        const py = ty * TILE - camera.y;
        const n = hashNoise(tx, ty);
        if (type === 'pinegrove') ctx.fillStyle = n > 0.5 ? '#3d7040' : '#376637';
        else if (type === 'meadow') ctx.fillStyle = n > 0.5 ? '#6fae4e' : '#67a347';
        else if (type === 'dry') ctx.fillStyle = n > 0.5 ? '#a8a05c' : '#9d9552';
        else ctx.fillStyle = n > 0.5 ? '#5d9c44' : '#568f3e';
        ctx.fillRect(px, py, TILE + 1, TILE + 1);
        if (n > 0.72) {
          ctx.fillStyle = 'rgba(255,255,220,0.25)';
          ctx.fillRect(px + 8 + n * 20, py + 10 + n * 18, 3, 8);
        }
        if (n < 0.12) {
          ctx.fillStyle = 'rgba(0,60,0,0.25)';
          ctx.beginPath();
          ctx.arc(px + 24, py + 26, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // The pond.
    const pond = world.state.pond;
    const px = pond.x - camera.x;
    const py = pond.y - camera.y;
    ctx.fillStyle = '#3d7fa8';
    ctx.beginPath();
    ctx.ellipse(px, py, pond.radius, pond.radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(px - 30, py - 18, pond.radius * 0.55, 14, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240,230,180,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(px, py, pond.radius + 4, pond.radius * 0.72 + 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawResource(resource, camera, elapsed) {
    const x = resource.x - camera.x;
    const y = resource.y - camera.y;
    if (x < -80 || x > VIEW_WIDTH + 80 || y < -100 || y > VIEW_HEIGHT + 80) return;
    const sway = Math.sin(elapsed * 1.2 + resource.sway) * 2;
    if (!resource.alive && resource.regrowAt) {
      // A picked berry bush sprouting again — food stays renewable.
      ctx.strokeStyle = '#7ec850';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * 6, y + 6);
        ctx.quadraticCurveTo(x + i * 8 + sway, y - 6, x + i * 10 + sway, y - 12);
        ctx.stroke();
      }
      ctx.fillStyle = '#e8f5d0';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('regrowing…', x, y - 20);
      return;
    }
    if (resource.kind === KIND_TREE) {
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(x - 5, y - 8, 10, 26);
      const tiers = resource.variant === 0 ? ['#2e6b34', '#357a3a', '#3f8a42'] : resource.variant === 1 ? ['#2a5d2e', '#2f6b33', '#3a7d3c'] : ['#4a7a2e', '#557f35', '#63913d'];
      for (let i = 0; i < 3; i += 1) {
        const w = 52 - i * 13;
        const ty = y - 12 - i * 26;
        ctx.fillStyle = tiers[i];
        ctx.beginPath();
        ctx.moveTo(x - w / 2 + sway * (i + 1) * 0.4, ty + 22);
        ctx.lineTo(x + sway * (i + 1) * 0.4, ty - 14);
        ctx.lineTo(x + w / 2 + sway * (i + 1) * 0.4, ty + 22);
        ctx.closePath();
        ctx.fill();
      }
      if (resource.hits > 0) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${3 - resource.hits} chops left`, x, y - 86);
      }
    } else if (resource.kind === KIND_ROCK) {
      // Rich outcrop nodes are bigger and glint gold.
      const scale = resource.rich ? 1.35 : 1;
      ctx.fillStyle = resource.rich ? '#7d8894' : '#8b98a1';
      ctx.beginPath();
      ctx.moveTo(x - 24 * scale, y + 8);
      ctx.lineTo(x - 16 * scale, y - 20 * scale);
      ctx.lineTo(x + 8 * scale, y - 26 * scale);
      ctx.lineTo(x + 26 * scale, y + 2);
      ctx.lineTo(x + 14 * scale, y + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#aab6bf';
      ctx.beginPath();
      ctx.moveTo(x - 16 * scale, y - 20 * scale);
      ctx.lineTo(x + 8 * scale, y - 26 * scale);
      ctx.lineTo(x + 2 * scale, y - 8);
      ctx.closePath();
      ctx.fill();
      if (resource.rich) {
        ctx.fillStyle = '#ffd94d';
        ctx.beginPath();
        ctx.arc(x + 6, y - 12, 3.5, 0, Math.PI * 2);
        ctx.arc(x - 8, y - 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
        if (resource.hits > 0) {
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${(resource.hitsLeft || 3) - resource.hits} mines left`, x, y - 30 * scale);
        }
      }
    } else if (resource.kind === KIND_BERRY) {
      ctx.fillStyle = '#3f7a34';
      ctx.beginPath();
      ctx.arc(x - 12, y, 16, 0, Math.PI * 2);
      ctx.arc(x + 12, y - 4, 15, 0, Math.PI * 2);
      ctx.arc(x, y - 12, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e5486f';
      for (let i = 0; i < 6; i += 1) {
        const angle = i * 1.05;
        ctx.beginPath();
        ctx.arc(x + Math.cos(angle) * 13, y - 4 + Math.sin(angle) * 10, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (resource.kind === KIND_HERB) {
      ctx.strokeStyle = '#5da83c';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * 6, y + 6);
        ctx.quadraticCurveTo(x + i * 8 + sway, y - 12, x + i * 10 + sway, y - 20);
        ctx.stroke();
      }
      ctx.fillStyle = '#c9f29b';
      ctx.beginPath();
      ctx.arc(x, y - 22, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#e78fb3';
      for (let i = 0; i < 5; i += 1) {
        const angle = i * 1.256;
        ctx.beginPath();
        ctx.arc(x + Math.cos(angle) * 7, y + Math.sin(angle) * 7, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBuilding(building, camera, elapsed) {
    const x = building.x - camera.x;
    const y = building.y - camera.y;
    if (x < -120 || x > VIEW_WIDTH + 120 || y < -120 || y > VIEW_HEIGHT + 120) return;
    if (building.kind === 'campfire') {
      ctx.fillStyle = '#7a7f85';
      for (let i = 0; i < 7; i += 1) {
        const angle = i * 0.9;
        ctx.beginPath();
        ctx.arc(x + Math.cos(angle) * 24, y + Math.sin(angle) * 10 + 6, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#6b4a2b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x - 16, y + 4);
      ctx.lineTo(x + 16, y + 10);
      ctx.moveTo(x + 16, y + 4);
      ctx.lineTo(x - 16, y + 10);
      ctx.stroke();
      if (building.lit) {
        const flicker = building.flicker || 1;
        const flameH = 34 * flicker;
        ctx.fillStyle = '#ff8c2e';
        ctx.beginPath();
        ctx.moveTo(x - 12, y + 4);
        ctx.quadraticCurveTo(x - 14, y - flameH, x + Math.sin(elapsed * 7) * 4, y - flameH - 12);
        ctx.quadraticCurveTo(x + 14, y - flameH, x + 12, y + 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd94d';
        ctx.beginPath();
        ctx.moveTo(x - 6, y + 4);
        ctx.quadraticCurveTo(x - 7, y - flameH * 0.55, x, y - flameH * 0.7);
        ctx.quadraticCurveTo(x + 7, y - flameH * 0.55, x + 6, y + 4);
        ctx.closePath();
        ctx.fill();
      }
    } else if (building.kind === 'shelter') {
      ctx.fillStyle = '#8a6a42';
      ctx.fillRect(x - 34, y - 6, 8, 44);
      ctx.fillRect(x + 26, y - 6, 8, 44);
      ctx.fillStyle = '#a8854f';
      ctx.beginPath();
      ctx.moveTo(x - 44, y - 6);
      ctx.lineTo(x + 44, y - 30);
      ctx.lineTo(x + 44, y - 14);
      ctx.lineTo(x - 44, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#5d9c44';
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x - 38 + i * 15, y - 8 - i * 3);
        ctx.lineTo(x - 34 + i * 15, y + 4 - i * 3);
        ctx.stroke();
      }
      ctx.fillStyle = '#7a5a35';
      ctx.fillRect(x - 30, y + 22, 60, 12);
    } else if (building.kind === 'wall') {
      ctx.fillStyle = '#8a6a42';
      for (let i = -2; i <= 2; i += 1) {
        ctx.fillRect(x + i * 13 - 5, y - 34, 11, 62);
        ctx.fillStyle = i % 2 === 0 ? '#7a5a35' : '#96744a';
      }
      ctx.fillStyle = '#5d4326';
      ctx.fillRect(x - 34, y - 22, 68, 6);
      ctx.fillRect(x - 34, y + 8, 68, 6);
    } else if (building.kind === 'workbench') {
      // A sturdy bench with tools laid out — advanced recipes live here.
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(x - 30, y - 8, 10, 34);
      ctx.fillRect(x + 20, y - 8, 10, 34);
      ctx.fillStyle = '#a8854f';
      ctx.fillRect(x - 36, y - 16, 72, 12);
      ctx.fillStyle = '#8a6a42';
      ctx.fillRect(x - 36, y - 4, 72, 5);
      ctx.strokeStyle = '#c8ccd2';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 20, y - 16);
      ctx.lineTo(x - 8, y - 26);
      ctx.stroke();
      ctx.fillStyle = '#5d4326';
      ctx.fillRect(x + 6, y - 28, 16, 12);
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(x + 22, y - 22, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      const labelWidth = ctx.measureText('WORKBENCH').width + 12;
      ctx.fillStyle = 'rgba(20,16,10,0.72)';
      roundRect(ctx, x - labelWidth / 2, y + 30, labelWidth, 18, 5);
      ctx.fill();
      ctx.fillStyle = '#fff8e6';
      ctx.fillText('WORKBENCH', x, y + 40);
    } else if (building.kind === 'spikes') {
      ctx.fillStyle = '#6b4a2b';
      ctx.beginPath();
      ctx.arc(x, y + 4, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d8cfc0';
      for (let i = 0; i < 5; i += 1) {
        const angle = i * 1.256;
        const sx = x + Math.cos(angle) * 14;
        const sy = y + Math.sin(angle) * 8;
        ctx.beginPath();
        ctx.moveTo(sx - 5, sy + 8);
        ctx.lineTo(sx, sy - 18);
        ctx.lineTo(sx + 5, sy + 8);
        ctx.closePath();
        ctx.fill();
      }
    } else if (building.kind === 'chest') {
      // A stout storage chest: food goes in with E, and comes back out.
      ctx.fillStyle = '#5d4326';
      ctx.fillRect(x - 30, y - 6, 60, 30);
      ctx.fillStyle = '#8a6a42';
      ctx.fillRect(x - 30, y - 18, 60, 16);
      ctx.fillStyle = '#a8854f';
      ctx.fillRect(x - 30, y - 4, 60, 5);
      ctx.fillStyle = '#ffd94d';
      ctx.fillRect(x - 5, y - 14, 10, 12);
      ctx.beginPath();
      ctx.arc(x, y - 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      const labelWidth = ctx.measureText('CHEST').width + 12;
      ctx.fillStyle = 'rgba(20,16,10,0.72)';
      roundRect(ctx, x - labelWidth / 2, y + 28, labelWidth, 18, 5);
      ctx.fill();
      ctx.fillStyle = '#fff8e6';
      ctx.fillText('CHEST', x, y + 38);
    } else if (building.kind === 'torchPost') {
      // A tall post with a flame on top: permanent light, wolves keep off.
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(x - 5, y - 34, 10, 52);
      ctx.fillStyle = '#8a6a42';
      ctx.fillRect(x - 10, y - 38, 20, 8);
      const flicker = 0.85 + Math.sin(elapsed * 8 + x) * 0.15;
      ctx.fillStyle = 'rgba(255,140,46,0.25)';
      ctx.beginPath();
      ctx.arc(x, y - 48, 26 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff8c2e';
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 36);
      ctx.quadraticCurveTo(x - 10, y - 58, x + Math.sin(elapsed * 7) * 3, y - 64);
      ctx.quadraticCurveTo(x + 10, y - 58, x + 8, y - 36);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 36);
      ctx.quadraticCurveTo(x - 5, y - 50, x, y - 54);
      ctx.quadraticCurveTo(x + 5, y - 50, x + 4, y - 36);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawPlot(plot, camera, farming) {
    const x = plot.x - camera.x;
    const y = plot.y - camera.y;
    if (x < -80 || x > VIEW_WIDTH + 80 || y < -80 || y > VIEW_HEIGHT + 80) return;
    ctx.fillStyle = '#5d4326';
    roundRect(ctx, x - 30, y - 16, 60, 34, 6);
    ctx.fill();
    ctx.strokeStyle = '#3a2a14';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - 24, y + i * 10);
      ctx.lineTo(x + 24, y + i * 10);
      ctx.stroke();
    }
    if (plot.seed === null) return;
    const stage = farming.plotStage(plot);
    if (stage === 0) {
      ctx.strokeStyle = '#7ec850';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * 12, y + 6);
        ctx.quadraticCurveTo(x + i * 14, y - 4, x + i * 16, y - 10);
        ctx.stroke();
      }
    } else if (stage === 1) {
      ctx.fillStyle = '#3f7a34';
      ctx.beginPath();
      ctx.arc(x - 10, y - 4, 11, 0, Math.PI * 2);
      ctx.arc(x + 10, y - 6, 10, 0, Math.PI * 2);
      ctx.arc(x, y - 12, 10, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#3f7a34';
      ctx.beginPath();
      ctx.arc(x - 12, y - 4, 13, 0, Math.PI * 2);
      ctx.arc(x + 12, y - 6, 12, 0, Math.PI * 2);
      ctx.arc(x, y - 14, 12, 0, Math.PI * 2);
      ctx.fill();
      if (plot.seed === 'seedBerry') {
        ctx.fillStyle = '#e5486f';
        for (let i = 0; i < 5; i += 1) {
          const angle = i * 1.256;
          ctx.beginPath();
          ctx.arc(x + Math.cos(angle) * 11, y - 6 + Math.sin(angle) * 8, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = '#c9f29b';
        ctx.beginPath();
        ctx.arc(x - 6, y - 16, 3.5, 0, Math.PI * 2);
        ctx.arc(x + 6, y - 18, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff8e6';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ready!', x, y - 28);
    }
  }

  function drawCreature(creature, camera, elapsed) {
    const x = creature.x - camera.x;
    const y = creature.y - camera.y;
    if (x < -80 || x > VIEW_WIDTH + 80 || y < -80 || y > VIEW_HEIGHT + 80) return;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, creature.radius, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    const flash = creature.hitFlash > 0;
    if (creature.kind === 'alpha') {
      // The alpha: half again as big as a wolf, dark scarred fur, glowing
      // red eyes, a scar across its muzzle.
      const bob = Math.sin(elapsed * 9 + creature.id) * 2;
      ctx.fillStyle = flash ? '#ffffff' : '#3a3f47';
      ctx.beginPath();
      ctx.ellipse(x, y + bob, 42, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + creature.facing * 36, y - 8 + bob, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + creature.facing * 30 - 8, y - 22 + bob);
      ctx.lineTo(x + creature.facing * 33 - 4, y - 42 + bob);
      ctx.lineTo(x + creature.facing * 39 + 3, y - 22 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 40, y + bob);
      ctx.quadraticCurveTo(x - 66, y - 10 + bob, x - 56, y - 24 + bob);
      ctx.lineTo(x - 44, y - 8 + bob);
      ctx.closePath();
      ctx.fill();
      // Scar across the muzzle.
      ctx.strokeStyle = '#c94f4f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + creature.facing * 30, y - 18 + bob);
      ctx.lineTo(x + creature.facing * 44, y - 2 + bob);
      ctx.stroke();
      // Glowing red eyes.
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath();
      ctx.arc(x + creature.facing * 42, y - 11 + bob, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,59,48,0.35)';
      ctx.beginPath();
      ctx.arc(x + creature.facing * 42, y - 11 + bob, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22252a';
      ctx.beginPath();
      ctx.arc(x + creature.facing * 52, y - 5 + bob, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ALPHA WOLF', x, y - 52 + bob);
    } else if (creature.kind === 'wolf') {
      const bob = Math.sin(elapsed * 9 + creature.id) * 2;
      ctx.fillStyle = flash ? '#ffffff' : '#6f7680';
      ctx.beginPath();
      ctx.ellipse(x, y + bob, 30, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + creature.facing * 26, y - 6 + bob, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + creature.facing * 22 - 6, y - 16 + bob);
      ctx.lineTo(x + creature.facing * 24 - 3, y - 30 + bob);
      ctx.lineTo(x + creature.facing * 28 + 2, y - 16 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 28, y + bob);
      ctx.quadraticCurveTo(x - 48, y - 8 + bob, x - 40, y - 18 + bob);
      ctx.lineTo(x - 32, y - 6 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(x + creature.facing * 30, y - 8 + bob, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2c2f33';
      ctx.beginPath();
      ctx.arc(x + creature.facing * 37, y - 4 + bob, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (creature.kind === 'boar') {
      const bob = Math.sin(elapsed * 6 + creature.id) * 2;
      ctx.fillStyle = flash ? '#ffffff' : '#7a5230';
      ctx.beginPath();
      ctx.ellipse(x, y + bob, 32, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + creature.facing * 28, y - 8 + bob, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c98f6a';
      ctx.beginPath();
      ctx.ellipse(x + creature.facing * 40, y - 6 + bob, 7, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5efe0';
      ctx.beginPath();
      ctx.moveTo(x + creature.facing * 34, y + 2 + bob);
      ctx.lineTo(x + creature.facing * 40, y - 6 + bob);
      ctx.lineTo(x + creature.facing * 36, y + 6 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a2a18';
      ctx.beginPath();
      ctx.moveTo(x + creature.facing * 24 - 5, y - 20 + bob);
      ctx.lineTo(x + creature.facing * 26 - 2, y - 32 + bob);
      ctx.lineTo(x + creature.facing * 30 + 3, y - 20 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1c1410';
      ctx.beginPath();
      ctx.arc(x + creature.facing * 32, y - 10 + bob, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (creature.kind === 'deer') {
      // A lean tan deer with antlers and a white tail — it bolts when you
      // get close, and its venison feeds you.
      const bob = Math.sin(elapsed * 8 + creature.id) * 2;
      ctx.fillStyle = flash ? '#ffffff' : '#b98a56';
      ctx.beginPath();
      ctx.ellipse(x, y + bob, 28, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : '#c99a63';
      ctx.beginPath();
      ctx.arc(x + creature.facing * 26, y - 14 + bob, 11, 0, Math.PI * 2);
      ctx.fill();
      // Long neck and antlers.
      ctx.strokeStyle = flash ? '#ffffff' : '#b98a56';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x + creature.facing * 22, y - 6 + bob);
      ctx.lineTo(x + creature.facing * 26, y - 22 + bob);
      ctx.stroke();
      ctx.strokeStyle = '#7a5a35';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + creature.facing * 24, y - 30 + bob);
      ctx.lineTo(x + creature.facing * 20, y - 42 + bob);
      ctx.moveTo(x + creature.facing * 24, y - 30 + bob);
      ctx.lineTo(x + creature.facing * 30, y - 42 + bob);
      ctx.moveTo(x + creature.facing * 24, y - 34 + bob);
      ctx.lineTo(x + creature.facing * 24, y - 44 + bob);
      ctx.stroke();
      // White tail flag.
      ctx.fillStyle = '#f5efe0';
      ctx.beginPath();
      ctx.moveTo(x - creature.facing * 26, y - 4 + bob);
      ctx.lineTo(x - creature.facing * 36, y - 12 + bob);
      ctx.lineTo(x - creature.facing * 34, y + 2 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1c1410';
      ctx.beginPath();
      ctx.arc(x + creature.facing * 30, y - 16 + bob, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff8e6';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DEER', x, y - 50 + bob);
    } else if (creature.kind === 'stag') {
      // A great stag, bigger and darker than a deer, with a wide rack of
      // antlers — too fast to chase down, so only a bow brings one down.
      const bob = Math.sin(elapsed * 8 + creature.id) * 2;
      ctx.fillStyle = flash ? '#ffffff' : '#8a5f36';
      ctx.beginPath();
      ctx.ellipse(x, y + bob, 36, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : '#9c6f42';
      ctx.beginPath();
      ctx.arc(x + creature.facing * 32, y - 18 + bob, 13, 0, Math.PI * 2);
      ctx.fill();
      // Long neck and a wide branched rack.
      ctx.strokeStyle = flash ? '#ffffff' : '#8a5f36';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x + creature.facing * 28, y - 8 + bob);
      ctx.lineTo(x + creature.facing * 32, y - 28 + bob);
      ctx.stroke();
      ctx.strokeStyle = '#5d4326';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + creature.facing * 30, y - 38 + bob);
      ctx.lineTo(x + creature.facing * 18, y - 56 + bob);
      ctx.moveTo(x + creature.facing * 30, y - 38 + bob);
      ctx.lineTo(x + creature.facing * 30, y - 60 + bob);
      ctx.moveTo(x + creature.facing * 30, y - 38 + bob);
      ctx.lineTo(x + creature.facing * 42, y - 56 + bob);
      ctx.moveTo(x + creature.facing * 20, y - 52 + bob);
      ctx.lineTo(x + creature.facing * 12, y - 60 + bob);
      ctx.moveTo(x + creature.facing * 40, y - 52 + bob);
      ctx.lineTo(x + creature.facing * 48, y - 60 + bob);
      ctx.stroke();
      // Dark mane along the back and a white tail flag.
      ctx.fillStyle = flash ? '#ffffff' : '#5d4326';
      ctx.beginPath();
      ctx.ellipse(x - 4, y - 16 + bob, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5efe0';
      ctx.beginPath();
      ctx.moveTo(x - creature.facing * 34, y - 4 + bob);
      ctx.lineTo(x - creature.facing * 46, y - 14 + bob);
      ctx.lineTo(x - creature.facing * 44, y + 2 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1c1410';
      ctx.beginPath();
      ctx.arc(x + creature.facing * 36, y - 20 + bob, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('STAG', x, y - 66 + bob);
    } else if (creature.kind === 'bear') {
      // A huge dark-brown bear, twice the bulk of a boar — slow, very
      // strong, and unafraid of firelight.
      const bob = Math.sin(elapsed * 4 + creature.id) * 2;
      ctx.fillStyle = flash ? '#ffffff' : '#5a3a22';
      ctx.beginPath();
      ctx.ellipse(x, y + bob, 44, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + creature.facing * 38, y - 14 + bob, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : '#6b4527';
      ctx.beginPath();
      ctx.ellipse(x + creature.facing * 52, y - 10 + bob, 10, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2a18';
      ctx.beginPath();
      ctx.moveTo(x + creature.facing * 32 - 6, y - 28 + bob);
      ctx.lineTo(x + creature.facing * 34 - 3, y - 40 + bob);
      ctx.lineTo(x + creature.facing * 38 + 3, y - 28 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + creature.facing * 42 - 6, y - 28 + bob);
      ctx.lineTo(x + creature.facing * 44 - 3, y - 40 + bob);
      ctx.lineTo(x + creature.facing * 48 + 3, y - 28 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(x + creature.facing * 44, y - 16 + bob, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BEAR', x, y - 52 + bob);
    } else {
      const flap = Math.sin(elapsed * 10 + creature.id * 3) * 10;
      const altitude = creature.altitude || 60;
      ctx.fillStyle = '#1c1c22';
      ctx.beginPath();
      ctx.ellipse(x, y - altitude, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y - altitude);
      ctx.quadraticCurveTo(x - 22, y - altitude - 16 - flap, x - 34, y - altitude - 4 - flap * 0.5);
      ctx.quadraticCurveTo(x - 16, y - altitude + 2, x, y - altitude + 4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y - altitude);
      ctx.quadraticCurveTo(x + 22, y - altitude - 16 + flap, x + 34, y - altitude - 4 + flap * 0.5);
      ctx.quadraticCurveTo(x + 16, y - altitude + 2, x, y - altitude + 4);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + creature.facing * 14, y - altitude - 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5c542';
      ctx.beginPath();
      ctx.moveTo(x + creature.facing * 19, y - altitude - 2);
      ctx.lineTo(x + creature.facing * 28, y - altitude);
      ctx.lineTo(x + creature.facing * 19, y - altitude + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(x, y + 14, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (creature.health < creature.maxHealth && creature.kind !== 'crow') {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x - 22, y - 34, 44, 6);
      ctx.fillStyle = '#e5484d';
      ctx.fillRect(x - 22, y - 34, 44 * Math.max(0, creature.health / creature.maxHealth), 6);
    }
  }

  function drawHound(hound, camera, elapsed) {
    const x = hound.x - camera.x;
    const y = hound.y - camera.y;
    if (x < -80 || x > VIEW_WIDTH + 80 || y < -80 || y > VIEW_HEIGHT + 80) return;
    const down = hound.state === 'down';
    const bob = down ? 0 : Math.sin(elapsed * 10) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const flash = hound.hitFlash > 0;
    // A russet hound, smaller than a wolf, with a red collar — your friend.
    ctx.fillStyle = flash ? '#ffffff' : down ? '#8a6a4a' : '#a8642e';
    ctx.beginPath();
    ctx.ellipse(x, y + bob, 26, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + hound.facing * 22, y - 5 + bob, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + hound.facing * 18 - 5, y - 14 + bob);
    ctx.lineTo(x + hound.facing * 20 - 2, y - 26 + bob);
    ctx.lineTo(x + hound.facing * 24 + 2, y - 14 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 24, y + bob);
    ctx.quadraticCurveTo(x - 42, y - 8 + bob, x - 36, y - 18 + bob);
    ctx.lineTo(x - 28, y - 6 + bob);
    ctx.closePath();
    ctx.fill();
    // Red collar.
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + hound.facing * 12, y - 12 + bob);
    ctx.lineTo(x + hound.facing * 12, y + 2 + bob);
    ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(x + hound.facing * 12, y + 4 + bob, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1410';
    ctx.beginPath();
    ctx.arc(x + hound.facing * 26, y - 7 + bob, 2.5, 0, Math.PI * 2);
    ctx.fill();
    if (down) {
      ctx.fillStyle = '#ff8a7a';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOUND — down! Feed it meat (E)', x, y - 34);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOUND', x, y - 34 + bob);
      ctx.textAlign = 'left';
      if (hound.health < hound.maxHealth) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(x - 20, y - 30 + bob, 40, 5);
        ctx.fillStyle = '#e5484d';
        ctx.fillRect(x - 20, y - 30 + bob, 40 * Math.max(0, hound.health / hound.maxHealth), 5);
      }
    }
  }

  function drawPlayer(player, camera, elapsed) {
    const x = player.x - camera.x;
    const y = player.y - camera.y;
    const walk = player.moving ? Math.sin(elapsed * 11) * 4 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 18, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(x - 9 + walk * 0.4, y + 2, 8, 16);
    ctx.fillRect(x + 1 - walk * 0.4, y + 2, 8, 16);
    // The warm cloak drapes over the shoulders once crafted.
    if (player.hasCloak) {
      ctx.fillStyle = '#4a5a78';
      ctx.beginPath();
      ctx.moveTo(x - 18, y - 14);
      ctx.quadraticCurveTo(x - 24, y + 10, x - 14, y + 12);
      ctx.lineTo(x + 14, y + 12);
      ctx.quadraticCurveTo(x + 24, y + 10, x + 18, y - 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#7a4a2b';
    ctx.beginPath();
    ctx.moveTo(x - 16, y + 8);
    ctx.lineTo(x, y - 16);
    ctx.lineTo(x + 16, y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d3a22';
    ctx.beginPath();
    ctx.arc(x, y - 20, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a35';
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 20);
    ctx.quadraticCurveTo(x - 12, y - 36, x, y - 36);
    ctx.quadraticCurveTo(x + 12, y - 36, x + 11, y - 20);
    ctx.quadraticCurveTo(x, y - 26, x - 11, y - 20);
    ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(x + player.facing * 3, y - 20, 7, 0, Math.PI * 2);
    ctx.fill();
    if (player.swingTimer > 0) {
      const swing = 1 - player.swingTimer / 0.3;
      const angle = -1.2 + swing * 2.4;
      ctx.save();
      ctx.translate(x + player.facing * 10, y - 6);
      ctx.rotate(player.facing * angle);
      if (player.hasSpear) {
        ctx.strokeStyle = '#8a6a42';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(player.facing * 44, -10);
        ctx.stroke();
        ctx.fillStyle = '#c8ccd2';
        ctx.beginPath();
        ctx.moveTo(player.facing * 44, -18);
        ctx.lineTo(player.facing * 58, -10);
        ctx.lineTo(player.facing * 44, -2);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.strokeStyle = '#8a6a42';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(player.facing * 26, -6);
        ctx.stroke();
        ctx.fillStyle = '#c8ccd2';
        ctx.beginPath();
        ctx.moveTo(player.facing * 26, -14);
        ctx.lineTo(player.facing * 38, -6);
        ctx.lineTo(player.facing * 26, 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (player.hasSpear) {
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + player.facing * 8, y - 4);
      ctx.lineTo(x + player.facing * 34, y - 16);
      ctx.stroke();
      ctx.fillStyle = '#c8ccd2';
      ctx.beginPath();
      ctx.moveTo(x + player.facing * 34, y - 22);
      ctx.lineTo(x + player.facing * 46, y - 16);
      ctx.lineTo(x + player.facing * 34, y - 10);
      ctx.closePath();
      ctx.fill();
    } else if (player.hasBow) {
      // The hunting bow, held at the ready — an arc of bent wood and a
      // taut string, nocked arrow pointing where the survivor faces.
      const bowX = x + player.facing * 10;
      const bowY = y - 10;
      const arcA = player.facing === 1 ? -Math.PI / 2.4 : Math.PI - Math.PI / 2.4;
      const arcB = player.facing === 1 ? Math.PI / 2.4 : Math.PI + Math.PI / 2.4;
      ctx.strokeStyle = '#7a5a35';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(bowX, bowY, 18, arcA, arcB);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(240,240,220,0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bowX + Math.cos(arcA) * 18, bowY + Math.sin(arcA) * 18);
      ctx.lineTo(bowX + Math.cos(arcB) * 18, bowY + Math.sin(arcB) * 18);
      ctx.stroke();
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x - player.facing * 6, y - 10);
      ctx.lineTo(x + player.facing * 26, y - 10);
      ctx.stroke();
      ctx.fillStyle = '#c8ccd2';
      ctx.beginPath();
      ctx.moveTo(x + player.facing * 26, y - 14);
      ctx.lineTo(x + player.facing * 32, y - 10);
      ctx.lineTo(x + player.facing * 26, y - 6);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + player.facing * 8, y - 4);
      ctx.lineTo(x + player.facing * 16, y + 8);
      ctx.stroke();
    }
    if (player.torchLit) {
      const flicker = 0.8 + Math.sin(elapsed * 9) * 0.2;
      ctx.fillStyle = '#ff8c2e';
      ctx.beginPath();
      ctx.arc(x - player.facing * 14, y - 22, 7 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(x - player.facing * 14, y - 22, 3.5 * flicker, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFishing(game) {
    const fishing = game.fishing;
    if (!fishing || !fishing.state.fishing) return;
    const camera = game.camera;
    const bx = fishing.state.bobberX - camera.x;
    const by = fishing.state.bobberY - camera.y + (fishing.state.bite ? Math.sin(game.world.state.elapsed * 18) * 4 : Math.sin(game.world.state.elapsed * 2) * 1.5);
    // Line from the player's hands to the bobber.
    ctx.strokeStyle = 'rgba(240,240,220,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(game.player.x - camera.x + game.player.facing * 14, game.player.y - camera.y - 10);
    ctx.lineTo(bx, by);
    ctx.stroke();
    // The bobber.
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.arc(bx, by, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ctx.beginPath();
    ctx.arc(bx, by - 2, 3, 0, Math.PI * 2);
    ctx.fill();
    if (fishing.state.bite) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', bx, by - 18);
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('BITE! Press E!', bx, by - 38);
      ctx.textAlign = 'left';
    }
  }

  function drawArrows(game) {
    if (!game.archery) return;
    const camera = game.camera;
    for (const arrow of game.archery.state.arrows) {
      const x = arrow.x - camera.x;
      const y = arrow.y - camera.y;
      if (x < -40 || x > VIEW_WIDTH + 40 || y < -40 || y > VIEW_HEIGHT + 40) continue;
      const speed = Math.hypot(arrow.vx, arrow.vy);
      const nx = arrow.vx / Math.max(1, speed);
      const ny = arrow.vy / Math.max(1, speed);
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - nx * 16, y - ny * 16);
      ctx.lineTo(x + nx * 6, y + ny * 6);
      ctx.stroke();
      ctx.fillStyle = '#c8ccd2';
      ctx.beginPath();
      ctx.moveTo(x + nx * 12, y + ny * 12);
      ctx.lineTo(x - nx * 2 + -ny * 4, y - ny * 2 + nx * 4);
      ctx.lineTo(x - nx * 2 + ny * 4, y - ny * 2 - nx * 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f5efe0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - nx * 16, y - ny * 16);
      ctx.lineTo(x - nx * 22 + -ny * 3, y - ny * 22 + nx * 3);
      ctx.moveTo(x - nx * 16, y - ny * 16);
      ctx.lineTo(x - nx * 22 + ny * 3, y - ny * 22 - nx * 3);
      ctx.stroke();
    }
  }

  function drawGhost(crafting, camera) {
    if (crafting.state.selectedBuild === null) return;
    const x = crafting.state.ghostX - camera.x;
    const y = crafting.state.ghostY - camera.y;
    ctx.globalAlpha = 0.55;
    drawBuilding({ kind: crafting.state.selectedBuild, x: crafting.state.ghostX, y: crafting.state.ghostY, lit: true, flicker: 1 }, { x: camera.x, y: camera.y }, 0);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = crafting.state.ghostValid ? '#9fe870' : '#e5484d';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 36, y - 40, 72, 80);
  }

  function drawLighting(game) {
    const daylight = game.world.daylight();
    const darkness = Math.max(0, 0.82 - daylight);
    if (darkness <= 0.02 && game.world.state.fog < 0.05) return;
    lightCtx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.fillStyle = `rgba(8,10,32,${darkness.toFixed(3)})`;
    lightCtx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    lightCtx.globalCompositeOperation = 'destination-out';
    function punch(wx, wy, radius, strength) {
      const sx = wx - game.camera.x;
      const sy = wy - game.camera.y;
      const gradient = lightCtx.createRadialGradient(sx, sy, 10, sx, sy, radius);
      gradient.addColorStop(0, `rgba(0,0,0,${strength})`);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = gradient;
      lightCtx.beginPath();
      lightCtx.arc(sx, sy, radius, 0, Math.PI * 2);
      lightCtx.fill();
    }
    punch(game.player.x, game.player.y, game.player.torchLit ? 190 : 130, 0.95);
    for (const building of game.world.state.buildings) {
      if (building.kind === 'campfire' && building.lit) punch(building.x, building.y, 260 * (building.flicker || 1), 0.97);
      if (building.kind === 'torchPost') punch(building.x, building.y, 170, 0.9);
    }
    ctx.drawImage(lightCanvas, 0, 0);
    if (game.world.state.fog > 0.03) {
      ctx.fillStyle = `rgba(200,205,215,${(game.world.state.fog * 0.35).toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    }
  }

  function drawRain(game) {
    const intensity = game.world.state.rainIntensity;
    if (intensity < 0.05) return;
    ctx.strokeStyle = `rgba(180,200,230,${(0.35 * intensity).toFixed(3)})`;
    ctx.lineWidth = 1.5;
    const elapsed = game.world.state.elapsed;
    const count = Math.floor(90 * intensity);
    for (let i = 0; i < count; i += 1) {
      const seedX = hashNoise(i, 7) * VIEW_WIDTH;
      const seedY = hashNoise(i, 13) * VIEW_HEIGHT;
      const fall = (elapsed * 700 + seedY * 3) % (VIEW_HEIGHT + 40);
      const x = (seedX + game.world.state.wind * fall * 0.4) % VIEW_WIDTH;
      ctx.beginPath();
      ctx.moveTo(x, fall - 14);
      ctx.lineTo(x - 4, fall);
      ctx.stroke();
    }
  }

  function drawBlizzard(game) {
    if (game.world.state.weather !== 'blizzard') return;
    // Heavy snow driven sideways by the gusts, over a pale white-out wash.
    ctx.fillStyle = 'rgba(220,228,240,0.16)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const elapsed = game.world.state.elapsed;
    const gust = game.world.state.wind * (1 + Math.sin(elapsed * 2) * 0.5);
    for (let i = 0; i < 160; i += 1) {
      const seedX = hashNoise(i, 21) * (VIEW_WIDTH + 200);
      const seedY = hashNoise(i, 29) * VIEW_HEIGHT;
      const fall = (elapsed * (140 + hashNoise(i, 33) * 160) + seedY * 3) % (VIEW_HEIGHT + 40);
      const x = (seedX + gust * fall * 0.9) % (VIEW_WIDTH + 200) - 100;
      const size = 1.5 + hashNoise(i, 37) * 3;
      ctx.fillStyle = `rgba(245,248,255,${(0.5 + hashNoise(i, 41) * 0.4).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, fall - 20, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDial(game) {
    const cx = VIEW_WIDTH / 2;
    const cy = 44;
    ctx.fillStyle = 'rgba(20,16,10,0.72)';
    roundRect(ctx, cx - 150, 10, 300, 68, 12);
    ctx.fill();
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + 6, 24, Math.PI, 0);
    ctx.stroke();
    const angle = Math.PI + game.world.state.timeOfDay * Math.PI;
    const sx = cx + Math.cos(angle) * 24;
    const sy = cy + 6 + Math.sin(angle) * 24;
    const night = game.world.isNight();
    ctx.fillStyle = night ? '#e8e4d0' : '#ffcf4d';
    ctx.beginPath();
    ctx.arc(sx, sy, 9, 0, Math.PI * 2);
    ctx.fill();
    if (night) {
      ctx.fillStyle = '#8a8f5a';
      ctx.beginPath();
      ctx.arc(sx + 3, sy - 2, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff8e6';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`DAY ${game.world.state.day}`, cx, 20);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#e8d9b0';
    const label = game.world.state.weather === 'blizzard' ? 'Blizzard — find fire or shelter!' : game.world.isNight() ? 'Night — wolves hunt' : game.world.isDusk() ? 'Dusk — get to the fire' : game.world.state.weather === 'rain' ? 'Rain — cold creeps in' : 'Daylight — gather while you can';
    ctx.fillText(label, cx, 62);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Score ${game.player.score}`, VIEW_WIDTH - 24, 24);
    ctx.textAlign = 'left';
  }

  function drawHud(game) {
    const p = game.player;
    drawBar(ctx, 20, 16, 230, 22, p.health / p.maxHealth, '#d94f4f', 'Health', '♥');
    drawBar(ctx, 20, 44, 230, 22, p.hunger / 100, '#e8912e', 'Hunger', '🍖');
    drawBar(ctx, 20, 72, 230, 22, p.thirst / 100, '#4fb8d8', 'Thirst', '💧');
    drawBar(ctx, 20, 100, 230, 22, p.warmth / 100, '#4f9fd8', 'Warmth', '🔥');
    drawBar(ctx, 20, 128, 230, 16, p.stamina / 100, '#7ec850', 'Stamina', '»');
    let chestStored = 0;
    for (const building of game.world.state.buildings) {
      if (building.kind === 'chest') chestStored += game.world.chestStoredTotal(building);
    }
    const seeds = (p.inventory.seedBerry || 0) + (p.inventory.seedHerb || 0);
    const hound = game.companion ? game.companion.state.hound : null;
    ctx.fillStyle = 'rgba(20,16,10,0.72)';
    roundRect(ctx, 20, 154, 340, 80, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🌲 ${p.inventory.wood}   🪨 ${p.inventory.stone}   🫐 ${p.inventory.berry}   🌿 ${p.inventory.herb}   🥩 ${p.inventory.meat}   🐟 ${p.inventory.fish}   🦺 ${p.inventory.pelt}`, 30, 170);
    ctx.fillText(`🌱 ${seeds}   🍖 ${p.inventory.venison}   🦴 ${p.inventory.hide}   📦 ${chestStored}   💧 ${p.waterskinWater}/3   🏹 ${p.arrows}`, 30, 194);
    ctx.fillText(hound === null ? '🐺 No hound — collar + 2 meat tames a wolf' : hound.state === 'down' ? '🐺 HOUND down! Feed it 1 meat (E) to revive' : `🐺 HOUND ${Math.round(hound.health)} ♥ ${hound.state === 'fight' ? 'Fighting!' : 'Following'}`, 30, 218);
    // Hotbar.
    const slots = [
      { key: '1', label: 'Axe', count: p.hasAxe ? '★' : '—', active: p.hotbar === 0 },
      { key: '2', label: 'Torch', count: p.hasTorch ? '✓' : '—', active: p.hotbar === 1 },
      { key: '3', label: 'Berries', count: `${p.inventory.berry}`, active: p.hotbar === 2 },
      { key: '4', label: 'Cooked', count: `${p.cookedMeat}`, active: p.hotbar === 3 },
      { key: '5', label: 'Bandage', count: `${p.bandages}`, active: p.hotbar === 4 },
      { key: '6', label: 'Fish', count: `${p.inventory.fish}`, active: p.hotbar === 5 },
      { key: '7', label: 'CookFish', count: `${p.cookedFish}`, active: p.hotbar === 6 },
      { key: '8', label: 'Skin', count: `${p.waterskinWater}/3`, active: p.hotbar === 7 },
      { key: '9', label: 'Venison', count: `${p.cookedVenison}`, active: p.hotbar === 8 },
    ];
    const hotX = VIEW_WIDTH / 2 - 324;
    const hotY = VIEW_HEIGHT - 64;
    for (let i = 0; i < slots.length; i += 1) {
      const slot = slots[i];
      const x = hotX + i * 72;
      ctx.fillStyle = slot.active ? 'rgba(255,217,77,0.9)' : 'rgba(20,16,10,0.78)';
      roundRect(ctx, x, hotY, 64, 52, 10);
      ctx.fill();
      ctx.strokeStyle = slot.active ? '#fff3c4' : '#c9a86a';
      ctx.lineWidth = 2;
      roundRect(ctx, x, hotY, 64, 52, 10);
      ctx.stroke();
      ctx.fillStyle = slot.active ? '#241a08' : '#fff8e6';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(slot.label, x + 32, hotY + 16);
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(slot.count, x + 32, hotY + 36);
      ctx.font = '11px sans-serif';
      ctx.fillStyle = slot.active ? '#5a4312' : '#c9b98a';
      ctx.fillText(`[${slot.key}]`, x + 32, hotY + 48);
    }
    // Quests.
    const quests = game.quests;
    ctx.fillStyle = 'rgba(20,16,10,0.72)';
    roundRect(ctx, VIEW_WIDTH - 268, 84, 248, 30 + quests.length * 24, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('VALE QUESTS', VIEW_WIDTH - 252, 102);
    ctx.font = '13px sans-serif';
    for (let i = 0; i < quests.length; i += 1) {
      const quest = quests[i];
      ctx.fillStyle = quest.done ? '#9fe870' : '#fff8e6';
      ctx.fillText(`${quest.done ? '✓' : '○'} ${quest.text}`, VIEW_WIDTH - 252, 124 + i * 24);
    }
    // Messages.
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    let my = VIEW_HEIGHT - 96;
    for (let i = game.messages.length - 1; i >= 0; i -= 1) {
      const message = game.messages[i];
      ctx.fillStyle = 'rgba(20,16,10,0.6)';
      const width = ctx.measureText(message.text).width + 16;
      roundRect(ctx, 20, my - 11, width, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.fillText(message.text, 28, my);
      my -= 26;
    }
    // The controls hint lives under the inventory — but not on the title
    // screen, where the big title would sit on top of it.
    if (game.screen === SCREEN_PLAY) {
      ctx.fillStyle = '#e8d9b0';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('WASD move · Click gather / attack · Far click shoots the bow · E interact / fish / drink · E tames & feeds your hound · C craft · B build · 1-9 use · Esc pause · H help', 20, 246);
    }
    if (game.crafting.state.message) {
      ctx.fillStyle = 'rgba(20,16,10,0.75)';
      const width = ctx.measureText(game.crafting.state.message).width + 20;
      roundRect(ctx, VIEW_WIDTH / 2 - width / 2, VIEW_HEIGHT - 132, width, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(game.crafting.state.message, VIEW_WIDTH / 2, VIEW_HEIGHT - 119);
      ctx.textAlign = 'left';
    }
  }

  function drawCraftMenu(game) {
    const crafting = game.crafting;
    if (!crafting.state.open) return;
    ctx.fillStyle = 'rgba(10,8,5,0.55)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const panelW = 560;
    const panelH = 740;
    const px = VIEW_WIDTH / 2 - panelW / 2;
    const py = VIEW_HEIGHT / 2 - panelH / 2;
    ctx.fillStyle = '#f3e6c8';
    roundRect(ctx, px, py, panelW, panelH, 14);
    ctx.fill();
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 3;
    roundRect(ctx, px, py, panelW, panelH, 14);
    ctx.stroke();
    ctx.fillStyle = '#3a2a14';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(crafting.state.tab === 'build' ? 'BUILD — place it with the mouse' : 'CRAFTING — gather, then make', VIEW_WIDTH / 2, py + 40);
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#6b4a2b';
    ctx.fillText('Click a recipe to craft it. Campfire, shelter, walls and spikes need placing.', VIEW_WIDTH / 2, py + 64);
    const keys = Object.keys(RECIPES);
    for (let i = 0; i < keys.length; i += 1) {
      const key = keys[i];
      const recipe = RECIPES[key];
      const y = py + 84 + i * 30;
      const can = crafting.canCraft(key);
      ctx.fillStyle = can ? '#fff8e6' : '#e8dcc0';
      roundRect(ctx, px + 24, y, panelW - 48, 28, 8);
      ctx.fill();
      ctx.strokeStyle = can ? '#7ec850' : '#b09a70';
      ctx.lineWidth = 2;
      roundRect(ctx, px + 24, y, panelW - 48, 28, 8);
      ctx.stroke();
      ctx.fillStyle = '#3a2a14';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(recipe.name, px + 38, y + 11);
      ctx.font = '12px sans-serif';
      ctx.fillStyle = '#6b4a2b';
      ctx.fillText(recipe.needsWorkbench ? `${recipe.desc} (needs workbench)` : recipe.desc, px + 38, y + 24);
      const costText = Object.entries(recipe.cost).map(([k, v]) => `${v} ${RESOURCE_NAMES[k] || k}`).join(' + ');
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = can ? '#2e6b34' : '#a33';
      ctx.fillText(costText, px + panelW - 40, y + 18);
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = '#6b4a2b';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press C or Esc to close · B switches to building', VIEW_WIDTH / 2, py + panelH - 16);
    ctx.textAlign = 'left';
  }

  function drawOverlay(game, screen) {
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(8,12,8,0.55)';
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 72px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(GAME_TITLE, VIEW_WIDTH / 2, 250);
      ctx.fillStyle = '#fff8e6';
      ctx.font = '22px sans-serif';
      ctx.fillText(GAME_SUBTITLE, VIEW_WIDTH / 2, 292);
      ctx.fillStyle = '#f3e6c8';
      ctx.font = '17px sans-serif';
      ctx.fillText('A lone survivor in a wild valley. Gather wood, stone, berries and herbs.', VIEW_WIDTH / 2, 340);
      ctx.fillText('Light a campfire before night falls — the wolves come out when the sun goes down.', VIEW_WIDTH / 2, 366);
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('Click or press Enter to begin', VIEW_WIDTH / 2, 440);
      ctx.fillStyle = '#fff8e6';
      ctx.font = '15px sans-serif';
      ctx.fillText('WASD / arrows move · Mouse gathers, attacks and builds · E interact · Space attack', VIEW_WIDTH / 2, 500);
      ctx.fillText('C craft · B build · 1-9 use items · Shift sprint · Esc pause · H help', VIEW_WIDTH / 2, 524);
      ctx.fillText('Survive 3 days. Keep the fire lit.', VIEW_WIDTH / 2, 566);
      ctx.textAlign = 'left';
    } else if (screen === SCREEN_PAUSE) {
      ctx.fillStyle = 'rgba(8,10,8,0.6)';
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      ctx.fillStyle = '#fff8e6';
      ctx.font = 'bold 48px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', VIEW_WIDTH / 2, 330);
      ctx.font = '18px sans-serif';
      ctx.fillText('Press Esc to carry on surviving', VIEW_WIDTH / 2, 372);
      ctx.textAlign = 'left';
    } else if (screen === SCREEN_OVER) {
      ctx.fillStyle = 'rgba(20,4,4,0.72)';
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      ctx.fillStyle = '#ff8a7a';
      ctx.font = 'bold 56px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('THE VALE CLAIMS YOU', VIEW_WIDTH / 2, 320);
      ctx.fillStyle = '#fff8e6';
      ctx.font = '20px sans-serif';
      ctx.fillText(`You survived ${game.world.state.day - 1} day${game.world.state.day - 1 === 1 ? '' : 's'} · Score ${game.player.score}`, VIEW_WIDTH / 2, 368);
      ctx.fillText('Press R to try the valley again', VIEW_WIDTH / 2, 410);
      ctx.textAlign = 'left';
    }
  }

  function drawHelp(game) {
    if (!game.showHelp) return;
    ctx.fillStyle = 'rgba(10,8,5,0.6)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const px = VIEW_WIDTH / 2 - 300;
    const py = 90;
    ctx.fillStyle = '#f3e6c8';
    roundRect(ctx, px, py, 600, 640, 14);
    ctx.fill();
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 3;
    roundRect(ctx, px, py, 600, 640, 14);
    ctx.stroke();
    ctx.fillStyle = '#3a2a14';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOW TO SURVIVE', VIEW_WIDTH / 2, py + 44);
    const lines = [
      'Move: WASD or arrow keys. Sprint: hold Shift (costs stamina).',
      'Gather: click a tree, rock, berry bush or herb patch nearby.',
      'Attack: Space or click a wolf or boar. The axe is your friend.',
      'Craft: press C — torch, stone axe, cooked meat, bandages.',
      'Build: press B — campfire, shelter, walls, spikes, workbench.',
      'Workbench: unlocks the fishing rod, stone spear and warm cloak.',
      'Fish: craft a rod, stand at the pond, press E — reel in on the bite!',
      'Thirst: drink at the pond (E) or carry a waterskin (8 to drink).',
      'Farm: craft a hoe, till soil (E), plant seeds, harvest in a day.',
      'Deer flee — hunt them for venison. Bears prowl from night 3.',
      'Blizzard: find fire or shelter, or the cold bites twice as hard.',
      'Chest: store surplus food with E. Torch posts scare wolves.',
      'Eat: 3 berries, 4 cooked meat, 6 fish, 7 cooked fish, 9 venison. Heal: 5 bandage.',
      'Bow: craft at a workbench, fletch arrows, click far away to shoot.',
      'Stags are too fast to chase down — only a bow brings one down.',
      'Hound: craft a collar at a workbench, then offer 2 meat to a wolf (E).',
      'Your hound fights beside you and takes bites for you — feed it meat (E).',
      'Warmth: stand by the campfire at night or in the rain.',
      'Hunger: eat before it hits zero, or your health drains.',
      'Wolves hunt at night and fear firelight. Boars charge if cornered.',
      'On night 2 the ALPHA WOLF hunts — bigger, faster, unafraid of fire.',
      'Its pelt makes a warm cloak. Berry bushes regrow a day after picking.',
      'Crows circle overhead and peck at your berries — shoo them off.',
      'Goal: survive 3 days. Quests on the right track your progress.',
    ];
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'left';
    for (let i = 0; i < lines.length; i += 1) {
      ctx.fillText('•  ' + lines[i], px + 30, py + 84 + i * 21);
    }
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('Press H or Esc to close', VIEW_WIDTH / 2, py + 640 - 18);
    ctx.textAlign = 'left';
  }

  function render(game, screen) {
    const camera = game.camera;
    const world = game.world;
    const elapsed = world.state.elapsed;
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = '#22331f';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    drawGround(camera, world);
    const drawables = [];
    for (const resource of world.state.resources) {
      // Picked berry bushes stay visible as sprouts while they regrow.
      if (resource.alive || resource.regrowAt) drawables.push({ y: resource.y, draw: () => drawResource(resource, camera, elapsed) });
    }
    for (const building of world.state.buildings) {
      drawables.push({ y: building.y + 10, draw: () => drawBuilding(building, camera, elapsed) });
    }
    if (game.farming) {
      for (const plot of game.farming.state.plots) {
        drawables.push({ y: plot.y + 10, draw: () => drawPlot(plot, camera, game.farming) });
      }
    }
    for (const creature of game.creatures.creatures) {
      if (creature.alive) drawables.push({ y: creature.y + 10, draw: () => drawCreature(creature, camera, elapsed) });
    }
    if (game.companion && game.companion.state.hound) {
      const hound = game.companion.state.hound;
      drawables.push({ y: hound.y + 10, draw: () => drawHound(hound, camera, elapsed) });
    }
    drawables.push({ y: game.player.y + 10, draw: () => drawPlayer(game.player, camera, elapsed) });
    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) item.draw();
    // Particles and floating text.
    for (const particle of world.state.particles) {
      ctx.fillStyle = particle.color;
      ctx.globalAlpha = Math.max(0, particle.life);
      ctx.fillRect(particle.x - camera.x, particle.y - camera.y, particle.size, particle.size);
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    for (const float of world.state.floats) {
      ctx.globalAlpha = Math.max(0, Math.min(1, float.life));
      ctx.fillStyle = float.color;
      ctx.fillText(float.text, float.x - camera.x, float.y - camera.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
    drawGhost(game.crafting, camera);
    drawFishing(game);
    drawArrows(game);
    drawLighting(game);
    drawRain(game);
    drawBlizzard(game);
    drawDial(game);
    drawHud(game);
    drawCraftMenu(game);
    drawHelp(game);
    drawOverlay(game, screen);
    const status = document.getElementById('status');
    if (status) status.textContent = `${GAME_TITLE}: day ${world.state.day}, health ${Math.round(game.player.health)}, hunger ${Math.round(game.player.hunger)}, thirst ${Math.round(game.player.thirst)}, warmth ${Math.round(game.player.warmth)}, score ${game.player.score}`;
  }

  return { render };
}
