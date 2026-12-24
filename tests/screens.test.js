import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { HANDLING, NAMES } from '../js/front.js';
import { Gator } from '../js/gator.js';
import {
  SLOTS, STOCK, lookOf, recipe,
} from '../js/parts.js';
import { ROSTER, STATS } from '../js/roster.js';
import { Skater } from '../js/skater.js';
import { ACTS, CLOSE, STICKS } from '../js/studio.js';
import { World } from '../js/world.js';
import { play } from './helpers.js';

test('nobody falls over showing off on the skater pages', () => {
  const flat = new World('flat', {
    x0: -1e5, z0: -1e5, x1: 1e5, z1: 1e5,
  });
  ROSTER.forEach(({ id, ride }) => ACTS.forEach((act, i) => STICKS.forEach((stick) => {
    const sk = new Skater(flat);
    sk.ride = ride;
    sk.spawn(0, 0, 0, 0);
    let top = 0;
    const log = play(sk, 3, (_, t) => {
      top = Math.max(top, sk.pos.y);
      return act(t, stick) || { y: -1 };
    });
    const what = `${id}, act ${i}, stick ${stick}`;
    assert.ok(!log.some((e) => e.type === 'bail'), `${what}: fell`);
    assert.equal(sk.mode, 'ground', what);
    assert.ok(i === 2 || top > 0.5, `${what}: never left the floor`);
  })));
});

test('every close-up is of a part there is, on a joint there is', () => {
  const gator = new Gator(null, { ...lookOf(STOCK), lite: 0.4 });
  Object.entries(CLOSE).forEach(([part, { bone }]) => {
    assert.ok(part === 'name' || SLOTS.some((s) => s.id === part), `no slot called ${part}`);
    assert.ok(gator[bone] && gator[bone].isObject3D, `${part}: no joint called ${bone}`);
  });
});

test('the names on offer all fit under a board', () => {
  NAMES.forEach((name) => assert.equal(recipe({ name }).name, name));
});

test('everybody has a portrait, and every bar a label', () => {
  ROSTER.forEach(({ id }) => assert.ok(existsSync(new URL(`../img/skater-${id}.webp`, import.meta.url)), id));
  assert.deepEqual(Object.keys(HANDLING), STATS);
});
