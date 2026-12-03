import { expect, test } from 'vitest';
import { DEFAULT_SETTINGS, generateHeightmap } from '../src/terrain/heightmap.js';
import seed42 from './fixtures/seed42.json';

test('the same seed and settings yield exactly the same row-major map', () => {
  const settings = { width: 17, height: 13, offsetX: -13, offsetY: 8, seed: 17 };
  const first = generateHeightmap(settings);
  expect(first).toBeInstanceOf(Float32Array);
  expect(first).toHaveLength(17 * 13);
  expect(first).toStrictEqual(generateHeightmap(settings));
});

test('different seeds produce different elevations', () => {
  expect(generateHeightmap({ seed: 42 })).not.toEqual(generateHeightmap({ seed: 43 }));
});

test('nonconstant elevations span [0, 1]', () => {
  const map = generateHeightmap();
  expect(map.every((value) => value >= 0 && value <= 1)).toBe(true);
  expect(map.includes(0)).toBe(true);
  expect(map.includes(1)).toBe(true);
});

test('zero-range maps contain only zeros', () => {
  const map = generateHeightmap({ width: 4, height: 3, scale: 1 });
  expect(map).toStrictEqual(new Float32Array(12));
  expect(map.some(Number.isNaN)).toBe(false);
});

test.each([
  [null, 'settings'],
  [[], 'settings'],
  [42, 'settings'],
  [{ width: 3.5 }, 'width'],
  [{ octaves: 0 }, 'octaves'],
  [{ scale: NaN }, 'scale'],
  [{ scale: undefined }, 'scale'],
  [{ offsetX: Infinity }, 'offsetX'],
  [{ persistence: -0.25 }, 'persistence'],
  [{ octaves: 3, lacunarity: Number.MAX_VALUE }, 'octave frequency'],
])('rejects invalid settings %j', (settings, field) => {
  expect(() => generateHeightmap(settings)).toThrow(field);
});

test('the first 16 default seed 42 values match the static fixture exactly', () => {
  const map = generateHeightmap({ ...DEFAULT_SETTINGS, seed: 42 });
  expect(Array.from(map.slice(0, 16))).toStrictEqual(seed42);
});

function meanNeighborDifference(map, width, height) {
  let sum = 0;
  let pairs = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const current = y * width + x;
      if (x + 1 < width) {
        sum += Math.abs(map[current] - map[current + 1]);
        pairs++;
      }
      if (y + 1 < height) {
        sum += Math.abs(map[current] - map[current + width]);
        pairs++;
      }
    }
  }
  return sum / pairs;
}

test('more octaves increase the mean absolute difference between adjacent cells', () => {
  const settings = { width: 128, height: 128, scale: 32, persistence: 0.75, seed: 42 };
  const one = generateHeightmap({ ...settings, octaves: 1 });
  const five = generateHeightmap({ ...settings, octaves: 5 });
  expect(meanNeighborDifference(five, settings.width, settings.height))
    .toBeGreaterThan(meanNeighborDifference(one, settings.width, settings.height));
});
