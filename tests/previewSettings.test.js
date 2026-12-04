import { URLSearchParams } from 'node:url';
import { expect, test } from 'vitest';
import {
  buildPreviewSettings, generatePreview, parsePreviewSettings, SLIDERS, writePreviewSettings,
} from '../src/previewSettings.js';
import { generateBiomeMap } from '../src/terrain/biomeMap.js';
import { BIOME, BIOME_THRESHOLDS } from '../src/terrain/biomes.js';
import { DEFAULT_SETTINGS, generateHeightmap } from '../src/terrain/heightmap.js';
import seed42 from './fixtures/seed42.json';
import seed42Biomes from './fixtures/seed42-biomes.json';

const defaults = parsePreviewSettings(new URLSearchParams()).values;

test('the empty URL uses the generator and calibrated defaults without notices', () => {
  const { values, notices } = parsePreviewSettings(new URLSearchParams());
  expect(values).toEqual({
    seed: DEFAULT_SETTINGS.seed,
    scale: DEFAULT_SETTINGS.scale,
    octaves: DEFAULT_SETTINGS.octaves,
    persistence: DEFAULT_SETTINGS.persistence,
    lacunarity: DEFAULT_SETTINGS.lacunarity,
    waterLevel: BIOME_THRESHOLDS.waterElevation,
    mountainLevel: BIOME_THRESHOLDS.mountainElevation,
  });
  expect(notices).toEqual([]);
});

test('default sliders match both seed-42 fixtures exactly', () => {
  const { elevations } = generatePreview(defaults);
  expect(Array.from(elevations.slice(0, 16))).toStrictEqual(seed42);
  expect(elevations).toStrictEqual(generateHeightmap());
  const { biomes } = generatePreview(defaults, { width: 32, height: 32 });
  expect(biomes).toStrictEqual(Uint8Array.from(seed42Biomes));
});

test('each build creates fresh objects without mutating inputs or shared defaults', () => {
  const values = Object.freeze({ ...defaults, scale: 71.5, waterLevel: 0.48 });
  const previousThresholds = { ...BIOME_THRESHOLDS };
  const previousSettings = { ...DEFAULT_SETTINGS };
  const first = buildPreviewSettings(values);
  const second = buildPreviewSettings(values);
  expect(first.settings).not.toBe(second.settings);
  expect(first.thresholds).not.toBe(second.thresholds);
  expect(first.settings.scale).toBe(71.5);
  expect(first.thresholds.waterElevation).toBe(0.48);
  expect(first.thresholds.coldTemperature).toBe(previousThresholds.coldTemperature);
  expect(first.thresholds.dryMoisture).toBe(previousThresholds.dryMoisture);
  expect(first.thresholds.forestMoisture).toBe(previousThresholds.forestMoisture);
  expect(BIOME_THRESHOLDS).toEqual(previousThresholds);
  expect(DEFAULT_SETTINGS).toEqual(previousSettings);
});

test('the beach cutoff stays above water at and above the calibrated beach cutoff', () => {
  const { beachElevation, waterElevation } = BIOME_THRESHOLDS;
  const original = buildPreviewSettings({ ...defaults, waterLevel: beachElevation - 0.001 });
  expect(original.thresholds.beachElevation).toBe(beachElevation);
  expect(original.beachNotice).toBe('');
  for (const waterLevel of [beachElevation, 0.46, 0.48]) {
    const { thresholds, beachNotice } = buildPreviewSettings({ ...defaults, waterLevel });
    expect(thresholds.beachElevation - waterLevel).toBeCloseTo(beachElevation - waterElevation, 12);
    expect(thresholds.beachElevation).toBeLessThan(SLIDERS.mountainLevel.min);
    expect(beachNotice).toMatch(/Beach cutoff raised/);
    const { biomes } = generatePreview({ ...defaults, waterLevel });
    expect(biomes.includes(BIOME.BEACH)).toBe(true);
  }
});

test('raising the mountain cutoff makes mountains rarer and preserves calibrated mountain and snow cells', () => {
  const calibrated = generatePreview(defaults).biomes;
  const counts = [SLIDERS.mountainLevel.min, 0.54, 0.56, SLIDERS.mountainLevel.max].map((mountainLevel) => {
    const values = { ...defaults, mountainLevel };
    const { thresholds } = buildPreviewSettings(values);
    expect(thresholds.mountainElevation).toBeLessThan(thresholds.snowElevation);
    const { biomes } = generatePreview(values);
    expect(calibrated.every((code, i) => {
      return (code !== BIOME.MOUNTAIN && code !== BIOME.SNOW) || biomes[i] === code;
    })).toBe(true);
    return countBiome(biomes, BIOME.MOUNTAIN);
  });
  expect(counts.every((count, i) => i === 0 || count <= counts[i - 1])).toBe(true);
  expect(counts.at(-1)).toBeLessThan(counts[0]);
});

test('URL values round-trip at full precision and omit unknown parameters', () => {
  const values = {
    seed: -666, scale: 67.25, octaves: 7, persistence: 0.6, lacunarity: 2.2,
    waterLevel: 0.46, mountainLevel: SLIDERS.mountainLevel.max,
  };
  const params = new URLSearchParams('ref=shared');
  writePreviewSettings(params, values);
  expect(params.has('ref')).toBe(false);
  expect(params.get('version')).toBe('1');
  expect(parsePreviewSettings(new URLSearchParams(params.toString()))).toEqual({ values, notices: [] });
});

test('finite URL values outside their ranges are clamped with a notice', () => {
  const params = new URLSearchParams('scale=4&octaves=20&persistence=3&lacunarity=1&waterLevel=.8&mountainLevel=.2');
  const { values, notices } = parsePreviewSettings(params);
  expect(values).toEqual({
    seed: 42, scale: 8, octaves: 8, persistence: 0.6, lacunarity: 1.5, waterLevel: 0.48, mountainLevel: 0.52,
  });
  expect(notices.filter((notice) => notice.includes('was clamped from'))).toHaveLength(6);
  expect(notices).toContain('Using defaults for missing URL settings: Seed.');
});

test('invalid URL values and fractional octaves fall back visibly, even outside the range', () => {
  const params = new URLSearchParams('seed=4294967296&scale=&octaves=9.5&persistence=NaN&lacunarity=Infinity&waterLevel=text&mountainLevel=0x10');
  const { values, notices } = parsePreviewSettings(params);
  expect(values).toEqual(defaults);
  expect(notices).toHaveLength(7);
  expect(notices.every((notice) => notice.includes('Using default'))).toBe(true);
  expect(notices).toContain('Octaves from URL must be a finite integer. Using default 4.');
});

function countBiome(biomes, target) {
  let count = 0;
  for (const code of biomes) {
    if (code === target) count++;
  }
  return count;
}

test.each([42, -666, 9573283])('water share is non-decreasing from .20 to .48 in .02 steps for seed %s', (seed) => {
  let previousShare = 0;
  for (let level = 20; level <= 48; level += 2) {
    const waterLevel = level / 100;
    const { biomes, beachNotice } = generatePreview({ ...defaults, seed, waterLevel });
    expect(biomes).toHaveLength(128 * 128);
    const waterShare = countBiome(biomes, BIOME.WATER) / biomes.length;
    expect(waterShare).toBeGreaterThanOrEqual(previousShare);
    previousShare = waterShare;
    if (waterLevel >= 0.46) {
      expect(beachNotice).toMatch(/Beach cutoff raised/);
      expect(countBiome(biomes, BIOME.BEACH)).toBeGreaterThan(0);
    }
  }
});

test('settings changes regenerate both maps from scratch and threshold-only changes leave elevations identical', () => {
  const first = generatePreview(defaults);
  const wet = generatePreview({ ...defaults, waterLevel: 0.48 });
  expect(wet.elevations).not.toBe(first.elevations);
  expect(wet.elevations).toStrictEqual(first.elevations);
  expect(wet.biomes).not.toEqual(first.biomes);

  const finalValues = { ...defaults, seed: 9573283, scale: 81, octaves: 3, persistence: 0.6, lacunarity: 1.8 };
  const finalMap = generatePreview(finalValues);
  const { settings, thresholds } = buildPreviewSettings(finalValues);
  expect(finalMap.elevations).not.toEqual(wet.elevations);
  expect(finalMap.biomes).not.toEqual(wet.biomes);
  expect(finalMap.elevations).toStrictEqual(generateHeightmap(settings));
  expect(finalMap.biomes).toStrictEqual(generateBiomeMap(settings, thresholds).biomes);
  expect(generatePreview(defaults)).toStrictEqual(first);
});
