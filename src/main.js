import { validateSeed } from './noise/prng.js';
import { BIOME_COLORS } from './render/colors.js';
import { generateBiomeMap } from './terrain/biomeMap.js';
import { DEFAULT_SETTINGS, generateHeightmap } from './terrain/heightmap.js';

const heightCanvas = document.querySelector('#heightmap');
const biomeCanvas = document.querySelector('#biome-map');
const form = document.querySelector('form');
const seedInput = document.querySelector('#seed');
const message = document.querySelector('#message');
const { width, height } = DEFAULT_SETTINGS;

function draw(canvas, values, colorAt) {
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const pixels = context.createImageData(width, height);
  for (let i = 0; i < values.length; i++) {
    const [red, green, blue] = colorAt(values[i]);
    const channel = i * 4;
    pixels.data[channel] = red;
    pixels.data[channel + 1] = green;
    pixels.data[channel + 2] = blue;
    pixels.data[channel + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
}

function render(seedText) {
  const seed = seedText.trim() === '' ? NaN : Number(seedText);
  try {
    validateSeed(seed);
  } catch {
    message.textContent = 'Enter an integer from −2147483648 to 4294967295.';
    return false;
  }

  const elevations = generateHeightmap({ seed });
  const { biomes } = generateBiomeMap({ seed });
  draw(heightCanvas, elevations, (value) => {
    const gray = Math.round(value * 255);
    return [gray, gray, gray];
  });
  draw(biomeCanvas, biomes, (code) => BIOME_COLORS[code]);
  heightCanvas.setAttribute('aria-label', `Grayscale heightmap for seed ${seed}`);
  biomeCanvas.setAttribute('aria-label', `Color biome map for seed ${seed}`);
  message.textContent = '';
  return true;
}

const url = new URL(window.location.href);
seedInput.value = url.searchParams.get('seed') ?? String(DEFAULT_SETTINGS.seed);
render(seedInput.value);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (render(seedInput.value)) {
    url.searchParams.set('seed', seedInput.value.trim());
    window.history.replaceState(null, '', url);
  }
});
