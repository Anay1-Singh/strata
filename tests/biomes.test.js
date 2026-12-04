import { expect, test } from 'vitest';
import { assignBiome, BIOME, BIOME_THRESHOLDS } from '../src/terrain/biomes.js';

const { waterElevation, beachElevation, snowElevation, mountainElevation,
  coldTemperature, dryMoisture, forestMoisture } = BIOME_THRESHOLDS;
const below = (threshold) => threshold - 0.000001;

test.each([
  [below(waterElevation), 0.2, 0.2, BIOME.WATER],
  [waterElevation, 0.2, 0.2, BIOME.BEACH],
  [below(beachElevation), 0.6, 0.8, BIOME.BEACH],
  [beachElevation, 0.6, 0.8, BIOME.FOREST],
  [below(snowElevation), 0.2, 0.2, BIOME.MOUNTAIN],
  [snowElevation, 0.2, 0.2, BIOME.SNOW],
  [below(mountainElevation), 0.6, 0.5, BIOME.GRASSLAND],
  [mountainElevation, 0.6, 0.8, BIOME.MOUNTAIN],
  [0.5, below(coldTemperature), below(dryMoisture), BIOME.DESERT],
  [0.5, below(coldTemperature), dryMoisture, BIOME.TUNDRA],
  [0.5, below(coldTemperature), forestMoisture, BIOME.TUNDRA],
  [0.5, coldTemperature, below(dryMoisture), BIOME.GRASSLAND],
  [0.5, coldTemperature, below(forestMoisture), BIOME.GRASSLAND],
  [0.5, coldTemperature, forestMoisture, BIOME.FOREST],
])('classifies (%s, %s, %s) as biome code %s', (elevation, temperature, moisture, code) => {
  expect(assignBiome(elevation, temperature, moisture)).toBe(code);
});

test('changing the water threshold only changes cells in the affected band', () => {
  const raisedWaterElevation = (waterElevation + beachElevation) / 2;
  const thresholds = { ...BIOME_THRESHOLDS, waterElevation: raisedWaterElevation };
  const elevations = [
    below(waterElevation), waterElevation, below(raisedWaterElevation),
    raisedWaterElevation, beachElevation,
  ];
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
