import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../js/maps/index.js';
import { Nav } from '../js/nav.js';
import { Crowd } from '../js/crowd.js';
import { Officer, Struggle } from '../js/officer.js';
import { Skater } from '../js/skater.js';
import {
  DT, build, play, rng,
} from './helpers.js';

test('a gator at full tilt outruns the officer, a dawdling one does not', () => {
  const map = MAPS.campus;
  const world = build('campus');
  const nav = new Nav(world);
  const chase = (seed, y) => {
    const random = rng(seed);
    const crowd = new Crowd(world, nav, map.people, 0, random);
    const officer = new Officer(world, nav, crowd.spots, random);
    const sk = new Skater(world, random);
    sk.spawn(-30, 0, 34, Math.PI / 2);
    officer.start(sk);
    let caught = 0;
    // Laps of the plaza, by way of four corners.
    const corners = [[46, 33], [47, -33], [-47, -33], [-47, 33]];
    let at = 0;
    play(sk, 110, (s) => {
      officer.update(DT, s);
      if (officer.state === 'hold') {
        caught += 1;
        officer.lose();
      }
      const [x, z] = corners[at];
      if (Math.hypot(x - s.pos.x, z - s.pos.z) < 6) at = (at + 1) % 4;
      const turn = Math.atan2(x - s.pos.x, z - s.pos.z) - Math.atan2(s.fwd.x, s.fwd.z);
      return { x: Math.max(-1, Math.min(1, -Math.sin(turn) * 3)), y: y === -1 && s.speed > 4 ? -1 : Math.max(0, y) };
    });
    return caught;
  };
  const seeds = [3, 11, 29, 47];
  const fast = seeds.map((s) => chase(s, 1)).reduce((a, b) => a + b);
  const slow = seeds.map((s) => chase(s, -1)).reduce((a, b) => a + b);
  console.log(`  catches in four laps-only runs: fast ${fast}, slow ${slow}`); // eslint-disable-line no-console
  assert.ok(fast <= 4, `at most one a run at speed: ${fast}`);
  assert.ok(slow >= 4, `dawdling is dangerous: ${slow}`);
});

test('mashing breaks the snare, doing nothing or little does not', () => {
  const outcome = (rate, round = 0) => {
    const s = new Struggle(round);
    let result = null;
    let since = 0;
    for (let t = 0; t < 10 && !result; t += DT) {
      since += DT;
      if (rate && since >= 1 / rate) {
        since = 0;
        s.tap();
      }
      result = s.update(DT);
    }
    return result;
  };
  assert.equal(outcome(0), 'lost');
  assert.equal(outcome(2), 'lost');
  assert.equal(outcome(4.5), 'free');
  assert.equal(outcome(4.5, 3), 'lost', 'it gets harder every time');
  assert.equal(outcome(7, 6), 'free', 'but never hopeless');
});
