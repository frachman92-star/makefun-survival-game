// Ember Isle: the survivor. Walks with WASD or arrows, gathers with E or a
// mouse click, swings the axe with Space, eats with Q, and builds with 1, 2, 3.
// Hunger drains all day and faster at night; standing by a campfire heals.
import { CONFIG } from './config.js';
import { RECIPES, canAfford, payCost } from './crafting.js';
import { nearestGatherable, addFloater, groundAt } from './world.js';
import { killWolf } from './creatures.js';

export function makePlayer() {
  return {
    x: CONFIG.WORLD_W / 2,
    y: CONFIG.WORLD_H / 2,
    face: -Math.PI / 2,
    moving: false,
    walkPhase: 0,
    hp: CONFIG.MAX_HP,
    hunger: CONFIG.MAX_HUNGER,
    wood: 0,
    stone: 0,
    food: 0,
    swing: 0,
    swingAngle: 0,
    hurtFlash: 0,
    gatherCd: 0,
  };
}

function clampToIsland(p) {
  const cx = CONFIG.WORLD_W / 2;
  const cy = CONFIG.WORLD_H / 2;
  const rx = CONFIG.WORLD_W / 2 - 70;
  const ry = CONFIG.WORLD_H / 2 - 70;
  const dx = (p.x - cx) / rx;
  const dy = (p.y - cy) / ry;
  const d = Math.hypot(dx, dy);
  if (d > 1) {
    p.x = cx + (dx / d) * rx;
    p.y = cy + (dy / d) * ry;
  }
}

export function updatePlayer(g, dt, input) {
  const p = g.player;
  const w = g.world;
  p.gatherCd -= dt;
  p.swing -= dt;
  p.hurtFlash -= dt;

  // Move.
  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  if (mx || my) {
    const len = Math.hypot(mx, my);
    p.x += (mx / len) * CONFIG.PLAYER_SPEED * dt;
    p.y += (my / len) * CONFIG.PLAYER_SPEED * dt;
    p.face = Math.atan2(my, mx);
    p.moving = true;
    p.walkPhase += dt * 11;
  } else {
    p.moving = false;
  }
  clampToIsland(p);

  // Meters.
  const drain = g.night ? CONFIG.HUNGER_DRAIN_NIGHT : CONFIG.HUNGER_DRAIN_PER_SEC;
  p.hunger -= drain * dt;
  if (p.hunger <= 0) {
    p.hunger = 0;
    p.hp -= CONFIG.STARVE_DAMAGE_PER_SEC * dt;
    if (p.hp <= 0) {
      p.hp = 0;
      g.screen = 'over';
    }
  }
  // Warmth by the fire heals.
  for (const s of w.structures) {
    if (s.type === 'campfire' && Math.hypot(s.x - p.x, s.y - p.y) < 120) {
      p.hp = Math.min(CONFIG.MAX_HP, p.hp + CONFIG.CAMPFIRE_HEAL_PER_SEC * dt);
    }
  }

  // Gather with E, or a click on something close.
  if ((input.consume('gather') || input.consume('clickGather')) && p.gatherCd <= 0) {
    gather(g);
  }
  // Axe swing with Space, or a click on open ground.
  if (input.consume('swing')) {
    swingAxe(g);
  }
  if (input.consume('eat')) eat(g);
  for (const key of ['1', '2', '3']) {
    if (input.consume(`build${key}`)) build(g, key);
  }
}

function gather(g) {
  const p = g.player;
  const w = g.world;
  const target = nearestGatherable(w, p.x, p.y, CONFIG.PLAYER_REACH + 26);
  if (!target) return;
  p.gatherCd = 0.28;
  p.swing = CONFIG.AXE_SWING_TIME;
  p.swingAngle = Math.atan2(target.obj.y - p.y, target.obj.x - p.x);
  const o = target.obj;
  if (target.kind === 'tree') {
    o.hits -= 1;
    o.shake = 0.25;
    p.wood += CONFIG.WOOD_PER_HIT;
    g.stats.chopped += 1;
    addFloater(w, o.x, o.y - 44, `+${CONFIG.WOOD_PER_HIT} wood`, '#ffd27d');
    g.audio.chop();
    w.particles.push({ x: o.x, y: o.y - 10, vx: (Math.random() - 0.5) * 60, vy: -40, t: 0, life: 0.5, color: '#8a5a2b', size: 3 });
    if (o.hits <= 0) {
      w.trees = w.trees.filter((t) => t !== o);
      addFloater(w, o.x, o.y - 60, 'Tree felled!', '#ffffff');
    }
  } else if (target.kind === 'rock') {
    o.hits -= 1;
    o.shake = 0.25;
    p.stone += CONFIG.STONE_PER_HIT;
    g.stats.mined += 1;
    addFloater(w, o.x, o.y - 30, `+${CONFIG.STONE_PER_HIT} stone`, '#cfd6dd');
    g.audio.chop();
    w.particles.push({ x: o.x, y: o.y - 6, vx: (Math.random() - 0.5) * 60, vy: -30, t: 0, life: 0.4, color: '#9aa3ab', size: 3 });
    if (o.hits <= 0) w.rocks = w.rocks.filter((r) => r !== o);
  } else {
    o.hits -= 1;
    p.food += CONFIG.FOOD_PER_BUSH;
    g.stats.picked += 1;
    addFloater(w, o.x, o.y - 30, `+${CONFIG.FOOD_PER_BUSH} berries`, '#ff8fa3');
    g.audio.pickup();
    if (o.hits <= 0) w.bushes = w.bushes.filter((b) => b !== o);
  }
}

function swingAxe(g) {
  const p = g.player;
  p.swing = CONFIG.AXE_SWING_TIME;
  p.swingAngle = p.face;
  g.audio.swing();
  // Hit any wolf inside the swing arc.
  for (const wolf of g.world.wolves) {
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
    if (d > CONFIG.AXE_RANGE) continue;
    const ang = Math.atan2(wolf.y - p.y, wolf.x - p.x);
    let diff = Math.abs(ang - p.face);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < 1.2) {
      wolf.hp -= CONFIG.AXE_DAMAGE;
      wolf.hitFlash = 0.2;
      wolf.x += Math.cos(ang) * 26;
      wolf.y += Math.sin(ang) * 26;
      g.audio.hit();
      if (wolf.hp <= 0) killWolf(g, wolf);
    }
  }
}

function eat(g) {
  const p = g.player;
  if (p.food <= 0 || p.hunger >= CONFIG.MAX_HUNGER) return;
  p.food -= 1;
  p.hunger = Math.min(CONFIG.MAX_HUNGER, p.hunger + CONFIG.EAT_HUNGER);
  addFloater(g.world, p.x, p.y - 34, `+${CONFIG.EAT_HUNGER} hunger`, '#ffb3a0');
  g.audio.pickup();
}

function build(g, key) {
  const p = g.player;
  const recipe = Object.values(RECIPES).find((r) => r.key === key);
  if (!recipe) return;
  if (!canAfford(p, recipe)) {
    g.banner = { text: 'NOT ENOUGH RESOURCES', sub: `${recipe.name} needs ${costText(recipe)}`, t: 0, life: 1.8 };
    g.audio.deny();
    return;
  }
  payCost(p, recipe);
  const type = key === '1' ? 'campfire' : key === '2' ? 'torch' : 'spikes';
  const bx = p.x + Math.cos(p.face) * 44;
  const by = p.y + Math.sin(p.face) * 44;
  g.world.structures.push({ type, x: bx, y: by, t: 0 });
  g.stats.built += 1;
  addFloater(g.world, bx, by - 30, `${recipe.name} built!`, '#ffd27d');
  g.audio.build();
  if (type === 'campfire') {
    g.banner = { text: 'CAMPFIRE LIT', sub: 'Wolves will not cross its glow. Rest here to heal.', t: 0, life: 2.6 };
  }
}

function costText(recipe) {
  const parts = [];
  if (recipe.cost.wood) parts.push(`${recipe.cost.wood} wood`);
  if (recipe.cost.stone) parts.push(`${recipe.cost.stone} stone`);
  return parts.join(' + ');
}
