// Ember Isle: the three things a survivor builds, and what each one costs.
// A campfire is the heart of the night: light, warmth that heals, and wolves
// that will not cross its glow. A torch is light you can drop anywhere. Spikes
// are the only thing that hurts a wolf while you sleep on your feet.
import { CONFIG } from './config.js';

export const RECIPES = {
  campfire: {
    key: '1',
    name: 'Campfire',
    cost: CONFIG.COST_CAMPFIRE,
    blurb: 'Light + heals + keeps wolves away',
  },
  torch: {
    key: '2',
    name: 'Torch',
    cost: CONFIG.COST_TORCH,
    blurb: 'A small light, anywhere',
  },
  spikes: {
    key: '3',
    name: 'Spike trap',
    cost: CONFIG.COST_SPIKES,
    blurb: 'Hurts wolves that step on it',
  },
};

export function canAfford(player, recipe) {
  return player.wood >= recipe.cost.wood && player.stone >= recipe.cost.stone;
}

export function payCost(player, recipe) {
  player.wood -= recipe.cost.wood;
  player.stone -= recipe.cost.stone;
}

export function costLabel(recipe) {
  const parts = [];
  if (recipe.cost.wood) parts.push(`${recipe.cost.wood} wood`);
  if (recipe.cost.stone) parts.push(`${recipe.cost.stone} stone`);
  return parts.join(' + ');
}
