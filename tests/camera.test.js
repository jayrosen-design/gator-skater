import test from 'node:test';
import assert from 'node:assert/strict';
import { ChaseCamera } from '../js/camera.js';
import { Skater } from '../js/skater.js';
import { build, rng } from './helpers.js';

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
    for (let x = r.x0 + 1.5; x < r.x1 - 1; x += 3) {
      for (let z = r.z0 + 1.5; z < r.z1 - 1; z += 3) {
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
