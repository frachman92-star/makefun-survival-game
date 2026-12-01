// Ember Isle: the wolves. They only hunt at night. They come from the dark
// at the edge of the screen, run at the survivor, and will not cross the glow
// of a campfire or a torch. An axe swing, a spike trap, or a fire is what
// answers them. A slain wolf leaves meat.
import { CONFIG } from './config.js';
import { groundAt } from './world.js';

export function makeWolf(x, y, day) {
  return {
    x, y,
    hp: CONFIG.WOLF_HP,
    speed: CONFIG.WOLF_SPEED_NIGHT + day * 8,
    state: 'hunt',
    attackCd: 0,
    hitFlash: 0,
    walkPhase: Math.random() * Math.PI * 2,
    hesitate: 0,
    spikeCd: 0,
    dead: false,
  };
}

function nearestFire(world, x, y) {
  let best = Infinity;
  for (const s of world.structures) {
    if (s.type !== 'campfire' && s.type !== 'torch') continue;
    const r = s.type === 'campfire' ? CONFIG.CAMPFIRE_LIGHT : CONFIG.TORCH_LIGHT;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < r + 30) best = Math.min(best, d - r);
  }
  return best;
}

export function updateWolves(g, dt) {
  const { world, player } = g;
  for (const w of world.wolves) {
    if (w.dead) continue;
    w.attackCd -= dt;
    w.hitFlash -= dt;
    w.spikeCd -= dt;
    w.walkPhase += dt * 9;

    const dPlayer = Math.hypot(player.x - w.x, player.y - w.y);
    const fireGap = nearestFire(world, w.x, w.y);

    // A wolf at the edge of a fire's glow paces there, snarling, but will not cross.
    if (fireGap < 0 && dPlayer < 320) {
      w.hesitate += dt;
      const away = Math.atan2(w.y - player.y, w.x - player.x);
      const pace = Math.sin(g.time * 1.6 + w.walkPhase) * 0.7;
      w.x += Math.cos(away + pace) * w.speed * 0.35 * dt;
      w.y += Math.sin(away + pace) * w.speed * 0.35 * dt;
      continue;
    }
    w.hesitate = 0;

    // Chase the survivor.
    const ang = Math.atan2(player.y - w.y, player.x - w.x);
    w.x += Math.cos(ang) * w.speed * dt;
    w.y += Math.sin(ang) * w.speed * dt;

    // Spikes hurt a wolf that runs over them.
    if (w.spikeCd <= 0) {
      for (const s of world.structures) {
        if (s.type !== 'spikes') continue;
        if (Math.hypot(s.x - w.x, s.y - w.y) < 34) {
          w.hp -= CONFIG.SPIKE_DAMAGE;
          w.spikeCd = 0.8;
          w.hitFlash = 0.2;
          g.audio.hit();
          if (w.hp <= 0) killWolf(g, w);
          break;
        }
      }
    }

    // Bite when close enough.
    if (dPlayer < 34 && w.attackCd <= 0) {
      w.attackCd = CONFIG.WOLF_ATTACK_COOLDOWN;
      player.hp -= CONFIG.WOLF_DAMAGE;
      player.hurtFlash = 0.35;
      g.audio.hurt();
      world.particles.push({ x: player.x, y: player.y - 20, vx: 0, vy: -30, t: 0, life: 0.5, color: '#ff5a4e', size: 4 });
      if (player.hp <= 0) {
        player.hp = 0;
        g.screen = 'over';
      }
    }
  }
  world.wolves = world.wolves.filter((w) => !w.dead);
}

export function killWolf(g, w) {
  w.dead = true;
  g.stats.wolvesSlain += 1;
  g.world.particles.push({ x: w.x, y: w.y, vx: 0, vy: -20, t: 0, life: 0.6, color: '#cfd6dd', size: 5 });
  g.world.floaters.push({ x: w.x, y: w.y - 26, text: `+${CONFIG.MEAT_PER_WOLF} meat`, color: '#ffb3a0', t: 0 });
  g.player.food += CONFIG.MEAT_PER_WOLF;
}

export function spawnWolves(g, dt) {
  const { world, player } = g;
  if (!g.night) return;
  g.spawnTimer -= dt;
  const want = Math.min(1 + g.day, 4);
  if (g.spawnTimer <= 0 && world.wolves.length < want) {
    // Appear just off screen, in the dark, away from any fire.
    const ang = Math.random() * Math.PI * 2;
    const d = 560 + Math.random() * 160;
    let x = player.x + Math.cos(ang) * d;
    let y = player.y + Math.sin(ang) * d;
    x = Math.max(90, Math.min(CONFIG.WORLD_W - 90, x));
    y = Math.max(90, Math.min(CONFIG.WORLD_H - 90, y));
    // A bad spot (water, or inside a fire's glow) retries soon instead of
    // waiting out the whole spawn interval with no threat on screen.
    if (groundAt(x, y) === 'water' || nearestFire(world, x, y) < 60) {
      g.spawnTimer = 1;
      return;
    }
    g.spawnTimer = 9 - g.day;
    world.wolves.push(makeWolf(x, y, g.day));
    g.banner = { text: 'WOLVES APPROACH', sub: 'Stay near the fire, or fight', t: 0, life: 2.6 };
    g.audio.howl();
  }
}
