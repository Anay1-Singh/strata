import { validateSeed } from './noise/prng.js';
import { DEFAULT_SETTINGS, generateHeightmap } from './terrain/heightmap.js';

const canvas = document.querySelector('canvas');
const form = document.querySelector('form');
const seedInput = document.querySelector('#seed');
const message = document.querySelector('#message');
const context = canvas.getContext('2d');
const { width, height } = DEFAULT_SETTINGS;

canvas.width = width;
canvas.height = height;

function render(seedText) {
  const seed = seedText.trim() === '' ? NaN : Number(seedText);
  try {
    validateSeed(seed);
  } catch {
    message.textContent = 'Enter an integer from −2147483648 to 4294967295.';
    return false;
  }

  const elevations = generateHeightmap({ seed });
  const pixels = context.createImageData(width, height);
  for (let i = 0; i < elevations.length; i++) {
    const gray = Math.round(elevations[i] * 255);
    const channel = i * 4;
    pixels.data[channel] = gray;
    pixels.data[channel + 1] = gray;
    pixels.data[channel + 2] = gray;
    pixels.data[channel + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  canvas.setAttribute('aria-label', `Grayscale heightmap for seed ${seed}`);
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
