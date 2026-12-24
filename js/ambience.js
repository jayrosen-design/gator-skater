// What a place sounds like: what the wheels are on, the loops that play for as
// long as something lasts, and what goes on in the background of each level.
import { PAVING } from './ground.js';
import { Voice } from './sounds.js';

// ---------------------------------------------------------------- underfoot
const inRect = (x, z, [x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1;
const nearLine = (x, z, points, half) => points.some(([bx, bz], i) => {
  if (!i) return false;
  const [ax, az] = points[i - 1];
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t) < half;
});
const inShape = (x, z, points) => points.reduce((inside, [ax, az], i) => {
  const [bx, bz] = points[(i + 1) % points.length];
  return (az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !inside : inside;
}, false);

// Every map paints its own ground: grass, brick and concrete, one on top of the
// other. The same brush strokes say what is under the wheels.
export function floorPlan(map) {
  const marks = [];
  map.mask({
    ...PAVING,
    GRASS: 'grass',
    BRICK: 'brick',
    CONC: 'concrete',
    WATER: 'water',
    rect: (x0, z0, x1, z1, kind) => marks.unshift([kind, (x, z) => inRect(x, z, [x0, z0, x1, z1])]),
    line: (points, width, kind) => marks.unshift([kind, (x, z) => nearLine(x, z, points, width / 2)]),
    shape: (points, kind) => marks.unshift([kind, (x, z) => inShape(x, z, points)]),
    disc: (cx, cz, r, kind) => marks.unshift([kind, (x, z) => Math.hypot(x - cx, z - cz) < r]),
  });
  return (x, z) => {
    for (let i = 0; i < marks.length; i += 1) if (marks[i][1](x, z)) return marks[i][0];
    return 'grass';
  };
}

const METAL = /car|truck|container|slide|engine|tender|pumps/i;
const WOODEN = /boards|stage|bench|table|counter|crate|desk|shelf|canoe|log|boat|plinth|case|scaffold|flatcar|bleachers|dummy/i;
const SOFT = /bed|hedge|moss|mud|mound/i;

// What the board is on: one of the wheel loops below.
export function underfoot(sk, plan) {
  const { solid } = sk.surface;
  const { x, z } = sk.pos;
  if (solid && solid.look !== 'ground') {
    const look = solid.look || '';
    if (look === 'stairs') return 'brick'; // one edge after another
    if (METAL.test(look)) return 'metal';
    if (solid.mat === 'wood' || WOODEN.test(look)) return 'wood';
    return SOFT.test(look) ? 'dirt' : 'concrete';
  }
  if (sk.onGrass) return 'grass';
  const room = sk.world.roomAt(x, z);
  if (room && !room.open && !room.bare && sk.world.id !== 'sewers') return 'floor';
  const kind = plan(x, z);
  return kind === 'brick' || kind === 'concrete' ? kind : 'dirt';
}

// --------------------------------------------------------------------- loops
// Drawn once each at an even loudness, then played round and round. The wheels
// are drawn at 10 metres a second and sped up or slowed down from there.
const wander = (v, dur, rate, depth) => { // an uneven hand on the volume
  const { ctx } = v;
  const s = ctx.createBufferSource();
  s.buffer = v.buffer;
  s.loop = true;
  const slow = v.filter('lowpass', rate, 0.5);
  const g = ctx.createGain();
  g.gain.value = depth * Math.sqrt(ctx.sampleRate / rate) * 0.9;
  s.connect(slow).connect(g).connect(v.out.gain);
  v.begin(s, 0, dur);
};
const steady = { hold: 1, rise: 0.01 };
const bed = (v, dur, layers) => layers.forEach(([freq, q, gain, type = 'bandpass']) => v.noise(dur, gain, freq, { ...steady, q, type }));
const ticks = (v, dur, n, freq, gain) => {
  for (let i = 0; i < n; i += 1) {
    v.noise(0.006 + Math.random() * 0.01, gain * Math.random(), freq * (0.6 + Math.random()), { at: 0.12 + Math.random() * (dur - 0.3), q: 1.4 });
  }
};
const LOOP = 2.5; // seconds
// Both axles over a joint, `n` joints to the loop.
const joints = (v, dur, n, gain, low, high) => {
  for (let i = 0; i < n; i += 1) {
    [0, 0.055].forEach((lag, k) => {
      const at = ((i + 0.5) * LOOP) / n + lag;
      v.noise(0.022, gain * (k ? 0.75 : 1), high, { at, q: 0.9 });
      v.tone(low, 0.04, gain * (k ? 0.5 : 0.75), { at, to: low * 0.6 });
    });
  }
};

export const LOOPS = {
  concrete: (v, d) => {
    bed(v, d, [[620, 0.7, 1, 'lowpass'], [1700, 0.7, 0.4]]);
    ticks(v, d, 40, 2600, 0.8);
    wander(v, d, 7, 0.16);
  },
  brick: (v, d) => {
    bed(v, d, [[520, 0.7, 0.8, 'lowpass']]);
    v.noise(d, 0.8, 900, { ...steady, q: 0.8, rough: 44 }); // the buzz of every single brick
    joints(v, d, 20, 1.5, 210, 1500);
  },
  wood: (v, d) => {
    bed(v, d, [[175, 2.4, 1.6], [430, 3, 1], [980, 2, 0.35]]);
    joints(v, d, 5, 1.6, 130, 520);
    wander(v, d, 9, 0.2);
  },
  floor: (v, d) => {
    bed(v, d, [[480, 0.7, 0.7, 'lowpass'], [820, 1.6, 0.5], [270, 9, 1.4]]);
    joints(v, d, 10, 0.35, 260, 1900);
  },
  metal: (v, d) => {
    bed(v, d, [[300, 0.7, 0.8, 'lowpass'], [610, 14, 2], [1430, 18, 1.7], [2750, 16, 1]]);
    ticks(v, d, 30, 3000, 0.8);
    wander(v, d, 11, 0.25);
  },
  grass: (v, d) => {
    bed(v, d, [[330, 0.7, 1, 'lowpass'], [2700, 0.6, 0.22]]);
    wander(v, d, 9, 0.4);
  },
  dirt: (v, d) => {
    bed(v, d, [[420, 0.7, 1, 'lowpass'], [1500, 0.6, 0.18]]);
    ticks(v, d, 110, 2200, 1.3);
    wander(v, d, 8, 0.25);
  },
  // Grinds and slides
  rail: (v, d) => {
    bed(v, d, [[1180, 28, 3], [2130, 36, 3.2], [3470, 40, 3], [5230, 36, 2.4], [3000, 0.8, 0.45], [420, 1, 0.3]]);
    wander(v, d, 16, 0.4);
  },
  coping: (v, d) => {
    bed(v, d, [[640, 18, 2.6], [1370, 22, 2.6], [2650, 24, 2], [900, 0.8, 0.7]]);
    joints(v, d, 6, 1.3, 300, 1700);
    wander(v, d, 16, 0.35);
  },
  stone: (v, d) => {
    bed(v, d, [[1250, 0.6, 0.8], [430, 1, 0.8], [3300, 0.8, 0.25]]);
    ticks(v, d, 120, 2000, 2);
    wander(v, d, 20, 0.45);
  },
  timber: (v, d) => {
    bed(v, d, [[320, 4, 1.8], [740, 5, 1.5], [1480, 2.5, 0.5]]);
    ticks(v, d, 40, 800, 2);
    wander(v, d, 24, 0.6);
  },
  skid: (v, d) => {
    bed(v, d, [[1040, 8, 2], [2120, 10, 1.4], [700, 0.8, 0.4]]);
    wander(v, d, 40, 0.6);
  },
  // Seven people who will not stop talking.
  babble: (v, d) => {
    for (let i = 0; i < 7; i += 1) {
      const pitch = 95 + i * 24;
      let at = Math.random() * -0.2; // caught in the middle of a word
      while (at < d) {
        const dur = 0.12 + Math.random() * 0.2;
        const p = pitch * (0.88 + Math.random() * 0.3);
        const mouth = ['ah', 'oh', 'eh', 'ee', 'uh'][Math.floor(Math.random() * 5)];
        v.sing([p, p * 0.94], dur, 0.3 + Math.random() * 0.4, [mouth], {
          at: Math.max(0, at), rise: 0.02, breath: 0, hold: 1,
        });
        at += dur + (Math.random() < 0.2 ? 0.35 : 0.03);
      }
    }
  },
};

const RATE = 32000;
const FADE = 0.1;
const LEVEL = 0.1;
const CHATTER = 4; // seconds of talk, or the same words come round too soon

// Draws one of the loops, away from the thread the game runs on, and folds its
// tail over its head so that the join cannot be heard.
export async function bake(name, noise) {
  const seconds = name === 'babble' ? CHATTER : LOOP;
  const length = seconds + FADE;
  const ctx = new OfflineAudioContext(1, Math.ceil(length * RATE), RATE);
  const v = new Voice(ctx, noise, 0, 0);
  v.out.connect(ctx.destination);
  LOOPS[name](v, length);
  const drawn = (await ctx.startRendering()).getChannelData(0);
  const size = seconds * RATE;
  const fade = FADE * RATE;
  const buffer = ctx.createBuffer(1, size, RATE);
  const d = buffer.getChannelData(0);
  d.set(drawn.subarray(0, size));
  for (let i = 0; i < fade; i += 1) {
    const k = i / fade;
    d[i] = drawn[i] * Math.sqrt(k) + drawn[size + i] * Math.sqrt(1 - k);
  }
  let sum = 0;
  for (let i = 0; i < size; i += 1) sum += d[i] * d[i];
  const k = LEVEL / Math.sqrt(sum / size);
  for (let i = 0; i < size; i += 1) d[i] *= k;
  return buffer;
}

// The echo of the rooms in a level: noise that dies away, the top of it first.
export const ECHOES = {
  stadium: [0.8, 4600], norman: [0.7, 5200], museum: [1.3, 4200], sewers: [2, 3000],
};
export function echo([seconds, bright], noise, rate) {
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
  const sides = ctx.createChannelMerger(2);
  sides.connect(ctx.destination);
  [0, 1].forEach((side) => {
    const v = new Voice(ctx, noise, 0, 0);
    v.out.connect(sides, 0, side);
    v.noise(seconds, 0.6, bright, {
      type: 'lowpass', to: 500, q: 0.5, rise: 0.012,
    });
    [0.011, 0.019, 0.031, 0.043].forEach((at, i) => v.noise(0.004, 1.6 - i * 0.3, 1800, { at: at + side * 0.004, q: 0.5 })); // the nearest walls
  });
  return ctx.startRendering();
}

// -------------------------------------------------------------------- places
// `low` is [pitch, level] of the rumble or the air in a room, `high` is [pitch,
// sharpness, level, flutter a second] of leaves, water or insects, `hum` the
// lights, `crowd` [brightness, level] of people talking. `calls` are [sound,
// about how often in seconds, level]. `echo` is how much of the room comes back,
// and `stands` are for people who watch: the better the skating, the louder.
export const SCENES = {
  campus: {
    low: [240, 0.08], high: [3000, 0.5, 0.019, 0.3], crowd: [1100, 0.056], calls: [['bird', 5, 0.5], ['chat', 9, 0.4], ['caw', 31, 0.25], ['toll', 48, 0.35]],
  },
  stadium: {
    stands: true, low: [300, 0.112], high: [1500, 0.5, 0.025, 0.2], crowd: [1500, 0.15], calls: [['whistle', 21, 0.12], ['chant', 15, 0.4], ['chat', 13, 0.3]],
  },
  concourse: {
    stands: true, low: [180, 0.15], crowd: [650, 0.163], calls: [['chant', 17, 0.2], ['chat', 8, 0.4]], echo: 0.35,
  },
  norman: {
    low: [220, 0.064], high: [3400, 0.5, 0.022, 0.4], crowd: [1000, 0.04], calls: [['bird', 4, 0.6], ['chat', 14, 0.35]],
  },
  hallway: {
    low: [150, 0.096], hum: 0.016, crowd: [700, 0.048], calls: [['heels', 12, 0.35], ['chat', 11, 0.3]], echo: 0.32,
  },
  cafe: {
    low: [170, 0.096], hum: 0.013, crowd: [1500, 0.16], calls: [['cups', 3, 0.5], ['chat', 6, 0.5]], echo: 0.2,
  },
  lake: {
    low: [320, 0.096], high: [4300, 5, 0.048, 13], calls: [['frog', 4, 0.55], ['cricket', 4, 0.35], ['bats', 9, 0.4], ['ripple', 7, 0.4], ['bird', 17, 0.3]],
  },
  grounds: {
    low: [240, 0.08], high: [3000, 0.5, 0.019, 0.3], crowd: [1000, 0.032], calls: [['bird', 5, 0.5], ['chat', 14, 0.35]],
  },
  museum: {
    low: [130, 0.144], hum: 0.008, crowd: [600, 0.04], calls: [['heels', 10, 0.35], ['chat', 16, 0.2]], echo: 0.36,
  },
  jungle: {
    low: [420, 0.08], high: [5200, 3, 0.035, 21], calls: [['jungle', 3.5, 0.45], ['drip', 5, 0.4], ['cricket', 8, 0.25], ['bird', 9, 0.4]], echo: 0.12,
  },
  sewers: {
    low: [75, 0.48], high: [900, 0.7, 0.029, 0.5], calls: [['drip', 1.7, 0.6], ['ripple', 9, 0.4], ['session', 14, 0.2]], echo: 0.5,
  },
  depot: {
    low: [260, 0.08], high: [1300, 0.6, 0.04, 0.6], crowd: [1000, 0.032], calls: [['bird', 6, 0.5], ['quack', 11, 0.45], ['ripple', 7, 0.45], ['train', 46, 0.3], ['chat', 15, 0.3]],
  },
  possum: {
    stands: true, low: [220, 0.062], high: [4500, 6, 0.037, 16], crowd: [1500, 0.125], calls: [['cricket', 4, 0.35], ['session', 5, 0.35], ['chant', 19, 0.3], ['chat', 9, 0.35], ['frog', 17, 0.2]],
  },
};

const INSIDE = {
  norman: (room) => (room.id === 'opus' ? 'cafe' : 'hallway'),
  museum: (room) => (room.open ? 'jungle' : 'museum'),
  stadium: () => 'concourse',
};

// The scene somewhere in a level, or null in a doorway, which is neither here
// nor there.
export function sceneAt(world, x, z) {
  const room = world.roomAt(x, z);
  if (room && room.id === 'door') return null;
  if (room && INSIDE[world.id]) return INSIDE[world.id](room);
  return world.id === 'museum' ? 'grounds' : world.id;
}
