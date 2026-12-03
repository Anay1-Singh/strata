import { expect, test } from 'vitest';
import { normalizeFixedRange, octaveRange } from '../src/terrain/range.js';

test('the range is the sum of octave amplitudes', () => {
  expect(octaveRange(4, 0.5)).toBe(1.875);
  expect(octaveRange(4, 0)).toBe(1);
  expect(octaveRange(4, 1)).toBe(4);
});

test.each([
  [-2, 0],
  [2, 1],
  [0, 0.5],
  [-3, 0],
  [3, 1],
])('normalizes raw %s to %s against a fixed range of 2', (raw, expected) => {
  expect(normalizeFixedRange(raw, 2)).toBe(expected);
});

test.each([
  [NaN, 2],
  [0, Infinity],
  [0, 0],
  [0, -2],
])('rejects invalid raw value %s or range %s', (raw, range) => {
  expect(() => normalizeFixedRange(raw, range)).toThrow(RangeError);
});

test.each([
  [0, 0.5],
  [2.5, 0.5],
  [2, NaN],
  [2, 1.1],
])('rejects invalid octaves %s or persistence %s', (octaves, persistence) => {
  expect(() => octaveRange(octaves, persistence)).toThrow(RangeError);
});
