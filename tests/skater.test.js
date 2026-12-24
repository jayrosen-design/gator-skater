import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/world.js';
import { build, play, spawn } from './helpers.js';

const types = (log) => log.map((e) => e.type);
const campus = build('campus');
const make = (...at) => spawn(campus, ...at);

test('kicks up to cruising speed on brick', () => {
  const sk = make(-49, 0, -38, Math.PI / 2);
  play(sk, 3, () => ({}));
  assert.ok(sk.speed > 7 && sk.speed < 8.5, `speed ${sk.speed}`);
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
  const b = play(late, 3, (s, t) => ({ jump: t > 1 && t < 1.5, flip: s.mode === 'air' && s.vel.y < -7 }));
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
  sk.speed = 8;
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
  assert.ok(Math.min(...speeds) > 7 && Math.max(...speeds) < 8.5, `${Math.min(...speeds)} to ${Math.max(...speeds)}`);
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
  const land = (knock) => {
    const sk = lawnless();
    let last = 0;
    let knocked = false;
    const log = play(sk, 1.6, (s, t) => {
      last = s.mode === 'air' ? Math.hypot(s.vel.x, s.vel.z) : last;
      if (s.mode === 'air' && s.vel.y < -8 && !knocked) {
        knocked = true;
        s.fwd.applyAxisAngle(s.up, knock); // too late to straighten out
      }
      return { jump: t < 0.45, y: 1 };
    });
    return { sk, last, clean: log.find((e) => e.type === 'land').clean };
  };
  const good = land(0);
  assert.ok(good.clean && good.sk.speed > good.last - 0.1, `clean ${good.sk.speed} from ${good.last}`);
  const bad = land(0.8);
  assert.ok(!bad.clean && bad.sk.speed < bad.last, `crooked ${bad.sk.speed} from ${bad.last}`);
});

test('letting go of push eases it back to an easy roll, hopping or not', () => {
  [false, true].forEach((hop) => {
    const sk = lawnless();
    sk.speed = 12.5;
    play(sk, 5, (s, t) => ({ jump: hop && t % 1.2 < 0.3 }));
    assert.ok(sk.speed < 9 && sk.speed > 6.5, `${hop ? 'hopping' : 'rolling'} at ${sk.speed}`);
  });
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

// A long jump on open ground. `landing` is when it touches down.
const LEAP = { from: 0.1, to: 0.6 };
const leap = (control) => {
  const sk = lawnless();
  return { sk, log: play(sk, 2.2, (s, t) => ({ jump: t > LEAP.from && t < LEAP.to, ...control(s, t) })) };
};
let landing = 0;
leap((s, t) => {
  if (s.mode === 'air') landing = t;
});
const fell = ({ log }) => types(log).includes('bail');

test('an ollie is landed however long the player leans on the way', () => {
  [0.08, 0.25, 0.45].forEach((hold) => [-1, 1].forEach((x) => {
    for (let until = 0.1; until < 1.4; until += 0.05) {
      const sk = lawnless();
      const log = play(sk, 2.4, (s, t) => ({ y: 1, x: t < hold + until ? x : 0, jump: t < hold }));
      assert.ok(types(log).includes('land') && !fell({ log }), `wound up ${hold} s, leaning ${x} until ${until.toFixed(2)} s after`);
    }
  }));
});

test('up and then straight down is the brake, and grind on landing is still a manual', () => {
  const sk = lawnless();
  const log = play(sk, 1.6, (s, t) => ({ y: t < 0.6 ? 1 : -1 }));
  assert.ok(sk.speed === 0 && !types(log).includes('manual'), `still at ${sk.speed}`);
  assert.ok(types(leap((s, t) => ({ grind: t > landing - 0.1 })).log).includes('manual'));
});

test('it can stop in a bend, stays stopped for a chat, and sets off when asked', () => {
  const at = (control) => {
    const sk = lawnless();
    play(sk, 5, (s, t) => (t < 3 ? { x: 1, y: -1 } : control));
    return sk.speed;
  };
  assert.equal(at({}), 0);
  [{ y: 1 }, { x: 1 }].forEach((go) => assert.ok(at(go) > 3, `${JSON.stringify(go)}: ${at(go)}`));
  const sk = lawnless();
  const from = sk.pos.clone();
  play(sk, 1, () => ({ y: -1 }));
  assert.ok(sk.speed === 0 && sk.pos.distanceTo(from) < 3, `stops in ${sk.pos.distanceTo(from)} m`);
});

test('a flip a few hundredths short of done, or a grab let go as late, is landed', () => {
  const flip = (ago) => leap((s, t) => ({ flip: t > landing - ago && t < landing - ago + 0.05 }));
  assert.ok(!fell(flip(0.14)), 'nearly there');
  assert.ok(fell(flip(0.06)), 'half way round');
  const grab = (late) => leap((s, t) => ({ grab: t > 0.7 && t < landing + late }));
  assert.ok(!fell(grab(0.12)) && grab(0.12).sk.score > 0, 'let go on touching down');
  assert.ok(fell(grab(0.25)), 'never let go');
});

test('a trick pressed just before take-off comes off, but not by rolling off a kerb', () => {
  const thrown = ({ log }) => types(log).includes('trick');
  const flip = (ago) => leap((s, t) => ({ flip: t > LEAP.to - ago && t < LEAP.to - ago + 0.05 }));
  assert.ok(thrown(flip(0.15)) && !fell(flip(0.15)));
  assert.ok(!thrown(flip(0.4)), 'long forgotten');
  const steps = new World('steps', {
    x0: -50, x1: 50, z0: -50, z1: 50,
  });
  steps.box(0, 0, 20, 20, 0.5);
  const sk = spawn(steps, 0, 0.5, 4, 0);
  sk.speed = 9;
  const log = play(sk, 1.5, (s) => ({ flip: s.pos.z > 9 && s.pos.z < 9.8 }));
  assert.ok(sk.pos.y < 0.1 && !thrown({ log }) && !fell({ log }));
});

test('an ollie let go a touch early keeps its wind-up', () => {
  const second = (early) => {
    let top = 0;
    leap((s, t) => {
      if (t > landing + 0.1) top = Math.max(top, s.pos.y);
      return t > LEAP.to ? { jump: t > 0.8 && t < landing - early } : {};
    });
    return top;
  };
  assert.ok(second(0.1) > 1.5 && Math.abs(second(0.1) - second(-0.03)) < 0.1, `${second(0.1)} against ${second(-0.03)}`);
});

test('jump pressed too soon after a fall still gets the gator up at the first chance', () => {
  const sk = lawnless();
  sk.clip(9);
  let up = 0;
  play(sk, 2, (s, t) => {
    if (!up && s.mode !== 'bail') up = t;
    return { jump: t > 0.45 && t < 0.55 };
  });
  assert.ok(up < 0.75, `up at ${up}`);
});

test('grind pressed a touch after landing on a ledge still takes it', () => {
  const ledge = new World('ledge', {
    x0: -50, x1: 50, z0: -50, z1: 50,
  });
  ledge.ledge(0, 20, 0.6, 14, 0.5);
  const after = (late) => {
    const sk = spawn(ledge, 0, 0, 3, 0);
    sk.speed = 9.5;
    let down = Infinity;
    return types(play(sk, 2, (s, t) => {
      if (s.mode === 'ground' && s.pos.z > 13 && down === Infinity) down = t;
      return { jump: t > 0.4 && t < 0.78, grind: t > down + late && t < down + late + 0.2 };
    }));
  };
  assert.ok(after(0.05).includes('grind'));
  assert.ok(!after(0.2).includes('grind') && after(0.2).includes('manual'), 'later than that it is a manual');
});

test('leaning on a wall or a low kerb slides along it without losing speed', () => {
  [4, 0.4, 0.33].forEach((top) => [[5, 1], [15, 1], [30, 0]].forEach(([degrees, lean]) => {
    const street = new World('street', {
      x0: -50, x1: 50, z0: -50, z1: 200,
    });
    street.box(-3, 75, 4, 250, top);
    const sk = spawn(street, -0.4, 0, 0, (-degrees * Math.PI) / 180);
    sk.speed = 9.5;
    let slowest = Infinity;
    const log = play(sk, 1.5, (s) => {
      slowest = Math.min(slowest, s.speed);
      return { x: lean, y: 1 };
    });
    const found = `${top} m at ${degrees} degrees, leaning ${lean}: down to ${slowest}, ${sk.pos.z} m along`;
    assert.ok(slowest > 7.5 && sk.pos.z > 12 && !types(log).includes('bail'), found);
    assert.ok(sk.pos.x > -0.8, `keeps its shoulder out: ${sk.pos.x}`);
  }));
});

test('a corner between two solids lets go of a gator that steers into it', () => {
  const nook = new World('nook', {
    x0: -50, x1: 50, z0: -50, z1: 50,
  });
  nook.box(-17.65, -28, 33.3, 0.6, 12);
  nook.box(2, -30.6, 12, 4.6, 0.9);
  const sk = spawn(nook, -0.943, 0, -28.299, -Math.PI / 2);
  sk.speed = 12;
  sk.steer = 0.8;
  play(sk, 1, () => ({ x: 0.8, y: 1 }));
  assert.ok(Math.hypot(sk.pos.x + 0.943, sk.pos.z + 28.299) > 1, `still at ${sk.pos.x}, ${sk.pos.z}`);
});

test('ramps have no slit between them and their decks', () => {
  // Turned like this, the two edges miss each other by a rounding error.
  [0, Math.PI / 2, -Math.PI / 2, Math.PI, 0.7].forEach((yaw) => [-10.4, 3.3, 27.1].forEach((x) => {
    const bowl = new World('bowl', {
      x0: -60, x1: 60, z0: -60, z1: 60,
    });
    bowl.quarter(x, 22, 20, 4.2, yaw);
    const [{ a, dir, len }] = bowl.rails;
    for (let s = 0; s < len; s += 0.25) {
      const { h } = bowl.sample(a[0] + dir[0] * s, a[2] + dir[2] * s, {});
      assert.ok(h > a[1] - 0.1, `ground at ${h} under the coping at ${a[1]}`);
    }
  }));
});

test('a slide turn comes on and goes off without a lurch', () => {
  const sk = lawnless();
  let was = heading(sk);
  let rate = 0;
  let lurch = 0;
  play(sk, 1.6, (s, t) => {
    const now = (Math.atan2(Math.sin(heading(s) - was), Math.cos(heading(s) - was))) * 60;
    if (t > 0.4) lurch = Math.max(lurch, Math.abs(now - rate));
    rate = now;
    was = heading(s);
    return { x: 1, y: t > 0.6 && t < 1.1 ? -1 : 0 };
  });
  assert.ok(lurch < 1, `turning rate jumps by ${lurch} radians a second`);
});
