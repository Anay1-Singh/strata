import { URLSearchParams } from 'node:url';
import { expect, test } from 'vitest';
import {
  formatSettingsFile, generatePreview, parsePreviewSettings, parseSettingsFile, writePreviewSettings,
} from '../src/previewSettings.js';

const defaults = parsePreviewSettings(new URLSearchParams()).values;
const document = JSON.parse(formatSettingsFile(defaults));

test.each([42, -666, 9573283])('settings file round-trips both grids cell for cell for seed %s', (seed) => {
  const values = seed === 42 ? defaults : {
    seed, scale: 77.25, octaves: 6, persistence: 0.6, lacunarity: 2.52, waterLevel: 0.48, mountainLevel: 0.54,
  };
  const restored = parseSettingsFile(formatSettingsFile(values));
  expect(restored).toStrictEqual({ values, notices: [] });
  expect(generatePreview(restored.values)).toStrictEqual(generatePreview(values));

  const params = new URLSearchParams();
  writePreviewSettings(params, restored.values);
  const urlRestored = parsePreviewSettings(new URLSearchParams(params.toString()));
  expect(urlRestored).toStrictEqual(restored);
  expect(generatePreview(urlRestored.values)).toStrictEqual(generatePreview(values));
});

test('new settings files store numeric version 1 and only named settings', () => {
  expect(JSON.parse(formatSettingsFile({ ...defaults, extra: true })))
    .toEqual({ version: 1, ...defaults });
});

test('an unversioned partial URL uses defaults and reports missing and unknown fields', () => {
  const { values, notices } = parsePreviewSettings(new URLSearchParams('seed=-666&persistence=0.8&extra=3'));
  expect(values).toEqual({ ...defaults, seed: -666, persistence: 0.6 });
  expect(notices).toEqual([
    'Ignored unknown URL fields "extra".',
    'Persistence from URL was clamped from 0.8 to 0.6.',
    'Using defaults for missing URL settings: Scale, Octaves, Lacunarity, Water level, Mountain level.',
  ]);
});

test.each(['2', 'foo', ''])('an unsupported URL version %j applies defaults and reports the rejection', (version) => {
  const { values, notices } = parsePreviewSettings(new URLSearchParams({ version, seed: '-666', scale: '80' }));
  expect(values).toStrictEqual(defaults);
  expect(notices[0]).toMatch(/Unsupported URL settings version.+Using default settings/);
});

test('settings files clamp finite slider bounds and report unknown fields', () => {
  const { values, notices } = parseSettingsFile(JSON.stringify({
    ...document, scale: 3, octaves: 20, persistence: 0.8, lacunarity: 5, waterLevel: 0.6, mountainLevel: 0.3, note: 1,
  }));
  expect(values).toEqual({
    seed: 42, scale: 8, octaves: 8, persistence: 0.6, lacunarity: 3, waterLevel: 0.48, mountainLevel: 0.52,
  });
  expect(notices).toHaveLength(7);
  expect(notices).toContain('Persistence from settings file was clamped from 0.8 to 0.6.');
  expect(notices).toContain('Ignored unknown settings file fields "note".');
});

test.each([
  ['{', /valid JSON/],
  ['[]', /JSON object/],
  ['{}', /Missing settings file version/],
  [JSON.stringify({ version: 1, seed: 42 }), /Missing settings file fields/],
  [JSON.stringify({ ...document, version: 2 }), /Unsupported settings file version/],
  [JSON.stringify({ ...document, version: '1' }), /Unsupported settings file version/],
  [JSON.stringify({ ...document, scale: '60' }), /Scale.*finite number/],
  [JSON.stringify({ ...document, seed: 4294967296 }), /Seed.*32-bit integer/],
  [JSON.stringify({ ...document, seed: '42' }), /Seed.*32-bit integer/],
  [JSON.stringify({ ...document, octaves: 10.5 }), /Octaves.*finite integer/],
])('rejects malformed or invalid settings file %s', (file, message) => {
  expect(() => parseSettingsFile(file)).toThrow(message);
});

test('a rejected file reports missing and wrong-type fields together with unknown fields', () => {
  const { scale, ...withoutScale } = document;
  expect(scale).toBe(48);
  const file = JSON.stringify({ ...withoutScale, persistence: '0.6', extra: true });
  expect(() => parseSettingsFile(file)).toThrow(
    'Missing settings file fields: scale. Persistence from settings file must be a finite number. Ignored unknown settings file fields "extra".',
  );
});
