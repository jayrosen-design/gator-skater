import test from 'node:test';
import assert from 'node:assert/strict';
import { Gator } from '../js/gator.js';
import {
  LOCALS, NAME_LENGTH, SIZES, SLOTS, STOCK, lookOf, recipe, surprise,
} from '../js/parts.js';
import { ROSTER } from '../js/roster.js';
import { Vector3 } from '../vendor/three.module.min.js';

const RIDING = {
  kicks: [1, 1, 1, 1], trick: null, mode: 'ground', input: { jump: false }, steer: 0, rudder: 0, speed: 7, score: 0, balance: 0, switchYaw: 0, airTime: 0, bailTime: 0,
};
const grow = (mine, lite = 0.4) => new Gator(null, { ...lookOf({ ...STOCK, ...mine }), lite });
const ride = (gator, how = {}, seconds = 1.5) => {
  const sk = { ...RIDING, ...how };
  for (let i = 0; i < seconds * 60; i += 1) gator.update(sk, 1 / 60);
  gator.root.updateMatrixWorld(true);
  return sk;
};
const skins = (gator) => {
  const found = [];
  gator.root.traverse((o) => o.isSkinnedMesh && found.push(o));
  return found;
};
const each = (slots, look) => SLOTS.filter((s) => slots.includes(s.id)).forEach(({ id, options }) => options.forEach((o) => look(id, o.id)));
const ALL = SLOTS.map((s) => s.id);

const sound = (gator, what) => skins(gator).forEach(({ geometry, skeleton }) => {
  Object.entries(geometry.attributes).forEach(([name, { array }]) => assert.ok(array.every(Number.isFinite), `${what}: ${name}`));
  const { array: weights } = geometry.attributes.skinWeight;
  for (let i = 0; i < weights.length; i += 4) {
    const sum = weights[i] + weights[i + 1] + weights[i + 2] + weights[i + 3];
    assert.ok(Math.abs(sum - 1) < 1e-4, `${what}: weights of vertex ${i / 4} come to ${sum}`);
  }
  const { count } = geometry.attributes.position;
  assert.ok(geometry.index.array.every((i) => i < count), `${what}: index`);
  assert.ok(geometry.attributes.skinIndex.array.every((i) => i < skeleton.bones.length), `${what}: bones`);
});

test('every part in the bin builds, and holds together', () => {
  each(ALL, (slot, id) => {
    const gator = grow({ [slot]: id });
    sound(gator, `${slot} ${id}`);
    ride(gator, {}, 0.5);
    gator.root.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite), `${slot} ${id}: ${o.name}`));
    gator.dispose();
  });
});

test('every part in the bin makes a difference', () => {
  // All that decides what a gator looks like, short of drawing it.
  const print = (mine) => {
    const gator = grow(mine);
    const { coat, paint } = gator.look;
    const sum = skins(gator).map(({ geometry: { attributes } }) => ['position', 'color'].map((name) => attributes[name].array.reduce((a, v, i) => a + v * ((i % 97) + 1), 0)));
    gator.dispose();
    return JSON.stringify([sum, coat, paint]);
  };
  SLOTS.forEach(({ id, options }) => {
    const seen = new Set(options.map((o) => print({ [id]: o.id })));
    assert.equal(seen.size, options.length, id);
  });
});

test('hands and feet reach the ground, and the deck, whatever they are', () => {
  const at = new Vector3();
  const want = new Vector3();
  const poses = {
    crouch: { input: { jump: true } },
    kick: { kicks: [0.35, 0.35, 0.35, 0.35] },
    brake: { braking: true },
    method: { mode: 'air', airTime: 0.3, trick: { type: 'grab', def: { pose: 'method' }, t: 0.5 } },
  };
  each(['arms', 'legs'], (slot, id) => Object.entries(poses).forEach(([name, how]) => {
    const gator = grow({ [slot]: id });
    const sk = ride(gator, how);
    gator.legs.forEach((leg, i) => {
      gator.footTarget(leg, i, sk, want);
      const off = gator.rig.worldToLocal(leg.foot.getWorldPosition(at)).distanceTo(want);
      assert.ok(off < 0.025, `${id} ${slot}, ${name}: ${leg.name} is ${off.toFixed(3)} away`);
    });
    gator.dispose();
  }));
});

test('the young have big heads and big eyes for their size, and the old are broad', () => {
  const [young, grown, old] = ['hatchling', 'medium', 'monster'].map((size) => grow({ size }).shape);
  assert.ok(young.head.scale > grown.head.scale * 1.1);
  assert.ok(young.head.eye.size > grown.head.eye.size);
  const girth = ({ body }) => Math.max(...body.table.map((row) => row[2])); // [z, middle, half-width …]
  assert.ok(girth(old) > girth(grown) * 1.03);
});

test('labels fit their buttons, and no slot says the same thing twice', () => {
  SLOTS.forEach(({ id, options }) => {
    options.forEach(({ label }) => assert.ok(label.length <= 14, `${label} is ${label.length} long`));
    ['id', 'label'].forEach((key) => assert.equal(new Set(options.map((o) => o[key])).size, options.length, `${id} ${key}`));
  });
  assert.deepEqual(Object.keys(SIZES), SLOTS.find((s) => s.id === 'size').options.map((o) => o.id));
});

test('any surprise is a whole recipe, and builds', () => {
  let n = 0;
  const random = () => {
    n += 1;
    return (Math.sin(n * 12.9898) * 43758.5453) % 1 / 2 + 0.5;
  };
  for (let i = 0; i < 12; i += 1) {
    const mine = surprise({ ...STOCK, name: 'W'.repeat(NAME_LENGTH) }, random);
    assert.deepEqual(recipe(mine), mine);
    const gator = grow(mine);
    sound(gator, JSON.stringify(mine));
    gator.dispose();
  }
});

test('the locals wear things that exist, and are on the roster', () => {
  Object.entries(LOCALS).forEach(([name, { parts = {}, gear = {} }]) => {
    assert.ok(ROSTER.some((r) => r.name === name), name);
    Object.entries({ ...parts, ...gear }).forEach(([slot, id]) => assert.equal(recipe({ [slot]: id })[slot], id, `${name}: ${slot} ${id}`));
  });
});
