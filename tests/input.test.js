import assert from 'node:assert/strict';
import test from 'node:test';
import { thumb, tilt } from '../js/input.js';

test('a thumb steers in full whether or not it also drifts up', () => {
  assert.equal(thumb(38, 0).x, 1);
  assert.equal(thumb(38, -38).x, 1);
  assert.equal(thumb(-60, 20).x, -1);
});

test('the first few pixels do little, with no jump', () => {
  assert.equal(thumb(3, 0).x, 0);
  assert.ok(thumb(6, 0).x > 0 && thumb(6, 0).x < 0.05);
  assert.ok(thumb(20, 0).x < 0.5);
});

test('a turning thumb does not brake by accident', () => {
  assert.ok(Math.abs(thumb(0, 24).y) > 0.5, 'straight back brakes');
  assert.equal(thumb(38, 28).y, 0, 'sagging in a turn does not');
  assert.ok(thumb(38, 40).y < -0.9, 'pulling back in a turn slides');
});

test('a controller stick is gentle in the middle, full at a worn rim, and steady when pushed straight up', () => {
  assert.equal(Math.abs(tilt(0.12, 0.1).x), 0, 'drift');
  assert.ok(tilt(0.25, 0).x > 0.02 && tilt(0.25, 0).x < 0.1);
  assert.equal(tilt(0.92, 0).x, 1);
  const off = (10 * Math.PI) / 180;
  assert.ok(tilt(Math.sin(off), -Math.cos(off)).x < 0.03 && tilt(Math.sin(off), -Math.cos(off)).y > 0.95);
  // No step anywhere on the way out.
  for (let x = 0; x < 1; x += 0.01) assert.ok(tilt(x + 0.01, 0).x - tilt(x, 0).x < 0.025, `at ${x}`);
});
