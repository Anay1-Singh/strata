import { Buffer } from 'node:buffer';
import { URLSearchParams } from 'node:url';
import { expect, test } from 'vitest';
import { generatePreview, parsePreviewSettings } from '../src/previewSettings.js';
import { BIOME_COLORS } from '../src/render/colors.js';
import { createExportImage } from '../src/render/previewImage.js';

const defaults = parsePreviewSettings(new URLSearchParams()).values;

function expectedNative(preview, layer) {
  const source = layer === 'elevation' ? preview.elevations : preview.biomes;
  return Buffer.from(Array.from(source).flatMap((value) => {
    if (layer === 'biomes') return [...BIOME_COLORS[value], 255];
    const gray = Math.round(value * 255);
    return [gray, gray, gray, 255];
  }));
}

test.each(['elevation', 'biomes'])('native and 4× %s exports match every expected RGBA value', (layer) => {
  const native = createExportImage(defaults, layer, 1);
  const enlarged = createExportImage(defaults, layer, 4);
  const expected = expectedNative(generatePreview(defaults), layer);

  expect([native.width, native.height]).toEqual([128, 128]);
  expect([enlarged.width, enlarged.height]).toEqual([512, 512]);
  expect(Buffer.compare(Buffer.from(native.data), expected)).toBe(0);
  const nearest = Buffer.alloc(512 * 512 * 4);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const source = (y * 128 + x) * 4;
      for (let row = 0; row < 4; row++) {
        for (let column = 0; column < 4; column++) {
          const target = ((y * 4 + row) * 512 + x * 4 + column) * 4;
          expected.copy(nearest, target, source, source + 4);
        }
      }
    }
  }
  expect(Buffer.compare(Buffer.from(enlarged.data), nearest)).toBe(0);
});

test.each(['elevation', 'biomes'])('%s export comes from current settings independently of the old preview', (layer) => {
  const oldPreview = generatePreview(defaults);
  const currentValues = { ...defaults, scale: 83.25, waterLevel: 0.48, persistence: 0.6 };
  const currentImage = createExportImage(currentValues, layer, 1);
  expect(Buffer.compare(Buffer.from(currentImage.data), expectedNative(oldPreview, layer))).not.toBe(0);
  expect(Buffer.compare(Buffer.from(currentImage.data), expectedNative(generatePreview(currentValues), layer))).toBe(0);
});
