// The skating animals: they get round their lines, throw tricks and never get
// stuck, sink or leave.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../js/maps/index.js';
import { Contest } from '../js/contest.js';
import { Riders } from '../js/riders.js';
import { ROSTER } from '../js/roster.js';
import { Skater } from '../js/skater.js';
import { DT, build, rng } from './helpers.js';

Object.values(MAPS).filter((m) => m.riders).forEach((map) => {
  test(`${map.id}: the locals keep skating their lines`, () => {
    const world = build(map.id);
    const player = new Skater(world, rng(5));
    player.spawn(...map.title);
    const riders = new Riders(world, map.riders, rng(11));
    const tally = riders.list.map(() => ({
      tricks: 0, laps: 0, still: 0, bails: 0, grinds: 0,
    }));
    const under = {};
    for (let i = 0; i < 90 / DT; i += 1) {
      riders.update(DT, player);
      riders.list.forEach((r, k) => {
        const t = tally[k];
        const { pos, mode } = r.sk;
        const at = `${r.name} at ${pos.toArray().map((v) => v.toFixed(1))}`;
        const b = world.bounds;
        assert.ok(pos.x > b.x0 - 1 && pos.x < b.x1 + 1 && pos.z > b.z0 - 1 && pos.z < b.z1 + 1, `${at} left`);
        world.sample(pos.x, pos.z, under);
        if (mode === 'ground') assert.ok(pos.y >= under.h - 0.35, `${at} sank`);
        t.still = r.sk.speed > 1 || mode !== 'ground' ? 0 : t.still + DT;
        assert.ok(t.still < 6, `${at} stuck`);
        r.happened.forEach((e) => {
          if (e.type === 'trick') t.tricks += 1;
          if (e.type === 'grind') t.grinds += 1;
          if (e.type === 'bail') t.bails += 1;
        });
        if (r.at === 1 && t.was !== 1) t.laps += 1;
        t.was = r.at;
      });
    }
    if (process.env.SHOW) console.table(riders.list.map((r, k) => ({ name: r.name, ...tally[k] })));
    tally.forEach((t, k) => {
      const { name, line } = riders.list[k];
      assert.ok(t.laps >= 2, `${name} got round ${t.laps} times`);
      assert.ok(t.bails <= 14, `${name} fell ${t.bails} times`);
      if (line.some(([,, act]) => act)) assert.ok(t.tricks + t.grinds >= 4, `${name} threw ${t.tricks} tricks`);
    });
  });
});

test('a gator of your own that shares a local’s name does not chase them off', () => {
  const map = MAPS.possum;
  const riders = new Riders(build(map.id), map.riders, rng(4));
  const before = riders.list.map((r) => r.name);
  riders.welcome({ id: 'mine', name: before[0] });
  assert.deepEqual(riders.list.map((r) => r.name), before);
});

test('nobody meets themselves: The Gator takes the place of whoever you are', () => {
  let met = 0;
  Object.values(MAPS).filter((m) => m.riders).forEach((map) => {
    const riders = new Riders(build(map.id), map.riders, rng(4));
    const names = () => riders.list.map((r) => r.name);
    const before = names();
    // One after another, with the level still standing.
    ROSTER.forEach((who) => {
      riders.welcome(who);
      const at = before.indexOf(who.name);
      assert.ok(!names().includes(who.name), `${who.name} is in ${map.id} twice`);
      assert.deepEqual(names(), before.map((name, i) => (i === at ? 'The Gator' : name)));
      assert.equal(new Set(names()).size, before.length);
      riders.list.forEach((r, i) => {
        const { kind, look, size = 1, line } = map.riders[i];
        assert.deepEqual([r.kind, r.look, r.size || 1], i === at ? ['gator', undefined, 1] : [kind, look, size], r.name);
        assert.equal(r.line, line);
      });
      if (at < 0) return;
      met += 1;
      if (!map.contest) return;
      const jam = new Contest(map.contest, riders);
      assert.equal(jam.rivals.length, 4);
      jam.rivals[at].points = 900;
      jam.update(100);
      assert.deepEqual(jam.table.slice(0, 2).map((r) => r.name), ['The Gator', 'You']);
      assert.ok(!jam.table.some((r) => r.name === who.name));
      assert.equal(jam.place, 2);
    });
  });
  assert.equal(met, 9, 'four at the jam and five in the sewers');
});
