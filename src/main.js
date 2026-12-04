import {
  formatSettingsFile, generatePreview, parsePreviewSettings, parseSeed, parseSettingsFile,
  SLIDERS, writePreviewSettings,
} from './previewSettings.js';
import { createExportImage, previewPixels } from './render/previewImage.js';
import { createTerrainView } from './render/terrainView.js';
import { DEFAULT_SETTINGS } from './terrain/heightmap.js';

const heightCanvas = document.querySelector('#heightmap');
const biomeCanvas = document.querySelector('#biome-map');
const form = document.querySelector('form');
const seedInput = document.querySelector('#seed');
const message = document.querySelector('#message');
const beachMessage = document.querySelector('#beach-message');
const urlNotices = document.querySelector('#url-notices');
const fileInput = document.querySelector('#import-settings');
const fileNotices = document.querySelector('#file-notices');
const exportLayer = document.querySelector('#export-map');
const exportSize = document.querySelector('#export-size');
const exportNotice = document.querySelector('#export-notice');
const terrainView = createTerrainView({
  canvas: document.querySelector('#terrain-3d'),
  resetButton: document.querySelector('#reset-camera'),
  status: document.querySelector('#terrain-status'),
});
const { width, height } = DEFAULT_SETTINGS;
const url = new URL(window.location.href);
const { values: initial, notices } = parsePreviewSettings(url.searchParams);
let activeSeed = initial.seed;
let pendingFrame = null;
let importRequest = 0;

seedInput.value = String(activeSeed);
urlNotices.textContent = notices.join(' ');

const sliders = Object.entries(SLIDERS).map(([key, { min, max, defaultValue, integer }]) => {
  const input = document.querySelector(`#${key}`);
  const readout = document.querySelector(`#${key}-value`);
  input.min = String(min);
  input.max = String(max);
  input.step = integer ? '1' : 'any';
  // The native thumb can round decimals that the generator and URL can preserve.
  const anchors = new Map();
  for (const exact of [min, max, defaultValue]) {
    input.value = String(exact);
    anchors.set(input.value, exact);
  }

  const slider = {
    key,
    value: initial[key],
    setValue(value) {
      slider.value = value;
      input.value = String(value);
      updateReadout();
    },
  };
  function updateReadout() {
    readout.value = String(slider.value);
    input.setAttribute('aria-valuetext', readout.value);
  }
  slider.setValue(initial[key]);
  input.addEventListener('input', () => {
    slider.value = anchors.get(input.value) ?? input.valueAsNumber;
    updateReadout();
    scheduleRender();
  });
  return slider;
});

function draw(canvas, data, imageWidth, imageHeight) {
  canvas.width = imageWidth;
  canvas.height = imageHeight;
  const context = canvas.getContext('2d');
  const pixels = context.createImageData(imageWidth, imageHeight);
  pixels.data.set(data);
  context.putImageData(pixels, 0, 0);
}

function currentValues() {
  const values = { seed: activeSeed };
  for (const { key, value } of sliders) {
    values[key] = value;
  }
  return values;
}

function render(values = currentValues(), preview = generatePreview(values)) {
  const biomePixels = previewPixels(preview, 'biomes');
  draw(heightCanvas, previewPixels(preview, 'elevation'), width, height);
  draw(biomeCanvas, biomePixels, width, height);
  terrainView?.setTerrain(preview, width, height, biomePixels);
  heightCanvas.setAttribute('aria-label', `Grayscale heightmap for seed ${values.seed}`);
  biomeCanvas.setAttribute('aria-label', `Color biome map for seed ${values.seed}`);
  beachMessage.textContent = preview.beachNotice;
  writePreviewSettings(url.searchParams, values);
  window.history.replaceState(null, '', url);
}

function scheduleRender() {
  if (pendingFrame !== null) return;
  pendingFrame = window.requestAnimationFrame(() => {
    pendingFrame = null;
    render();
  });
}

render();

window.addEventListener('pagehide', (event) => {
  if (!event.persisted) terrainView?.dispose();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  try {
    activeSeed = parseSeed(seedInput.value);
  } catch {
    message.textContent = 'Enter an integer from −2147483648 to 4294967295.';
    return;
  }
  seedInput.value = String(activeSeed);
  message.textContent = '';
  scheduleRender();
});

function download(blob, name) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

document.querySelector('#save-settings').addEventListener('click', () => {
  const values = currentValues();
  const file = new window.Blob([formatSettingsFile(values)], { type: 'application/json' });
  download(file, `strata-${values.seed}-settings.json`);
});

fileInput.addEventListener('change', async () => {
  const file = fileInput.files[0];
  if (!file) return;
  fileInput.value = '';
  const request = ++importRequest;
  let candidate;
  let preview;
  try {
    const content = await file.text();
    if (request !== importRequest) return;
    candidate = parseSettingsFile(content);
    preview = generatePreview(candidate.values);
  } catch (error) {
    if (request === importRequest) fileNotices.textContent = `Import rejected. ${error.message}`;
    return;
  }

  if (pendingFrame !== null) {
    window.cancelAnimationFrame(pendingFrame);
    pendingFrame = null;
  }
  activeSeed = candidate.values.seed;
  seedInput.value = String(activeSeed);
  for (const slider of sliders) {
    slider.setValue(candidate.values[slider.key]);
  }
  message.textContent = '';
  urlNotices.textContent = '';
  render(candidate.values, preview);
  fileNotices.textContent = ['Settings imported.', ...candidate.notices].join(' ');
});

document.querySelector('#export-png').addEventListener('click', () => {
  const values = currentValues();
  const layer = exportLayer.value;
  const image = createExportImage(values, layer, Number(exportSize.value));
  const canvas = document.createElement('canvas');
  draw(canvas, image.data, image.width, image.height);
  exportNotice.textContent = '';
  canvas.toBlob((blob) => {
    if (!blob) {
      exportNotice.textContent = 'PNG could not be created.';
      return;
    }
    download(blob, `strata-${values.seed}-${layer}-${image.width}.png`);
  }, 'image/png');
});
