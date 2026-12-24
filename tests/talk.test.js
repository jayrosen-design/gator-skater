// What people shout has to fit whoever is on the board.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Crowd } from '../js/crowd.js';
import { JOBS } from '../js/jobs.js';
import { Officer } from '../js/officer.js';
import { Riders } from '../js/riders.js';
import { ROSTER } from '../js/roster.js';
import { fill } from '../js/talk.js';
import { Traffic } from '../js/traffic.js';
import { rng } from './helpers.js';

// Everything each of them can say about one rider, asked often enough to hear it all.
const heard = (ride) => {
  const random = rng(9);
  const lines = new Set();
  const said = [];
  const hear = () => said.splice(0).forEach(({ text }) => lines.add(text));
  const ask = (cls, own, method, ...args) => {
    for (let i = 0; i < 400; i += 1) {
      cls.prototype[method].call({ random, said, quiet: 0, ...own }, ...args);
      hear();
    }
  };
  ['flee', 'gawk', 'cheer', 'film', 'dodge'].forEach((kind) => [{}, { teacher: true }].forEach((p) => ask(Crowd, { star: ride }, 'say', p, kind, 3)));
  ['bike', 'scooter', 'board', 'near', 'crash'].forEach((kind) => ask(Traffic, {}, 'say', {}, kind, { ride }));
  ['spot', 'miss', 'puff', 'hold', 'dazed'].forEach((kind) => ask(Officer, { prey: ride }, 'say', kind));
  ['cheer', 'pass', 'bail'].forEach((kind) => ask(Riders, { guest: ride }, 'say', {}, kind));
  Object.values(JOBS).flat().forEach((job) => lines.add(fill(job.ask, ride)));
  return [...lines];
};

test('people name the animal they are looking at, and no other', () => {
  const animals = ['gator', 'possum', 'turtle', 'armadillo', 'iguana', 'snake'];
  ROSTER.forEach(({ name, kind, ride }) => {
    assert.equal(ride.kind, kind);
    const lines = heard(ride);
    assert.ok(lines.length > 80, `${name}: only ${lines.length} lines`);
    lines.forEach((line) => assert.ok(!/[{}]|undefined/.test(line), `${name}: ${line}`));
    // Animals who ask for favours talk about themselves, and the officer about gators.
    const about = lines.filter((line) => !/even a gator|trained me for gators/.test(line) && !Object.values(JOBS).flat().some((job) => fill(job.ask, ride) === line));
    animals.filter((a) => a !== kind).forEach((other) => {
      const wrong = about.filter((line) => new RegExp(`\\b${other}`, 'i').test(line));
      assert.deepEqual(wrong, [], `said to ${name}`);
    });
    [`${kind.toUpperCase()}!`, `That was ${/^[AI]/i.test(kind) ? 'AN' : 'A'} ${kind.toUpperCase()}.`, `Freeze, ${kind}!`].forEach((line) => assert.ok(lines.includes(line), `${name} never hears "${line}"`));
  });
});

test('the big ones and the little ones get a line of their own', () => {
  const of = (id) => heard(ROSTER.find((r) => r.id === id).ride);
  assert.ok(of('tiny').includes('So much gator!') && !of('tiny').includes('It is so SMALL.'));
  assert.ok(of('chomp').includes('It is so SMALL.') && !of('chomp').includes('So much gator!'));
  assert.ok(!of('gator').some((line) => ['It is so SMALL.', 'So much gator!'].includes(line)));
});
