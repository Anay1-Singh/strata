import { generatePreview } from '../previewSettings.js';
import { DEFAULT_SETTINGS } from '../terrain/heightmap.js';
import { BIOME_COLORS } from './colors.js';

export function previewPixels(layers, layer) {
  const values = layer === 'elevation' ? layers.elevations : layers.biomes;
  const data = new Uint8ClampedArray(values.length * 4);
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    const offset = i * 4;
    if (layer === 'elevation') {
      const gray = Math.round(value * 255);
      data.fill(gray, offset, offset + 3);
    } else {
      data.set(BIOME_COLORS[value], offset);
    }
    data[offset + 3] = 255;
  }
  return data;
}

export function createExportImage(values, layer, factor) {
  const { width, height } = DEFAULT_SETTINGS;
  if ((layer !== 'elevation' && layer !== 'biomes') || (factor !== 1 && factor !== 4)) {
    throw new RangeError('Choose an elevation or biome map at native size or 4×.');
  }
  const pixels = previewPixels(generatePreview(values), layer);
  if (factor === 1) return { data: pixels, width, height };

  const scaledWidth = width * factor;
  const scaledHeight = height * factor;
  const data = new Uint8ClampedArray(scaledWidth * scaledHeight * 4);
  for (let y = 0; y < scaledHeight; y++) {
    const sourceRow = Math.floor(y / factor) * width;
    for (let x = 0; x < scaledWidth; x++) {
      const source = (sourceRow + Math.floor(x / factor)) * 4;
      const target = (y * scaledWidth + x) * 4;
      data[target] = pixels[source];
      data[target + 1] = pixels[source + 1];
      data[target + 2] = pixels[source + 2];
      data[target + 3] = pixels[source + 3];
    }
  }
  return { data, width: scaledWidth, height: scaledHeight };
}
