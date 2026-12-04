import { validateSeed } from './noise/prng.js';
import { generateBiomeMap } from './terrain/biomeMap.js';
import { BIOME_THRESHOLDS } from './terrain/biomes.js';
import { DEFAULT_SETTINGS, generateHeightmap } from './terrain/heightmap.js';

export const SLIDERS = {
  scale: { label: 'Scale', min: 8, max: 128, defaultValue: DEFAULT_SETTINGS.scale },
  octaves: { label: 'Octaves', min: 1, max: 8, defaultValue: DEFAULT_SETTINGS.octaves, integer: true },
  persistence: { label: 'Persistence', min: 0.1, max: 0.6, defaultValue: DEFAULT_SETTINGS.persistence },
  lacunarity: { label: 'Lacunarity', min: 1.5, max: 3, defaultValue: DEFAULT_SETTINGS.lacunarity },
  waterLevel: { label: 'Water level', min: 0.20, max: 0.48, defaultValue: BIOME_THRESHOLDS.waterElevation },
  mountainLevel: {
    label: 'Mountain level',
    min: 0.52,
    max: BIOME_THRESHOLDS.mountainElevation,
    defaultValue: BIOME_THRESHOLDS.mountainElevation,
  },
};

const VERSION = 1;
const SETTING_KEYS = ['seed', ...Object.keys(SLIDERS)];
const DOCUMENT_KEYS = new Set(['version', ...SETTING_KEYS]);

function parseNumber(text) {
  const number = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
  return number.test(text.trim()) ? Number(text) : NaN;
}

export function parseSeed(text) {
  const seed = parseNumber(text);
  validateSeed(seed);
  return seed;
}

function defaultValues() {
  return {
    seed: DEFAULT_SETTINGS.seed,
    ...Object.fromEntries(Object.entries(SLIDERS).map(([key, { defaultValue }]) => [key, defaultValue])),
  };
}

function unknownFieldNotices(keys, source) {
  const unknown = [...new Set(keys)].filter((key) => !DOCUMENT_KEYS.has(key));
  return unknown.length ? [`Ignored unknown ${source} fields ${unknown.map((key) => JSON.stringify(key)).join(', ')}.`] : [];
}

function sliderValue(number, { label, min, max, integer }, source, notices) {
  if (!Number.isFinite(number) || (integer && !Number.isInteger(number))) {
    const reason = integer ? 'a finite integer' : 'a finite number';
    throw new TypeError(`${label} from ${source} must be ${reason}.`);
  }
  const value = Math.min(max, Math.max(min, number));
  if (value !== number) {
    notices.push(`${label} from ${source} was clamped from ${number} to ${value}.`);
  }
  return value;
}

export function parsePreviewSettings(params) {
  const values = defaultValues();
  const notices = unknownFieldNotices(params.keys(), 'URL');
  if (params.has('version') && parseNumber(params.get('version')) !== VERSION) {
    notices.push(`Unsupported URL settings version ${JSON.stringify(params.get('version'))}. Using default settings.`);
    return { values, notices };
  }

  if (params.has('seed')) {
    try {
      values.seed = parseSeed(params.get('seed'));
    } catch {
      notices.push(`Seed from URL is invalid. Using default ${values.seed}.`);
    }
  }

  for (const [key, spec] of Object.entries(SLIDERS)) {
    if (!params.has(key)) continue;
    try {
      values[key] = sliderValue(parseNumber(params.get(key)), spec, 'URL', notices);
    } catch (error) {
      notices.push(`${error.message} Using default ${spec.defaultValue}.`);
    }
  }
  if ([...DOCUMENT_KEYS].some((key) => params.has(key))) {
    const missing = SETTING_KEYS.filter((key) => !params.has(key));
    if (missing.length) {
      notices.push(`Using defaults for missing URL settings: ${missing.map((key) => SLIDERS[key]?.label ?? 'Seed').join(', ')}.`);
    }
  }
  return { values, notices };
}

export function writePreviewSettings(params, values) {
  for (const key of [...params.keys()]) {
    if (!DOCUMENT_KEYS.has(key)) params.delete(key);
  }
  params.set('version', String(VERSION));
  for (const key of SETTING_KEYS) {
    params.set(key, String(values[key]));
  }
}

export function formatSettingsFile(values) {
  const fields = Object.fromEntries(SETTING_KEYS.map((key) => [key, values[key]]));
  return JSON.stringify({ version: VERSION, ...fields }, null, 2) + '\n';
}

export function parseSettingsFile(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new TypeError('The settings file does not contain valid JSON.');
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new TypeError('The settings file must contain a JSON object.');
  }
  const errors = [];
  const unknown = unknownFieldNotices(Object.keys(data), 'settings file');
  if (!Object.hasOwn(data, 'version')) errors.push('Missing settings file version.');
  else if (data.version !== VERSION) errors.push('Unsupported settings file version. Expected numeric version 1.');
  const missing = SETTING_KEYS.filter((key) => !Object.hasOwn(data, key));
  if (missing.length) errors.push(`Missing settings file fields: ${missing.join(', ')}.`);
  if (Object.hasOwn(data, 'seed')) {
    try {
      validateSeed(data.seed);
    } catch {
      errors.push('Seed in settings file must be a 32-bit integer.');
    }
  }

  const values = { seed: data.seed };
  const notices = [];
  for (const [key, spec] of Object.entries(SLIDERS)) {
    if (!Object.hasOwn(data, key)) continue;
    try {
      values[key] = sliderValue(data[key], spec, 'settings file', notices);
    } catch (error) {
      errors.push(error.message);
    }
  }
  if (errors.length) throw new TypeError([...errors, ...unknown].join(' '));
  return { values, notices: [...unknown, ...notices] };
}

export function buildPreviewSettings(values) {
  const { seed, scale, octaves, persistence, lacunarity, waterLevel, mountainLevel } = values;
  const settings = { seed, scale, octaves, persistence, lacunarity };
  const thresholds = {
    ...BIOME_THRESHOLDS,
    waterElevation: waterLevel,
    mountainElevation: mountainLevel,
  };
  let beachNotice = '';
  if (waterLevel >= thresholds.beachElevation) {
    const width = BIOME_THRESHOLDS.beachElevation - BIOME_THRESHOLDS.waterElevation;
    thresholds.beachElevation = waterLevel + width;
    beachNotice = `Beach cutoff raised to ${thresholds.beachElevation.toFixed(5)} to keep the beach above water.`;
  }
  return { settings, thresholds, beachNotice };
}

export function generatePreview(values, size = {}) {
  const { settings, thresholds, beachNotice } = buildPreviewSettings(values);
  const dimensionsAndSettings = { ...size, ...settings };
  return {
    elevations: generateHeightmap(dimensionsAndSettings),
    biomes: generateBiomeMap(dimensionsAndSettings, thresholds).biomes,
    beachNotice,
  };
}
