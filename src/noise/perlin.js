import { createPrng } from './prng.js';

const DIAGONAL = Math.SQRT1_2;
const GRADIENTS = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [DIAGONAL, DIAGONAL], [-DIAGONAL, DIAGONAL],
  [DIAGONAL, -DIAGONAL], [-DIAGONAL, -DIAGONAL],
];

function fade(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function dot(hash, x, y) {
  const [gradientX, gradientY] = GRADIENTS[hash & 7];
  return gradientX * x + gradientY * y;
}

export function createPerlin2D(seed) {
  const random = createPrng(seed);
  const permutation = new Uint8Array(512);
  for (let i = 0; i < 256; i++) {
    permutation[i] = i;
  }
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const value = permutation[i];
    permutation[i] = permutation[j];
    permutation[j] = value;
  }
  permutation.copyWithin(256, 0, 256);

  return function sample(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new RangeError('noise coordinates must be finite');
    }
    const floorX = Math.floor(x);
    const floorY = Math.floor(y);
    const cellX = floorX & 255;
    const cellY = floorY & 255;
    const dx = x - floorX;
    const dy = y - floorY;
    const u = fade(dx);
    const v = fade(dy);

    const left = permutation[cellX] + cellY;
    const right = permutation[cellX + 1] + cellY;
    const top = lerp(dot(permutation[left], dx, dy), dot(permutation[right], dx - 1, dy), u);
    const bottom = lerp(
      dot(permutation[left + 1], dx, dy - 1),
      dot(permutation[right + 1], dx - 1, dy - 1),
      u,
    );
    return lerp(top, bottom, v);
  };
}

export function perlin2D(x, y, seed) {
  return createPerlin2D(seed)(x, y);
}
