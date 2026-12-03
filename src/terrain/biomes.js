export const BIOME = Object.freeze({
  WATER: 0,
  BEACH: 1,
  MOUNTAIN: 2,
  SNOW: 3,
  DESERT: 4,
  TUNDRA: 5,
  FOREST: 6,
  GRASSLAND: 7,
});

export const BIOME_THRESHOLDS = Object.freeze({
  waterElevation: 0.30,
  beachElevation: 0.34,
  snowElevation: 0.80,
  mountainElevation: 0.65,
  coldTemperature: 0.35,
  dryMoisture: 0.40,
  forestMoisture: 0.60,
});

const thresholdNames = Object.keys(BIOME_THRESHOLDS);

export function assignBiome(elevation, temperature, moisture, thresholds = BIOME_THRESHOLDS) {
  if (!Number.isFinite(elevation) || !Number.isFinite(temperature) || !Number.isFinite(moisture)) {
    throw new RangeError('elevation, temperature, and moisture must be finite');
  }
  if (thresholds !== BIOME_THRESHOLDS) {
    for (const name of thresholdNames) {
      if (!Number.isFinite(thresholds?.[name])) {
        throw new RangeError(`${name} threshold must be finite`);
      }
    }
  }

  if (elevation < thresholds.waterElevation) return BIOME.WATER;
  if (elevation < thresholds.beachElevation) return BIOME.BEACH;
  if (elevation >= thresholds.snowElevation) return BIOME.SNOW;
  if (elevation >= thresholds.mountainElevation) return BIOME.MOUNTAIN;
  if (temperature < thresholds.coldTemperature) {
    return moisture < thresholds.dryMoisture ? BIOME.DESERT : BIOME.TUNDRA;
  }
  if (moisture >= thresholds.forestMoisture) return BIOME.FOREST;
  return BIOME.GRASSLAND;
}
