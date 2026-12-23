// Every door between levels has a door back, opens onto clear flat ground, and
// lets out facing somewhere you can go.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../js/maps/index.js';
import { nextRun } from '../js/runs.js';
import {
  PLACES, WAYS, arrival, wayLabel, wayNear,
} from '../js/ways.js';
import { build } from './helpers.js';

test('every level is on the map, and every door leads somewhere with a door back', () => {
  assert.deepEqual(Object.keys(WAYS).sort(), Object.keys(MAPS).sort());
  assert.deepEqual(Object.keys(PLACES).sort(), Object.keys(MAPS).sort());
  const save = { done: () => [] };
  Object.entries(WAYS).forEach(([from, doors]) => {
    assert.ok(doors.length > 0, `${from} has a way out`);
    doors.forEach((way) => {
      assert.ok(WAYS[way.to].some((back) => back.to === from), `${from} to ${way.to} and back`);
      assert.ok(wayLabel(way).length > 5);
      assert.equal(nextRun(way.to, save).map, way.to);
    });
  });
});

test('all eight levels can be reached from any of them, and the sewers touch the rest', () => {
  Object.keys(WAYS).forEach((start) => {
    const seen = new Set([start]);
    const queue = [start];
    while (queue.length) WAYS[queue.pop()].filter((w) => !seen.has(w.to)).forEach((w) => queue.push(w.to) && seen.add(w.to));
    assert.equal(seen.size, Object.keys(MAPS).length, `from ${start}`);
  });
  assert.equal(new Set(WAYS.sewers.map((w) => w.to)).size, Object.keys(MAPS).length - 1);
  Object.keys(WAYS).filter((id) => id !== 'sewers').forEach((id) => assert.ok(WAYS[id].some((w) => w.to === 'sewers'), `${id} has a way down`));
});

Object.entries(WAYS).forEach(([id, doors]) => {
  test(`${id}: doors stand on clear ground and open onto it`, () => {
    const world = build(id);
    const under = {};
    doors.forEach((way) => {
      const where = `${id} to ${way.to}`;
      const [x, y, z, yaw] = way.at;
      const [sx, sy, sz, syaw] = arrival(way.to, id);
      assert.ok(wayNear(id, { x, y, z }) !== null, `${where}: can be used`);
      assert.ok(Math.abs(sy - world.sample(sx, sz, under).h) < 0.1, `${where}: arrives on the ground`);
      // Four metres of open, level floor ahead of whoever comes out.
      for (let d = 0; d <= 4; d += 0.5) {
        const [px, pz] = [sx + Math.sin(syaw) * d, sz + Math.cos(syaw) * d];
        assert.ok(Math.abs(world.sample(px, pz, under).h - sy) < 0.32, `${where}: clear ${d} m ahead`);
        assert.ok(!world.isWater(px, pz), `${where}: dry ${d} m ahead`);
      }
      const b = world.bounds;
      assert.ok(sx > b.x0 && sx < b.x1 && sz > b.z0 && sz < b.z1, `${where}: inside`);
      assert.ok(Number.isFinite(yaw));
    });
  });
});
