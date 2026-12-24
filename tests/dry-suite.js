// Water you can only reach by jumping. For the levels with a lake or a pond.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Skater } from '../js/skater.js';
import { build, play, rng } from './helpers.js';

export default (id) => test(`${id}: whoever never jumps never gets wet`, () => {
  const world = build(id);
  const random = rng(17);
  const { bounds: b } = world;
  const at = {};
  const wet = [];
  let runs = 0;
  while (runs < 300) {
    const [x, z] = [b.x0 + 1 + random() * (b.x1 - b.x0 - 2), b.z0 + 1 + random() * (b.z1 - b.z0 - 2)];
    // From anywhere on the paths and the grass, a third of a minute each.
    if (!world.sample(x, z, at).solid && !world.isWater(x, z)) {
      runs += 1;
      const sk = new Skater(world, random);
      sk.spawn(x, 0, z, random() * 2 * Math.PI);
      sk.speed = 7;
      let lean = 0;
      let last = [x, z];
      play(sk, 20, (s) => {
        if (random() < 0.03) lean = Math.round(random() * 2.4 - 1.2);
        if (s.mode === 'ground') last = [s.pos.x, s.pos.z];
        return { x: lean, y: runs % 2 };
      }).forEach((e) => {
        if (e.type === 'splash') wet.push(`from ${x.toFixed(0)}, ${z.toFixed(0)}, last dry near ${last.map((v) => v.toFixed(0))}`);
      });
    }
  }
  assert.deepEqual(wet, []);
});
