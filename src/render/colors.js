import { BIOME } from '../terrain/biomes.js';

// RGB bytes indexed by biome code.
export const BIOME_COLORS = Object.freeze({
  [BIOME.WATER]: Object.freeze([35, 92, 150]),
  [BIOME.BEACH]: Object.freeze([228, 197, 133]),
  [BIOME.MOUNTAIN]: Object.freeze([130, 120, 126]),
  [BIOME.SNOW]: Object.freeze([240, 246, 250]),
  [BIOME.DESERT]: Object.freeze([192, 111, 54]),
  [BIOME.TUNDRA]: Object.freeze([151, 153, 189]),
  [BIOME.FOREST]: Object.freeze([32, 97, 69]),
  [BIOME.GRASSLAND]: Object.freeze([143, 176, 87]),
});
