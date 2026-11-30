// Deterministic seeded random numbers (mulberry32) so the valley, the weather
// and the screenshots reproduce exactly from the fixed world seed.
export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick a value in [min, max) from a seeded random function. */
export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one entry from an array with a seeded random function. */
export function randomPick(random, items) {
  return items[Math.floor(random() * items.length)];
}
