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
export const THIRST_DRAIN_PER_SECOND = 0.45;
export const DEHYDRATION_DAMAGE_PER_SECOND = 2.2;
export const WATERSKIN_CAPACITY = 3;
export const WATERSKIN_THIRST_PER_DRINK = 40;
export const BLIZZARD_WARMTH_DRAIN = 2.0;
export const CROP_GROW_SECONDS = 150;
export const CROP_STAGE_SECONDS = 75;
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
export const ALPHA_WOLF_HEALTH = 120;
export const ALPHA_WOLF_DAMAGE = 16;
export const ALPHA_WOLF_SPEED = 215;
export const ALPHA_WOLF_NIGHT = 2;
export const SPEAR_DAMAGE = 50;
export const SPEAR_RANGE = 108;
export const FISH_HUNGER = 22;
export const COOKED_FISH_HUNGER = 40;
export const BERRY_REGROW_SECONDS = 150;
export const CLOAK_NIGHT_DRAIN_MULTIPLIER = 0.5;
export const CLOAK_RAIN_DRAIN_MULTIPLIER = 0.6;
export const BOAR_HEALTH = 60;
export const BOAR_DAMAGE = 12;
export const BOAR_SPEED = 120;
export const DEER_HEALTH = 30;
export const DEER_SPEED = 170;
export const DEER_FLEE_RANGE = 170;
export const BEAR_HEALTH = 150;
export const BEAR_DAMAGE = 20;
export const BEAR_SPEED = 130;
export const BEAR_NIGHT = 3;
export const VENISON_HUNGER = 26;
export const COOKED_VENISON_HUNGER = 44;
export const STAG_HEALTH = 60;
export const STAG_SPEED = 235;
export const STAG_FLEE_RANGE = 260;
export const HOUND_HEALTH = 80;
export const HOUND_DAMAGE = 12;
export const HOUND_SPEED = 265;
export const HOUND_FIGHT_RANGE = 320;
export const HOUND_FEED_HEAL = 40;
export const TAME_MEAT_COST = 2;
export const HOUND_INTERCEPT_RANGE = 110;
export const BOW_DAMAGE = 30;
export const BOW_RANGE = 560;
export const ARROW_SPEED = 900;
export const ARROW_COOLDOWN = 0.5;
export const ARROWS_PER_CRAFT = 3;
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
  workbench: { name: 'Workbench', cost: { wood: 8, stone: 4 }, build: 'workbench', desc: 'Unlocks advanced recipes: rod, spear, cloak.' },
  fishingRod: { name: 'Fishing Rod', cost: { wood: 2, herb: 2 }, needsWorkbench: true, desc: 'Fish the pond — press E at the water\'s edge.' },
  stoneSpear: { name: 'Stone Spear', cost: { wood: 3, stone: 4 }, needsWorkbench: true, desc: 'Long reach, 50 damage. The alpha fears it.' },
  warmCloak: { name: 'Warm Cloak', cost: { pelt: 1, herb: 2 }, needsWorkbench: true, desc: 'Alpha pelt cloak — halves night cold.' },
  houndCollar: { name: 'Hound Collar', cost: { pelt: 1, herb: 1 }, needsWorkbench: true, desc: 'Wolf pelt collar — tame a wolf with 2 meat.' },
  bow: { name: 'Hunting Bow', cost: { wood: 3, herb: 2 }, needsWorkbench: true, desc: 'Ranged hunting — click far to shoot.' },
  arrows: { name: 'Arrows ×3', cost: { wood: 1, stone: 1 }, desc: 'Fletch 3 arrows — every shot spends one.' },
  cookedFish: { name: 'Cooked Fish', cost: { fish: 1 }, needsFire: true, desc: 'Needs a campfire nearby. Restores 40 hunger.' },
  waterskin: { name: 'Waterskin', cost: { wood: 1, herb: 2 }, needsWorkbench: true, desc: 'Carry water — fill at the pond (E), drink with 8.' },
  hoe: { name: 'Stone Hoe', cost: { wood: 2, stone: 2 }, needsWorkbench: true, desc: 'Till soil plots (E) to plant seeds and grow food.' },
  cookedVenison: { name: 'Cooked Venison', cost: { venison: 1 }, needsFire: true, desc: 'Needs a campfire nearby. Restores 44 hunger.' },
  chest: { name: 'Storage Chest', cost: { wood: 6, stone: 2 }, build: 'chest', desc: 'Store surplus food with E — take it back the same way.' },
  torchPost: { name: 'Torch Post', cost: { wood: 3, stone: 1 }, build: 'torchPost', desc: 'Permanent light that scares wolves like a campfire.' },
};
export const RESOURCE_NAMES = { wood: 'Wood', stone: 'Stone', berry: 'Berries', herb: 'Herbs', meat: 'Raw Meat', fish: 'Fish', pelt: 'Wolf Pelt', venison: 'Venison', hide: 'Bear Hide', seedBerry: 'Berry Seeds', seedHerb: 'Herb Seeds', arrow: 'Arrows' };
export const QUESTS = [
  { id: 'wood5', text: 'Gather 5 wood' },
  { id: 'fire', text: 'Light your first campfire' },
  { id: 'shelter', text: 'Build a shelter before night 2' },
  { id: 'cook', text: 'Cook a meal at the fire' },
  { id: 'wolf', text: 'Drive off a wolf' },
  { id: 'day3', text: 'Survive to day 3' },
  { id: 'workbench', text: 'Build a workbench' },
  { id: 'fish', text: 'Catch your first fish' },
  { id: 'alpha', text: 'Slay the alpha wolf' },
  { id: 'cloak', text: 'Craft the warm cloak' },
  { id: 'drink', text: 'Drink from the pond' },
  { id: 'plant', text: 'Plant your first crop' },
  { id: 'deer', text: 'Hunt a deer' },
  { id: 'torchPost', text: 'Build a torch post' },
  { id: 'bow', text: 'Craft a hunting bow' },
  { id: 'arrows', text: 'Fletch a bundle of arrows' },
  { id: 'stag', text: 'Bring down a stag' },
  { id: 'collar', text: 'Craft a hound collar' },
  { id: 'tame', text: 'Tame a wolf into your hound' },
  { id: 'houndKill', text: 'Your hound brings down a wolf' },
];
