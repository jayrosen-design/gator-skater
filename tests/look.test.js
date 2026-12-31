// The parts of the picture that are plain arithmetic: noise, the mirror, and what
// flies through the air.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Effects } from '../js/effects.js';
import { Mirror } from '../js/mirror.js';
import { carve } from '../js/relief.js';
import { noiseField } from '../js/textures.js';
import { PerspectiveCamera, Vector3 } from '../vendor/three.module.min.js';

test('noise repeats without a seam and is spread as every threshold expects', () => {
  const size = 128;
  [[3, 5, 733], [9, 5, 611], [32, 2, 877]].forEach(([cells, octaves, seed]) => {
    const n = noiseField(size, cells, octaves, seed);
    const mean = n.reduce((a, b) => a + b, 0) / n.length;
    const spread = Math.sqrt(n.reduce((a, b) => a + (b - mean) ** 2, 0) / n.length);
    assert.ok(Math.abs(mean - 0.5) < 0.03, `mean ${mean}`);
    assert.ok(spread > 0.1 && spread < 0.19, `spread ${spread}`);
    // Across the edge it changes no faster than anywhere else.
    const step = (x0, x1) => {
      let sum = 0;
      for (let y = 0; y < size; y += 1) sum += Math.abs(n[y * size + x0] - n[y * size + x1]);
      return sum;
    };
    let most = 0;
    for (let x = 1; x < size; x += 1) most = Math.max(most, step(x - 1, x));
    assert.ok(step(size - 1, 0) <= most * 1.05, 'a seam');
  });
});

test('the relief leans no way in particular and has all four layers', () => {
  const { data } = carve(128).image;
  [0, 1, 2, 3].forEach((k) => {
    let [sum, low, high] = [0, 255, 0];
    for (let i = k; i < data.length; i += 4) {
      sum += data[i];
      low = Math.min(low, data[i]);
      high = Math.max(high, data[i]);
    }
    assert.ok(high - low > 90, `layer ${k} is flat`);
    if (k < 2) assert.ok(Math.abs(sum / (data.length / 4) - 128) < 3, `layer ${k} leans`);
  });
});

test('the mirror sees each thing where its reflection is, and nothing under the water', () => {
  const eye = new PerspectiveCamera(62, 16 / 9, 0.1, 700);
  [[0, [3, 2.4, -5], [1, 0.4, 6]], [-0.32, [-20, 1.1, 8], [4, 1.5, 0]], [1.2, [5, 9, 5], [0, 1.2, 0]]].forEach(([y, from, to]) => {
    eye.position.set(...from);
    eye.lookAt(...to);
    eye.updateMatrixWorld();
    const mirror = new Mirror([y]);
    const below = mirror.below(eye);
    [[0, 1, 0], [2, 3, -1.5], [-1, 0.2, 2]].forEach(([dx, up, dz]) => {
      const thing = new Vector3(to[0] + dx, y + up, to[2] + dz);
      const image = new Vector3(thing.x, 2 * y - thing.y, thing.z).project(eye);
      const seen = thing.clone().project(below);
      assert.ok(Math.abs(seen.x + image.x) < 1e-4 && Math.abs(seen.y - image.y) < 1e-4, 'in the wrong place');
      assert.ok(seen.z > -1 && seen.z < 1, 'cut off');
      assert.ok(thing.setY(y - 0.3).project(below).z < -1, 'seen under water');
    });
    mirror.dispose();
  });
});

test('paper lands and lies flat, sparks bounce, and everything is gone in the end', () => {
  const fx = new Effects();
  const at = { x: 0, y: 1, z: 0 };
  fx.emit(20, at, {
    kind: 'paper', color: [1, 1, 1], spread: 4, up: 3, size: 0.1, life: 3, gravity: 6,
  });
  fx.emit(20, at, {
    kind: 'spark', color: [1, 1, 1], spread: 2, up: 2, size: 0.02, life: 3, gravity: 10,
  });
  let bounced = 0;
  for (let i = 0; i < 100; i += 1) {
    const before = fx.going[20 * 3 + 1];
    fx.update(1 / 60);
    if (before < -0.5 && fx.going[20 * 3 + 1] > 0) bounced += 1;
    for (let k = 0; k < 40; k += 1) assert.ok(fx.at[k * 3 + 1] > 0.99, 'through the ground');
  }
  assert.ok(bounced > 0, 'no spark bounced');
  for (let k = 0; k < 20; k += 1) assert.ok(Math.abs(Math.sin(fx.form[k * 4 + 3])) < 0.05, 'still on edge');
  for (let i = 0; i < 200; i += 1) fx.update(1 / 60);
  assert.equal(fx.points.visible, false);
});
