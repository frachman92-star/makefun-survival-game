// Ember Isle (Node 22, standard library only): the entrypoint that hands the
// game in. The game lives in this directory's game/ folder, plain static files
// a desktop browser loads offline: game/index.html and its ES modules, no
// library, no network request, no build step. This program copies game/ and
// screenshots/ from beside this file into /output and writes
// /output/dossier.json, the summary the judge reads, using the vendored
// make.fun library (vendor/makefun-game.ts, copied from the kit unchanged).
//
// What the game is: a top-down 2D survival game on one procedurally built
// island. The survivor chops trees, mines stone and picks berries by day,
// builds a campfire, torches and spike traps by dusk, and holds the fire
// against the wolves through the night while hunger drains. Three nights
// survived is the win; empty health or an empty belly is the loss. The HUD
// shows health and hunger, the day and its sun/moon clock, the wood, stone
// and food carried, and the build hotbar with its costs. The source is split
// into one-job files under game/src/: config, random, world, crafting,
// weather, creatures, player, input, audio, render, hud, shots and main.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');

function isImageFile(name) {
  return /\.(png|jpe?g)$/i.test(name);
}

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(shotsDir)) cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

// Ember Isle needs its cover: refuse a silent empty hand-in instead of shipping it.
import { readdirSync } from 'node:fs';
const shots = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter(isImageFile).sort()
  : [];
if (shots.length === 0) {
  throw new Error('Ember Isle: no screenshots in screenshots/, nothing to hand in');
}
if (shots.length > 4) {
  throw new Error(`Ember Isle: ${shots.length} screenshots, the scorer takes at most 4`);
}
console.log(`Ember Isle: handing in ${shots.length} screenshot(s): ${shots.join(', ')}`);

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes;
// the others refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in all, or a path
// under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
console.log('Ember Isle: dossier.json written');
