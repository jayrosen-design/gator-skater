// The biggest and the smallest get through every level like anybody else.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../js/maps/index.js';
import { ROSTER } from '../js/roster.js';
import { RUNS } from '../js/runs.js';
import { Skater } from '../js/skater.js';
import {
  build, masher, play, rng,
} from './helpers.js';

const bySize = [...ROSTER].sort((a, b) => a.ride.size - b.ride.size);
const ENDS = [bySize[0], bySize[bySize.length - 1]];
const KERB = 0.32;

// Gaps between walls, up to 2.2 m wide, that lead straight on both ways.
const narrows = (world) => {
  const { bounds: b } = world;
  const at = {};
  const height = (x, z) => world.sample(x, z, at).h;
  const found = [];
  const look = (x, z, fx, fz) => {
    const y = height(x, z);
    if (at.ny < 0.97 || world.isWater(x, z)) return;
    const room = (side) => {
      let d = 0;
      while (d < 1.6 && height(x + fz * side * d, z - fx * side * d) - y < KERB) d += 0.1;
      return d;
    };
    const [l, r] = [room(1), room(-1)];
    if (l + r > 2.2 || l + r < 1 || Math.abs(l - r) > 0.25) return;
    for (let d = -3.5; d <= 3.5; d += 0.25) {
      if (Math.abs(height(x + fx * d, z + fz * d) - y) > 0.1 || world.isWater(x + fx * d, z + fz * d)) return;
    }
    found.push([x, y, z, fx, fz]);
  };
  // Fine steps across, long ones along.
  for (let u = b.x0 + 4.5; u < b.x1 - 4.5; u += 0.25) for (let v = b.z0 + 4.5; v < b.z1 - 4.5; v += 1.5) look(u, v, 0, 1);
  for (let u = b.z0 + 4.5; u < b.z1 - 4.5; u += 0.25) for (let v = b.x0 + 4.5; v < b.x1 - 4.5; v += 1.5) look(v, u, 1, 0);
  return found;
};

// Spots right beside a solid that are walled in on opposite sides, closer than a body is long.
const slots = (world) => {
  const { bounds: b } = world;
  const at = {};
  const height = (x, z) => world.sample(x, z, at).h;
  const found = new Map();
  world.solids.forEach((s) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([ex, ez]) => {
    const long = (ex ? s.d : s.w) / 2;
    for (let u = -long + 0.05; u < long; u += 0.2) {
      const lx = ex ? ex * (s.w / 2 + 0.05) : u;
      const lz = ez ? ez * (s.d / 2 + 0.05) : u;
      const x = s.x + lx * s.cos + lz * s.sin;
      const z = s.z - lx * s.sin + lz * s.cos;
      const y = height(x, z);
      const wall = (dx, dz) => [0.1, 0.25, 0.4, 0.55].some((d) => height(x + dx * d, z + dz * d) - y > KERB);
      const inside = x > b.x0 + 0.5 && x < b.x1 - 0.5 && z > b.z0 + 0.5 && z < b.z1 - 0.5;
      if (inside && !world.isWater(x, z) && ((wall(1, 0) && wall(-1, 0)) || (wall(0, 1) && wall(0, -1)))) {
        found.set(`${Math.round(x * 2)},${Math.round(z * 2)}`, [x, y, z]);
      }
    }
  }));
  return [...found.values()];
};

Object.keys(MAPS).forEach((id) => {
  test(`${id}: there is a way out of every gap a gator can drop into`, () => {
    const world = build(id);
    slots(world).forEach(([x, y, z]) => [0, 2, 4].forEach((yaw) => {
      const random = rng(yaw + 1);
      const sk = new Skater(world, random);
      sk.spawn(x, y, z, yaw);
      const mash = masher(random, 0.03, () => [x + Math.sin(yaw + 1) * 30, z + Math.cos(yaw + 1) * 30]);
      let out = false;
      play(sk, 8, (s) => {
        out ||= Math.hypot(s.pos.x - x, s.pos.z - z) > 1.5;
        const want = mash(s);
        return { ...want, y: Math.max(0, want.y) }; // told to stop, it would stay where it is
      });
      assert.ok(out, `trapped at ${x.toFixed(2)}, ${y.toFixed(1)}, ${z.toFixed(2)}`);
    }));
  });
});

Object.keys(MAPS).forEach((id) => {
  const world = build(id);
  const gaps = narrows(world);
  ENDS.forEach(({ name, ride }) => {
    test(`${id}: ${name} fits through what is narrow and never gets stuck`, () => {
      gaps.forEach(([x, y, z, fx, fz]) => [1, -1].forEach((way) => {
        const sk = new Skater(world, rng(3));
        sk.ride = ride;
        sk.spawn(x - fx * way * 3, y, z - fz * way * 3, Math.atan2(fx * way, fz * way));
        sk.speed = 6;
        play(sk, 1, () => ({}));
        const along = ((sk.pos.x - x) * fx + (sk.pos.z - z) * fz) * way;
        assert.ok(along > 0.5, `through the gap at ${x}, ${z}: ${along.toFixed(1)}`);
      }));

      const random = rng(17);
      const { bounds: b } = world;
      const somewhere = () => [b.x0 + random() * (b.x1 - b.x0), b.z0 + random() * (b.z1 - b.z0)];
      const starts = RUNS.filter((r) => r.map === id).map((r) => r.spawn);
      for (let run = 0; run < 20; run += 1) {
        const sk = new Skater(world, random);
        sk.ride = ride;
        sk.spawn(...starts[run % starts.length]);
        let goal = somewhere();
        let anchor = sk.pos.clone();
        let still = 0;
        const mash = masher(random, 0.02, () => goal);
        play(sk, 30, (s) => {
          const want = mash(s);
          if (anchor.distanceTo(s.pos) > 0.5 || s.mode !== 'ground' || want.y < -0.5) {
            anchor = s.pos.clone();
            still = 0;
          } else still += 1;
          assert.ok(still < 180, `stuck at ${s.pos.toArray().map((v) => v.toFixed(1))}`);
          if (random() < 0.003) goal = somewhere();
          return want;
        });
      }
    });
  });
});
