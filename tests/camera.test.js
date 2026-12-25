import test from 'node:test';
import assert from 'node:assert/strict';
import { ChaseCamera } from '../js/camera.js';
import { VAULTS } from '../js/maps/sewers-plan.js';
import { ROSTER } from '../js/roster.js';
import { Skater } from '../js/skater.js';
import { World } from '../js/world.js';
import {
  build, DT, play, rng,
} from './helpers.js';

// Whether a wall, not one of its doors or windows, stands between two points.
const between = (w, p, c) => {
  const [a, b, u0, u1] = w.axis === 'x' ? [p.z, c.z, p.x, c.x] : [p.x, c.x, p.z, c.z];
  if ((a - w.at) * (b - w.at) >= 0) return false;
  const u = u0 + ((u1 - u0) * (w.at - a)) / (b - a);
  return u > w.from && u < w.to && ![...w.doors, ...w.windows].some(([mid, wide]) => Math.abs(u - mid) < wide / 2);
};

['norman', 'museum', 'stadium'].forEach((id) => test(`${id}: the camera stays on the skater's side of a wall`, () => {
  const world = build(id);
  const sk = new Skater(world, rng(1));
  const chase = new ChaseCamera(world, 16 / 9);
  const under = {};
  let places = 0;
  let lost = 0;
  world.rooms.filter((r) => r.id !== 'door').forEach((r) => {
    for (let x = r.x0 + 0.7; x < r.x1 - 0.6; x += 2.4) {
      for (let z = r.z0 + 0.7; z < r.z1 - 0.6; z += 2.4) {
        world.sample(x, z, under);
        for (let k = 0; k < 8 && under.h < world.grade + 0.3; k += 1) {
          sk.spawn(x, under.h, z, (k * Math.PI) / 4);
          chase.snap(sk);
          places += 1;
          if (world.walls.some((w) => between(w, sk.pos, chase.camera.position))) lost += 1;
        }
      }
    }
  });
  assert.ok(places > 200, `${places} places`);
  assert.ok(lost / places < 0.005, `behind a wall in ${lost} of ${places} places`);
}));

// The arch as it is drawn, or no roof at all outside the vaults.
const arch = (x, z) => {
  const vault = VAULTS.find(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d);
  if (!vault) return Infinity;
  const [a, b, c, d, axis, spring, crown] = vault;
  const out = axis === 'x' ? (2 * z - b - d) / (d - b) : (2 * x - a - c) / (c - a);
  return spring + (crown - spring) * Math.sqrt(1 - out * out);
};

test('sewers: the biggest air off any ramp stays under the vault, and so does the camera', () => {
  const world = build('sewers');
  const ramps = world.solids.filter((q) => q.type === 'quarter' && arch(q.x, q.z) < Infinity);
  assert.equal(ramps.length, 8);
  let highest = 0;
  ramps.forEach((q) => ROSTER.forEach((who) => {
    for (let hold = 0.5; hold < 1.1; hold += 0.05) {
      const sk = new Skater(world, rng(1));
      sk.ride = who.ride;
      sk.spawn(q.x - Math.sin(q.yaw) * 9, 0, q.z - Math.cos(q.yaw) * 9, q.yaw);
      sk.speed = 12.7;
      const chase = new ChaseCamera(world, 16 / 9);
      chase.snap(sk);
      play(sk, 3, (_, t) => {
        chase.update(sk, DT);
        const eye = chase.camera.position;
        assert.ok(sk.pos.y < arch(sk.pos.x, sk.pos.z) - 0.5, `${who.id} at ${sk.pos.toArray().map((v) => v.toFixed(1))}`);
        assert.ok(!sk.vert || eye.y < arch(eye.x, eye.z) - 0.35, `the camera behind ${who.id} at ${eye.toArray().map((v) => v.toFixed(1))}`);
        highest = Math.max(highest, sk.pos.y - q.top);
        return { y: 1, jump: t < hold };
      });
    }
  }));
  assert.ok(highest > 3, `room left for ${highest.toFixed(1)} m of air`);
});

// It may cut the corner of a tunnel mouth for a frame or two, and no more.
[['norman', 0], ['museum', 0], ['sewers', 0.001]].forEach(([id, few]) => test(`${id}: no jump puts the camera out through the roof`, () => {
  const world = build(id);
  const random = rng(11);
  const rooms = world.rooms.filter((r) => !r.open && r.id !== 'door' && r.id !== 'low');
  const at = {};
  let frames = 0;
  let out = 0;
  for (let n = 0; n < 240; n += 1) {
    const r = rooms[n % rooms.length];
    const [x, z] = [r.x0 + 1 + random() * (r.x1 - r.x0 - 2), r.z0 + 1 + random() * (r.z1 - r.z0 - 2)];
    world.sample(x, z, at);
    if (at.h < r.ceil - 2) {
      const sk = new Skater(world, rng(n + 1));
      sk.spawn(x, at.h, z, random() * Math.PI * 2);
      sk.speed = 12;
      const chase = new ChaseCamera(world, 16 / 9);
      chase.snap(sk);
      play(sk, 2.5, (_, t) => {
        chase.update(sk, DT);
        const eye = chase.camera.position;
        const over = rooms.find((q) => eye.x >= q.x0 && eye.x <= q.x1 && eye.z >= q.z0 && eye.z <= q.z1);
        frames += 1;
        if (over && eye.y > World.roofAt(over, eye.x, eye.z)) out += 1;
        return { y: 1, jump: t % 1.1 < 0.6 };
      });
    }
  }
  assert.ok(frames > 20000, `${frames} frames`);
  assert.ok(out <= frames * few, `out through the roof in ${out} of ${frames} frames`);
}));
