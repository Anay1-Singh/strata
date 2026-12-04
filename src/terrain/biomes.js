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
  // Each cutoff is the median of its per-seed percentiles.
  waterElevation: 0.4441410665609512, // Elevation P20
  beachElevation: 0.4554256906186994, // Elevation P25
  snowElevation: 0.5856446779254489, // Elevation P90
  mountainElevation: 0.5698552560224537, // Elevation P85
  coldTemperature: 0.4557879058592244, // Temperature P25
  dryMoisture: 0.4556669759256904, // Moisture P25
  forestMoisture: 0.5443335317102445, // Moisture P75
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
