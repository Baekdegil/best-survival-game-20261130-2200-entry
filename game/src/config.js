// Emberfall Vale — tuning and world constants. One place for every number the
// other modules share, so balance can be tuned without touching game logic.
export const GAME_TITLE = 'Emberfall Vale';
export const GAME_SUBTITLE = 'Survive the valley. Keep the fire lit.';
export const WORLD_SEED = 20261130;
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1900;
export const TILE = 48;
export const DAY_LENGTH_SECONDS = 150;
export const START_TIME_OF_DAY = 0.08;
export const PLAYER_SPEED = 235;
export const PLAYER_SPRINT_MULTIPLIER = 1.55;
export const PLAYER_RADIUS = 20;
export const GATHER_RANGE = 92;
export const ATTACK_RANGE = 78;
export const ATTACK_COOLDOWN = 0.42;
export const CHOP_HITS_PER_TREE = 3;
export const MINE_HITS_PER_ROCK = 3;
export const WOOD_PER_CHOP = 2;
export const STONE_PER_MINE = 2;
export const BERRIES_PER_PICK = 3;
export const HERBS_PER_PICK = 2;
export const HUNGER_DRAIN_PER_SECOND = 0.55;
export const HUNGER_SPRINT_MULTIPLIER = 1.6;
export const HEALTH_REGEN_PER_SECOND = 1.6;
export const WARMTH_NIGHT_DRAIN = 2.2;
export const WARMTH_RAIN_DRAIN = 1.4;
export const WARMTH_FIRE_GAIN = 9;
export const CAMPFIRE_LIGHT_RADIUS = 260;
export const TORCH_LIGHT_RADIUS = 190;
export const PLAYER_LIGHT_RADIUS = 130;
export const WOLF_SPAWN_NIGHT = 2;
export const WOLF_HEALTH = 40;
export const WOLF_DAMAGE = 8;
export const WOLF_SPEED = 185;
export const BOAR_HEALTH = 60;
export const BOAR_DAMAGE = 12;
export const BOAR_SPEED = 120;
export const AXE_DAMAGE = 25;
export const AXE_DAMAGE_UPGRADED = 38;
export const MEAT_HUNGER = 34;
export const BERRY_HUNGER = 12;
export const BANDAGE_HEAL = 30;
export const WALL_HEALTH = 120;
export const SPIKE_DAMAGE = 14;
export const MAX_DAYS_GOAL = 3;
export const RECIPES = {
  torch: { name: 'Torch', cost: { wood: 1, herb: 1 }, desc: 'Light that follows you at night.' },
  stoneAxe: { name: 'Stone Axe', cost: { stone: 3, wood: 2 }, desc: '+damage, faster chopping.' },
  cookedMeat: { name: 'Cooked Meat', cost: { meat: 1 }, needsFire: true, desc: 'Needs a campfire nearby. Restores 34 hunger.' },
  bandage: { name: 'Herbal Bandage', cost: { herb: 2 }, desc: 'Restores 30 health.' },
  campfire: { name: 'Campfire', cost: { wood: 5, stone: 3 }, build: 'campfire', desc: 'Warmth, light and cooking.' },
  shelter: { name: 'Lean-to Shelter', cost: { wood: 10 }, build: 'shelter', desc: 'Slow healing, keeps the rain off.' },
  wall: { name: 'Wooden Wall', cost: { wood: 4 }, build: 'wall', desc: 'Blocks wolves and boars.' },
  spikes: { name: 'Spike Trap', cost: { wood: 3, stone: 2 }, build: 'spikes', desc: 'Hurts creatures that step on it.' },
};
export const RESOURCE_NAMES = { wood: 'Wood', stone: 'Stone', berry: 'Berries', herb: 'Herbs', meat: 'Raw Meat' };
export const QUESTS = [
  { id: 'wood5', text: 'Gather 5 wood' },
  { id: 'fire', text: 'Light your first campfire' },
  { id: 'shelter', text: 'Build a shelter before night 2' },
  { id: 'cook', text: 'Cook a meal at the fire' },
  { id: 'wolf', text: 'Drive off a wolf' },
  { id: 'day3', text: 'Survive to day 3' },
];
