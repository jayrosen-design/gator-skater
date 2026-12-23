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
