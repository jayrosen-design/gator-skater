// The small animals' bodies: paws stand on the deck, kicks reach the ground, and
// nothing is posed out of all shape.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../vendor/three.module.min.js';
import { deckAt } from '../js/limbs.js';
import { Critter } from '../js/rides.js';
import { Skater } from '../js/skater.js';

const KINDS = ['possum', 'turtle', 'armadillo', 'iguana', 'snake'];
const DT = 1 / 60;
const flat = { grade: 0, sample: () => ({ h: 0 }) };

// One of them, held for a second in the state `is`, on a board that stays put.
function pose(kind, is, frames = 60) {
  const model = new Critter(kind, 1, false, true);
  const sk = new Skater(flat);
  sk.world = null;
  Object.assign(sk, { mode: 'ground', speed: 7, kicks: [1, 1, 1, 1] }, is);
  for (let i = 0; i < frames; i += 1) model.update(sk, DT);
  model.root.updateMatrixWorld(true);
  return { model, sk };
}

// Every corner of its skin, in metres of its own size, from under the wheels.
function skin({ root, frame: { mesh } }) {
  const count = mesh.geometry.attributes.position.count;
  return Array.from({ length: count }, (_, i) => mesh.localToWorld(mesh.getVertexPosition(i, new Vector3())).divideScalar(root.scale.x));
}
const low = (list) => list.reduce((y, p) => Math.min(y, p.y), 1e9);

for (const kind of KINDS) {
  test(`${kind}: coasts with everything on the board, and nothing hanging through it`, () => {
    const { model } = pose(kind, {});
    const over = skin(model).filter((p) => Math.abs(p.x) < 0.145 && Math.abs(p.z) < 0.46);
    const gap = over.map((p) => p.y - deckAt(p.x, p.z));
    const least = Math.min(...gap);
    assert.ok(least > -0.03 && least < 0.015, `it comes within ${least.toFixed(3)} of the deck`);
    if (kind === 'snake') return;
    model.frame.legs.forEach((leg, i) => {
      const { x, z } = leg.at.clone().multiplyScalar(model.frame.build.scale);
      assert.ok(Math.abs(x) < 0.14 && Math.abs(z) < 0.45, `paw ${i} stands at ${x.toFixed(2)}, ${z.toFixed(2)}, off the deck`);
    });
  });

  [0, 1, 2, 3].forEach((foot) => test(`${kind}: kick ${foot} touches the ground on its own side`, () => {
    const kicks = [1, 1, 1, 1];
    kicks[foot] = 0.45;
    const { model } = pose(kind, { kicks, pushing: true });
    const all = skin(model);
    const side = foot % 2 ? -1 : 1;
    const outside = all.filter((p) => p.x * side > 0.17);
    assert.ok(low(outside) < 0.02, `it stops ${low(outside).toFixed(3)} short`);
    assert.ok(low(all) > -0.035, `it goes ${(-low(all)).toFixed(3)} into the ground`);
    const other = all.filter((p) => p.x * side < -0.17 && p.z > -0.5);
    assert.ok(!other.length || low(other) > 0.05, 'the other side kicks too');
  }));

  test(`${kind}: every pose holds together`, () => {
    const air = { mode: 'air', airTime: 0.4, jumped: true };
    const poses = {
      crouch: { input: { jump: true } },
      brake: { braking: true },
      bend: { steer: 1, rudder: 1 },
      rail: { mode: 'grind', grind: { style: '50' }, balance: 0.8 },
      manual: { manual: { t: 1 }, balance: -0.8 },
      idle: { speed: 0 },
      flip: { ...air, trick: { type: 'flip', def: { turns: [0, 0.5, 1] }, t: 0.2, duration: 0.42 } },
      special: { ...air, trick: { type: 'special', def: {}, t: 0.3, duration: 0.78 } },
      ...Object.fromEntries(['indy', 'melon', 'method', 'chomp', 'tail'].map((id) => [id, { ...air, trick: { type: 'grab', def: { pose: id }, t: 0.3 } }])),
      ...Object.fromEntries([0.1, 0.3, 0.6, 0.9, 1.2].map((t) => [`bail ${t}`, { mode: 'bail', bailTime: t }])),
    };
    const shapes = Object.entries(poses).map(([name, is]) => {
      const { model } = pose(kind, is, 40);
      const all = skin(model);
      const far = all.reduce((d, p) => Math.max(d, p.length()), 0);
      assert.ok(far < 1.75, `${name}: a part of it is ${far} m away`); // the iguana's tail is long
      return [name, all];
    });
    // The five grabs have to look like five grabs.
    const grabs = shapes.filter(([name]) => ['indy', 'melon', 'method', 'chomp', 'tail'].includes(name));
    grabs.forEach(([a, one], i) => grabs.slice(i + 1).forEach(([b, two]) => {
      const mean = one.reduce((sum, p, n) => sum + p.distanceTo(two[n]), 0) / one.length;
      assert.ok(mean > 0.05, `${a} and ${b} are the same but for ${mean.toFixed(3)} m`);
    }));
  });

  test(`${kind}: is back on the board, right way up, by the time it can skate again`, () => {
    const { model } = pose(kind, {});
    const rest = skin(model);
    const sk = Object.assign(new Skater(flat), { world: null, speed: 7 });
    for (let t = 0; t < 1.35; t += DT) model.update(Object.assign(sk, { mode: 'bail', bailTime: t }), DT);
    for (let i = 0; i < 12; i += 1) model.update(Object.assign(sk, { mode: 'ground' }), DT);
    model.root.updateMatrixWorld(true);
    const off = skin(model).reduce((d, p, i) => d + p.distanceTo(rest[i]), 0) / rest.length;
    assert.ok(off < 0.12, `on average ${off.toFixed(3)} m from where it sat before`);
  });
}
