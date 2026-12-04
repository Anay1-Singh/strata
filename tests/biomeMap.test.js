import { expect, test } from 'vitest';
import { generateBiomeMap } from '../src/terrain/biomeMap.js';
import { BIOME, BIOME_THRESHOLDS } from '../src/terrain/biomes.js';
import { generateRawHeightmap } from '../src/terrain/heightmap.js';
import seed42 from './fixtures/seed42-biomes.json';

test('a flat raw map produces finite fields and grassland', () => {
  const { biomes, elevation, temperature, moisture } = generateBiomeMap({
    width: 8,
    height: 4,
    scale: 1,
  });
  expect(biomes).toStrictEqual(new Uint8Array(32).fill(BIOME.GRASSLAND));
  for (const field of [elevation, temperature, moisture]) {
    expect(field).toStrictEqual(new Float64Array(32).fill(0.5));
  }
});

test('the same seed and settings reproduce every field and biome code', () => {
  const settings = { width: 32, height: 32, seed: 42, offsetX: -19 };
  expect(generateBiomeMap(settings)).toStrictEqual(generateBiomeMap(settings));
});

test('different seeds produce different biomes', () => {
  const settings = { width: 32, height: 32 };
  expect(generateBiomeMap({ ...settings, seed: 42 }).biomes)
    .not.toEqual(generateBiomeMap({ ...settings, seed: 43 }).biomes);
});

test('all fixed-range fields stay within [0, 1] for many seeds', () => {
  for (let seed = -16; seed < 16; seed++) {
    const { elevation, temperature, moisture } = generateBiomeMap({ width: 16, height: 16, seed });
    for (const field of [elevation, temperature, moisture]) {
      expect(field.every((value) => value >= 0 && value <= 1)).toBe(true);
    }
  }
});

test('extending the grid changes raw extrema but preserves the overlapping fields and biomes', () => {
  const small = { width: 8, height: 8, seed: 42 };
  const large = { width: 64, height: 64, seed: 42 };
  const smallRaw = generateRawHeightmap(small);
  const largeRaw = generateRawHeightmap(large);
  expect(Math.min(...largeRaw)).toBeLessThan(Math.min(...smallRaw));
  expect(Math.max(...largeRaw)).toBeGreaterThan(Math.max(...smallRaw));

  const smallMap = generateBiomeMap(small);
  const largeMap = generateBiomeMap(large);
  for (const field of Object.keys(smallMap)) {
    for (let y = 0; y < small.height; y++) {
      const smallStart = y * small.width;
      const largeStart = y * large.width;
      expect(smallMap[field].slice(smallStart, smallStart + small.width))
        .toStrictEqual(largeMap[field].slice(largeStart, largeStart + small.width));
    }
  }
});

test('threshold overrides only reclassify cells in the changed elevation band', () => {
  const settings = { width: 64, height: 64, seed: 42 };
  const before = generateBiomeMap(settings);
  const waterElevation = (BIOME_THRESHOLDS.waterElevation + BIOME_THRESHOLDS.beachElevation) / 2;
  const after = generateBiomeMap(settings, { ...BIOME_THRESHOLDS, waterElevation });
  let changed = 0;
  for (let i = 0; i < before.biomes.length; i++) {
    const elevation = before.elevation[i];
    if (elevation >= BIOME_THRESHOLDS.waterElevation && elevation < waterElevation) {
      expect(after.biomes[i]).toBe(BIOME.WATER);
      expect(before.biomes[i]).toBe(BIOME.BEACH);
      changed++;
    } else {
      expect(after.biomes[i]).toBe(before.biomes[i]);
    }
  }
  expect(changed).toBeGreaterThan(0);
});

test.each([
  [{ width: 8.5 }, 'width'],
  [{ height: Infinity }, 'height'],
  [{ octaves: 0 }, 'octaves'],
  [{ scale: NaN }, 'scale'],
  [{ seed: NaN }, 'seed'],
])('rejects invalid settings %j', (settings, field) => {
  expect(() => generateBiomeMap(settings)).toThrow(field);
});

test('the 32-by-32 seed 42 grid exactly matches the static fixture', () => {
  const { biomes } = generateBiomeMap({ width: 32, height: 32, seed: 42 });
  expect(biomes).toStrictEqual(Uint8Array.from(seed42));
});
