// Run once per map, from its own file, so that the maps are tested side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../js/maps/index.js';
import { Nav } from '../js/nav.js';
import { CLEARANCE, Crowd } from '../js/crowd.js';
import { Officer } from '../js/officer.js';
import { PLAIN, sized } from '../js/roster.js';
import { RUNS } from '../js/runs.js';
import { Skater } from '../js/skater.js';
import {
  DT, build, masher, play, rng,
} from './helpers.js';

const SIZES = [PLAIN, sized(1.5), sized(0.62)]; // the usual one, the biggest and the smallest

export const peopleSuite = (id) => {
  const map = MAPS[id];

  test(`${id}: people keep moving, stay on their feet and are never hit`, () => {
    const world = build(id);
    const nav = new Nav(world);
    map.people.spots.forEach(([x, z]) => assert.ok(nav.near(x, z, 3), `spot ${x}, ${z} is on open ground`));
    const random = rng(41);
    const seen = {};
    let closest = Infinity;
    let hops = 0;
    for (let run = 0; run < 10; run += 1) {
      const crowd = new Crowd(world, nav, map.people, map.people.count, random);
      const sk = new Skater(world, random);
      sk.ride = SIZES[run % 3];
      const big = Math.max(1, sk.ride.size);
      const start = RUNS.filter((r) => r.map === id)[0].spawn;
      sk.spawn(...start);
      // Goes after one person after another, on purpose.
      let prey = crowd.people[0];
      play(sk, 45, (() => {
        const mash = masher(random, run % 2 ? 0.03 : 0.004, () => [prey.x, prey.z]);
        return (s) => {
          if (random() < 0.006) prey = crowd.pick(crowd.people);
          if (random() < 0.02) crowd.applaud(1000);
          crowd.update(DT, s);
          crowd.people.forEach((p) => {
            seen[p.state] = (seen[p.state] || 0) + 1;
            assert.ok(Number.isFinite(p.x + p.y + p.z + p.lift + p.yaw), `${p.state} is finite`);
            const feet = p.y + p.lift;
            const apart = Math.hypot(p.x - s.pos.x, p.z - s.pos.z);
            const level = s.pos.y < feet + 1.1 && s.pos.y + 0.7 * big > feet;
            if (level) closest = Math.min(closest, apart / big);
            assert.ok(!level || apart >= CLEARANCE * big - 0.01, `${p.state} hit by a ${sk.ride.size} at ${apart.toFixed(2)} m, ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
            if (p.lift > 0.6 && apart < 0.8) hops += 1;
            if (p.state !== 'sit' && p.state !== 'dodge' && !p.seat && p.lift === 0) {
              const ground = world.sample(p.x, p.z, {});
              assert.ok(Math.abs(ground.h - p.y) < 0.6, `${p.state} feet on the ground: ${p.y.toFixed(2)} vs ${ground.h.toFixed(2)} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
              assert.ok(ground.solid || !world.isWater(p.x, p.z), 'nobody ends up in the lake');
            }
          });
          return mash(s);
        };
      })());
    }
    console.log(`  ${id}: closest ${closest.toFixed(2)} m, leapfrog frames ${hops}`, Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, `${((v / Object.values(seen).reduce((a, b) => a + b)) * 100).toFixed(1)}%`]))); // eslint-disable-line no-console
    ['walk', 'idle', 'sit', 'dodge', 'flee', 'cheer', 'gawk', 'film', 'down'].forEach((k) => assert.ok(seen[k] > 0, `somebody did ${k}`));
  });

  SIZES.forEach((ride) => test(`${id}: the officer finds, chases and can catch a gator of size ${ride.size}`, () => {
    const world = build(id);
    const nav = new Nav(world);
    const random = rng(5);
    const crowd = new Crowd(world, nav, map.people, 6, random);
    const officer = new Officer(world, nav, crowd.spots, random);
    const run = RUNS.filter((r) => r.map === id)[0];
    // Parked at the start of the run, it is only a matter of time.
    const sk = new Skater(world, random);
    sk.ride = ride;
    sk.spawn(...run.spawn);
    sk.time = 9;
    officer.start(sk);
    assert.ok(Math.hypot(officer.x - sk.pos.x, officer.z - sk.pos.z) > 25, 'starts well away');
    let t = 0;
    while (officer.state !== 'hold' && t < 60) {
      officer.update(DT, sk);
      const { h } = world.sample(officer.x, officer.z, {});
      assert.ok(Math.abs(h - officer.y) < 0.6, 'feet on the ground');
      t += DT;
    }
    assert.equal(officer.state, 'hold', `caught within a minute, was ${officer.state} at ${officer.distance.toFixed(1)} m`);
    assert.ok(t > 5, `not before the run has begun: ${t.toFixed(1)} s`);
    assert.ok(officer.distance > CLEARANCE * Math.max(1, ride.size), `not standing on it: ${officer.distance.toFixed(2)} m`);
    officer.lose();
    assert.ok(!officer.catchable(sk), 'a moment of grace after getting loose');
  }));
};
