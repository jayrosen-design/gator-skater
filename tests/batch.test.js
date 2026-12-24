import test from 'node:test';
import assert from 'node:assert/strict';
import { Batch } from '../js/batch.js';

// How many flat faces look away from the middle of the shape.
const outward = ({ position, normal }, mid) => {
  let out = 0;
  for (let f = 0; f < normal.length; f += 12) {
    const away = [0, 1, 2].map((i) => (position[f + i] + position[f + 6 + i]) / 2 - mid[i]);
    if (away.reduce((sum, v, i) => sum + v * normal[f + i], 0) > 0) out += 1;
  }
  return out;
};

test('a bar shows its outside, whichever way it runs', () => {
  [[[0, 0, 0], [0, 0, 4]], [[0, 0, 0], [4, 1, 0]], [[0, 0, 0], [0, 3, 0]], [[1, 2, 3], [-3, 0, -2]]].forEach(([a, b]) => {
    const batch = new Batch();
    batch.bar(a, b, 0.4, 0.2);
    assert.equal(outward(batch, a.map((v, i) => (v + b[i]) / 2)), 6, `${a} to ${b}`);
  });
});

test('a box shows its outside', () => {
  const batch = new Batch();
  batch.box(-1, 0, -2, 1, 3, 2, 1, { bottom: true });
  assert.equal(outward(batch, [0, 1.5, 0]), 6);
});
