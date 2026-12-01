// Ember Isle: staged states for the screenshots, reached with ?shot=<name>.
// Each one puts the game in a moment that shows a different criterion:
// the bright day with gathering, the night with wolves at the fire, dusk
// with building, and the dawn victory. The live game never uses these.
import { CONFIG } from './config.js';
import { buildWorld } from './world.js';
import { makePlayer } from './player.js';
import { makeWolf } from './creatures.js';
import { makeWeather } from './weather.js';

function baseGame(seed) {
  const world = buildWorld(seed);
  const player = makePlayer();
  return {
    world,
    player,
    weather: makeWeather(seed),
    elapsed: 0,
    time: 0,
    day: 1,
    night: false,
    spawnTimer: 8,
    banner: null,
    screen: 'play',
    stats: { chopped: 0, mined: 0, picked: 0, wolvesSlain: 0, built: 0 },
    _shotReady: false,
  };
}

function nearTrees(g) {
  // Stand the player beside a tree near the island's middle, so the camera
  // sits centred and the staged moment fills the frame, with a bush and a
  // rock in reach to show gathering.
  const cx = CONFIG.WORLD_W / 2;
  const cy = CONFIG.WORLD_H / 2;
  const tree = g.world.trees.reduce((best, t) => {
    const d = Math.hypot(t.x - cx, t.y - cy);
    return !best || d < best.d ? { t, d } : best;
  }, null).t;
  const bush = g.world.bushes[0];
  const rock = g.world.rocks[0];
  if (tree) { g.player.x = tree.x + 40; g.player.y = tree.y + 46; g.player.face = Math.atan2(tree.y - g.player.y, tree.x - g.player.x); }
  return { tree, bush, rock };
}

// Day: morning light, the survivor by a tree with a campfire already lit,
// berries in reach, a full HUD.
export function stageDay(g) {
  const s = baseGame(1);
  Object.assign(g, s);
  g.elapsed = 12;
  g.day = 1;
  const { tree } = nearTrees(g);
  g.world.structures.push({ type: 'campfire', x: g.player.x + 90, y: g.player.y - 40, t: 0 });
  g.world.structures.push({ type: 'torch', x: g.player.x - 110, y: g.player.y + 60, t: 0 });
  g.world.structures.push({ type: 'spikes', x: g.player.x + 150, y: g.player.y + 80, t: 0 });
  if (tree) g.world.floaters.push({ x: tree.x, y: tree.y - 56, text: '+3 WOOD', color: '#ffd27d', t: 0.2 });
  g.player.wood = 6;
  g.player.stone = 4;
  g.player.food = 3;
  g.player.hunger = 82;
  g.player.hp = 94;
  g.stats.chopped = 4;
  g.stats.mined = 2;
  g.stats.picked = 3;
  g.stats.built = 1;
  g._shotReady = true;
  return g;
}

// Night: wolves circling the campfire glow, the torch lit, hunger lower,
// the clock deep in the night.
export function stageNight(g) {
  const s = baseGame(1);
  Object.assign(g, s);
  g.elapsed = 68;
  g.day = 1;
  g.night = true;
  nearTrees(g);
  g.world.structures.push({ type: 'campfire', x: g.player.x + 70, y: g.player.y - 30, t: 0 });
  g.world.structures.push({ type: 'torch', x: g.player.x - 90, y: g.player.y + 50, t: 0 });
  g.world.structures.push({ type: 'spikes', x: g.player.x + 150, y: g.player.y + 90, t: 0 });
  const px = g.player.x;
  const py = g.player.y;
  // One wolf pacing at the edge of the fire's glow, two more closing in.
  g.world.wolves.push(makeWolf(px + 190, py - 110, 1));
  g.world.wolves.push(makeWolf(px - 250, py + 140, 1));
  g.world.wolves.push(makeWolf(px + 140, py + 170, 1));
  g.player.wood = 9;
  g.player.stone = 5;
  g.player.food = 2;
  g.player.hunger = 58;
  g.player.hp = 71;
  g.stats.chopped = 9;
  g.stats.mined = 5;
  g.stats.picked = 6;
  g.stats.built = 3;
  g.stats.wolvesSlain = 1;
  g.banner = { text: 'WOLVES APPROACH', sub: 'Stay near the fire, or fight', t: 0.5, life: 99 };
  g._shotReady = true;
  return g;
}

// Dusk: the survivor building a spike trap as the light goes, rain starting.
export function stageBuild(g) {
  const s = baseGame(1);
  Object.assign(g, s);
  g.elapsed = CONFIG.DAY_LENGTH + 52;
  g.day = 2;
  nearTrees(g);
  g.world.structures.push({ type: 'campfire', x: g.player.x + 80, y: g.player.y - 60, t: 0 });
  g.world.structures.push({ type: 'spikes', x: g.player.x + 44, y: g.player.y + 30, t: 0 });
  g.weather.rain = 0.7;
  g.weather.rainTarget = 1;
  g.player.wood = 4;
  g.player.stone = 3;
  g.player.food = 5;
  g.player.hunger = 74;
  g.player.hp = 88;
  g.player.swing = CONFIG.AXE_SWING_TIME * 0.5;
  g.player.swingAngle = g.player.face;
  g.stats.chopped = 12;
  g.stats.mined = 8;
  g.stats.picked = 7;
  g.stats.built = 2;
  g.banner = { text: 'NIGHT IS COMING', sub: 'Finish building before dark', t: 0.5, life: 99 };
  g._shotReady = true;
  return g;
}

// Victory: dawn of day 4, the island bright again, the win screen up.
export function stageWin(g) {
  const s = baseGame(1);
  Object.assign(g, s);
  g.elapsed = CONFIG.DAY_LENGTH * CONFIG.DAYS_TO_WIN + 2;
  g.day = CONFIG.DAYS_TO_WIN + 1;
  nearTrees(g);
  g.world.structures.push({ type: 'campfire', x: g.player.x + 70, y: g.player.y - 40, t: 0 });
  g.world.structures.push({ type: 'torch', x: g.player.x - 80, y: g.player.y + 40, t: 0 });
  g.world.structures.push({ type: 'spikes', x: g.player.x + 140, y: g.player.y + 70, t: 0 });
  g.player.wood = 11;
  g.player.stone = 6;
  g.player.food = 4;
  g.player.hunger = 66;
  g.player.hp = 83;
  g.stats.chopped = 18;
  g.stats.mined = 11;
  g.stats.picked = 9;
  g.stats.built = 5;
  g.stats.wolvesSlain = 4;
  g.screen = 'win';
  g._shotReady = true;
  return g;
}

export const STAGES = {
  day: stageDay,
  night: stageNight,
  build: stageBuild,
  win: stageWin,
};
