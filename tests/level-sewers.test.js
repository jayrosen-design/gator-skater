import test from 'node:test';
import assert from 'node:assert/strict';
import { Skater } from '../js/skater.js';
import levelSuite from './level-suite.js';
import {
  build, masher, play, rng,
} from './helpers.js';

levelSuite('sewers');

const splashes = (log) => log.filter((e) => e.type === 'splash').length;

// You only get wet if you jumped: every edge of deep water turns you along it.
test('sewers: nobody who never jumps ever ends up in the water', () => {
  const world = build('sewers');
  const random = rng(17);
  const { bounds: b } = world;
  const at = {};
  let skaters = 0;
  while (skaters < 400) {
    const [x, z] = [b.x0 + 1 + random() * (b.x1 - b.x0 - 2), b.z0 + 1 + random() * (b.z1 - b.z0 - 2)];
    world.sample(x, z, at);
    // Anywhere flat that you can roll to: a floor, not the top of a wall or a kerb.
    const edge = at.solid && Math.min(at.solid.w, at.solid.d) < 1;
    if (at.ny > 0.97 && at.h < 1.3 && !edge && (at.solid || !world.isWater(x, z))) {
      skaters += 1;
      const sk = new Skater(world, rng(skaters));
      sk.spawn(x, at.h, z, random() * 6.283);
      sk.speed = 4 + random() * 9;
      const want = { x: 0, y: 0 };
      const log = play(sk, 40, () => {
        if (random() < 0.03) want.x = Math.round((random() * 2.4 - 1.2) * 2) / 2;
        if (random() < 0.01) want.y = random() < 0.15 ? -1 : Math.round(random());
        ['flip', 'grab', 'grind'].forEach((k) => {
          if (random() < 0.02) want[k] = !want[k];
        });
        return want;
      });
      assert.equal(splashes(log), 0, `wet without a jump, from ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
});

// And those who jump at everything still land on something, nearly always.
test('sewers: jumping about without looking is seldom wet', () => {
  const world = build('sewers');
  const random = rng(5);
  const { bounds: b } = world;
  const somewhere = () => [b.x0 + random() * (b.x1 - b.x0), b.z0 + random() * (b.z1 - b.z0)];
  let wet = 0;
  const minutes = 240;
  for (let run = 0; run < minutes; run += 1) {
    const sk = new Skater(world, random);
    sk.spawn(0, 0, -35.4, 0);
    let goal = somewhere();
    const mash = masher(random, 0.006, () => goal);
    wet += splashes(play(sk, 60, (s) => {
      if (random() < 0.004) goal = somewhere();
      return mash(s);
    }));
  }
  assert.ok(wet / minutes < 0.4, `${(wet / minutes).toFixed(2)} splashes a minute`);
});
