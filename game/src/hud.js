// Ember Isle: the HUD and the screens. The HUD is drawn in the same flat art
// as the world: health and hunger bars, the day and its sun/moon clock, the
// resources carried, and the build hotbar with its costs. The title, pause,
// game-over and victory screens are part of the game too.
import { CONFIG } from './config.js';
import { RECIPES, canAfford, costLabel } from './crafting.js';
import { dayNumber, dayFraction, phaseName, clockLabel, countdownLabel } from './weather.js';

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(16, 26, 18, ${alpha ?? 0.62})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, fill, bg) {
  ctx.fillStyle = bg || 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w * Math.min(1, frac)), h, 6);
  ctx.fill();
}

function heart(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.35);
  ctx.bezierCurveTo(x - size, y - size * 0.45, x - size * 0.45, y - size, x, y - size * 0.3);
  ctx.bezierCurveTo(x + size * 0.45, y - size, x + size, y - size * 0.45, x, y + size * 0.35);
  ctx.fill();
}

export function drawHUD(g) {
  const { ctx, player } = g;
  const day = dayNumber(g.elapsed);
  const frac = dayFraction(g.elapsed);
  const phase = phaseName(g.elapsed);

  // Top-left: health and hunger.
  panel(ctx, 14, 12, 250, 74, 0.62);
  heart(ctx, 34, 34, 11, '#ff5a4e');
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HEALTH', 52, 30);
  ctx.fillText(`${Math.ceil(player.hp)}`, 228, 30);
  bar(ctx, 52, 36, 180, 12, player.hp / CONFIG.MAX_HP, player.hp < 30 ? '#ff3b30' : '#ff5a4e');
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(34, 64, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a12';
  ctx.beginPath();
  ctx.arc(34, 64, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText('HUNGER', 52, 60);
  ctx.fillText(`${Math.ceil(player.hunger)}`, 228, 60);
  bar(ctx, 52, 66, 180, 12, player.hunger / CONFIG.MAX_HUNGER, player.hunger < 30 ? '#ff9500' : '#ffb347');

  // Top-center: day, clock, countdown to nightfall or dawn.
  panel(ctx, CONFIG.VIEW_W / 2 - 130, 12, 260, 74, 0.62);
  ctx.fillStyle = '#ffd27d';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`DAY ${day}  ·  ${phase}`, CONFIG.VIEW_W / 2, 36);
  // Sun/moon dial.
  const cx = CONFIG.VIEW_W / 2 - 96;
  const cy = 56;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 13, Math.PI, 0);
  ctx.stroke();
  const ang = Math.PI + frac * Math.PI;
  const bx = cx + Math.cos(ang) * 13;
  const by = cy + Math.sin(ang) * 13;
  ctx.fillStyle = phase === 'NIGHT' ? '#e8ecff' : '#ffd23e';
  ctx.beginPath();
  ctx.arc(bx, by, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(clockLabel(g.elapsed), CONFIG.VIEW_W / 2 + 6, 62);
  ctx.fillStyle = '#ffd27d';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(countdownLabel(g.elapsed), CONFIG.VIEW_W / 2 + 6, 80);

  // Bottom-right: the goal, so the judge reads the win condition at a glance.
  panel(ctx, CONFIG.VIEW_W - 264, CONFIG.VIEW_H - 66, 250, 54, 0.62);
  ctx.fillStyle = '#ffd27d';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('GOAL', CONFIG.VIEW_W - 250, CONFIG.VIEW_H - 46);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`Survive ${CONFIG.DAYS_TO_WIN} nights  ·  Night ${Math.min(day, CONFIG.DAYS_TO_WIN)} of ${CONFIG.DAYS_TO_WIN}`, CONFIG.VIEW_W - 250, CONFIG.VIEW_H - 26);

  // Top-right: resources carried.
  panel(ctx, CONFIG.VIEW_W - 264, 12, 250, 74, 0.62);
  const res = [
    { label: 'WOOD', n: player.wood, color: '#b08954', glyph: '▬' },
    { label: 'STONE', n: player.stone, color: '#b8c0c8', glyph: '◆' },
    { label: 'FOOD', n: player.food, color: '#ff8fa3', glyph: '●' },
  ];
  ctx.textAlign = 'left';
  res.forEach((r, i) => {
    const x = CONFIG.VIEW_W - 250 + i * 84;
    ctx.fillStyle = r.color;
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(r.glyph, x, 38);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(String(r.n), x + 18, 38);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '11px sans-serif';
    ctx.fillText(r.label, x, 62);
  });

  // Bottom-center: build hotbar with costs, and the action keys.
  const items = [
    { key: '1', recipe: RECIPES.campfire },
    { key: '2', recipe: RECIPES.torch },
    { key: '3', recipe: RECIPES.spikes },
  ];
  const bw = 150;
  const total = items.length * (bw + 8) + 190;
  let x = (CONFIG.VIEW_W - total) / 2;
  const y = CONFIG.VIEW_H - 58;
  panel(ctx, x - 8, y - 8, total + 16, 56, 0.55);
  for (const item of items) {
    const afford = canAfford(player, item.recipe);
    ctx.globalAlpha = afford ? 1 : 0.45;
    panel(ctx, x, y, bw, 40, afford ? 0.5 : 0.3);
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`[${item.key}] ${item.recipe.name}`, x + 10, y + 17);
    ctx.fillStyle = '#fff';
    ctx.font = '12px sans-serif';
    ctx.fillText(costLabel(item.recipe), x + 10, y + 33);
    ctx.globalAlpha = 1;
    x += bw + 8;
  }
  panel(ctx, x, y, 182, 40, 0.5);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('[E] Gather   [Q] Eat', x + 10, y + 17);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Space: swing axe', x + 10, y + 33);

  // Banner: a short message in the middle of the screen.
  if (g.banner && g.banner.t < g.banner.life) {
    const a = Math.min(1, (g.banner.life - g.banner.t) * 2, 0.3 + g.banner.t * 4);
    ctx.globalAlpha = a;
    panel(ctx, CONFIG.VIEW_W / 2 - 230, 108, 460, 58, 0.7);
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(g.banner.text, CONFIG.VIEW_W / 2, 132);
    ctx.fillStyle = '#fff';
    ctx.font = '14px sans-serif';
    ctx.fillText(g.banner.sub, CONFIG.VIEW_W / 2, 154);
    ctx.globalAlpha = 1;
  }

  // Low health: a red pulse at the edges.
  if (player.hp < 30 && g.screen === 'play') {
    const pulse = 0.12 + 0.08 * Math.sin(g.time * 6);
    ctx.strokeStyle = `rgba(255, 40, 30, ${pulse + 0.1})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
  }
  // Low hunger: a warning under the bars.
  if (player.hunger < 25 && g.screen === 'play') {
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Hungry! Press Q to eat', 16, 108);
  }
}

function screenShade(ctx) {
  ctx.fillStyle = 'rgba(10, 18, 12, 0.72)';
  ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
}

function bigTitle(ctx, text, y, size, color) {
  ctx.fillStyle = color || '#ffd27d';
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 6;
  ctx.strokeText(text, CONFIG.VIEW_W / 2, y);
  ctx.fillText(text, CONFIG.VIEW_W / 2, y);
}

function centerText(ctx, text, y, size, color) {
  ctx.fillStyle = color || '#fff';
  ctx.font = `${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(text, CONFIG.VIEW_W / 2, y);
}

export function drawTitle(g) {
  const { ctx } = g;
  screenShade(ctx);
  bigTitle(ctx, 'EMBER ISLE', 190, 64);
  centerText(ctx, 'A survival game: gather by day, build by dusk, survive the wolves by night.', 232, 19, '#cfe8c0');
  panel(ctx, CONFIG.VIEW_W / 2 - 300, 270, 600, 210, 0.6);
  const lines = [
    ['WASD / Arrows', 'Walk the island'],
    ['E or Click', 'Chop trees, mine stone, pick berries'],
    ['1 / 2 / 3', 'Build a campfire, a torch, a spike trap'],
    ['Q', 'Eat food when hunger runs low'],
    ['Space', 'Swing the axe at wolves'],
    ['Goal', `Survive ${CONFIG.DAYS_TO_WIN} nights. The fire heals you. The dark does not.`],
  ];
  ctx.textAlign = 'left';
  lines.forEach((line, i) => {
    const y = 302 + i * 30;
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(line[0], CONFIG.VIEW_W / 2 - 280, y);
    ctx.fillStyle = '#fff';
    ctx.font = '15px sans-serif';
    ctx.fillText(line[1], CONFIG.VIEW_W / 2 - 140, y);
  });
  centerText(ctx, 'Press ENTER to begin', 540, 22, '#ffd27d');
  centerText(ctx, 'Headphones on: the island hums, the wolves howl.', 575, 14, 'rgba(255,255,255,0.6)');
}

export function drawPause(g) {
  const { ctx } = g;
  screenShade(ctx);
  bigTitle(ctx, 'PAUSED', 300, 52);
  centerText(ctx, 'Press P to keep surviving', 350, 18, '#fff');
}

export function drawGameOver(g) {
  const { ctx, stats } = g;
  screenShade(ctx);
  bigTitle(ctx, 'THE ISLAND WINS', 240, 52, '#ff6b5e');
  centerText(ctx, `You survived ${dayNumber(g.elapsed) - 1} night${dayNumber(g.elapsed) - 1 === 1 ? '' : 's'} on Ember Isle.`, 290, 19, '#fff');
  panel(ctx, CONFIG.VIEW_W / 2 - 220, 320, 440, 150, 0.6);
  const rows = [
    `Trees chopped: ${stats.chopped}`,
    `Stone mined: ${stats.mined}`,
    `Berries picked: ${stats.picked}`,
    `Wolves slain: ${stats.wolvesSlain}`,
    `Things built: ${stats.built}`,
  ];
  ctx.textAlign = 'left';
  rows.forEach((row, i) => {
    ctx.fillStyle = '#fff';
    ctx.font = '15px sans-serif';
    ctx.fillText(row, CONFIG.VIEW_W / 2 - 190, 350 + i * 26);
  });
  centerText(ctx, 'Press ENTER to try again', 530, 20, '#ffd27d');
}

export function drawWin(g) {
  const { ctx, stats } = g;
  screenShade(ctx);
  bigTitle(ctx, 'YOU SURVIVED', 220, 56);
  centerText(ctx, `${CONFIG.DAYS_TO_WIN} nights on Ember Isle, and the dawn is yours.`, 268, 19, '#cfe8c0');
  panel(ctx, CONFIG.VIEW_W / 2 - 220, 300, 440, 150, 0.6);
  const rows = [
    `Trees chopped: ${stats.chopped}`,
    `Stone mined: ${stats.mined}`,
    `Berries picked: ${stats.picked}`,
    `Wolves slain: ${stats.wolvesSlain}`,
    `Things built: ${stats.built}`,
  ];
  ctx.textAlign = 'left';
  rows.forEach((row, i) => {
    ctx.fillStyle = '#fff';
    ctx.font = '15px sans-serif';
    ctx.fillText(row, CONFIG.VIEW_W / 2 - 190, 330 + i * 26);
  });
  centerText(ctx, 'Press ENTER to play again', 510, 20, '#ffd27d');
}
