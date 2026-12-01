// Ember Isle: a top-down survival game in plain canvas 2D. Gather wood, stone
// and berries by day; build a campfire, torches and spike traps by dusk; keep
// the wolves out and your belly full through the night. Survive 3 nights.
//
// Controls: WASD / arrows to walk, E or click to gather, Space to swing the
// axe, Q to eat, 1 / 2 / 3 to build, P to pause, M to mute, Enter to start.
// No network, no library, no build step: index.html and these modules are the
// whole game. `?shot=day|night|build|win` stages a screenshot moment.
import { CONFIG } from './config.js';
import { buildWorld } from './world.js';
import { makePlayer, updatePlayer } from './player.js';
import { updateWolves, spawnWolves } from './creatures.js';
import { makeWeather, updateWeather, isNight, dayNumber, dayFraction } from './weather.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { render, makeCamera } from './render.js';
import { drawHUD, drawTitle, drawPause, drawGameOver, drawWin } from './hud.js';
import { STAGES } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.VIEW_W;
canvas.height = CONFIG.VIEW_H;

const input = makeInput(canvas);
const audio = makeAudio();

const g = {
  ctx,
  world: null,
  player: null,
  weather: null,
  camera: makeCamera(),
  audio,
  input,
  time: 0,
  elapsed: 0,
  day: 1,
  night: false,
  spawnTimer: 8,
  banner: null,
  screen: 'title',
  stats: { chopped: 0, mined: 0, picked: 0, wolvesSlain: 0, built: 0 },
  _shotReady: false,
};

function freshGame(seed) {
  g.world = buildWorld(seed);
  g.player = makePlayer();
  g.weather = makeWeather(seed);
  g.time = 0;
  g.elapsed = 0;
  g.day = 1;
  g.night = false;
  g.spawnTimer = 8;
  g.banner = { text: 'DAY 1', sub: 'Gather wood, stone and berries before dark', t: 0, life: 3.2 };
  g.screen = 'play';
  g.stats = { chopped: 0, mined: 0, picked: 0, wolvesSlain: 0, built: 0 };
}

function update(dt) {
  g.time += dt;
  if (g.banner) g.banner.t += dt;

  if (g.screen !== 'play') return;

  g.elapsed += dt;
  g.day = dayNumber(g.elapsed);
  g.night = isNight(g.elapsed);
  updateWeather(g.weather, g.elapsed, dt);

  // A click is a gather when it lands near something, else an axe swing.
  if (input.consume('click')) {
    const wx = input.mouseX + (g.camera.x - CONFIG.VIEW_W / 2);
    const wy = input.mouseY + (g.camera.y - CONFIG.VIEW_H / 2);
    const d = Math.hypot(wx - g.player.x, wy - g.player.y);
    if (d < CONFIG.PLAYER_REACH + 40) input._pressed.add('clickGather');
    else input._pressed.add('swing');
    g.player.face = Math.atan2(wy - g.player.y, wx - g.player.x);
  }

  updatePlayer(g, dt, input);
  updateWolves(g, dt);
  spawnWolves(g, dt);

  // Daybreak: a new day begins.
  const frac = dayFraction(g.elapsed);
  if (frac < 0.01 && g.elapsed > 1 && !g._dawnAnnounced) {
    g._dawnAnnounced = true;
    if (g.day > CONFIG.DAYS_TO_WIN) {
      g.screen = 'win';
      audio.win();
    } else {
      g.banner = { text: `DAY ${g.day}`, sub: 'You made it through the night', t: 0, life: 3 };
      audio.build();
    }
  }
  if (frac > 0.02) g._dawnAnnounced = false;

  // Particles and floaters age out.
  for (const p of g.world.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  g.world.particles = g.world.particles.filter((p) => p.t < p.life);
  for (const f of g.world.floaters) {
    f.t += dt;
    f.y -= 26 * dt;
  }
  g.world.floaters = g.world.floaters.filter((f) => f.t < 1.1);
  for (const t of g.world.trees) if (t.shake > 0) t.shake -= dt;
  for (const r of g.world.rocks) if (r.shake > 0) r.shake -= dt;
}

function frame(now, last) {
  const dt = Math.min(0.05, (now - last) / 1000);
  if (input.consume('confirm')) {
    audio.unlock();
    if (g.screen === 'title' || g.screen === 'over' || g.screen === 'win') {
      freshGame((Math.random() * 1e9) | 0);
    }
  }
  if (input.consume('pause') && (g.screen === 'play' || g.screen === 'pause')) {
    g.screen = g.screen === 'play' ? 'pause' : 'play';
  }
  if (input.consume('mute')) audio.toggleMute();

  update(dt);
  render(g);
  if (g.screen === 'play') drawHUD(g);
  else if (g.screen === 'title') drawTitle(g);
  else if (g.screen === 'pause') { drawHUD(g); drawPause(g); }
  else if (g.screen === 'over') drawGameOver(g);
  else if (g.screen === 'win') drawWin(g);

  requestAnimationFrame((t) => frame(t, now));
}

// A staged screenshot: ?shot=day|night|build|win builds that moment and
// holds it still, so the screenshot is the same every run.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot && STAGES[shot]) {
  freshGame(1);
  STAGES[shot](g);
  g.screen = shot === 'win' ? 'win' : 'play';
  render(g);
  drawHUD(g);
  if (shot === 'win') drawWin(g);
  window.__shotReady = true;
} else {
  freshGame((Math.random() * 1e9) | 0);
  g.screen = 'title';
  requestAnimationFrame((t) => frame(t, t));
}

// Live playtest hook: the playtest reads the state back through this.
window.__emberIsle = g;
