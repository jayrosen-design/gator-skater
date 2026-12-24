import test from 'node:test';
import assert from 'node:assert/strict';
import {
  build, play, rng, spawn,
} from './helpers.js';
import {
  NAME_LENGTH, SLOTS, STOCK, recipe, surprise,
} from '../js/parts.js';
import {
  PLAIN, ROSTER, STATS, rider,
} from '../js/roster.js';
import { RUNS } from '../js/runs.js';
import { Skater } from '../js/skater.js';

test('everybody on the roster is somebody else, and an unknown name gets the gator', () => {
  assert.equal(new Set(ROSTER.map((r) => r.id)).size, ROSTER.length);
  assert.equal(rider('nobody').id, 'gator');
  assert.deepEqual(rider('gator').ride, PLAIN);
});

test('nobody handles so differently that a level breaks', () => {
  ROSTER.forEach(({ name, ride }) => STATS.forEach((k) => {
    assert.ok(ride[k] >= 0.8 && ride[k] <= 1.4, `${name}: ${k} is ${ride[k]}`);
  }));
});

test('nobody is better than anybody else at everything, and every animal is best at something', () => {
  const own = ROSTER.filter((r) => r.id !== 'mine');
  own.forEach((a) => own.filter((b) => b !== a).forEach((b) => {
    assert.ok(STATS.some((k) => a.ride[k] > b.ride[k]), `${b.name} does all that ${a.name} can, and better`);
  }));
  const small = own.filter((r) => r.kind !== 'gator');
  small.forEach((a) => {
    assert.ok(STATS.some((k) => small.every((b) => b.ride[k] <= a.ride[k]) && a.ride[k] > 1), `${a.name} is best at nothing`);
    assert.ok(STATS.some((k) => a.ride[k] < 1), `${a.name} has no weakness`);
  });
});

test('everybody has a line under the name and a story short enough to read', () => {
  ROSTER.forEach(({ name, role, story }) => {
    const words = story.split(/\s+/).length;
    assert.ok(role && role.length < 32, name);
    assert.ok(words >= 15 && words <= 25, `${name}: ${words} words`);
  });
});

// Everybody has to be able to finish everything. Those who handle alike are tried once.
const HANDS = ROSTER.filter((r) => r.id !== 'mine');
const middle = ([x0, x1, z0, z1]) => [(x0 + x1) / 2, (z0 + z1) / 2];

// Rolls at a named gap from behind it, at different speeds, down the middle and to
// either side, and lets go of the button at different moments. How often is it landed? Stops
// counting at `enough`.
const clears = (world, id, ride, enough = Infinity) => {
  const { bounds: b } = world;
  let made = 0;
  world.gaps.filter((g) => g.id === id).forEach(({ from, to }) => {
    const [[ax, az], [bx, bz]] = [middle(from), middle(to)];
    const alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    const way = Math.sign(alongX ? bx - ax : bz - az);
    const yaw = Math.atan2(alongX ? way : 0, alongX ? 0 : way);
    const ends = alongX ? from.slice(0, 2) : from.slice(2);
    const edge = way > 0 ? Math.max(...ends) : Math.min(...ends);
    const wide = alongX ? from[3] - from[2] : from[1] - from[0];
    [0, 0.25, -0.25].forEach((side) => [9, 16].forEach((back) => [7, 10, 13].forEach((speed) => [0.3, 1, 1.8, 2.8].forEach((early) => {
      const [x, z] = alongX ? [edge - way * back, az + side * wide] : [ax + side * wide, edge - way * back];
      const ground = world.sample(x, z, {});
      if (made >= enough || x < b.x0 + 1 || x > b.x1 - 1 || z < b.z0 + 1 || z > b.z1 - 1 || ground.ny < 0.9 || (world.isWater(x, z) && !ground.solid)) return;
      const sk = new Skater(world, rng(3));
      sk.ride = ride;
      sk.spawn(x, ground.h, z, yaw);
      sk.speed = speed * ride.top;
      const log = play(sk, 3.2, (s) => ({ y: 1, jump: s.mode === 'ground' && (edge - (alongX ? s.pos.x : s.pos.z)) * way > early }));
      if (log.some((e) => e.type === 'gap' && e.id === id)) made += 1;
    }))));
  });
  return made;
};

RUNS.flatMap((run) => run.goals.filter((g) => g.type === 'gap').map((g) => [run.map, g])).forEach(([map, goal]) => {
  test(`${map}: everybody can do "${goal.label}"`, () => {
    const world = build(map);
    const gator = clears(world, goal.gap, PLAIN);
    assert.ok(gator >= 3, `the gator only makes it ${gator} times`);
    const enough = Math.ceil(gator * 0.45);
    HANDS.forEach(({ name, ride }) => {
      const made = clears(world, goal.gap, ride, enough);
      assert.ok(made >= enough, `${name} makes it ${made} times to the gator's ${gator}`);
    });
  });
});

// A standing start with only as much floor as a bowl has, straight at the wall.
test('everybody gets up to the lip of every bowl and half pipe, from a standstill', () => {
  let walls = 0;
  ['possum', 'sewers', 'campus', 'depot'].forEach((map) => {
    const world = build(map);
    const high = (ride, wall) => {
      const { sin, cos } = wall;
      const run = wall.d / 2 + 9;
      const [x, z] = [wall.x - sin * run, wall.z - cos * run];
      const sk = new Skater(world, rng(3));
      sk.ride = ride;
      sk.spawn(x, world.sample(x, z, {}).h, z, Math.atan2(sin, cos));
      let top = 0;
      play(sk, 4.5, (s) => {
        top = Math.max(top, s.pos.y);
        return { y: 1, jump: s.mode === 'ground' && Math.hypot(s.pos.x - wall.x, s.pos.z - wall.z) < 4 };
      });
      return top;
    };
    // Those with something else standing in the way of a straight run do not count.
    world.solids.filter((s) => s.type === 'quarter' && high(PLAIN, s) > s.top).forEach((wall) => {
      walls += 1;
      HANDS.forEach(({ name, ride }) => {
        const top = high(ride, wall);
        assert.ok(top > wall.top, `${name} gets ${top.toFixed(1)} m up the ${wall.top.toFixed(1)} m wall at ${wall.x}, ${wall.z} in ${map}`);
      });
    });
  });
  assert.ok(walls >= 8, `only ${walls} walls tried`);
});

test('handling reaches the physics', () => {
  const campus = build('campus');
  const top = (ride) => {
    const sk = spawn(campus, -49, 0, -38, Math.PI / 2);
    sk.ride = { ...PLAIN, ...ride };
    let high = 0;
    play(sk, 3, (s, t) => {
      high = Math.max(high, s.pos.y);
      return { jump: t > 1 && t < 1.5 };
    });
    return high;
  };
  assert.ok(top({ pop: 1.1 }) > top({}) + 0.1);
});

test('a saved gator is always whole, whatever was in the save', () => {
  assert.deepEqual(recipe(null), STOCK);
  assert.deepEqual(recipe({ head: 'no such head', name: '' }), STOCK);
  assert.equal(recipe({ name: '<b>Sir Chompsalot the Third</b>' }).name.length, NAME_LENGTH);
  SLOTS.forEach(({ id, options }) => options.forEach((o) => assert.equal(recipe({ [id]: o.id })[id], o.id)));
});

test('a surprise keeps the name and only uses parts from the bin', () => {
  const it = surprise({ ...STOCK, name: 'Bitey' });
  assert.deepEqual(recipe(it), it);
  assert.equal(it.name, 'Bitey');
});
