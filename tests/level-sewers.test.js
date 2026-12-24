import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER } from '../js/roster.js';
import { Skater } from '../js/skater.js';
import levelSuite from './level-suite.js';
import {
  build, masher, play, rng,
} from './helpers.js';

levelSuite('sewers');

const splashes = (log) => log.filter((e) => e.type === 'splash').length;

// You only get wet if you jumped: every edge of deep water turns you along it,
// whoever is on the board.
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
      const { name, ride } = ROSTER[skaters % ROSTER.length];
      sk.ride = ride;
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
      assert.equal(splashes(log), 0, `${name} got wet without a jump, from ${x.toFixed(1)}, ${z.toFixed(1)}`);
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
    sk.ride = ROSTER[run % ROSTER.length].ride;
    sk.spawn(0, 0, -28, 0);
    let goal = somewhere();
    const mash = masher(random, 0.006, () => goal);
    wet += splashes(play(sk, 60, (s) => {
      if (random() < 0.004) goal = somewhere();
      return mash(s);
    }));
  }
  assert.ok(wet / minutes < 0.4, `${(wet / minutes).toFixed(2)} splashes a minute`);
});

// Over the lip and across, from the island and back onto it, big or small.
test('sewers: everybody can leap the pools, both ways', () => {
  const world = build('sewers');
  ROSTER.forEach(({ name, ride }) => [1, -1].forEach((way) => {
    let made = 0;
    [-1.4, 0, 1.4].forEach((side) => [6, 8, 10, 12].forEach((speed) => [0.8, 1.6, 2.4].forEach((early) => {
      const sk = new Skater(world, rng(3));
      sk.ride = ride;
      const lip = way > 0 ? 7 : 10.9;
      const from = (lip - way * 8) * Math.SQRT1_2;
      const [x, z] = [from + side * Math.SQRT1_2, from - side * Math.SQRT1_2];
      sk.spawn(x, world.sample(x, z, {}).h, z, way > 0 ? Math.PI / 4 : -Math.PI * 0.75);
      sk.speed = speed * ride.top;
      const log = play(sk, 3, (s) => ({ y: 1, jump: s.mode === 'ground' && (lip - (s.pos.x + s.pos.z) * Math.SQRT1_2) * way > early }));
      const leaps = log.filter((e) => e.type === 'gap' && e.id === 'pool').length;
      assert.ok(leaps < 2, 'one leap counts once');
      made += leaps;
    })));
    assert.ok(made >= 14, `${name} makes ${made} of 36 ${way > 0 ? 'off' : 'onto'} the island`);
  }));
});
