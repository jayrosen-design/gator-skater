import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { Front, HANDLING, NAMES } from '../js/front.js';
import { Gator } from '../js/gator.js';
import {
  SLOTS, STOCK, lookOf, recipe,
} from '../js/parts.js';
import { ROSTER, STATS } from '../js/roster.js';
import { Skater } from '../js/skater.js';
import { ACTS, CLOSE, STICKS } from '../js/studio.js';
import { World } from '../js/world.js';
import { play } from './helpers.js';

test('nobody falls over showing off on the skater pages', () => {
  const flat = new World('flat', {
    x0: -1e5, z0: -1e5, x1: 1e5, z1: 1e5,
  });
  ROSTER.forEach(({ id, ride }) => ACTS.forEach((act, i) => STICKS.forEach((stick) => {
    const sk = new Skater(flat);
    sk.ride = ride;
    sk.spawn(0, 0, 0, 0);
    let top = 0;
    const log = play(sk, 3, (_, t) => {
      top = Math.max(top, sk.pos.y);
      return act(t, stick) || { y: -1 };
    });
    const what = `${id}, act ${i}, stick ${stick}`;
    assert.ok(!log.some((e) => e.type === 'bail'), `${what}: fell`);
    assert.equal(sk.mode, 'ground', what);
    assert.ok(i === 2 || top > 0.5, `${what}: never left the floor`);
  })));
});

// The front end with nothing on its pages, to turn them.
const pages = (at, rider) => {
  const skip = () => {};
  const none = () => [];
  const front = Object.assign(Object.create(Front.prototype), {
    at,
    rider,
    device: 'touch',
    tabs: [],
    prompt: {},
    el: { dataset: {}, classList: { toggle: skip } },
    scene: { style: { backgroundImage: 'url("img/lake.webp")' } },
    screen: { replaceChildren: skip, querySelector: skip, querySelectorAll: none },
    game: { sound: { play: skip }, save: { data: { skater: 'gator' }, write: skip }, mount: skip },
    home: none,
    skaters: none,
    garage: none,
  });
  return front;
};

test('no poster is left in front of the skater on show', () => {
  ['skaters', 'garage'].forEach((to) => {
    const front = pages('spots');
    front.go(to);
    assert.equal(front.scene.style.backgroundImage, '', to);
  });
});

test('whoever is on show when you leave the skater page is who you ride', () => {
  const left = (id, mine) => {
    const front = pages('skaters', ROSTER.find((r) => r.id === id));
    front.game.save.data.mine = mine;
    front.back();
    return front.game.save.data.skater;
  };
  assert.equal(left('possum'), 'possum');
  assert.equal(left('mine'), 'gator', 'nobody has built that one yet');
  assert.equal(left('mine', {}), 'mine');
});

test('every close-up is of a part there is, on a joint there is', () => {
  const gator = new Gator(null, { ...lookOf(STOCK), lite: 0.4 });
  Object.entries(CLOSE).forEach(([part, { bone }]) => {
    assert.ok(part === 'name' || SLOTS.some((s) => s.id === part), `no slot called ${part}`);
    assert.ok(gator[bone] && gator[bone].isObject3D, `${part}: no joint called ${bone}`);
  });
});

test('the names on offer all fit under a board', () => {
  NAMES.forEach((name) => assert.equal(recipe({ name }).name, name));
});

test('everybody has a portrait, and every bar a label', () => {
  ROSTER.forEach(({ id }) => assert.ok(existsSync(new URL(`../img/skater-${id}.webp`, import.meta.url)), id));
  assert.deepEqual(Object.keys(HANDLING), STATS);
});
