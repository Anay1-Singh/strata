import { createPerlin2D } from '../noise/perlin.js';

export const DEFAULT_SETTINGS = Object.freeze({
  width: 128,
  height: 128,
  scale: 48,
  octaves: 4,
  persistence: 0.5,
  lacunarity: 2,
  offsetX: 0,
  offsetY: 0,
  seed: 42,
});

export function generateRawHeightmap(settings = {}) {
  if (typeof settings !== 'object' || settings === null || Array.isArray(settings)) {
    throw new TypeError('settings must be an object');
  }
  const { width, height, scale, octaves, persistence, lacunarity, offsetX, offsetY, seed } = {
    ...DEFAULT_SETTINGS,
    ...settings,
  };

  for (const [name, value] of Object.entries({ width, height, octaves })) {
    if (!Number.isSafeInteger(value) || value <= 0) {
      throw new RangeError(`${name} must be a positive integer`);
    }
  }
  for (const [name, value] of Object.entries({ scale, lacunarity })) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new RangeError(`${name} must be positive and finite`);
    }
  }
  if (!Number.isFinite(persistence) || persistence < 0 || persistence > 1) {
    throw new RangeError('persistence must be between 0 and 1');
  }
  if (!Number.isFinite(offsetX) || !Number.isFinite(offsetY)) {
    throw new RangeError('offsetX and offsetY must be finite');
  }

  const sample = createPerlin2D(seed);
  const layers = [];
  let frequency = 1;
  let amplitude = 1;
  for (let octave = 0; octave < octaves; octave++) {
    if (!Number.isFinite(frequency)) {
      throw new RangeError('octave frequency must be finite');
    }
    layers.push({ frequency, amplitude });
    frequency *= lacunarity;
    amplitude *= persistence;
  }

  const raw = new Float64Array(width * height);
  for (let y = 0; y < height; y++) {
    const sampleY = (y + offsetY) / scale;
    for (let x = 0; x < width; x++) {
      const sampleX = (x + offsetX) / scale;
      let elevation = 0;
      for (const layer of layers) {
        elevation += sample(sampleX * layer.frequency, sampleY * layer.frequency) * layer.amplitude;
      }
      raw[y * width + x] = elevation;
    }
  }
  return raw;
}

export function generateHeightmap(settings = {}) {
  const raw = generateRawHeightmap(settings);
  let min = Infinity;
  let max = -Infinity;
  for (const elevation of raw) {
    min = Math.min(min, elevation);
    max = Math.max(max, elevation);
  }

  const result = new Float32Array(raw.length);
  const range = max - min;
  if (range > 0) {
    for (let i = 0; i < raw.length; i++) {
      result[i] = (raw[i] - min) / range;
    }
  }
  return result;
}
