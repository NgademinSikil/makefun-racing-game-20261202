// A small seeded random generator: the same seed always gives the same
// numbers, which is what makes the circuit, the rivals and the staged
// screenshot scenes repeatable. (mulberry32-style mixing, written here
// from the algorithm's description, not copied from any source file.)
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A whole number in [min, max) from a seeded generator. */
export function rangeInt(random, min, max) {
  return min + Math.floor(random() * (max - min));
}

/** A number in [min, max) from a seeded generator. */
export function rangeFloat(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one item from a list, by a seeded roll. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
