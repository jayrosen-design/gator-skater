import test from 'node:test';
import assert from 'node:assert/strict';
import { build, play, spawn } from './helpers.js';
import levelSuite from './level-suite.js';

levelSuite('norman');

test('norman: one push carries straight from 13th Street through Opus and the courtyard to the blackboard', () => {
  const sk = spawn(build('norman'), -50, 0, -10, Math.PI / 2);
  const log = play(sk, 14, ({ pos, fwd }) => {
    const turn = Math.atan2(12, -10 - pos.z) - Math.atan2(fwd.x, fwd.z);
    return { x: Math.max(-1, Math.min(1, -Math.sin(turn) * 4)), y: pos.x < 36 ? 1 : -1 };
  });
  assert.ok(!log.some((e) => e.type === 'bail' || e.type === 'bonk'), 'something stands in the way');
  assert.ok(sk.pos.x > 36, `only got as far as x = ${sk.pos.x.toFixed(1)}`);
});
