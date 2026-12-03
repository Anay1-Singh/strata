import { expect, test } from 'vitest';
import { createPerlin2D, perlin2D } from '../src/noise/perlin.js';

test('samples depend only on coordinates and seed', () => {
  const sample = createPerlin2D(42);
  const result = sample(-1.3, 2.7);
  sample(8.2, -0.7);
  expect(sample(-1.3, 2.7)).toBe(result);
  expect(perlin2D(-1.3, 2.7, 42)).toBe(result);
  expect(perlin2D(-1.3, 2.7, 43)).not.toBe(result);
});

test('values are bounded and vary across fractional coordinates', () => {
  const sample = createPerlin2D(42);
  const values = Array.from({ length: 100 }, (_, i) => sample(i / 13 - 4, i / 11 - 4));
  expect(values.every((value) => value >= -1 && value <= 1)).toBe(true);
  expect(new Set(values).size).toBeGreaterThan(1);
});

test('the noise is zero on lattice points and continuous across cell edges', () => {
  const sample = createPerlin2D(42);
  expect(sample(-2, 3)).toBe(0);
  expect(sample(-2 - 1e-6, 3.4)).toBeCloseTo(sample(-2 + 1e-6, 3.4), 5);
});
