import assert from 'node:assert/strict';
import test from 'node:test';
import { thumb } from '../js/input.js';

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
