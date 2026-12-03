# Strata

Strata generates deterministic terrain and displays the grayscale elevation and color biome maps side by side.

## Setup

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run lint
npm run build
```

The preview starts at seed 42. Enter another seed and select **Generate** to update both maps. The seed is stored in the page URL for repeat visits.

## Example worlds

Import either settings file to recreate the corresponding world. The edited world uses the persistence cap of `0.6` and raises the water cutoff to `0.48`.

| Export | Default world, seed 42 | Edited world, seed 9573283 |
| --- | --- | --- |
| Settings JSON | [180 bytes](docs/examples/default-world.json) | [159 bytes](docs/examples/edited-world.json) |
| Elevation PNG, 128 × 128 | [15,666 bytes](docs/examples/default-elevation-128.png) | [21,407 bytes](docs/examples/edited-elevation-128.png) |
| Elevation PNG, 512 × 512 | [30,500 bytes](docs/examples/default-elevation-512.png) | [40,738 bytes](docs/examples/edited-elevation-512.png) |
| Biomes PNG, 128 × 128 | [4,842 bytes](docs/examples/default-biomes-128.png) | [6,690 bytes](docs/examples/edited-biomes-128.png) |
| Biomes PNG, 512 × 512 | [14,342 bytes](docs/examples/default-biomes-512.png) | [17,362 bytes](docs/examples/edited-biomes-512.png) |

## Heightmaps

`generateHeightmap(settings)` in `src/terrain/heightmap.js` returns a row-major `Float32Array`. A cell at `(x, y)` is stored at `y * width + x`. Omitted settings use these defaults:

| Setting | Default | Input |
| --- | ---: | --- |
| `width`, `height` | 128 | Positive integers |
| `scale` | 48 | Positive finite number |
| `octaves` | 4 | Positive integer |
| `persistence` | 0.5 | Finite number in [0, 1] |
| `lacunarity` | 2 | Positive finite number |
| `offsetX`, `offsetY` | 0 | Finite numbers |
| `seed` | 42 | Integer from −2147483648 to 4294967295 |

Signed and unsigned seeds with the same 32-bit representation produce the same map. Persistence multiplies the amplitude of each successive octave, and lacunarity multiplies its frequency.

The generator sums the seeded Perlin samples at each cell across octaves. It then normalizes each elevation with `(value - min) / (max - min)`, using the minimum and maximum of that map. A constant map returns all zeros. In the canvas, zero is black and one is white.

## Biome maps

`generateBiomeMap(settings)` in `src/terrain/biomeMap.js` returns a row-major `Uint8Array` of `biomes` and three row-major `Float64Array` fields named `elevation`, `temperature`, and `moisture`. Each field uses the same spatial and octave settings. Elevation uses the main seed. Temperature uses `(seed + 1) >>> 0` and moisture uses `(seed + 2) >>> 0`, with unsigned 32-bit wraparound.

Each raw octave sum is bounded by `[-R, R]`, where `R = Σ persistence^i` from octave `i = 0` through `octaves - 1`. Each field uses `clamp((raw + R) / (2R), 0, 1)`. The clamp confines values to the endpoints. With the default octave settings, `R = 1.875`, and a raw value of zero maps to 0.5 even for a constant field. Changing map dimensions leaves the transformed values of overlapping cells identical because the transform uses only the octave settings.

`BIOME_THRESHOLDS` in `src/terrain/biomes.js` contains the default thresholds. Both `assignBiome(e, t, m, thresholds)` and `generateBiomeMap(settings, thresholds)` accept a complete threshold config. The first matching rule wins. The RGB palette lives in `src/render/colors.js`.

| Order | Rule | Biome | Code | Color |
| ---: | --- | --- | ---: | --- |
| 1 | Elevation < 0.30 | Water | 0 | Deep blue `#235C96` |
| 2 | Elevation < 0.34 | Beach | 1 | Sand `#E4C585` |
| 3 | Elevation ≥ 0.80 | Snow | 3 | Ice white `#F0F6FA` |
| 4 | Elevation ≥ 0.65 | Mountain | 2 | Stone gray `#82787E` |
| 5 | Temperature < 0.35 and moisture < 0.40 | Desert | 4 | Ochre `#C06F36` |
| 6 | Temperature < 0.35 | Tundra | 5 | Slate violet `#9799BD` |
| 7 | Moisture ≥ 0.60 | Forest | 6 | Dark green `#206145` |
| 8 | Otherwise | Grassland | 7 | Light green `#8FB057` |

### Seed 42 fixture check

For the first eight cells of the 32 × 32 fixture, we sampled Perlin directly at `(x / 48, 0)` and its octave frequencies `2`, `4`, and `8`, weighted by `1`, `0.5`, `0.25`, and `0.125`. We summed those samples separately for seeds 42, 43, and 44 and applied the rules above. The transformed elevations are between 0.50 and 0.523, temperatures are at least 0.50, and moisture is at most 0.50. Each cell reaches rule 8 and matches the fixture. Raw values below are rounded to nine decimal places.

| Cell | Raw elevation | Raw temperature | Raw moisture | Rule | Code |
| --- | ---: | ---: | ---: | --- | ---: |
| (0, 0) | 0.000000000 | 0.000000000 | 0.000000000 | 8, Grassland | 7 |
| (1, 0) | 0.003729516 | 0.082471914 | 0.000000000 | 8, Grassland | 7 |
| (2, 0) | 0.019704794 | 0.156202622 | 0.000000000 | 8, Grassland | 7 |
| (3, 0) | 0.042257863 | 0.211138368 | 0.000000000 | 8, Grassland | 7 |
| (4, 0) | 0.061768690 | 0.246618200 | 0.000000000 | 8, Grassland | 7 |
| (5, 0) | 0.074098452 | 0.272369157 | 0.000000000 | 8, Grassland | 7 |
| (6, 0) | 0.081574720 | 0.297554016 | 0.000000000 | 8, Grassland | 7 |
| (7, 0) | 0.083217997 | 0.316423592 | −0.002614367 | 8, Grassland | 7 |
