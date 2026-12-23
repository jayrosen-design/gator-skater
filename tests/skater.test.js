import test from 'node:test';
import assert from 'node:assert/strict';
import { build, play, spawn } from './helpers.js';

const types = (log) => log.map((e) => e.type);
const campus = build('campus');
const make = (...at) => spawn(campus, ...at);

test('kicks up to cruising speed on brick', () => {
  const sk = make(-49, 0, -38, Math.PI / 2);
  play(sk, 3, () => ({}));
  assert.ok(sk.speed > 8 && sk.speed < 10.5, `speed ${sk.speed}`);
});

test('ollie clears a bench but not a building', () => {
  const sk = make(-49, 0, -38, Math.PI / 2);
  let top = 0;
  play(sk, 4, (s, t) => {
    top = Math.max(top, s.pos.y);
    return { jump: t > 1.5 && t < 2 };
  });
  assert.ok(top > 1.2 && top < 2.2, `apex ${top}`);
});

test('kickflip scores when landed, bails when thrown too late', () => {
  const good = make(-49, 0, -38, Math.PI / 2);
  const a = play(good, 4, (s, t) => ({ jump: t > 1 && t < 1.5, flip: t > 1.55 && t < 1.6 }));
  assert.ok(types(a).includes('bank'), types(a).join());
  assert.equal(good.score, 100);
  const late = make(-49, 0, -38, Math.PI / 2);
  const b = play(late, 3, (s, t) => ({ jump: t > 1 && t < 1.5, flip: s.mode === 'air' && s.vel.y < -4 }));
  assert.ok(types(b).includes('bail'), types(b).join());
  assert.equal(late.score, 0);
});

[['east', 40, Math.PI / 2], ['west', -40, -Math.PI / 2]].forEach(([side, x, yaw]) => {
  test(`${side} quarter pipe launches above the lip and lands back on it`, () => {
    const sk = make(x, 0, -5, yaw);
    sk.speed = 10;
    let top = 0;
    const log = play(sk, 4.5, (s) => {
      top = Math.max(top, s.pos.y);
      return { y: s.mode === 'ground' && s.time < 2 ? 1 : 0 };
    });
    assert.ok(types(log).includes('launch'), types(log).join());
    assert.ok(!types(log).includes('bail'), types(log).join());
    assert.ok(top > 3.6, `apex ${top}`);
    assert.ok(Math.sign(sk.fwd.x) === -Math.sign(x), 'comes back out facing the plaza');
    assert.ok(sk.pos.y < 2.6);
  });
});

test('grinds the flat rail end to end and banks it', () => {
  const sk = make(-16, 0, -37.4, Math.PI / 2);
  sk.speed = 9;
  const log = play(sk, 3.5, (s) => ({
    jump: s.pos.x > -13 && s.pos.x < -8.5 && s.mode === 'ground',
    grind: s.mode === 'air' || s.mode === 'grind',
    x: s.mode === 'grind' ? Math.max(-1, Math.min(1, -s.balance * 4)) : 0,
  }));
  assert.ok(types(log).includes('grind'), types(log).join());
  assert.ok(!types(log).includes('bail'), JSON.stringify(log.filter((e) => e.type === 'bail')));
});

test('library stair gap is makeable from the spawn', () => {
  const sk = make(-28.5, 1.5, -54.5, 0);
  const log = play(sk, 4, (s) => ({ y: 1, jump: s.mode === 'ground' && s.pos.z > -52 && s.pos.z < -46.6 }));
  assert.ok(types(log).includes('gap'), types(log).join());
  assert.ok(!types(log).includes('bail'));
});

test('death roll needs a full special meter', () => {
  const sk = make(-49, 0, -38, Math.PI / 2);
  const run = () => play(sk, 1.8, (s, t) => ({ jump: t > 0.3 && t < 0.8, special: s.mode === 'air' && s.airTime < 0.05 }));
  run();
  assert.equal(sk.score, 0);
  sk.special = 1;
  const log = run();
  assert.ok(log.some((e) => e.type === 'trick' && e.name === 'Death Roll'));
});

test('grass is where the lawn is', () => {
  assert.ok(campus.isGrass(0, 12));
  assert.ok(!campus.isGrass(0, -5));
  assert.ok(!campus.isGrass(0, 40));
});

const lawnless = () => {
  const sk = make(-49, 0, -38, Math.PI / 2);
  sk.speed = 9.5;
  return sk;
};
const heading = (sk) => Math.atan2(sk.fwd.x, sk.fwd.z);

test('steering eases off with speed, and brake plus steer slides round fast', () => {
  const turned = (speed, y) => {
    const sk = lawnless();
    sk.speed = speed;
    const from = heading(sk);
    play(sk, 0.3, () => ({ x: 1, y }));
    return from - heading(sk);
  };
  assert.ok(turned(6, 0) > turned(9.5, 0) && turned(9.5, 0) > turned(14, 0));
  assert.ok(turned(9.5, -1) > turned(9.5, 0) * 1.6, `${turned(9.5, -1)} against ${turned(9.5, 0)}`);
  const sk = lawnless();
  play(sk, 1.2, () => ({ x: 1, y: -1 }));
  assert.ok(sk.speed > 2 && sk.mode === 'ground', `keeps rolling through it at ${sk.speed}`);
});

test('it keeps kicking to stay up to speed, one or two feet at a time', () => {
  const sk = lawnless();
  let most = 0;
  let feet = new Set();
  const speeds = [];
  const kicks = types(play(sk, 4, (s) => {
    const down = s.kicks.filter((k) => k < 1).length;
    most = Math.max(most, down);
    s.kicks.forEach((k, i) => k < 1 && feet.add(i));
    speeds.push(s.speed);
  })).filter((k) => k === 'push').length;
  assert.ok(kicks >= 4 && kicks <= 7, `${kicks} kicks in four seconds`);
  assert.equal(most, 2);
  assert.equal(feet.size, 4, 'every foot gets a turn');
  assert.ok(Math.min(...speeds) > 8.5 && Math.max(...speeds) < 10, `${Math.min(...speeds)} to ${Math.max(...speeds)}`);
  // Round a right-hand bend it is the two on the left that push.
  const bend = lawnless();
  play(bend, 0.6, () => ({ x: 1 }));
  feet = new Set();
  play(bend, 1.6, (s) => {
    s.kicks.forEach((k, i) => k < 0.5 && feet.add(i));
    return { x: 1 };
  });
  assert.deepEqual([...feet].sort(), [0, 2]);
  bend.jump();
  assert.ok(bend.kicks.every((k) => k === 1), 'feet up in the air');
});

test('the tail tightens a hard turn and leaves a gentle one alone', () => {
  const rate = (x) => {
    const sk = lawnless();
    play(sk, 0.4, () => ({ x }));
    const from = heading(sk);
    play(sk, 0.3, () => ({ x }));
    return (from - heading(sk)) / 0.3 / x;
  };
  assert.ok(rate(1) > rate(0.35) * 1.2, `${rate(1)} against ${rate(0.35)}`);
});

test('a jump pressed a touch early pops on landing', () => {
  const pops = (gap) => {
    const sk = lawnless();
    let landing = Infinity;
    const run = (tap) => types(play(sk, 2.2, (s, t) => {
      if (s.mode === 'air' && s.vel.y < 0 && s.pos.y < 0.7 + gap && landing === Infinity) landing = t;
      return { jump: t < 0.1 || (tap && t >= landing && t < landing + 0.05) };
    })).filter((k) => k === 'ollie').length;
    return run(true);
  };
  assert.equal(pops(0), 2, 'just before touching down');
  assert.equal(pops(0.45), 1, 'too early to count');
});

test('a clean landing gains speed, a crooked one loses it', () => {
  const land = (x) => {
    const sk = lawnless();
    let last = 0;
    const log = play(sk, 1.6, (s, t) => {
      last = s.mode === 'air' ? Math.hypot(s.vel.x, s.vel.z) : last;
      return { jump: t < 0.45, x: s.mode === 'air' && s.airTime > 0.72 ? x : 0 };
    });
    return { sk, last, clean: log.find((e) => e.type === 'land').clean };
  };
  const good = land(0);
  assert.ok(good.clean && good.sk.speed > good.last - 0.1, `clean ${good.sk.speed} from ${good.last}`);
  assert.ok(!land(1).clean);
});

test('mashing jump gets the gator up sooner', () => {
  const down = (mash) => {
    const sk = lawnless();
    sk.clip(9);
    let up = 0;
    play(sk, 2, (s, t) => {
      if (!up && s.mode !== 'bail') up = t;
      return { jump: mash && (t * 5) % 1 < 0.5 };
    });
    return up;
  };
  assert.ok(down(true) < 0.95 && down(false) > 1.3, `${down(true)} against ${down(false)}`);
});
