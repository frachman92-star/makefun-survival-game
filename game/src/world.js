// Ember Isle: the island itself. One seeded layout: grass with patches and
// tufts, a sand ring at the shore, water around it, and the things a survivor
// gathers: trees, rocks and berry bushes. Nothing here moves; the game loop
// reads it and render.js draws it.
import { CONFIG } from './config.js';
import { makeRandom } from './random.js';

function distToCenter(x, y) {
  const cx = CONFIG.WORLD_W / 2;
  const cy = CONFIG.WORLD_H / 2;
  return Math.hypot(x - cx, y - cy);
}

// The island is an ellipse; inside it is grass, then sand, then water.
export function groundAt(x, y) {
  const cx = CONFIG.WORLD_W / 2;
  const cy = CONFIG.WORLD_H / 2;
  const rx = CONFIG.WORLD_W / 2 - 40;
  const ry = CONFIG.WORLD_H / 2 - 40;
  const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
  if (d > 1.06) return 'water';
  if (d > 0.94) return 'sand';
  return 'grass';
}

export function buildWorld(seed) {
  const rng = makeRandom(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    flowers: [],
    tufts: [],
    patches: [],
    structures: [],
    wolves: [],
    particles: [],
    floaters: [],
  };

  // Soft darker and lighter grass patches, for a world that is not flat green.
  for (let i = 0; i < 60; i += 1) {
    const x = rng.range(120, CONFIG.WORLD_W - 120);
    const y = rng.range(120, CONFIG.WORLD_H - 120);
    if (groundAt(x, y) !== 'grass') continue;
    world.patches.push({
      x, y,
      r: rng.range(50, 170),
      tone: rng.pick(['#7fae56', '#8fbf62', '#6f9e4e', '#97c46a']),
      alpha: rng.range(0.25, 0.5),
    });
  }

  const scatter = (count, minGap, place) => {
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 30) {
      tries += 1;
      const x = rng.range(140, CONFIG.WORLD_W - 140);
      const y = rng.range(140, CONFIG.WORLD_H - 140);
      if (groundAt(x, y) !== 'grass') continue;
      if (Math.hypot(x - CONFIG.WORLD_W / 2, y - CONFIG.WORLD_H / 2) < 130) continue;
      if (world.trees.some((t) => Math.hypot(t.x - x, t.y - y) < minGap)) continue;
      if (world.rocks.some((t) => Math.hypot(t.x - x, t.y - y) < minGap)) continue;
      if (world.bushes.some((t) => Math.hypot(t.x - x, t.y - y) < minGap)) continue;
      place(x, y);
      placed += 1;
    }
  };

  scatter(CONFIG.TREES, 70, (x, y) => {
    world.trees.push({
      x, y,
      hits: CONFIG.TREE_HITS,
      size: rng.range(0.85, 1.3),
      sway: rng.range(0, Math.PI * 2),
      tone: rng.pick(['#2f7a3d', '#35853f', '#2a6e38']),
    });
  });
  scatter(CONFIG.ROCKS, 70, (x, y) => {
    world.rocks.push({
      x, y,
      hits: CONFIG.ROCK_HITS,
      size: rng.range(0.8, 1.35),
      rot: rng.range(0, Math.PI * 2),
    });
  });
  scatter(CONFIG.BUSHES, 70, (x, y) => {
    world.bushes.push({
      x, y,
      hits: CONFIG.BUSH_HITS,
      size: rng.range(0.9, 1.25),
      berries: rng.int(4, 7),
    });
  });

  for (let i = 0; i < CONFIG.FLOWERS; i += 1) {
    const x = rng.range(120, CONFIG.WORLD_W - 120);
    const y = rng.range(120, CONFIG.WORLD_H - 120);
    if (groundAt(x, y) !== 'grass') continue;
    world.flowers.push({ x, y, color: rng.pick(['#e86a8a', '#f2c14e', '#e8e8f0', '#c77dff']) });
  }
  for (let i = 0; i < CONFIG.GRASS_TUFTS; i += 1) {
    const x = rng.range(100, CONFIG.WORLD_W - 100);
    const y = rng.range(100, CONFIG.WORLD_H - 100);
    if (groundAt(x, y) !== 'grass') continue;
    world.tufts.push({ x, y, s: rng.range(0.7, 1.3), a: rng.range(0, Math.PI) });
  }

  return world;
}

export function nearestGatherable(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const t of world.trees) {
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < bestD) { best = { kind: 'tree', obj: t }; bestD = d; }
  }
  for (const r of world.rocks) {
    const d = Math.hypot(r.x - x, r.y - y);
    if (d < bestD) { best = { kind: 'rock', obj: r }; bestD = d; }
  }
  for (const b of world.bushes) {
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bestD) { best = { kind: 'bush', obj: b }; bestD = d; }
  }
  return best;
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color: color || '#ffffff', t: 0 });
}
