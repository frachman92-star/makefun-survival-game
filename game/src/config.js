// Ember Isle: every number that tunes the game, in one place.
// A top-down survival game: gather by day, build by dusk, survive the wolves by night.
export const CONFIG = {
  // World: one island, sand ring, water around it.
  WORLD_W: 2600,
  WORLD_H: 1900,
  VIEW_W: 1280,
  VIEW_H: 720,

  // One full day is 90 seconds: 50s day, 9s dusk, 27s night, 4s dawn.
  DAY_LENGTH: 90,
  DAYS_TO_WIN: 3,

  PLAYER_SPEED: 205,
  PLAYER_RADIUS: 16,
  PLAYER_REACH: 62,

  // Gathering: hits to fell, what each hit gives.
  TREE_HITS: 3,
  ROCK_HITS: 3,
  BUSH_HITS: 1,
  WOOD_PER_HIT: 1,
  STONE_PER_HIT: 1,
  FOOD_PER_BUSH: 2,
  MEAT_PER_WOLF: 2,

  // Build costs.
  COST_CAMPFIRE: { wood: 3, stone: 2 },
  COST_TORCH: { wood: 1, stone: 0 },
  COST_SPIKES: { wood: 2, stone: 1 },
  CAMPFIRE_LIGHT: 190,
  TORCH_LIGHT: 130,
  PLAYER_LIGHT: 95,

  // Wolves keep out of a campfire's glow; spikes hurt them.
  WOLF_REPEL_RADIUS: 150,
  WOLF_SPEED_DAY: 0,
  WOLF_SPEED_NIGHT: 132,
  WOLF_HP: 3,
  WOLF_DAMAGE: 9,
  WOLF_ATTACK_COOLDOWN: 1.1,
  SPIKE_DAMAGE: 2,

  // Survival meters.
  MAX_HP: 100,
  MAX_HUNGER: 100,
  HUNGER_DRAIN_PER_SEC: 0.55,
  HUNGER_DRAIN_NIGHT: 0.85,
  STARVE_DAMAGE_PER_SEC: 3,
  EAT_HUNGER: 30,
  CAMPFIRE_HEAL_PER_SEC: 2.5,

  AXE_DAMAGE: 1,
  AXE_RANGE: 74,
  AXE_SWING_TIME: 0.32,

  // How many of each thing the island starts with.
  TREES: 46,
  ROCKS: 22,
  BUSHES: 20,
  FLOWERS: 90,
  GRASS_TUFTS: 420,
};
