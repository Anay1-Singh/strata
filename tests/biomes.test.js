import { expect, test } from 'vitest';
import { assignBiome, BIOME, BIOME_THRESHOLDS } from '../src/terrain/biomes.js';

test.each([
  [0.299999, 0.2, 0.2, BIOME.WATER],
  [0.30, 0.2, 0.2, BIOME.BEACH],
  [0.339999, 0.6, 0.8, BIOME.BEACH],
  [0.34, 0.6, 0.8, BIOME.FOREST],
  [0.799999, 0.2, 0.2, BIOME.MOUNTAIN],
  [0.80, 0.2, 0.2, BIOME.SNOW],
  [0.649999, 0.6, 0.5, BIOME.GRASSLAND],
  [0.65, 0.6, 0.8, BIOME.MOUNTAIN],
  [0.5, 0.349999, 0.399999, BIOME.DESERT],
  [0.5, 0.349999, 0.40, BIOME.TUNDRA],
  [0.5, 0.349999, 0.60, BIOME.TUNDRA],
  [0.5, 0.35, 0.399999, BIOME.GRASSLAND],
  [0.5, 0.35, 0.599999, BIOME.GRASSLAND],
  [0.5, 0.35, 0.60, BIOME.FOREST],
])('classifies (%s, %s, %s) as biome code %s', (elevation, temperature, moisture, code) => {
  expect(assignBiome(elevation, temperature, moisture)).toBe(code);
});

test('changing the water threshold only changes cells in the affected band', () => {
  const thresholds = { ...BIOME_THRESHOLDS, waterElevation: 0.32 };
  const elevations = [0.29, 0.30, 0.319999, 0.32, 0.34];
  const before = elevations.map((elevation) => assignBiome(elevation, 0.5, 0.5));
  const after = elevations.map((elevation) => assignBiome(elevation, 0.5, 0.5, thresholds));
  expect(before).toEqual([BIOME.WATER, BIOME.BEACH, BIOME.BEACH, BIOME.BEACH, BIOME.GRASSLAND]);
  expect(after).toEqual([BIOME.WATER, BIOME.WATER, BIOME.WATER, BIOME.BEACH, BIOME.GRASSLAND]);
});

test.each([{ ...BIOME_THRESHOLDS, waterElevation: NaN }, {}])(
  'rejects a non-finite or missing threshold',
  (thresholds) => {
    expect(() => assignBiome(0.5, 0.5, 0.5, thresholds)).toThrow(/waterElevation threshold/);
  },
);
