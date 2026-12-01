// Ember Isle: everything the eye sees. A camera follows the survivor across
// the island; the day is bright and green, the night is dark except for the
// warm pools of light around the player, a campfire and a torch. Rain streaks
// when the weather turns.
import { CONFIG } from './config.js';
import { groundAt } from './world.js';
import { darkness } from './weather.js';

const TAU = Math.PI * 2;

export function makeCamera() {
  return { x: 0, y: 0 };
}

function clampCamera(cam, px, py) {
  const hw = CONFIG.VIEW_W / 2;
  const hh = CONFIG.VIEW_H / 2;
  cam.x = Math.max(hw, Math.min(CONFIG.WORLD_W - hw, px));
  cam.y = Math.max(hh, Math.min(CONFIG.WORLD_H - hh, py));
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function shadow(ctx, x, y, rx, ry, alpha) {
  ctx.fillStyle = `rgba(20, 30, 16, ${alpha || 0.25})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 0.9 + t.sway) * 2.5;
  const shake = t.shake > 0 ? Math.sin(time * 40) * 3 * t.shake : 0;
  const x = t.x + sway + shake;
  const y = t.y;
  const s = t.size;
  shadow(ctx, t.x, t.y + 8 * s, 20 * s, 7 * s);
  // Trunk.
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x - 4 * s, y - 18 * s, 8 * s, 20 * s);
  // Canopy: three stacked blobs, light on top.
  ellipse(ctx, x, y - 34 * s, 24 * s, 20 * s, t.tone);
  ellipse(ctx, x - 12 * s, y - 24 * s, 16 * s, 13 * s, t.tone);
  ellipse(ctx, x + 12 * s, y - 24 * s, 16 * s, 13 * s, t.tone);
  ellipse(ctx, x - 6 * s, y - 40 * s, 13 * s, 10 * s, '#4da34e');
  // A few apples of light on the canopy.
  ctx.fillStyle = 'rgba(255, 255, 220, 0.25)';
  ctx.beginPath();
  ctx.arc(x - 8 * s, y - 38 * s, 4 * s, 0, TAU);
  ctx.arc(x + 9 * s, y - 30 * s, 3 * s, 0, TAU);
  ctx.fill();
}

function drawRock(ctx, r, time) {
  const shake = r.shake > 0 ? Math.sin(time * 40) * 2 * r.shake : 0;
  const x = r.x + shake;
  const y = r.y;
  const s = r.size;
  shadow(ctx, x, y + 6 * s, 18 * s, 6 * s);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(r.rot);
  ctx.fillStyle = '#8d97a0';
  ctx.beginPath();
  ctx.moveTo(-16 * s, 6 * s);
  ctx.lineTo(-10 * s, -12 * s);
  ctx.lineTo(4 * s, -16 * s);
  ctx.lineTo(16 * s, -4 * s);
  ctx.lineTo(12 * s, 8 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b8c0c8';
  ctx.beginPath();
  ctx.moveTo(-10 * s, -12 * s);
  ctx.lineTo(4 * s, -16 * s);
  ctx.lineTo(10 * s, -6 * s);
  ctx.lineTo(-2 * s, -4 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBush(ctx, b, time) {
  const s = b.size;
  shadow(ctx, b.x, b.y + 6 * s, 16 * s, 5 * s);
  ellipse(ctx, b.x, b.y - 8 * s, 18 * s, 13 * s, '#2c6b34');
  ellipse(ctx, b.x - 10 * s, b.y - 4 * s, 11 * s, 8 * s, '#35853f');
  ellipse(ctx, b.x + 10 * s, b.y - 4 * s, 11 * s, 8 * s, '#2f7a3d');
  // Berries.
  ctx.fillStyle = '#ff4d6d';
  for (let i = 0; i < b.berries; i += 1) {
    const a = (i / b.berries) * TAU + b.x;
    const bx = b.x + Math.cos(a) * 11 * s;
    const by = b.y - 8 * s + Math.sin(a) * 7 * s;
    ctx.beginPath();
    ctx.arc(bx, by, 2.6 * s, 0, TAU);
    ctx.fill();
  }
}

function drawFlame(ctx, x, y, size, time) {
  const f = Math.sin(time * 11 + x) * 0.5 + Math.sin(time * 23 + y) * 0.5;
  const h = size * (1 + f * 0.12);
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.55, y);
  ctx.quadraticCurveTo(x - size * 0.7, y - h * 0.7, x, y - h);
  ctx.quadraticCurveTo(x + size * 0.7, y - h * 0.7, x + size * 0.55, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(x - size * 0.3, y);
  ctx.quadraticCurveTo(x - size * 0.35, y - h * 0.45, x, y - h * 0.62);
  ctx.quadraticCurveTo(x + size * 0.35, y - h * 0.45, x + size * 0.3, y);
  ctx.closePath();
  ctx.fill();
}

function drawCampfire(ctx, s, time) {
  shadow(ctx, s.x, s.y + 6, 26, 9);
  // Stone ring.
  ctx.fillStyle = '#7d838a';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU;
    ctx.beginPath();
    ctx.arc(s.x + Math.cos(a) * 20, s.y + Math.sin(a) * 12, 5.5, 0, TAU);
    ctx.fill();
  }
  // Logs.
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(s.x - 12, s.y + 6);
  ctx.lineTo(s.x + 12, s.y - 6);
  ctx.moveTo(s.x + 12, s.y + 6);
  ctx.lineTo(s.x - 12, s.y - 6);
  ctx.stroke();
  drawFlame(ctx, s.x, s.y - 2, 15, time);
  // Smoke.
  ctx.fillStyle = 'rgba(200, 200, 200, 0.35)';
  const sy = s.y - 34 - ((time * 22 + s.x) % 40);
  ctx.beginPath();
  ctx.arc(s.x + Math.sin(time * 2 + s.x) * 4, sy, 5, 0, TAU);
  ctx.fill();
}

function drawTorch(ctx, s, time) {
  shadow(ctx, s.x, s.y + 4, 8, 3);
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y + 10);
  ctx.lineTo(s.x, s.y - 12);
  ctx.stroke();
  drawFlame(ctx, s.x, s.y - 12, 8, time);
}

function drawSpikes(ctx, s) {
  shadow(ctx, s.x, s.y + 5, 20, 6);
  ctx.fillStyle = '#a9805a';
  for (let i = -1; i <= 1; i += 1) {
    for (let j = -1; j <= 1; j += 1) {
      if (i === 0 && j === 0) continue;
      const x = s.x + i * 13;
      const y = s.y + j * 10;
      ctx.beginPath();
      ctx.moveTo(x - 5, y + 6);
      ctx.lineTo(x, y - 12);
      ctx.lineTo(x + 5, y + 6);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawPlayer(ctx, p, time) {
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : Math.sin(time * 2) * 0.8;
  const x = p.x;
  const y = p.y + bob * 0.4;
  shadow(ctx, p.x, p.y + 12, 14, 5);
  const flash = p.hurtFlash > 0;
  // Backpack.
  ctx.fillStyle = flash ? '#ff8a80' : '#7a5230';
  ctx.beginPath();
  ctx.ellipse(x - Math.cos(p.face) * 8, y - 2 - Math.sin(p.face) * 8, 8, 10, 0, 0, TAU);
  ctx.fill();
  // Body: a warm orange tunic.
  ctx.fillStyle = flash ? '#ff8a80' : '#e07b39';
  ctx.beginPath();
  ctx.ellipse(x, y, 12, 14, 0, 0, TAU);
  ctx.fill();
  // Belt.
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(x - 11, y + 2, 22, 4);
  // Head with a green hood.
  ctx.fillStyle = flash ? '#ff8a80' : '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 20, 9, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#3f7a3a';
  ctx.beginPath();
  ctx.arc(x, y - 22, 10.5, Math.PI, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 22);
  ctx.lineTo(x - 13, y - 12);
  ctx.lineTo(x - 4, y - 20);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 10, y - 22);
  ctx.lineTo(x + 13, y - 12);
  ctx.lineTo(x + 4, y - 20);
  ctx.closePath();
  ctx.fill();
  // Axe in hand when swinging.
  if (p.swing > 0) {
    const prog = 1 - p.swing / CONFIG.AXE_SWING_TIME;
    const ang = p.swingAngle - 1.1 + prog * 2.2;
    const hx = x + Math.cos(ang) * 22;
    const hy = y + Math.sin(ang) * 22;
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * 8, y + Math.sin(ang) * 8);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd2';
    ctx.beginPath();
    ctx.arc(hx, hy, 7, 0, TAU);
    ctx.fill();
    // Swing arc.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 30, p.swingAngle - 1.1, p.swingAngle - 1.1 + prog * 2.2);
    ctx.stroke();
  }
}

function drawWolf(ctx, w, time) {
  const bob = Math.sin(w.walkPhase) * 2;
  const x = w.x;
  const y = w.y + bob * 0.3;
  const ang = Math.atan2(w.y - (w.ty || w.y), w.x - (w.tx || w.x));
  shadow(ctx, w.x, w.y + 8, 16, 5);
  const body = w.hitFlash > 0 ? '#e8e8e8' : '#6e7681';
  // Tail.
  ctx.strokeStyle = body;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(ang) * 16, y - Math.sin(ang) * 16);
  ctx.lineTo(x - Math.cos(ang) * 26, y - Math.sin(ang) * 26 - 6 + bob);
  ctx.stroke();
  // Body.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(x, y, 18, 10, ang, 0, TAU);
  ctx.fill();
  // Head.
  const hx = x + Math.cos(ang) * 18;
  const hy = y + Math.sin(ang) * 18;
  ctx.beginPath();
  ctx.arc(hx, hy, 9, 0, TAU);
  ctx.fill();
  // Ears.
  ctx.beginPath();
  ctx.moveTo(hx - 5, hy - 6);
  ctx.lineTo(hx - 8, hy - 14);
  ctx.lineTo(hx - 1, hy - 8);
  ctx.closePath();
  ctx.moveTo(hx + 5, hy - 6);
  ctx.lineTo(hx + 8, hy - 14);
  ctx.lineTo(hx + 1, hy - 8);
  ctx.closePath();
  ctx.fill();
  // Snout.
  ctx.fillStyle = '#565e68';
  ctx.beginPath();
  ctx.ellipse(hx + Math.cos(ang) * 8, hy + Math.sin(ang) * 8, 5, 3.5, ang, 0, TAU);
  ctx.fill();
  // Eyes: red in the dark, amber by day.
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(hx + Math.cos(ang + 0.5) * 4, hy + Math.sin(ang + 0.5) * 4 - 2, 1.8, 0, TAU);
  ctx.arc(hx + Math.cos(ang - 0.5) * 4, hy + Math.sin(ang - 0.5) * 4 - 2, 1.8, 0, TAU);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#565e68';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    const lx = x + Math.cos(ang + Math.PI / 2) * (i < 2 ? 7 : -7) + Math.cos(ang) * (i % 2 ? 9 : -9);
    const ly = y + Math.sin(ang + Math.PI / 2) * (i < 2 ? 7 : -7) + Math.sin(ang) * (i % 2 ? 9 : -9);
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + Math.sin(w.walkPhase + i * 1.6) * 4, ly + 8);
    ctx.stroke();
  }
  // A small tag, so the threat reads at a glance even shrunk.
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  const label = 'WOLF';
  const lw = ctx.measureText(label).width + 12;
  ctx.fillStyle = 'rgba(20, 10, 10, 0.75)';
  ctx.beginPath();
  ctx.roundRect(x - lw / 2, y - 34, lw, 15, 7);
  ctx.fill();
  ctx.fillStyle = '#ff6b5e';
  ctx.fillText(label, x, y - 23);
}

export function render(g) {
  const { ctx, world, player, camera, time } = g;
  const dark = darkness(g.elapsed);
  clampCamera(camera, player.x, player.y);
  const ox = camera.x - CONFIG.VIEW_W / 2;
  const oy = camera.y - CONFIG.VIEW_H / 2;

  ctx.save();
  ctx.clearRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);

  // Water around the island, with slow waves.
  ctx.fillStyle = '#2b6cb0';
  ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 2;
  const waveOff = (time * 14) % 26;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.ellipse(CONFIG.WORLD_W / 2 - ox, CONFIG.WORLD_H / 2 - oy,
      CONFIG.WORLD_W / 2 + 30 + i * 22 + waveOff, CONFIG.WORLD_H / 2 + 30 + i * 22 + waveOff, 0, 0, TAU);
    ctx.stroke();
  }

  // Sand ring, then grass.
  ctx.save();
  ctx.translate(-ox, -oy);
  ellipse(ctx, CONFIG.WORLD_W / 2, CONFIG.WORLD_H / 2, CONFIG.WORLD_W / 2 - 10, CONFIG.WORLD_H / 2 - 10, '#e3cf9e');
  ellipse(ctx, CONFIG.WORLD_W / 2, CONFIG.WORLD_H / 2, CONFIG.WORLD_W / 2 - 90, CONFIG.WORLD_H / 2 - 90, '#86b95e');

  // Grass patches and tufts.
  for (const pt of world.patches) {
    ctx.globalAlpha = pt.alpha;
    ellipse(ctx, pt.x, pt.y, pt.r, pt.r * 0.7, pt.tone);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#6f9e4e';
  ctx.lineWidth = 1.5;
  for (const t of world.tufts) {
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.x + Math.cos(t.a) * 6 * t.s, t.y - 7 * t.s);
    ctx.moveTo(t.x + 3, t.y);
    ctx.lineTo(t.x + 3 + Math.cos(t.a + 0.5) * 6 * t.s, t.y - 6 * t.s);
    ctx.stroke();
  }
  // Flowers.
  for (const f of world.flowers) {
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 2.5, 0, TAU);
    ctx.fill();
  }

  // Sort what stands on the ground by depth, so near things cover far ones.
  const drawables = [];
  for (const t of world.trees) drawables.push({ y: t.y, draw: () => drawTree(ctx, t, time) });
  for (const r of world.rocks) drawables.push({ y: r.y, draw: () => drawRock(ctx, r, time) });
  for (const b of world.bushes) drawables.push({ y: b.y, draw: () => drawBush(ctx, b, time) });
  for (const s of world.structures) {
    drawables.push({
      y: s.y,
      draw: () => {
        if (s.type === 'campfire') drawCampfire(ctx, s, time);
        else if (s.type === 'torch') drawTorch(ctx, s, time);
        else drawSpikes(ctx, s);
      },
    });
  }
  for (const w of world.wolves) {
    w.tx = player.x;
    w.ty = player.y;
    drawables.push({ y: w.y, draw: () => drawWolf(ctx, w, time) });
  }
  drawables.push({ y: player.y, draw: () => drawPlayer(ctx, player, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Particles and floating +1 labels.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.1);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Night: a dark veil with warm holes cut around every light.
  if (dark > 0.02) {
    if (!g._lightCanvas) {
      g._lightCanvas = document.createElement('canvas');
      g._lightCanvas.width = CONFIG.VIEW_W;
      g._lightCanvas.height = CONFIG.VIEW_H;
    }
    const light = g._lightCanvas;
    const lctx = light.getContext('2d');
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
    lctx.fillStyle = `rgba(8, 12, 34, ${0.62 * dark})`;
    lctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
    lctx.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, strength) => {
      const grad = lctx.createRadialGradient(x, y, r * 0.15, x, y, r);
      grad.addColorStop(0, `rgba(0,0,0,${strength})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(x, y, r, 0, TAU);
      lctx.fill();
    };
    hole(player.x - ox, player.y - oy, CONFIG.PLAYER_LIGHT + 30, 0.85);
    for (const s of world.structures) {
      if (s.type === 'campfire') hole(s.x - ox, s.y - oy, CONFIG.CAMPFIRE_LIGHT, 0.95);
      else if (s.type === 'torch') hole(s.x - ox, s.y - oy, CONFIG.TORCH_LIGHT, 0.9);
    }
    ctx.drawImage(light, 0, 0);
    // Warm tint inside the campfire glow.
    for (const s of world.structures) {
      if (s.type !== 'campfire') continue;
      const grad = ctx.createRadialGradient(s.x - ox, s.y - oy, 10, s.x - ox, s.y - oy, CONFIG.CAMPFIRE_LIGHT);
      grad.addColorStop(0, 'rgba(255, 150, 40, 0.18)');
      grad.addColorStop(1, 'rgba(255, 150, 40, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(s.x - ox, s.y - oy, CONFIG.CAMPFIRE_LIGHT, 0, TAU);
      ctx.fill();
    }
  }

  // Rain.
  if (g.weather.rain > 0.05) {
    ctx.strokeStyle = `rgba(180, 200, 230, ${0.4 * g.weather.rain})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 90; i += 1) {
      const rx = ((i * 137 + time * 900) % (CONFIG.VIEW_W + 40)) - 20;
      const ry = ((i * 89 + time * 1400) % (CONFIG.VIEW_H + 40)) - 20;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
    }
    ctx.stroke();
  }

  ctx.restore();
}
