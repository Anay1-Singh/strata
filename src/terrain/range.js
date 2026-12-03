// Each octave contributes at most its amplitude to the magnitude of the sum.
export function octaveRange(octaves, persistence) {
  if (!Number.isSafeInteger(octaves) || octaves <= 0) {
    throw new RangeError('octaves must be a positive integer');
  }
  if (!Number.isFinite(persistence) || persistence < 0 || persistence > 1) {
    throw new RangeError('persistence must be between 0 and 1');
  }
  if (persistence === 1) {
    return octaves;
  }

  let range = 0;
  let amplitude = 1;
  for (let octave = 0; octave < octaves && range + amplitude > range; octave++) {
    range += amplitude;
    amplitude *= persistence;
  }
  return range;
}

// Normalize against the theoretical bounds and saturate any overshoot.
export function normalizeFixedRange(raw, range) {
  if (!Number.isFinite(raw) || !Number.isFinite(range) || range <= 0) {
    throw new RangeError('raw value and positive range must be finite');
  }
  const span = 2 * range;
  const value = Number.isFinite(span) ? (raw + range) / span : (raw / range + 1) / 2;
  return Math.max(0, Math.min(1, value));
}
