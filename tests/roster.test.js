import test from 'node:test';
import assert from 'node:assert/strict';
import { build, play, spawn } from './helpers.js';
import {
  NAME_LENGTH, SLOTS, STOCK, recipe, surprise,
} from '../js/parts.js';
import {
  PLAIN, ROSTER, STATS, rider,
} from '../js/roster.js';

test('everybody on the roster is somebody else, and an unknown name gets the gator', () => {
  assert.equal(new Set(ROSTER.map((r) => r.id)).size, ROSTER.length);
  assert.equal(rider('nobody').id, 'gator');
  assert.deepEqual(rider('gator').ride, PLAIN);
});

test('nobody handles so differently that a level breaks', () => {
  ROSTER.forEach(({ name, ride }) => STATS.forEach((k) => {
    assert.ok(ride[k] >= 0.8 && ride[k] <= 1.4, `${name}: ${k} is ${ride[k]}`);
  }));
});

test('handling reaches the physics', () => {
  const campus = build('campus');
  const top = (ride) => {
    const sk = spawn(campus, -49, 0, -38, Math.PI / 2);
    sk.ride = { ...PLAIN, ...ride };
    let high = 0;
    play(sk, 3, (s, t) => {
      high = Math.max(high, s.pos.y);
      return { jump: t > 1 && t < 1.5 };
    });
    return high;
  };
  assert.ok(top({ pop: 1.1 }) > top({}) + 0.1);
});

test('a saved gator is always whole, whatever was in the save', () => {
  assert.deepEqual(recipe(null), STOCK);
  assert.deepEqual(recipe({ head: 'no such head', name: '' }), STOCK);
  assert.equal(recipe({ name: '<b>Sir Chompsalot the Third</b>' }).name.length, NAME_LENGTH);
  SLOTS.forEach(({ id, options }) => options.forEach((o) => assert.equal(recipe({ [id]: o.id })[id], o.id)));
});

test('a surprise keeps the name and only uses parts from the bin', () => {
  const it = surprise({ ...STOCK, name: 'Bitey' });
  assert.deepEqual(recipe(it), it);
  assert.equal(it.name, 'Bitey');
});
