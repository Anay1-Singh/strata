import { assignBiome, BIOME_THRESHOLDS } from './biomes.js';
import { DEFAULT_SETTINGS, generateRawHeightmap } from './heightmap.js';
import { normalizeFixedRange, octaveRange } from './range.js';

export function generateBiomeMap(settings = {}, thresholds = BIOME_THRESHOLDS) {
  const elevation = generateRawHeightmap(settings);
  const sampling = { ...DEFAULT_SETTINGS, ...settings };
  const { seed, octaves, persistence } = sampling;
  const temperature = generateRawHeightmap({ ...sampling, seed: (seed + 1) >>> 0 });
  const moisture = generateRawHeightmap({ ...sampling, seed: (seed + 2) >>> 0 });
  const range = octaveRange(octaves, persistence);
  const biomes = new Uint8Array(elevation.length);

  for (let i = 0; i < biomes.length; i++) {
    elevation[i] = normalizeFixedRange(elevation[i], range);
    temperature[i] = normalizeFixedRange(temperature[i], range);
    moisture[i] = normalizeFixedRange(moisture[i], range);
    biomes[i] = assignBiome(elevation[i], temperature[i], moisture[i], thresholds);
  }
  return { biomes, elevation, temperature, moisture };
}
