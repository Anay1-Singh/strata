import { Color, DataTexture, LinearFilter, SRGBColorSpace } from 'three';
import { BIOME_COLORS } from './colors.js';

export const TERRAIN_HEIGHT = 32;
const NORMAL_RADIUS = 2;

const linearColors = Object.fromEntries(Object.entries(BIOME_COLORS).map(([code, [red, green, blue]]) => {
  const color = new Color().setRGB(red / 255, green / 255, blue / 255, SRGBColorSpace);
  return [code, color.toArray()];
}));

export function buildTerrainMesh({ elevations, biomes }, width, height) {
  const count = width * height;
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 2 || height < 2
    || elevations.length !== count || biomes.length !== count) {
    throw new RangeError('Terrain mesh needs matching grids of at least 2 × 2');
  }

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const IndexArray = count <= 65536 ? Uint16Array : Uint32Array;
  const indices = new IndexArray((width - 1) * (height - 1) * 6);
  const centerX = (width - 1) / 2;
  const centerZ = (height - 1) / 2;

  for (let y = 0; y < height; y++) {
    const nearRow = Math.max(0, y - NORMAL_RADIUS);
    const farRow = Math.min(height - 1, y + NORMAL_RADIUS);
    for (let x = 0; x < width; x++) {
      const cell = y * width + x;
      const offset = cell * 3;
      positions[offset] = x - centerX;
      positions[offset + 1] = elevations[cell] * TERRAIN_HEIGHT;
      positions[offset + 2] = y - centerZ;
      colors.set(linearColors[biomes[cell]], offset);

      const left = Math.max(0, x - NORMAL_RADIUS);
      const right = Math.min(width - 1, x + NORMAL_RADIUS);
      const slopeX = TERRAIN_HEIGHT * (elevations[y * width + right] - elevations[y * width + left]) / (right - left);
      const slopeZ = TERRAIN_HEIGHT * (elevations[farRow * width + x] - elevations[nearRow * width + x]) / (farRow - nearRow);
      const length = Math.hypot(slopeX, 1, slopeZ);
      normals[offset] = (slopeX === 0 ? 0 : -slopeX) / length;
      normals[offset + 1] = 1 / length;
      normals[offset + 2] = (slopeZ === 0 ? 0 : -slopeZ) / length;

      uvs[cell * 2] = (x + 0.5) / width;
      uvs[cell * 2 + 1] = (y + 0.5) / height;
    }
  }

  let offset = 0;
  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      const upperLeft = y * width + x;
      const lowerLeft = upperLeft + width;
      indices[offset++] = upperLeft;
      indices[offset++] = lowerLeft;
      indices[offset++] = upperLeft + 1;
      indices[offset++] = upperLeft + 1;
      indices[offset++] = lowerLeft;
      indices[offset++] = lowerLeft + 1;
    }
  }
  return { positions, colors, normals, uvs, indices };
}

export function createTerrainTexture(pixels, width, height) {
  const texture = new DataTexture(pixels, width, height);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.flipY = false;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
