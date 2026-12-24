// A grind may end against a wall, but never inside one: whoever hops off there
// would be stuck in the reeds. For the parks, where kerbs run into rocks and reeds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from './helpers.js';

const END = 0.15; // touching is fine

['lake', 'depot', 'possum'].forEach((id) => test(`${id}: no rail runs into something taller`, () => {
  const world = build(id);
  const under = {};
  world.rails.forEach(({ a, dir, len, name }) => {
    for (let d = END; d <= len - END; d += 0.05) {
      const [x, y, z] = a.map((v, i) => v + dir[i] * d);
      world.sample(x, z, under);
      assert.ok(under.h < y + 0.35, `${name} at ${x.toFixed(1)}, ${z.toFixed(1)} is ${(under.h - y).toFixed(1)} m under`);
    }
  });
}));
