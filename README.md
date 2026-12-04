# Strata

Strata generates deterministic terrain and displays the grayscale elevation and color biome maps side by side.

**Live preview:** [strata-lyart.vercel.app](https://strata-lyart.vercel.app)

## Setup

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run lint
npm run build
```

The preview starts at seed 42. Enter another seed and select **Generate** to update both maps.

## Preview controls

| Slider | Range | Default | Effect |
| --- | --- | --- | --- |
| Scale | 8–128 | 48 | Larger values spread terrain features over more cells. |
| Octaves | 1–8, integers | 4 | Adds layers of noise at successively higher frequencies. |
| Persistence | 0.1–0.6 | 0.5 | Sets how strongly successive octaves contribute. |
| Lacunarity | 1.5–3.0 | 2.0 | Sets the frequency multiplier between octaves. |
| Water level | 0.20–0.48 | 0.4441410665609512 | A higher cutoff covers the same number of cells or more with water. |
| Mountain level | 0.52–0.5698552560224537 | 0.5698552560224537 | Higher cutoffs make mountains rarer. |

Both maps regenerate from scratch while dragging, at most once per animation frame. Water and mountain changes affect biome classification and produce the same grayscale pixels for a fixed seed and terrain settings. Both threshold overrides apply to the current render. When water reaches or crosses the calibrated beach cutoff, the preview moves the beach cutoff above water by the calibrated beach width and displays the adjusted cutoff. The beach cutoff stays below the minimum mountain cutoff, and the mountain cutoff stays below snow.

The URL stores the applied seed, all six slider values, and settings version 1. Updates replace the current history entry. Legacy links without a version still work. A bare URL uses all defaults. Partial settings links report any missing values and use their defaults. Finite slider values outside the allowed range are clamped to the nearest endpoint and reported, including persistence above 0.6. Malformed or non-finite values, invalid seeds, and fractional octaves fall back to their defaults with a visible note. Unknown URL fields are reported and omitted from the updated URL. An unsupported version uses the default view and displays a notice. Loaded values keep their full precision in the readout, URL, and renderer even when the browser rounds the thumb position.

## 3D terrain

The 3D terrain appears alongside the two maps on wide screens and below them on smaller screens. Drag with the left mouse button or one finger to orbit, right-drag or drag with two fingers to pan, and scroll or pinch to zoom. **Reset camera** restores the perspective camera at `(145, 124, 183)` looking at `(0, 12, 0)`. Changing the seed, settings, or imported world keeps the current camera.

Each preview update passes the same elevation and biome arrays directly to the mesh. The grid uses one unit of horizontal spacing per cell and 32 units of vertical range for a visible terrain profile. The grayscale value therefore corresponds to a mesh height of `elevation × 32`. Surface lighting uses slopes sampled up to two cells away, smoothing the shading while preserving the original mesh heights.

The 3D texture uses the same sRGB palette pixels as the 2D biome map, with each vertex aligned to its source pixel center. Linear texture filtering interpolates colors for display, so the edge of a 3D cell next to a different biome shows a blend of the neighboring palette colors. The 2D maps and PNG exports preserve the exact per-cell pixel values, including at biome boundaries.

The mesh is rebuilt as part of the existing preview update, and the camera redraws on interaction or resize. If WebGL2 is unavailable, the 2D previews and file controls remain usable.

On Chromium 158 and Windows 11 Pro with an Intel Core i3-1115G4 (2 cores, 4 threads), 8 GiB RAM, and Intel UHD integrated graphics using ANGLE Direct3D11, the median update was **78.05 ms** (70.8–83.9 ms) after the shading update and **74.4 ms** (65.7–92.1 ms) beforehand in the same browser session. The viewport was 1240 × 960, with a 384 × 384 WebGL drawing buffer and 128 × 128 seed-42 terrain. Each run used three warm-up cycles and 12 measured changes from Scale 47 to the default of 48 with the other settings at their defaults. Timing ran from slider input dispatch through the scheduled render and `gl.finish()`, including the frame wait, terrain generation, both 2D draws, mesh creation, and GPU completion. Every measured update finished within one second.

Three inputs sent in one frame produced one WebGL draw using the final value. Browser checks matched the uploaded position, normal, UV, and index buffers to a fresh mesh build. The 3D texture used the exact 2D biome bytes, with linear minification and magnification filters, and was reused across settings changes. Both 2D pixel hashes matched before and after the shading update. Browser checks also verified mouse and emulated touch controls and camera reset, and confirmed identical 2D and 3D pixels after importing edited settings and reloading the shared URL.

## Save and export

**Save settings** downloads a version 1 JSON file with the applied seed and six slider values. **Import settings** restores it and updates the shareable URL. The file requires a JSON object with numeric `version`, `seed`, `scale`, `octaves`, `persistence`, `lacunarity`, `waterLevel`, and `mountainLevel` fields. Finite slider values outside their bounds are clamped with a notice. Unknown fields are ignored with a notice. Missing fields, wrong types, invalid seeds, fractional octaves, and unsupported versions reject the import and leave the current view in place.

To save an image, select **Elevation** or **Biomes**, choose **128 × 128** or **512 × 512 (4×)**, and select **Export PNG**. Export uses the latest applied settings even if the next preview frame is still pending. The 4× export copies each native pixel into a 4 × 4 block with no interpolation.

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
| 1 | Elevation < `waterElevation` | Water | 0 | Deep blue `#235C96` |
| 2 | Elevation < `beachElevation` | Beach | 1 | Sand `#E4C585` |
| 3 | Elevation ≥ `snowElevation` | Snow | 3 | Ice white `#F0F6FA` |
| 4 | Elevation ≥ `mountainElevation` | Mountain | 2 | Stone gray `#82787E` |
| 5 | Temperature < `coldTemperature` and moisture < `dryMoisture` | Desert | 4 | Ochre `#C06F36` |
| 6 | Temperature < `coldTemperature` | Tundra | 5 | Slate violet `#9799BD` |
| 7 | Moisture ≥ `forestMoisture` | Forest | 6 | Dark green `#206145` |
| 8 | Otherwise | Grassland | 7 | Light green `#8FB057` |

## Biome calibration

The old cutoffs put water below 0.30 and forest at or above 0.60. Both were in the tails of fields concentrated around 0.50. At 512 × 512, grassland still covered 90.10%, 90.19%, and 90.57% for seeds −666, −669, and 42 respectively, so the imbalance persisted at larger sizes.

The cutoffs use distributions across seeds **1 through 50, excluding 42, plus 51**. Seed 42 had already been used for inspection, so seed 51 preserved the requested 50-seed sample. Each map was 256 × 256 with the default spatial and octave settings. To find percentile `p`, sort a field numerically and interpolate at index `(n - 1) × p / 100`. Take the median of the 50 per-seed values by averaging the two middle values. The [calibration fixture](tests/fixtures/calibration-percentiles.json) records every per-seed percentile at full precision. Elevation P20 is included for the water cutoff.

| Percentile | Elevation | Temperature | Moisture |
| --- | ---: | ---: | ---: |
| P10 | 0.413396524 | 0.413840590 | 0.413840590 |
| P20 | 0.444141067 | — | — |
| P25 | 0.455425691 | 0.455787906 | 0.455666976 |
| P50 | 0.499585484 | 0.499747388 | 0.499585484 |
| P75 | 0.544333532 | 0.544333532 | 0.544333532 |
| P85 | 0.569855256 | 0.570006526 | 0.570355221 |
| P90 | 0.585644678 | 0.586051961 | 0.586289686 |

The config uses the full-precision medians below.

| Config key | Cutoff | Source |
| --- | ---: | --- |
| `waterElevation` | 0.4441410665609512 | Elevation P20 |
| `beachElevation` | 0.4554256906186994 | Elevation P25 |
| `snowElevation` | 0.5856446779254489 | Elevation P90 |
| `mountainElevation` | 0.5698552560224537 | Elevation P85 |
| `coldTemperature` | 0.4557879058592244 | Temperature P25 |
| `dryMoisture` | 0.4556669759256904 | Moisture P25 |
| `forestMoisture` | 0.5443335317102445 | Moisture P75 |

### Held-out verification

Seeds **101 through 150** were each checked at 256 × 256 with the same settings. The acceptance criteria used full-precision shares. Median grassland had to be below 50%. Median water, beach, mountain, and forest each had to be above 2%. Each biome could exceed 70% on at most five seeds. All criteria passed. No seed had any biome above 70%, so every per-biome exceedance count was zero.

| Seed | Water | Beach | Mountain | Snow | Desert | Tundra | Forest | Grassland |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 101 | 21.745% | 5.310% | 4.822% | 13.036% | 4.460% | 11.696% | 8.369% | 30.562% |
| 102 | 23.840% | 5.176% | 4.274% | 9.578% | 2.817% | 9.789% | 9.367% | 35.159% |
| 103 | 17.836% | 5.002% | 4.997% | 8.467% | 4.601% | 10.956% | 9.383% | 38.759% |
| 104 | 19.800% | 4.927% | 4.572% | 8.411% | 2.773% | 10.730% | 9.839% | 38.950% |
| 105 | 18.103% | 4.848% | 3.719% | 6.204% | 4.184% | 12.427% | 12.979% | 37.537% |
| 106 | 19.083% | 5.086% | 3.384% | 9.175% | 3.581% | 10.480% | 10.440% | 38.771% |
| 107 | 18.695% | 4.247% | 5.826% | 9.181% | 2.820% | 13.138% | 10.406% | 35.687% |
| 108 | 22.546% | 5.211% | 4.503% | 7.739% | 4.869% | 12.604% | 10.107% | 32.420% |
| 109 | 23.129% | 5.240% | 4.613% | 9.091% | 2.103% | 13.394% | 11.060% | 31.371% |
| 110 | 21.681% | 5.273% | 4.924% | 11.603% | 3.273% | 8.339% | 11.784% | 33.122% |
| 111 | 16.185% | 5.077% | 5.339% | 11.145% | 4.808% | 10.321% | 15.894% | 31.232% |
| 112 | 20.573% | 4.840% | 4.617% | 12.245% | 2.180% | 11.426% | 12.013% | 32.104% |
| 113 | 18.785% | 5.063% | 4.977% | 12.807% | 4.861% | 11.131% | 10.794% | 31.581% |
| 114 | 21.591% | 4.456% | 5.688% | 13.982% | 3.600% | 8.609% | 8.046% | 34.029% |
| 115 | 19.461% | 4.109% | 5.772% | 11.650% | 3.444% | 12.807% | 10.924% | 31.833% |
| 116 | 21.611% | 5.524% | 4.233% | 8.598% | 2.528% | 10.408% | 10.356% | 36.742% |
| 117 | 17.975% | 4.135% | 6.023% | 10.455% | 4.836% | 12.842% | 11.548% | 32.187% |
| 118 | 21.259% | 4.935% | 4.192% | 8.792% | 2.766% | 12.758% | 9.024% | 36.275% |
| 119 | 18.997% | 4.782% | 5.399% | 13.885% | 2.858% | 12.575% | 9.291% | 32.213% |
| 120 | 22.311% | 4.552% | 4.463% | 10.303% | 3.111% | 8.846% | 10.777% | 35.637% |
| 121 | 17.044% | 4.550% | 4.584% | 8.772% | 4.283% | 11.613% | 12.903% | 36.250% |
| 122 | 19.775% | 4.698% | 5.844% | 10.272% | 3.290% | 13.765% | 10.605% | 31.750% |
| 123 | 24.323% | 4.498% | 5.006% | 13.268% | 2.907% | 11.285% | 7.478% | 31.235% |
| 124 | 20.900% | 4.642% | 5.023% | 12.355% | 6.329% | 12.372% | 9.372% | 29.007% |
| 125 | 24.901% | 5.997% | 4.919% | 11.369% | 2.060% | 9.839% | 9.221% | 31.694% |
| 126 | 19.960% | 4.810% | 5.534% | 9.618% | 3.571% | 10.214% | 10.144% | 36.150% |
| 127 | 20.189% | 4.791% | 5.586% | 9.412% | 4.257% | 9.502% | 9.552% | 36.711% |
| 128 | 20.367% | 5.385% | 5.519% | 9.187% | 4.073% | 12.701% | 10.335% | 32.433% |
| 129 | 22.861% | 5.150% | 4.712% | 9.415% | 2.531% | 10.233% | 11.343% | 33.755% |
| 130 | 19.946% | 4.671% | 4.907% | 10.429% | 2.005% | 9.377% | 11.374% | 37.291% |
| 131 | 14.934% | 5.188% | 4.770% | 11.850% | 5.772% | 11.336% | 8.807% | 37.343% |
| 132 | 21.513% | 5.231% | 4.193% | 11.436% | 4.239% | 11.983% | 10.300% | 31.105% |
| 133 | 21.458% | 5.963% | 5.382% | 8.867% | 4.379% | 10.687% | 13.237% | 30.026% |
| 134 | 21.397% | 4.811% | 4.799% | 12.646% | 3.661% | 9.535% | 8.487% | 34.663% |
| 135 | 19.273% | 4.701% | 5.319% | 13.141% | 3.621% | 14.339% | 8.911% | 30.695% |
| 136 | 24.904% | 5.733% | 4.016% | 7.677% | 4.616% | 9.024% | 11.218% | 32.813% |
| 137 | 19.191% | 4.575% | 4.930% | 11.772% | 2.994% | 12.793% | 11.249% | 32.497% |
| 138 | 22.746% | 5.682% | 5.090% | 12.154% | 3.201% | 7.408% | 10.954% | 32.764% |
| 139 | 15.909% | 4.399% | 5.266% | 11.017% | 3.413% | 12.227% | 9.081% | 38.689% |
| 140 | 20.102% | 5.243% | 4.872% | 9.727% | 2.400% | 11.684% | 9.705% | 36.267% |
| 141 | 19.508% | 4.945% | 4.019% | 9.999% | 5.455% | 10.303% | 11.809% | 33.961% |
| 142 | 20.001% | 4.773% | 5.118% | 8.246% | 5.298% | 10.313% | 10.500% | 35.751% |
| 143 | 22.295% | 4.482% | 4.498% | 11.826% | 4.416% | 7.498% | 13.077% | 31.909% |
| 144 | 17.384% | 4.826% | 5.135% | 8.366% | 3.267% | 14.287% | 9.052% | 37.683% |
| 145 | 23.387% | 4.042% | 6.216% | 13.124% | 3.606% | 9.091% | 9.636% | 30.898% |
| 146 | 18.393% | 5.087% | 4.288% | 9.218% | 2.974% | 11.797% | 9.973% | 38.271% |
| 147 | 18.571% | 4.485% | 5.524% | 9.436% | 3.781% | 11.287% | 9.334% | 37.582% |
| 148 | 20.154% | 4.799% | 4.871% | 9.409% | 4.448% | 11.792% | 12.743% | 31.786% |
| 149 | 22.237% | 4.546% | 4.651% | 9.016% | 4.919% | 9.515% | 12.604% | 32.512% |
| 150 | 20.233% | 4.649% | 5.739% | 11.394% | 3.407% | 11.325% | 8.917% | 34.335% |
| **Median** | **20.171%** | **4.833%** | **4.922%** | **10.136%** | **3.590%** | **11.286%** | **10.345%** | **33.439%** |

### Seed 42 fixture check

The recalibration changed 612 of the 1,024 codes in the 32 × 32 fixture. The first eight cells remain grassland. Their recalibrated elevation is between the beach and mountain cutoffs, temperature is at least the cold cutoff, and moisture is below the forest cutoff.

For the independent check, sample Perlin for seeds 42, 43, and 44 at `(x / 48, y / 48)` and at that point times frequencies 2, 4, and 8. Weight the four samples by 1, 0.5, 0.25, and 0.125. Transform each raw sum with `R = 1.875` and apply the rules in order. Raw values below are rounded to nine decimals.

| Cell | Raw elevation | Raw temperature | Raw moisture | Old code | New code | New rule |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| (0, 0) | 0.000000000 | 0.000000000 | 0.000000000 | 7 | 7 | 8, Grassland |
| (1, 0) | 0.003729516 | 0.082471914 | 0.000000000 | 7 | 7 | 8, Grassland |
| (2, 0) | 0.019704794 | 0.156202622 | 0.000000000 | 7 | 7 | 8, Grassland |
| (3, 0) | 0.042257863 | 0.211138368 | 0.000000000 | 7 | 7 | 8, Grassland |
| (4, 0) | 0.061768690 | 0.246618200 | 0.000000000 | 7 | 7 | 8, Grassland |
| (5, 0) | 0.074098452 | 0.272369157 | 0.000000000 | 7 | 7 | 8, Grassland |
| (6, 0) | 0.081574720 | 0.297554016 | 0.000000000 | 7 | 7 | 8, Grassland |
| (7, 0) | 0.083217997 | 0.316423592 | -0.002614367 | 7 | 7 | 8, Grassland |

The first eight cells cover rule 8. The additional cells below cover rules 1 through 7. Desert is absent from the 32 × 32 fixture, so its example comes from the 128 × 128 preview.

| Rule | Cell | Map size | Raw elevation | Raw temperature | Raw moisture | Result |
| ---: | --- | --- | ---: | ---: | ---: | --- |
| 1 | (10, 30) | 32 × 32 | -0.211152357 | -0.426665710 | 0.186082541 | Water (0) |
| 2 | (10, 29) | 32 × 32 | -0.173388498 | -0.415737003 | 0.216656979 | Beach (1) |
| 3 | (11, 8) | 32 × 32 | 0.324268546 | 0.334755245 | 0.142970312 | Snow (3) |
| 4 | (14, 3) | 32 × 32 | 0.263854063 | 0.390066909 | -0.021587036 | Mountain (2) |
| 5 | (86, 5) | 128 × 128 | -0.166518191 | -0.341965561 | -0.199919948 | Desert (4) |
| 6 | (3, 11) | 32 × 32 | 0.257004697 | -0.185012597 | 0.473223637 | Tundra (5) |
| 7 | (0, 2) | 32 × 32 | 0.156202622 | -0.019704794 | 0.175907417 | Forest (6) |

The boundary tests use the calibrated cutoffs and values immediately below them. The threshold override tests place the raised water cutoff halfway through the beach band and verify that only beach cells in the affected interval become water.
