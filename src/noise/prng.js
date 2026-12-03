export function validateSeed(seed) {
  if (!Number.isInteger(seed) || seed < -0x80000000 || seed > 0xffffffff) {
    throw new RangeError('seed must be a 32-bit integer');
  }
}

export function createPrng(seed) {
  validateSeed(seed);
  let state = seed >>> 0;

  // Mulberry32 uses wrapping 32-bit arithmetic throughout.
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 0x100000000;
  };
}
