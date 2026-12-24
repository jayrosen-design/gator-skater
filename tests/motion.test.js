// How it looks when it moves: what is drawn is even at any frame rate, glides
// over whatever the rules do in one go, and so does the camera.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ChaseCamera } from '../js/camera.js';
import { MAPS } from '../js/maps/index.js';
import { ROSTER, rider } from '../js/roster.js';
import { RUNS } from '../js/runs.js';
import { Skater } from '../js/skater.js';
import { World } from '../js/world.js';
import { Vector3 } from '../vendor/three.module.min.js';
import { build, rng } from './helpers.js';

const KEYS = ['jump', 'flip', 'grab', 'grind'];
const RATES = {
  '60 Hz': () => 1 / 60, '144 Hz': () => 1 / 144, 'uneven frames': (random) => (0.6 + random() * 0.8) / 60,
};
const flat = (lay = () => {}) => {
  const world = new World('flat', {
    x0: -200, x1: 200, z0: -200, z1: 200,
  });
  lay(world);
  return world;
};
const start = (world, speed = 9.5) => {
  const sk = new Skater(world, rng(7));
  sk.speed = speed;
  return sk;
};

// Plays `seconds` at a frame rate. `control(sk, t)` is the held buttons, `see` gets every frame.
const film = (sk, seconds, frame, control, see) => {
  const held = {};
  for (let t = 0; t < seconds;) {
    const dt = frame();
    t += dt;
    const want = control(sk, t);
    const edges = {};
    KEYS.forEach((k) => {
      if (want[k] && !held[k]) edges[`${k}Down`] = true;
      if (!want[k] && held[k]) edges[`${k}Up`] = true;
      held[k] = !!want[k];
    });
    sk.update(dt, {
      state: {
        x: 0, y: 0, spin: 0, ...want, ...held,
      },
      edges,
    });
    see(dt, t);
  }
};
const most = (list, share = 1) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * share)];

Object.entries(RATES).forEach(([name, rate]) => {
  test(`${name}: a steady roll is drawn at a steady pace`, () => {
    const sk = start(flat());
    const random = rng(3);
    const was = sk.view.pos.clone();
    const paces = [];
    film(sk, 1.5, () => rate(random), () => ({}), (dt, t) => {
      if (t > 0.2) paces.push(sk.view.pos.distanceTo(was) / dt / sk.speed);
      was.copy(sk.view.pos);
    });
    assert.ok(most(paces, 0) > 0.95 && most(paces) < 1.05, `${most(paces, 0)} to ${most(paces)} of its speed`);
  });
});

test('rolling along, the skater holds still on the screen', () => {
  Object.entries(RATES).forEach(([name, rate]) => {
    const sk = start(flat());
    const chase = new ChaseCamera(sk.world, true);
    chase.snap(sk);
    const random = rng(3);
    const gaps = [];
    film(sk, 2.5, () => rate(random), () => ({}), (dt, t) => {
      chase.update(sk, dt);
      if (t > 1.5) gaps.push(sk.view.pos.z - chase.camera.position.z);
    });
    const wobble = gaps.slice(2).map((g, i) => Math.abs(g - 2 * gaps[i + 1] + gaps[i]));
    assert.ok(most(wobble) < 0.003, `${name}: ${most(wobble)} m from frame to frame`);
  });
});

test('kerbs, rails and passing trouble are glided over, not jumped', () => {
  const farthest = (world, seconds, control) => {
    const sk = start(world);
    const was = sk.view.pos.clone();
    let real = 0;
    let drawn = 0;
    const at = sk.pos.clone();
    film(sk, seconds, () => 1 / 60, control, () => {
      real = Math.max(real, at.distanceTo(sk.pos));
      drawn = Math.max(drawn, was.distanceTo(sk.view.pos));
      at.copy(sk.pos);
      was.copy(sk.view.pos);
    });
    return { real, drawn, sk };
  };
  const kerb = farthest(flat((w) => w.box(0, 60, 20, 100, 0.3)), 1.6, () => ({ y: 1 }));
  assert.ok(kerb.real > 0.33 && kerb.drawn < 0.23, `kerb: ${kerb.drawn} a frame, of ${kerb.real}`);
  const rail = farthest(flat((w) => w.rail([1, 0.6, 6], [1, 0.6, 40])), 1.2, (s, t) => ({ jump: t < 0.3, grind: t > 0.5 }));
  assert.equal(rail.sk.mode, 'grind');
  assert.ok(rail.real > 0.9 && rail.drawn < 0.35, `rail: ${rail.drawn} a frame, of ${rail.real}`);
  assert.ok(rail.sk.view.pos.distanceTo(rail.sk.pos) < 0.12, 'and it gets there');
});

test('turning about swings the body round instead of flipping it', () => {
  const sk = start(flat());
  const nose = new Vector3();
  const was = new Vector3(0, 0, 1);
  let turned = 0;
  let sharpest = 0;
  // Half a spin and no more: it lands tail first.
  film(sk, 2, () => 1 / 60, (s, t) => ({ jump: t < 0.4, x: t > 0.5 && t < 0.92 ? 1 : 0 }), () => {
    nose.set(Math.sin(sk.switchYaw), 0, Math.cos(sk.switchYaw)).applyQuaternion(sk.view.quat);
    const step = nose.angleTo(was);
    turned += step;
    sharpest = Math.max(sharpest, step);
    was.copy(nose);
  });
  assert.ok(turned > 5, `half a turn in the air, half on the ground: ${turned}`);
  assert.ok(sharpest < 0.6, `${sharpest} radians in one frame`);
});

test('a new start, or a swim back to land, is a clean cut', () => {
  const sk = start(flat((w) => {
    w.isWater = (x, z) => z > 12;
  }));
  sk.spawn(0, 0, 5, 0);
  assert.ok(sk.view.pos.equals(sk.pos));
  sk.speed = 9;
  let far = 0;
  let back = false;
  film(sk, 3, () => 1 / 60, () => ({ y: 1 }), () => {
    if (sk.events.splice(0).some((e) => e.type === 'recover')) back = true;
    if (back) far = Math.max(far, sk.view.pos.distanceTo(sk.pos));
  });
  assert.ok(back && far < 0.2, `drawn ${far} m from where it came out`);
});

// The same keys every time: bends, brakes, ollies, flips, grabs and rails.
const script = (seed) => {
  const random = rng(seed);
  const until = {};
  const next = { x: 0.6, y: 3, jump: 1.2 };
  const want = {};
  let trick = null;
  return (sk, t) => {
    if (t > next.x) {
      want.x = random() < 0.5 ? -1 : 1;
      until.x = t + 0.08 + random() * 0.5;
      next.x = t + 0.35 + random() * 0.9;
    }
    if (t > next.y) {
      want.y = random() < 0.75 ? 1 : -1;
      until.y = t + 0.4 + random() * 1.6;
      next.y = t + 4 + random() * 8;
    }
    if (t > next.jump) {
      want.jump = true;
      until.jump = t + 0.15 + random() * 0.4;
      next.jump = t + 1.6 + random() * 2.6;
      trick = ['flip', 'grab', 'grind', 'grind', 'none'][Math.floor(random() * 5)];
    }
    Object.keys(until).forEach((k) => {
      if (t > until[k]) want[k] = 0;
    });
    const air = t - until.jump;
    return { ...want, [trick]: air > 0.06 && air < (trick === 'grind' ? 1.2 : 0.3) };
  };
};

const shoot = (rate, ride) => {
  const push = [];
  const swing = [];
  let inside = 0;
  Object.keys(MAPS).forEach((id, n) => {
    const world = build(id);
    const sk = new Skater(world, rng(9 + n));
    if (ride) sk.ride = ride;
    sk.spawn(...RUNS.find((r) => r.map === id).spawn);
    const chase = new ChaseCamera(world, false);
    chase.resize(16 / 9);
    chase.snap(sk);
    const { position } = chase.camera;
    const random = rng(77 + n);
    const past = { at: position.clone(), dir: new Vector3(), dt: 1 };
    const [vel, turn, dir, wasVel, wasTurn] = Array.from({ length: 5 }, () => new Vector3());
    const under = {};
    let cut = 0.2;
    film(sk, 25, () => rate(random), script(31 + n), (dt) => {
      const events = sk.events.splice(0);
      if (events.some((e) => e.type === 'land')) chase.shake = 0.6;
      if (events.some((e) => e.type === 'bail')) chase.shake = 1.4;
      if (events.some((e) => e.type === 'recover')) cut = 0.6; // it may have been put somewhere else
      chase.update(sk, dt);
      chase.camera.getWorldDirection(dir);
      vel.copy(position).sub(past.at).divideScalar(dt);
      turn.copy(dir).sub(past.dir).divideScalar(dt);
      cut -= dt;
      if (cut < 0) {
        const mean = (dt + past.dt) / 2;
        push.push(vel.distanceTo(wasVel) / mean);
        swing.push(turn.distanceTo(wasTurn) / mean);
      }
      world.sample(position.x, position.z, under);
      if (under.h > position.y && under.solid.w > 1.2) inside += 1;
      wasVel.copy(vel);
      wasTurn.copy(turn);
      past.at.copy(position);
      past.dir.copy(dir);
      past.dt = dt;
    });
  });
  return { push, swing, inside: inside / push.length };
};

Object.entries(RATES).forEach(([name, rate]) => {
  test(`${name}: the camera never judders, in any level`, () => {
    const { push, swing, inside } = shoot(rate);
    const found = `${most(push, 0.99).toFixed()} and at worst ${most(push).toFixed()} m/s², ${most(swing, 0.99).toFixed()} and at worst ${most(swing).toFixed()} rad/s², inside a wall ${(inside * 100).toFixed(2)}% of the time`;
    if (process.env.SHOW) console.log(name, found);
    assert.ok(most(push, 0.99) < 500 && most(push) < 3000, found);
    assert.ok(most(swing, 0.99) < 90 && most(swing) < 350, found);
    assert.ok(inside < 0.009, found);
  });
});

test('the camera takes the same path at any frame rate', () => {
  // Round and round at ten metres a second, over a gentle swell.
  const sk = start(flat());
  const ride = (t) => {
    sk.speed = 10;
    sk.view.pos.set(8 * (1 - Math.cos(t * 1.25)), 0.3 * Math.sin(t * 2), 8 * Math.sin(t * 1.25));
    sk.view.quat.setFromAxisAngle(new Vector3(0, 1, 0), t * 1.25);
  };
  const end = (hz) => {
    const chase = new ChaseCamera(sk.world, true);
    ride(0);
    chase.snap(sk);
    for (let i = 1; i <= hz * 2; i += 1) {
      ride(i / hz);
      chase.update(sk, 1 / hz);
    }
    return chase.camera.position.clone();
  };
  const smooth = end(240);
  [30, 60, 120].forEach((hz) => assert.ok(end(hz).distanceTo(smooth) < 0.03, `${hz} Hz is ${end(hz).distanceTo(smooth)} m off`));
});

test('a frame that takes no time does no harm', () => {
  const sk = start(flat());
  const chase = new ChaseCamera(sk.world, false);
  chase.snap(sk);
  sk.update(0, { state: {}, edges: {} });
  chase.update(sk, 0);
  chase.update(sk, 1 / 60);
  assert.ok(Number.isFinite(chase.camera.position.length() + sk.view.pos.length() + sk.view.quat.x));
});

test('the camera comes as close as each animal needs to fill the picture', () => {
  const far = Object.fromEntries(ROSTER.map(({ id, ride }) => {
    const sk = start(flat());
    sk.ride = ride;
    const chase = new ChaseCamera(sk.world, true);
    chase.snap(sk);
    return [id, chase.camera.position.distanceTo(sk.view.pos)];
  }));
  Object.entries(far).forEach(([id, d]) => assert.ok(d > far.gator * 0.5 && d < far.gator * 1.6, `${id}: ${d} m`));
  ['snake', 'iguana', 'chomp', 'turtle', 'armadillo'].forEach((id) => assert.ok(far[id] < far.gator * 0.82, `${id} is lost at ${far[id]} m`));
  assert.ok(far.tiny > far.gator * 1.4, `Tiny is cramped at ${far.tiny} m`);
});

['snake', 'tiny'].forEach((id) => {
  test(`${id}: the camera keeps clear of walls and steady, in any level`, () => {
    const { push, swing, inside } = shoot(RATES['60 Hz'], rider(id).ride);
    const found = `${most(push, 0.99).toFixed()} and at worst ${most(push).toFixed()} m/s², ${most(swing).toFixed()} rad/s², inside a wall ${(inside * 100).toFixed(2)}% of the time`;
    if (process.env.SHOW) console.log(id, found);
    assert.ok(most(push, 0.99) < 700 && most(push) < 3500 && most(swing) < 350 && inside < 0.009, found);
  });
});
