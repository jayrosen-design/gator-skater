// Students on wheels: their routes are rideable, and nobody gets hurt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../js/maps/index.js';
import { Nav } from '../js/nav.js';
import { PLAIN, sized } from '../js/roster.js';
import { Skater } from '../js/skater.js';
import { HOLD, Traffic } from '../js/traffic.js';
import {
  DT, build, play, rng,
} from './helpers.js';

const { hypot, abs } = Math;

Object.values(MAPS).filter((m) => m.traffic).forEach((map) => {
  test(`${map.id}: traffic keeps to open, level ground`, () => {
    const world = build(map.id);
    const traffic = new Traffic(world, new Nav(world), map.traffic, rng(3));
    const sk = new Skater(world, rng(1));
    sk.spawn(...map.title);
    const been = traffic.people.map(() => 0);
    const low = {};
    for (let i = 0; i < 70 / DT; i += 1) {
      const old = traffic.people.map((p) => [p.x, p.y, p.z]);
      traffic.update(DT, sk, [], false);
      traffic.people.forEach((p, k) => {
        const at = `${p.kind} ${k} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`;
        const [x, y, z] = old[k];
        const step = hypot(p.x - x, p.z - z);
        been[k] += step;
        assert.ok(step < 0.3, `${at} jumped ${step.toFixed(2)} m`);
        assert.ok(abs(p.y - y) < 0.09, `${at} bumped ${(p.y - y).toFixed(2)} m`);
        world.sample(p.x, p.z, low);
        assert.ok(low.solid || !world.isWater(p.x, p.z), `${at} is in the water`);
        // Nothing solid at either handlebar.
        [-0.45, 0.45].forEach((s) => {
          const h = world.sample(p.x + Math.cos(p.yaw) * s, p.z - Math.sin(p.yaw) * s, low).h - p.y;
          assert.ok(h < 0.6, `${at} scrapes something ${h.toFixed(2)} m tall`);
        });
      });
    }
    been.forEach((far, k) => assert.ok(far > 120, `${traffic.people[k].kind} ${k} only went ${far.toFixed(0)} m`));
  });
});

test('hitting a student costs the combo, and they always hop clear', () => {
  const world = build('campus');
  const nav = new Nav(world);
  const seen = {};
  const count = (k) => {
    seen[k] = (seen[k] || 0) + 1;
  };
  for (let run = 0; run < 40; run += 1) {
    const random = rng(run + 2);
    const traffic = new Traffic(world, nav, MAPS.campus.traffic, random);
    const sk = new Skater(world, random);
    sk.ride = [PLAIN, sized(1.5), sized(0.62)][run % 3];
    const big = Math.max(1, sk.ride.size);
    sk.spawn(0, 0, 33.5, 0.5);
    traffic.update(0, sk, []);
    let prey = traffic.people[run % traffic.people.length];
    const down = new Map();
    play(sk, 40, (s, t) => {
      if (random() < 0.003) prey = traffic.people[Math.floor(random() * traffic.people.length)];
      traffic.update(DT, s, []);
      traffic.events.splice(0).forEach((e) => count(e.type));
      traffic.people.forEach((p) => {
        assert.ok(Number.isFinite(p.x + p.y + p.z + p.yaw + p.vx + p.vz + p.lean + p.roll), 'finite');
        if (p.act !== 'tumble') {
          down.delete(p);
          return;
        }
        if (!down.has(p)) down.set(p, t);
        assert.ok(t - down.get(p) < HOLD + 0.1, 'back on in good time');
        const apart = hypot(p.x - s.pos.x, p.z - s.pos.z);
        const feet = p.y + p.lift;
        if (t - down.get(p) > 0.25) assert.ok(apart > 0.75 * big || s.pos.y > feet + 1 || s.pos.y + 0.7 * big <= feet + 0.01, `never lands on them: ${apart.toFixed(2)} m`);
      });
      const turn = Math.atan2(prey.x - s.pos.x, prey.z - s.pos.z) - Math.atan2(s.fwd.x, s.fwd.z);
      return { x: Math.max(-1, Math.min(1, -Math.sin(turn) * 3)), jump: run % 4 === 0 && (t % 1.4) < 0.5 };
    }).forEach((e) => {
      if (e.type === 'bail') count(e.reason);
      if (e.type === 'bank') e.names.forEach(count);
    });
  }
  console.log('  ', seen); // eslint-disable-line no-console
  ['crash', 'Traffic!', 'bell', 'beep', 'Near Miss'].forEach((k) => assert.ok(seen[k] > 0, `${k} happened`));
});
