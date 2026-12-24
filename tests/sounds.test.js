// The sound effects: everything the game reports has a sound, every sound can be
// played without upsetting the browser, and the desk keeps its limits. How loud
// they are has to be measured in a browser.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import {
  LOOPS, SCENES, floorPlan, sceneAt, underfoot,
} from '../js/ambience.js';
import { Sound } from '../js/audio.js';
import { JOBS } from '../js/jobs.js';
import { MAPS } from '../js/maps/index.js';
import { ROSTER, rider } from '../js/roster.js';
import { RUNS } from '../js/runs.js';
import { LEVELS, SOUNDS, Voice } from '../js/sounds.js';
import { build, spawn } from './helpers.js';

// Just enough of an audio context to see what a sound asks of it.
const fake = () => {
  const ctx = {
    currentTime: 1, sampleRate: 48000, sources: [], destination: {}, state: 'running',
  };
  const number = (v) => assert.ok(Number.isFinite(v), `a setting of ${v}`);
  const param = (value) => {
    const p = { value };
    ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime'].forEach((name) => {
      p[name] = (v, t) => {
        number(v);
        number(t);
        assert.ok(t >= 0, `${name} at ${t}`);
        assert.ok(name !== 'exponentialRampToValueAtTime' || v > 0, `a curve down to ${v}`);
        p.value = v;
      };
    });
    p.cancelScheduledValues = () => {};
    return p;
  };
  const node = (settings = {}) => ({ connect: (to) => to, disconnect() { this.gone = true; }, ...settings });
  const source = (settings) => {
    const s = node({
      start: (t = 0) => { number(t); s.from = t; }, stop: (t) => { number(t); s.to = t; }, ...settings,
    });
    ctx.sources.push(s);
    return s;
  };
  Object.assign(ctx, {
    createGain: () => node({ gain: param(1) }),
    createBiquadFilter: () => node({ frequency: param(350), Q: param(1) }),
    createStereoPanner: () => node({ pan: param(0) }),
    createConvolver: () => node(),
    createDynamicsCompressor: () => node({
      threshold: param(-24), knee: param(30), ratio: param(12), attack: param(0.003), release: param(0.25),
    }),
    createOscillator: () => source({ frequency: param(440) }),
    createBufferSource: () => source({ playbackRate: param(1) }),
    createBuffer: (n, length, rate) => ({ duration: length / rate, getChannelData: () => new Float32Array(length) }),
  });
  return ctx;
};
const desk = () => {
  const sound = new Sound({ sound: true, music: true });
  sound.build(fake());
  // Standing at the origin, looking down -z, so that +x is on the right.
  sound.ears = { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] } };
  return sound;
};

test('everything the game reports has a sound', () => {
  const js = new URL('../js/', import.meta.url);
  const said = new Set();
  readdirSync(js).filter((f) => f.endsWith('.js')).forEach((file) => {
    const code = readFileSync(new URL(file, js), 'utf8');
    if (file === 'skater.js') [...code.matchAll(/this\.emit\('(\w+)'/g)].forEach(([, type]) => said.add(type));
    [...code.matchAll(/(?:sound\.play|events\.push|this\.react)\(\{\s*type: ([^,}]+)/g)].forEach(([, type]) => {
      (type.match(/'\w+'/g) || []).filter((word) => word !== "'home'").forEach((word) => said.add(word.slice(1, -1)));
    });
  });
  assert.ok(said.size > 30, `only ${said.size} kinds of event found`);
  said.forEach((type) => assert.ok(SOUNDS[type], `no sound for ${type}`));
  Object.values(SCENES).forEach(({ calls }) => calls.forEach(([type]) => assert.ok(SOUNDS[type], `no sound for ${type}`)));
  assert.deepEqual(Object.keys(LEVELS).sort(), Object.keys(SOUNDS).sort());
});

test('every sound starts, ends and asks for nothing impossible', () => {
  const kinds = [...new Set(RUNS.flatMap((run) => run.items.map((item) => item.kind)))];
  const events = [
    ...Object.keys(SOUNDS).map((type) => ({ type, item: { kind: 'book' } })),
    ...kinds.map((kind) => ({ type: 'collect', item: { kind }, n: 5 })),
    ...Object.values(JOBS).flat().flatMap(({ id }) => ({ type: 'talk', who: id })),
    ...['flee', 'gawk', 'cheer', 'dodge', 'film', 'officer', undefined].map((kind) => ({ type: 'say', kind, id: 7 })),
    ...['rail', 'beam', 'coping', 'ledge', 'bench', 'log', 'fence'].flatMap((kind) => [{ type: 'grind', kind }, { type: 'release', kind }]),
    ...['concrete', 'brick', 'wood', 'floor', 'metal', 'grass', 'dirt'].flatMap((under) => ['push', 'ollie', 'land'].map((type) => ({ type, under }))),
    ...['flip', 'grab', 'special'].map((kind) => ({ type: 'trick', kind })),
    ...[100, 600, 3000, 20000].map((points) => ({ type: 'bank', points })),
    ...['manhole', 'shaft', 'fence', 'pipe'].map((kind) => ({ type: 'leave', kind })),
    { type: 'bail', reason: 'Splash!' }, { type: 'bail', lost: 900, folk: 6 }, { type: 'recover', folk: 6 },
    ...ROSTER.flatMap(({ ride }) => ['bail', 'hot', 'caught', 'tug', 'free'].map((type) => ({ type, ride }))),
    { type: 'land', impact: 20, clean: 0.2 }, { type: 'bonk', force: 15 }, { type: 'tick', left: 1 },
  ];
  events.forEach((e) => {
    const ctx = fake();
    const v = new Voice(ctx, { duration: 2 }, 1);
    const name = JSON.stringify(e);
    SOUNDS[e.type](v, e);
    assert.ok(v.sources.length, `${name} is silent`);
    assert.equal(v.sources.length, ctx.sources.length, `${name} has a source nobody stops`);
    ctx.sources.forEach((s) => assert.ok(s.from >= 1 && s.to > s.from, `${name} runs from ${s.from} to ${s.to}`));
    assert.ok(v.ends - 1 < 7, `${name} lasts ${v.ends - 1} s`);
  });
});

test('whoever is on the board cries out in their own voice, even with the officer on the other end', () => {
  const pitch = (id, e) => {
    const sound = desk();
    sound.sk = { ...spawn(build('campus'), 0, 0, 34, 0), ride: rider(id).ride };
    const from = sound.ctx.sources.length;
    sound.play(e);
    return sound.ctx.sources.slice(from).find((s) => s.type === 'sawtooth').frequency.value;
  };
  [{ type: 'bail', reason: 'Slam!' }, { type: 'caught', x: 1, z: 1 }].forEach((e) => {
    const [tiny, gator, chomp, turtle, possum] = ['tiny', 'gator', 'chomp', 'turtle', 'possum'].map((id) => pitch(id, e));
    assert.ok(tiny < gator * 0.9 && gator < chomp * 0.9 && chomp < turtle && turtle < possum, `${e.type}: ${[tiny, gator, chomp, turtle, possum]}`);
  });
});

Object.values(MAPS).forEach((map) => {
  test(`${map.id}: wheels and background have a sound everywhere`, () => {
    const world = build(map.id);
    const plan = floorPlan(map);
    const heard = new Set();
    RUNS.filter((run) => run.map === map.id).forEach((run) => {
      const [x, , z] = run.spawn;
      run.items.concat({ x, y: run.spawn[1], z }).forEach((item) => {
        const sk = spawn(world, item.x, item.y, item.z, 0);
        const kind = underfoot(sk, plan);
        assert.ok(LOOPS[kind], `wheels on ${kind}`);
        heard.add(kind);
      });
    });
    assert.ok(heard.size > 1 || map.id === 'sewers', `nothing but ${[...heard]}`);
    world.rooms.forEach((r) => {
      const scene = sceneAt(world, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2);
      assert.ok(scene === null || SCENES[scene], `${r.id} sounds like ${scene}`);
    });
    assert.ok(SCENES[sceneAt(world, 1e4, 1e4)]);
  });
});

test('a sound comes from where it happens', () => {
  const heard = (e) => {
    const sound = desk();
    sound.play(e);
    return sound.voices[0];
  };
  assert.ok(heard({ type: 'bell', x: 12, z: -3 }).end.pan.value > 0.5);
  assert.ok(heard({ type: 'bell', x: -12, z: -3 }).end.pan.value < -0.5);
  assert.equal(heard({ type: 'bell', x: 400, z: 0 }), undefined);
  assert.ok(heard({ type: 'bell', x: 0, z: -40 }).weight < 0.5 * heard({ type: 'bell', x: 0, z: -4 }).weight);
  assert.equal(heard({ type: 'bell' }).weight, 1);
});

test('there is a limit, and the quietest go first', () => {
  const sound = desk();
  const { ctx } = sound;
  for (let i = 0; i < 60; i += 1) {
    ctx.currentTime += 0.05;
    sound.play({ type: 'train' }, 0.5 + (i % 7) * 0.05);
  }
  assert.equal(sound.voices.length, 20);
  sound.play({ type: 'chat' }, 0.1);
  assert.ok(sound.voices.every((v) => v.weight >= 0.5), 'a whisper pushed in');
  sound.play({ type: 'bail' });
  assert.equal(sound.voices.length, 20);
  assert.ok(sound.voices.some((v) => v.weight === 1), 'the bail was not heard');
  const old = sound.voices[0];
  ctx.currentTime += 10;
  sound.play({ type: 'push' });
  assert.equal(sound.voices.length, 1);
  assert.ok(old.end.gone, 'still plugged in after it ended');
});

test('the Sound switch and a sleeping page stay silent', () => {
  const sound = desk();
  sound.settings.sound = false;
  sound.play({ type: 'bail' });
  sound.settings.sound = true;
  sound.asleep = true;
  sound.play({ type: 'bail' });
  sound.asleep = false;
  sound.play({ type: 'nonsense' });
  assert.equal(sound.voices.length, 0);
  sound.play({ type: 'bail' });
  sound.play({ type: 'bail' });
  assert.equal(sound.voices.length, 1);
});
