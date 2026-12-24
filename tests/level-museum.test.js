import test from 'node:test';
import assert from 'node:assert/strict';

import { Skater } from '../js/skater.js';
import { build, play, rng } from './helpers.js';
import levelSuite from './level-suite.js';

levelSuite('museum');

test('museum: whoever never jumps never gets wet, however hard they steer for the pool', () => {
  const world = build('museum');
  const random = rng(8);
  let wet = 0;
  let bumped = 0;
  for (let i = 0; i < 240; i += 1) {
    // From open floor to the west, north or east of it.
    const a = Math.PI + (random() - 0.5) * 3.4;
    const [x, z] = [Math.sin(a) * (5 + random() * 5), 25.9 + Math.cos(a) * (5 + random() * 3)];
    const sk = new Skater(world, rng(i));
    sk.spawn(x, world.sample(x, z, {}).h, z, Math.atan2(-x, 25.9 - z));
    sk.speed = 4 + random() * 9;
    play(sk, 6, ({ pos, fwd }) => {
      const off = Math.atan2(-pos.x, 25.9 - pos.z) - Math.atan2(fwd.x, fwd.z);
      return { y: i % 2, x: Math.max(-1, Math.min(1, -Math.sin(off) * 3)) };
    }).forEach((e) => {
      if (e.type === 'splash') wet += 1;
      if (e.type === 'bonk') bumped += 1;
    });
  }
  assert.equal(wet, 0);
  assert.ok(bumped > 60, `only ${bumped} ever got as far as the kerb`);
});
