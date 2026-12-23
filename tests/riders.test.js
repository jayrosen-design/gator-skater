// The skating animals: they get round their lines, throw tricks and never get
// stuck, sink or leave.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../js/maps/index.js';
import { Riders } from '../js/riders.js';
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
