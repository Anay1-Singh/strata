import { expect, test } from 'vitest';
import { createPrng } from '../src/noise/prng.js';

function sequence(seed) {
  const next = createPrng(seed);
  return Array.from({ length: 128 }, () => next());
}

test('the same seed produces exactly the same sequence', () => {
  expect(sequence(42)).toStrictEqual(sequence(42));
});

test('different seeds produce different sequences', () => {
  expect(sequence(42)).not.toEqual(sequence(43));
});

test('all draws are in [0, 1)', () => {
  expect(sequence(0).every((value) => value >= 0 && value < 1)).toBe(true);
});

test('signed and unsigned forms of the same seed share a sequence', () => {
  expect(sequence(-1)).toStrictEqual(sequence(0xffffffff));
});

test.each([1.5, NaN, -0x80000001, 0x100000000])('rejects invalid seed %s', (seed) => {
  expect(() => createPrng(seed)).toThrow(/32-bit integer/);
});
