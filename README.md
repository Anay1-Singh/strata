# Strata

Strata generates deterministic terrain heightmaps and displays them in a grayscale canvas.

## Setup

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run lint
npm run build
```

The preview starts at seed 42. Enter another seed and select **Generate** to update the canvas. The seed is stored in the page URL for repeat visits.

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
