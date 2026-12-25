import test from 'node:test';
import assert from 'node:assert/strict';
import { Skater } from '../js/skater.js';
import { RUNS, inReach } from '../js/runs.js';
import { JOBS, reached } from '../js/jobs.js';
import { PLAIN, ROSTER } from '../js/roster.js';
import {
  build, masher, play, rng,
} from './helpers.js';

const { PI } = Math;

// The way up to each hard spot: where to start, which way to face, and the
// edges to jump from. `prize` is a job item kept up there instead of a spot.
const ROUTES = {
  campus: [
    { job: 'crane', from: [-3, 0, 68.2, -PI / 2], edges: [[-22, 68.2]] },
    {
      job: 'raccoon', from: [-56.5, 0, 35, PI], edges: [[-56.5, 15.5]], prize: [-56.5, 4.7, 7.4],
    },
  ],
  stadium: [{ job: 'elder', from: [-62, 4, 24, 0], edges: [[-62, 44.6]] }],
  norman: [{ job: 'hawk', from: [47, 0, -30.3, -PI / 2], edges: [[27.2, -30.3]] }],
  lake: [{ job: 'turtle', from: [15.5, 0, 27, -PI / 2], edges: [[3.9, 27], [-6.4, 27]] }],
  museum: [{ job: 'tortoise', from: [-59.4, 0, 27, 0], edges: [[-59.4, 47]] }],
  sewers: [{ job: 'pale', from: [50.9, 0, 26, PI], edges: [[50.9, 12.6]] }],
  possum: [{ job: 'possum', from: [-44, 2.3, 34, PI], edges: [[-44, 20]] }],
  depot: [{ job: 'otter', from: [-2.4, 0.5, 0.4, 0], edges: [[-2.4, 10.1]] }],
};

// Half an hour of play in half-minute runs, some mashing, some just skating.
const fuzz = (id) => test(`${id}: button mashing never escapes, sinks, sticks or explodes`, () => {
  const world = build(id);
  const random = rng(99);
  const { bounds: b } = world;
  const seen = {};
  const under = {};
  const somewhere = () => [b.x0 + random() * (b.x1 - b.x0), b.z0 + random() * (b.z1 - b.z0)];
  const starts = RUNS.filter((r) => r.map === id).map((r) => r.spawn);
  for (let run = 0; run < 60; run += 1) {
    const sk = new Skater(world, random);
    const [x, y, z, yaw] = starts[run % starts.length];
    sk.spawn(x, y, z, yaw + random() - 0.5);
    let goal = somewhere();
    let still = 0;
    let anchor = [x, z];
    const mash = masher(random, run % 2 ? 0.05 : 0.008, () => goal);
    play(sk, 30, (s) => {
      const p = s.pos;
      const at = `${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`;
      assert.ok(Number.isFinite(p.x + p.y + p.z + s.speed + s.quat.x), 'finite state');
      assert.ok(p.x > b.x0 - 1 && p.x < b.x1 + 1 && p.z > b.z0 - 1 && p.z < b.z1 + 1, `inside the map: ${at}`);
      world.sample(p.x, p.z, under);
      if (s.mode !== 'grind' && !world.isWater(p.x, p.z)) assert.ok(p.y >= under.h - 0.35, `above ground: ${at} over ${under.h}`);
      assert.ok(Math.abs(s.fwd.length() - 1) < 1e-3 && Math.abs(s.fwd.dot(s.up)) < 1e-3, 'orthonormal');
      const want = mash(s);
      const moved = Math.hypot(p.x - anchor[0], p.z - anchor[1]) > 0.5 || s.mode !== 'ground' || want.y < -0.5;
      if (moved) anchor = [p.x, p.z];
      still = moved ? 0 : still + 1;
      assert.ok(still < 180, `stuck at ${at}`);
      if (random() < 0.003) goal = somewhere();
      return want;
    }).forEach((e) => {
      seen[e.type] = (seen[e.type] || 0) + 1;
    });
  }
  ['push', 'ollie', 'grind', 'bank', 'bail', 'recover'].forEach((k) => assert.ok(seen[k] > 0, `${k} happened`));
});

// Hands off the stick, then leaning now and then: a wall should send the gator
// somewhere new, not back and forth, and never swallow its snout.
const roam = (id) => test(`${id}: walls turn the gator round without rattling it or letting it in`, () => {
  const world = build(id);
  const random = rng(31);
  const { bounds: b } = world;
  const at = {};
  let runs = 0;
  let rattled = 0;
  while (runs < 400) {
    const [x, z] = [b.x0 + 1 + random() * (b.x1 - b.x0 - 2), b.z0 + 1 + random() * (b.z1 - b.z0 - 2)];
    world.sample(x, z, at);
    if (at.ny > 0.97 && at.h < world.grade + 1.3 && !world.isWater(x, z)) {
      runs += 1;
      const sk = new Skater(world, rng(runs));
      sk.spawn(x, at.h, z, random() * 2 * PI);
      sk.speed = 6;
      const turns = [];
      let lean = 0;
      let last = Math.atan2(sk.fwd.x, sk.fwd.z);
      let t = 0;
      play(sk, 8, (s, now) => {
        const yaw = Math.atan2(s.fwd.x, s.fwd.z);
        if (s.mode === 'ground' && Math.cos(yaw - last) < -0.3) turns.push(now);
        last = yaw;
        t = now;
        if (now > 0.5 && s.mode === 'ground' && s.up.y > 0.97) {
          const [nx, nz] = [s.pos.x + s.fwd.x * 0.6, s.pos.z + s.fwd.z * 0.6];
          assert.ok(nx > b.x0 - 0.25 && nx < b.x1 + 0.25 && nz > b.z0 - 0.25 && nz < b.z1 + 0.25, `snout through the edge at ${nx.toFixed(1)}, ${nz.toFixed(1)}`);
        }
        if (random() < 0.04) lean = Math.round(random() * 2.4 - 1.2);
        return { x: lean };
      });
      assert.ok(t > 7);
      if (turns.some((from, i) => turns[i + 2] - from < 5)) rattled += 1;
    }
  }
  assert.ok(rattled / runs < 0.07, `bounced back and forth in ${rattled} of ${runs} runs`);
});

// Rolls at an item from all round, jumping at different moments. It is fair when
// several plain approaches touch it.
const approaches = (world, item) => {
  const { bounds: b } = world;
  let hits = 0;
  for (let k = 0; k < 16 * 4 * 4 && hits < 4; k += 1) {
    const angle = ((k * 7) % 16) * (PI / 8);
    const away = [6, 9, 13, 18][Math.floor(k / 16) % 4];
    const release = [Infinity, 1.5, 3, 5][Math.floor(k / 64)]; // metres short of the item
    const x = item.x - Math.sin(angle) * away;
    const z = item.z - Math.cos(angle) * away;
    const s = world.sample(x, z, {});
    if (s.ny > 0.97 && s.h < item.y + 0.7 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) {
      const sk = new Skater(world, rng(k + 1));
      sk.spawn(x, s.h, z, angle);
      sk.speed = 9;
      let hit = false;
      play(sk, 2.4, (r) => {
        hit = hit || inReach(item, r.pos);
        const left = Math.hypot(item.x - r.pos.x, item.z - r.pos.z);
        return { y: 1, jump: release < Infinity && r.mode === 'ground' && left > release };
      });
      if (hit) hits += 1;
    }
  }
  return hits;
};

// Items that hang over water sit on a rail: hop on at either end and ride it.
const grinds = (world, item) => {
  const on = world.rails.filter(({ a, dir, len }) => {
    const along = (item.x - a[0]) * dir[0] + (item.z - a[2]) * dir[2];
    return along > 0 && along < len && Math.hypot(a[0] + dir[0] * along - item.x, a[2] + dir[2] * along - item.z) < 1;
  });
  let hits = 0;
  on.forEach(({ a, b, dir }) => [[a, 1], [b, -1]].forEach(([end, k]) => [7, 9, 11].forEach((away) => [2.5, 4, 5, 6].forEach((release) => {
    const [x, z] = [end[0] - dir[0] * k * away, end[2] - dir[2] * k * away];
    const start = world.sample(x, z, {});
    if (world.isWater(x, z) && !start.solid) return;
    const sk = new Skater(world, rng(5));
    sk.spawn(x, start.h, z, Math.atan2(dir[0] * k, dir[2] * k));
    sk.speed = 9;
    let hit = false;
    play(sk, 4, (s) => {
      hit = hit || inReach(item, s.pos);
      const left = Math.hypot(end[0] - s.pos.x, end[2] - s.pos.z);
      return {
        y: 1, jump: s.mode === 'ground' && left > release, grind: s.mode !== 'ground', x: s.mode === 'grind' ? Math.max(-1, Math.min(1, -s.balance * 4)) : 0,
      };
    });
    if (hit) hits += 1;
  }))));
  return hits;
};

const reach = (id) => {
  const jobs = JOBS[id].filter((j) => j.fetch).map((j) => ({ name: j.name, items: j.fetch }));
  [...RUNS.filter((r) => r.map === id && r.items.length), ...jobs].forEach(({ name, items }) => {
    test(`${id}: every item of ${name} can be reached`, () => {
      const world = build(id);
      const hard = items.map((item) => [`${item.char || item.kind} at ${item.x}, ${item.y}, ${item.z}`, (world.isWater(item.x, item.z) && grinds(world, item)) || approaches(world, item)]);
      assert.deepEqual(hard.filter(([, hits]) => hits < 4), []);
    });
  });
};

const climbs = (id) => ROUTES[id].forEach(({
  job: who, from, edges, prize,
}) => {
  test(`${id}: the ${who} spot takes a jump, and a fair one`, () => {
    const world = build(id);
    const job = JOBS[id].find((j) => j.id === who);
    const attempt = (speed, early, ride = PLAIN) => {
      const sk = new Skater(world, rng(3));
      sk.ride = ride;
      const [x, , z, yaw] = from;
      sk.spawn(x, world.sample(x, z, {}).h, z, yaw);
      sk.speed = speed;
      let made = false;
      play(sk, 6, (s) => {
        made = made || (prize ? inReach({ x: prize[0], y: prize[1], z: prize[2] }, s.pos) : reached(job, s));
        const left = edges.map(([ex, ez]) => (ex - s.pos.x) * Math.sin(yaw) + (ez - s.pos.z) * Math.cos(yaw)).find((d) => d > early);
        return { y: 1, jump: early < Infinity && s.mode === 'ground' && left < 9 };
      });
      return made;
    };
    let made = 0;
    [6, 9, 12].forEach((speed) => [0.3, 0.9, 1.6, 2.4].forEach((early) => {
      if (attempt(speed, early)) made += 1;
    }));
    assert.ok(made >= 6, `${made} of 12 tries made it`);
    assert.ok(!attempt(6, Infinity), 'rolling off the edge is not enough');
    // Whoever is on the board, big, small or without legs.
    ROSTER.forEach(({ name, ride }) => {
      made = 0;
      [6, 8, 10, 12].forEach((speed) => [0.3, 0.7, 1.1, 1.6, 2, 2.4].forEach((early) => {
        if (made < 5 && attempt(speed, early, ride)) made += 1;
      }));
      assert.equal(made, 5, `${name} made ${made} of 24 tries`);
    });
  });
});

export default (id) => {
  fuzz(id);
  roam(id);
  reach(id);
  climbs(id);
};
