import { URLSearchParams } from 'node:url';
import { Color, LinearFilter, SRGBColorSpace } from 'three';
import { expect, test } from 'vitest';
import { generatePreview, parsePreviewSettings } from '../src/previewSettings.js';
import { BIOME_COLORS } from '../src/render/colors.js';
import { previewPixels } from '../src/render/previewImage.js';
import { buildTerrainMesh, createTerrainTexture, TERRAIN_HEIGHT } from '../src/render/terrainMesh.js';
import { BIOME } from '../src/terrain/biomes.js';

function srgbBytes(colors, cell) {
  const offset = cell * 3;
  const color = new Color().fromArray(colors, offset);
  const { r, g, b } = color.getRGB({}, SRGBColorSpace);
  return [r, g, b].map((channel) => Math.round(channel * 255));
}

test('an asymmetric grid keeps row-major XY source order, exact heights, and upward triangles', () => {
  const elevations = new Float32Array([0, 0.125, 0.25, 0.5, 0.75, 1]);
  const biomes = Uint8Array.of(BIOME.WATER, BIOME.BEACH, BIOME.MOUNTAIN, BIOME.SNOW, BIOME.DESERT, BIOME.TUNDRA);
  const { positions, indices, colors } = buildTerrainMesh({ elevations, biomes }, 3, 2);

  expect(Array.from(positions)).toStrictEqual([
    -1, 0, -0.5, 0, 4, -0.5, 1, 8, -0.5,
    -1, 16, 0.5, 0, 24, 0.5, 1, 32, 0.5,
  ]);
  expect(indices).toStrictEqual(Uint16Array.of(0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5));
  for (let i = 0; i < biomes.length; i++) {
    expect(srgbBytes(colors, i)).toStrictEqual(BIOME_COLORS[biomes[i]]);
  }
});

test('buffers select 32-bit indices once the vertex count exceeds 65,536', () => {
  const width = 257;
  const height = 256;
  const elevations = new Float32Array(width * height);
  const biomes = new Uint8Array(elevations.length);
  const { indices } = buildTerrainMesh({ elevations, biomes }, width, height);
  expect(indices).toBeInstanceOf(Uint32Array);
  expect(indices.at(-1)).toBe(width * height - 1);
});

test('the default and changed meshes take heights and colors directly from the 2D preview arrays', () => {
  const defaults = parsePreviewSettings(new URLSearchParams()).values;
  const first = generatePreview(defaults);
  const next = generatePreview({ ...defaults, seed: 9573283, scale: 79, octaves: 7, waterLevel: 0.48 });
  const originalMesh = buildTerrainMesh(first, 128, 128);
  const freshMesh = buildTerrainMesh(next, 128, 128);

  expect(freshMesh.positions).not.toEqual(originalMesh.positions);
  expect(freshMesh.colors).not.toEqual(originalMesh.colors);
  expect(freshMesh.indices).not.toBe(originalMesh.indices);
  for (const [preview, mesh] of [[first, originalMesh], [next, freshMesh]]) {
    expect(preview.elevations.every((height, i) => mesh.positions[i * 3 + 1] === height * TERRAIN_HEIGHT)).toBe(true);
    expect(preview.biomes.every((code, i) => {
      const rgb = srgbBytes(mesh.colors, i);
      return BIOME_COLORS[code].every((byte, channel) => byte === rgb[channel]);
    })).toBe(true);
  }
});

test('flat and planar surfaces have consistent upward normals even at the edges', () => {
  const width = 5;
  const height = 4;
  const biomes = new Uint8Array(width * height);
  const flat = buildTerrainMesh({ elevations: new Float32Array(biomes.length), biomes }, width, height);
  const elevations = Float32Array.from(biomes, (_, i) => (i % width + 2 * Math.floor(i / width)) / TERRAIN_HEIGHT);
  const planar = buildTerrainMesh({ elevations, biomes }, width, height);
  const length = Math.sqrt(6);
  const planarNormal = Float32Array.of(-1 / length, 1 / length, -2 / length);
  for (let i = 0; i < biomes.length; i++) {
    expect(flat.normals.slice(i * 3, i * 3 + 3)).toStrictEqual(Float32Array.of(0, 1, 0));
    expect(planar.normals.slice(i * 3, i * 3 + 3)).toStrictEqual(planarNormal);
  }
});

test('the normal reflects a slope two cells away even when adjacent heights are flat', () => {
  const elevations = Float32Array.of(0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5);
  const biomes = new Uint8Array(elevations.length);
  const { normals } = buildTerrainMesh({ elevations, biomes }, 5, 2);
  const length = Math.sqrt(17);
  expect(normals.slice(6, 9)).toStrictEqual(Float32Array.of(-4 / length, 1 / length, 0));
});

test('terrain UVs point to exact centers of the unflipped, linearly filtered 2D biome pixels', () => {
  const width = 3;
  const height = 2;
  const biomes = Uint8Array.of(BIOME.WATER, BIOME.BEACH, BIOME.MOUNTAIN, BIOME.SNOW, BIOME.DESERT, BIOME.TUNDRA);
  const elevations = new Float32Array(biomes.length);
  const { uvs } = buildTerrainMesh({ elevations, biomes }, width, height);
  const pixels = previewPixels({ biomes }, 'biomes');
  const texture = createTerrainTexture(new Uint8Array(pixels.buffer), width, height);
  expect(texture.image.width).toBe(width);
  expect(texture.image.height).toBe(height);
  expect(texture.image.data.buffer).toBe(pixels.buffer);
  expect(texture.flipY).toBe(false);
  expect(texture.generateMipmaps).toBe(false);
  expect(texture.colorSpace).toBe(SRGBColorSpace);
  expect(texture.minFilter).toBe(LinearFilter);
  expect(texture.magFilter).toBe(LinearFilter);
  for (let i = 0; i < biomes.length; i++) {
    const x = uvs[i * 2] * width - 0.5;
    const y = uvs[i * 2 + 1] * height - 0.5;
    expect(x).toBeCloseTo(i % width, 6);
    expect(y).toBeCloseTo(Math.floor(i / width), 6);
    const texel = (Math.round(y) * width + Math.round(x)) * 4;
    expect(Array.from(texture.image.data.slice(texel, texel + 4))).toStrictEqual([...BIOME_COLORS[biomes[i]], 255]);
  }
  texture.dispose();
});
