// Every sound in the game that is not a loop, written as a recipe: what is hit,
// scraped, blown or sung, and when. All of it is worked out as it plays.
import { PLAIN } from './roster.js';

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// How things ring when struck: [times the base pitch, loudness, seconds].
const WOOD = [[1, 1, 0.11], [2.3, 0.6, 0.07], [3.9, 0.35, 0.045], [6.1, 0.2, 0.03]];
const STEEL = [[1, 0.8, 0.42], [2.76, 0.7, 0.32], [5.4, 0.45, 0.2], [8.93, 0.25, 0.12]];
const TRUCK = [[1, 0.8, 0.07], [1.52, 0.6, 0.06], [2.63, 0.5, 0.04]];
const CHINA = [[1, 1, 0.24], [2.32, 0.5, 0.16], [4.25, 0.35, 0.09]];
const BELL = [[0.5, 0.45, 3], [1, 0.8, 2.6], [1.19, 0.4, 2], [2, 0.5, 1.7], [2.74, 0.25, 1.1], [4.1, 0.12, 0.6]];

// The first three resonances of a mouth.
const VOWELS = {
  ah: [740, 1180, 2600], oh: [540, 880, 2500], oo: [320, 820, 2300], ee: [300, 2250, 3000], eh: [550, 1800, 2550], uh: [620, 1150, 2400],
};

// One sound as it plays: a few sources, all of them into `out`.
export class Voice {
  constructor(ctx, noise, t, loose = 0.05) {
    this.ctx = ctx;
    this.buffer = noise;
    this.t = t;
    this.ends = t;
    this.sources = [];
    this.bend = 1 + rand(-loose, loose); // no two hits quite the same
    this.force = 1; // for the parts that follow
    this.out = ctx.createGain();
  }

  begin(source, t, dur) {
    source.start(t, source.buffer ? Math.random() * 1.5 : undefined);
    source.stop(t + dur);
    this.sources.push(source);
    this.ends = Math.max(this.ends, t + dur);
  }

  // A volume that goes up in `rise` seconds, then away to nothing. `hold` is how
  // much of the time it stays up first; 1 is until the end. `rough` flutters it.
  swell(t, dur, level, rise, hold, rough) {
    const gain = level * this.force;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + rise);
    if (hold) g.gain.setValueAtTime(gain, t + Math.max(rise, dur * hold - 0.02));
    if (hold === 1) g.gain.linearRampToValueAtTime(0, t + dur);
    else g.gain.exponentialRampToValueAtTime(gain * 0.001, t + dur);
    if (rough) {
      const flutter = this.ctx.createGain();
      this.shake(flutter.gain, rough, 0.6, t, dur);
      g.connect(flutter).connect(this.out);
    } else g.connect(this.out);
    return g;
  }

  filter(type, freq, q) {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = Math.min(freq, this.ctx.sampleRate * 0.45);
    f.Q.value = q;
    return f;
  }

  // Shakes a setting `rate` times a second by up to `depth`.
  shake(param, rate, depth, t, dur) {
    const o = this.ctx.createOscillator();
    o.frequency.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = depth;
    o.connect(g).connect(param);
    this.begin(o, t, dur);
  }

  // Filtered noise: scrapes, whooshes, the crack at the front of a hit.
  noise(dur, gain, freq, {
    type = 'bandpass', q = 1, to = freq, at = 0, rise = 0.001, hold = 0, rough = 0,
  } = {}) {
    const t = this.t + at;
    const s = this.ctx.createBufferSource();
    s.buffer = this.buffer;
    s.loop = true;
    const bend = this.bend * rand(0.95, 1.05);
    const f = this.filter(type, freq * bend, q);
    if (to !== freq) {
      f.frequency.setValueAtTime(freq * bend, t);
      f.frequency.exponentialRampToValueAtTime(to * bend, t + dur);
    }
    s.connect(f).connect(this.swell(t, dur, gain * rand(0.85, 1.15), rise, hold, rough));
    this.begin(s, t, dur + 0.01);
  }

  tone(freq, dur, gain, {
    type = 'sine', to = freq, at = 0, rise = 0.003, hold = 0, wobble, rough = 0, soft = 0,
  } = {}) {
    const t = this.t + at;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq * this.bend, t);
    if (to !== freq) o.frequency.exponentialRampToValueAtTime(to * this.bend, t + dur);
    if (wobble) this.shake(o.frequency, wobble[0], freq * wobble[1], t, dur);
    const g = this.swell(t, dur, gain, rise, hold, rough);
    if (soft) o.connect(this.filter('lowpass', soft, 0.7)).connect(g);
    else o.connect(g);
    this.begin(o, t, dur + 0.01);
  }

  // Something solid, struck.
  strike(freq, shape, gain, { at = 0, ring = 1 } = {}) {
    const f = freq * rand(0.96, 1.04);
    shape.filter(([k]) => f * k < 15000).forEach(([k, loud, dur]) => this.tone(f * k, dur * ring, gain * loud * rand(0.7, 1.1), { at, rise: 0.001 }));
  }

  // A tune: midi notes, `gap` seconds apart.
  notes(list, gap, dur, gain, opts = {}) {
    this.bend = 1;
    list.forEach((n, i) => this.tone(hz(n), dur, gain, { type: 'triangle', ...opts, at: (opts.at || 0) + i * gap }));
  }

  // A throat: a buzz and some breath, shaped by a mouth moving between vowels.
  // `size` is that of the head: smaller heads ring higher.
  sing(pitches, dur, gain, vowels, {
    at = 0, breath = 0.15, rough = 0, size = 1, rise = 0.03, hold = 0.5, type = 'sawtooth',
  } = {}) {
    const t = this.t + at;
    const { ctx } = this;
    const from = VOWELS[vowels[0]];
    const last = VOWELS[vowels[vowels.length - 1]];
    const throat = ctx.createGain();
    const o = ctx.createOscillator();
    o.type = type;
    pitches.forEach((p, i) => {
      if (i) o.frequency.linearRampToValueAtTime(p * this.bend, t + (dur * i) / (pitches.length - 1));
      else o.frequency.setValueAtTime(p * this.bend, t);
    });
    o.connect(throat);
    this.begin(o, t, dur + 0.01);
    if (breath) {
      const s = ctx.createBufferSource();
      s.buffer = this.buffer;
      s.loop = true;
      const air = ctx.createGain();
      air.gain.value = breath;
      s.connect(air).connect(throat);
      this.begin(s, t, dur + 0.01);
    }
    const g = this.swell(t, dur, gain, rise, hold, rough);
    from.forEach((f, i) => {
      const mouth = this.filter('bandpass', f / size, 5 + i * 2);
      if (last !== from) {
        mouth.frequency.setValueAtTime(f / size, t);
        mouth.frequency.linearRampToValueAtTime(last[i] / size, t + dur * 0.7);
      }
      const part = ctx.createGain();
      part.gain.value = [1, 0.7, 0.3][i] * 2;
      throat.connect(mouth).connect(part).connect(g);
    });
  }

  // Cut short, to make room.
  cut(t) {
    this.out.gain.setTargetAtTime(0, t, 0.008);
    this.sources.forEach((s) => s.stop(t + 0.05));
  }
}

// ------------------------------------------------------------ parts of sounds
const clack = (v, at, gain, base = 300) => {
  v.strike(base * rand(0.8, 1.25), WOOD, gain, { at });
  v.strike(rand(1700, 2500), TRUCK, gain * 0.3, { at: at + 0.004 });
  v.noise(0.03, gain, 1900, { at, q: 0.7 });
};
const thud = (v, at, gain, freq = 110) => {
  v.tone(freq, 0.2, gain, { at, to: freq * 0.42 });
  v.noise(0.09, gain * 0.8, 420, { at, type: 'lowpass' });
};
const growl = (v, dur, gain, at = 0, pitch = 74) => v.sing([pitch, pitch * 1.25, pitch * 0.8], dur, gain, ['uh', 'ah', 'uh'], {
  at, rough: 27, size: 1.35, breath: 0.35, rise: 0.05,
});
// Whoever is on the player's board: how far above an alligator each kind sounds,
// and how much of it is hiss.
const THROATS = {
  gator: [1, 0], possum: [2.7, 0.35], turtle: [1.9, 0.6], armadillo: [2.4, 0.2], iguana: [2.2, 0.7], snake: [3.4, 0.9],
};
const rider = (v, { kind, size }, pitches, dur, gain, vowels, opts) => {
  const [up, hiss] = THROATS[kind];
  const k = kind === 'gator' ? size ** -0.7 : up;
  v.sing(pitches.map((p) => p * k), dur, gain * (1 - hiss * 0.6), vowels, { ...opts, size: opts.size / k ** 0.5 });
  if (hiss) {
    v.noise(dur * 1.2, gain * hiss, 4800, {
      at: opts.at, to: 3300, q: 0.7, rise: 0.05, hold: 0.4,
    });
  }
};
const snarl = (v, ride, dur, gain, at = 0, pitch = 74) => rider(v, ride, [pitch, pitch * 1.25, pitch * 0.8], dur, gain, ['uh', 'ah', 'uh'], {
  at, rough: 27, size: 1.35, breath: 0.35, rise: 0.05,
});
const toll = (v, midi, at, gain) => v.strike(hz(midi), BELL, gain, { at });
const drops = (v, n, from, to, gain) => {
  for (let i = 0; i < n; i += 1) {
    const f = rand(700, 2300);
    v.tone(f, rand(0.03, 0.06), gain * rand(0.3, 1), { at: rand(from, to), to: f * 1.6 });
  }
};
const claps = (v, n, from, to, gain) => {
  for (let i = 0; i < n; i += 1) v.noise(0.035, gain * rand(0.4, 1), rand(1000, 2000), { at: rand(from, to), q: 1.6 });
};

// What the board meets, landing or popping: [knock pitch, ring, crack, thump].
const UNDER = {
  concrete: [300, 1, 1, 1],
  brick: [290, 1, 1, 0.9],
  floor: [260, 1.3, 0.8, 0.9],
  wood: [165, 2.1, 0.55, 1.1],
  metal: [380, 1.6, 0.8, 0.8],
  grass: [210, 0.6, 0.16, 0.9],
  dirt: [220, 0.6, 0.3, 1],
};

// Rails and ledges come in four sounds.
export const grindKind = (kind) => {
  if (kind === 'rail' || kind === 'beam') return 'rail';
  if (kind === 'coping') return 'coping';
  return kind === 'ledge' ? 'stone' : 'timber';
};

// ------------------------------------------------------------------ animals
// What each says first, and below it its [pitch, size of head, loudness of the
// call, loudness of the talk that follows].
const CALLS = {
  heron: (v) => v.sing([430, 390, 300], 0.42, 1, ['ah', 'eh'], {
    rough: 62, breath: 0.9, size: 0.9, rise: 0.01,
  }),
  raccoon: (v) => {
    for (let i = 0; i < 8; i += 1) {
      v.sing([620 + (i % 3) * 90, 880], 0.055, 0.8, ['eh', 'ee'], {
        at: i * 0.062, size: 0.6, breath: 0.4, rise: 0.008,
      });
    }
  },
  crane: (v) => [0, 0.42].forEach((at) => v.sing([520, 700, 640], 0.4, 0.9, ['oh', 'ah'], {
    at, rough: 29, size: 0.75, rise: 0.02,
  })),
  crows: (v) => [0, 0.3, 0.52].forEach((at, i) => v.sing([560 - i * 30, 600, 430], 0.24, 1, ['ah', 'ah'], {
    at, breath: 1.1, rough: 85, size: 0.72, rise: 0.012,
  })),
  elder: (v) => {
    growl(v, 1.3, 1.1, 0, 46);
    v.tone(38, 1.2, 0.5, { rise: 0.2, rough: 12, hold: 0.6 });
  },
  squirrel: (v) => {
    [0, 0.09, 0.18, 0.3].forEach((at) => v.sing([1700, 1050], 0.05, 1, ['eh', 'uh'], {
      at, size: 0.45, breath: 0.6, rise: 0.004,
    }));
    v.sing([1250, 1500, 1100], 0.32, 0.7, ['eh', 'ah'], { at: 0.42, size: 0.5, rough: 44 });
  },
  hawk: (v) => [0, 0.36, 0.72].forEach((at) => {
    v.tone(2300, 0.32, 0.36, {
      at, to: 1500, rise: 0.03, type: 'triangle',
    });
    v.tone(4650, 0.28, 0.12, { at, to: 3000, rise: 0.03 });
    v.noise(0.26, 0.2, 2900, {
      at, q: 5, to: 1900, rise: 0.03,
    });
  }),
  bat: (v) => {
    for (let i = 0; i < 9; i += 1) v.tone(7600 + (i % 3) * 500, 0.03, 0.4, { at: i * 0.05 + (i > 4 ? 0.12 : 0), to: 3400 });
    v.sing([1900, 2500, 2100], 0.12, 0.6, ['ee', 'ee'], { at: 0.6, size: 0.4 });
  },
  turtle: (v) => {
    v.noise(0.6, 0.5, 1500, { q: 0.8, to: 900, rise: 0.25 });
    v.sing([95, 88], 0.4, 0.8, ['oh', 'uh'], { at: 0.45, rough: 17, size: 1.1 });
  },
  armadillo: (v) => [0, 0.13, 0.24, 0.42, 0.52].forEach((at, i) => {
    v.noise(0.07, 0.9, 800 + i * 60, { at, q: 2.4, rise: 0.02 });
    v.sing([230, 180], 0.07, 0.6, ['uh', 'uh'], { at, size: 0.8, breath: 0.6 });
  }),
  tortoise: (v) => [0, 0.5].forEach((at) => v.sing([112, 96, 78], 0.4, 1, ['uh', 'oh'], {
    at, breath: 0.9, rough: 20, size: 1.15, rise: 0.08,
  })),
  rat: (v) => [[0, 2300, 3100], [0.13, 2700, 3500], [0.24, 3100, 2200]].forEach(([at, a, b]) => {
    v.tone(a, 0.1, 0.42, {
      at, to: b, rise: 0.01, type: 'triangle',
    });
    v.tone(a * 2, 0.07, 0.1, { at, to: b * 2, rise: 0.01 });
  }),
  pale: (v) => {
    v.sing([70, 92, 84, 62], 1.2, 1, ['oo', 'oh'], {
      rough: 21, size: 1.25, breath: 0.7, rise: 0.25,
    });
    v.tone(186, 1.1, 0.12, {
      at: 0.15, to: 140, rise: 0.4, wobble: [5, 0.03],
    });
  },
  otter: (v) => {
    [[0, 1500, 2300], [0.17, 1700, 2700], [0.33, 2300, 1500]].forEach(([at, a, b]) => v.tone(a, 0.13, 0.4, {
      at, to: b, rise: 0.015, type: 'triangle',
    }));
    [0.5, 0.57, 0.64].forEach((at) => v.noise(0.04, 0.6, 2600, { at, q: 3 }));
  },
  spoonbill: (v) => [0, 0.12, 0.24, 0.4].forEach((at) => v.sing([210, 170], 0.1, 1, ['uh', 'eh'], {
    at, size: 0.85, rough: 50, breath: 0.5, rise: 0.01,
  })),
  possum: (v) => {
    v.noise(0.4, 0.6, 3400, { q: 0.9, to: 2300, rise: 0.12 });
    [0.42, 0.5, 0.58].forEach((at) => v.noise(0.02, 1, 2100, { at, q: 4 }));
    v.sing([330, 200, 120], 0.6, 0.6, ['eh', 'uh'], { at: 0.7, size: 0.85, breath: 0.6 }); // and down it goes
  },
  // Who cooks for you? Who cooks for you-all?
  owl: (v) => [0, 0.2, 0.5, 0.64, 1, 1.2, 1.5, 1.64].forEach((at, i) => {
    v.tone(i === 7 ? 400 : 370, i === 7 ? 0.55 : 0.16, 0.7, {
      at, to: i === 7 ? 240 : 350, rise: 0.025, wobble: i === 7 ? [14, 0.03] : undefined,
    });
    v.noise(0.14, 0.16, 420, { at, q: 5, rise: 0.03 });
  }),
};
const TALKS = {
  heron: [300, 0.9, 0.5, 0.95],
  raccoon: [560, 0.6, 1.27, 0.94],
  crane: [420, 0.75, 0.61, 0.93],
  crows: [480, 0.7, 0.42, 0.95],
  elder: [62, 1.4, 0.77, 2.21],
  squirrel: [900, 0.5, 0.49, 0.81],
  hawk: [760, 0.6, 1.31, 0.72],
  bat: [1250, 0.42, 2.27, 0.61],
  turtle: [120, 1.1, 1.29, 1.7],
  armadillo: [270, 0.8, 3.43, 1.45],
  tortoise: [98, 1.15, 0.85, 1.97],
  rat: [1050, 0.45, 2.01, 0.72],
  pale: [82, 1.25, 0.82, 2.09],
  otter: [640, 0.6, 1.97, 1.05],
  spoonbill: [340, 0.8, 1.48, 0.98],
  possum: [250, 0.85, 1.15, 1.51],
  owl: [230, 0.9, 0.77, 1.35],
};

// ------------------------------------------------------------------ pickups
const flutter = (v, gain) => [0, 0.04, 0.075, 0.12, 0.17].forEach((at) => v.noise(0.05, gain * rand(0.6, 1), rand(2200, 3800), { at, q: 0.8, rise: 0.012 }));
const plop = (v, gain, at = 0) => {
  v.tone(330, 0.09, gain, { at, to: 720 });
  v.noise(0.08, gain * 0.5, 1100, { at, q: 1.5 });
};
const PICKUPS = {
  book: (v) => {
    flutter(v, 0.9);
    v.strike(190, WOOD, 0.5, { at: 0.2 });
  },
  card: (v) => flutter(v, 0.9),
  coffee: (v) => {
    v.strike(1900, CHINA, 0.34);
    v.strike(2350, CHINA, 0.24, { at: 0.07 });
  },
  football: (v) => thud(v, 0, 0.6, 210),
  helmet: (v) => v.strike(520, CHINA, 0.6),
  tooth: (v) => v.strike(1250, WOOD, 0.6),
  lantern: (v) => v.strike(1500, STEEL, 0.3),
  duck: (v) => {
    v.sing([820, 1150], 0.09, 0.7, ['eh', 'ee'], { size: 0.55 });
    v.sing([1150, 760], 0.13, 0.7, ['ee', 'eh'], { at: 0.1, size: 0.55 });
  },
  popcorn: (v) => [0, 0.05, 0.08, 0.14].forEach((at) => v.strike(rand(700, 1300), WOOD, 0.36, { at })),
  keys: (v) => [0, 0.04, 0.09, 0.13].forEach((at) => v.strike(rand(3000, 4600), TRUCK, 0.27, { at, ring: 2 })),
  ring: (v) => v.strike(2600, STEEL, 0.32),
  fish: (v) => plop(v, 0.7),
  shrimp: (v) => plop(v, 0.7),
  pizza: (v) => plop(v, 0.7),
  acorn: (v) => v.strike(900, WOOD, 0.65),
  beetle: (v) => [0, 0.04, 0.08].forEach((at) => v.strike(1700, WOOD, 0.32, { at })),
};
const WINGED = ['bat', 'butterfly', 'moth'];
const LADDER = [0, 2, 4, 7, 9]; // no wrong notes in this one
const rung = (n) => LADDER[n % 5] + 12 * Math.floor(n / 5);

// --------------------------------------------------------------------- ways out
const EXITS = {
  // The lid drags aside and drops back, and then it is a long way down.
  manhole: (v) => {
    v.noise(0.34, 0.5, 900, {
      q: 3, to: 1300, rise: 0.05, rough: 33, hold: 0.7,
    });
    v.strike(170, STEEL, 0.36, { at: 0.34, ring: 2.4 });
    thud(v, 0.34, 0.36, 90);
    v.noise(0.75, 0.45, 1600, {
      at: 0.45, to: 260, q: 1.4, rise: 0.2,
    });
    v.tone(760, 0.6, 0.12, { at: 0.5, to: 180, rise: 0.05 });
    plop(v, 0.5, 1.13);
    v.noise(0.4, 0.5, 700, { at: 1.15, to: 240, q: 0.7 });
  },
  shaft: (v) => [0, 0.14, 0.28, 0.42, 0.56].forEach((at, i) => {
    v.strike(480 + i * 70, STEEL, 0.4, { at, ring: 0.7 });
    v.noise(0.03, 0.4, 2200, { at });
  }),
  fence: (v) => {
    [0, 0.05, 0.16, 0.21, 0.36].forEach((at) => clack(v, at, 0.55, 240));
    v.noise(0.3, 0.3, 520, {
      at: 0.08, q: 9, to: 760, rough: 24, rise: 0.05, hold: 0.6,
    });
  },
  pipe: (v) => {
    v.noise(0.8, 0.8, 330, { q: 5, to: 210, rise: 0.15 });
    v.strike(140, STEEL, 0.4, { ring: 2 });
    v.noise(0.5, 0.3, 1500, { at: 0.2, to: 500, rise: 0.1 });
  },
};

// ------------------------------------------------------------------- people
// `id` settles who is talking: everybody keeps their own pitch.
const pitchOf = (id = 0) => 0.85 + ((id * 0.37) % 1) * 0.95;
const LINES = {
  flee: (v, k) => v.sing([430 * k, 640 * k, 520 * k], 0.42, 0.9, ['eh', 'ah'], { size: 0.95 / k ** 0.3, breath: 0.3 }),
  gawk: (v, k) => v.sing([150 * k, 215 * k, 130 * k], 0.55, 0.9, ['oo', 'ah'], { size: 1.05, breath: 0.2, rise: 0.08 }), // whoa
  cheer: (v, k) => v.sing([260 * k, 480 * k, 420 * k], 0.55, 0.42, ['oo', 'oo'], { breath: 0.25, rise: 0.05 }),
  dodge: (v, k) => v.sing([200 * k, 250 * k, 150 * k], 0.26, 0.9, ['eh', 'eh'], { at: 0.24, breath: 0.2 }), // hey!
  // Click, whirr, and the little chirp that says it is saved.
  film: (v) => {
    v.noise(0.02, 4.5, 3600, { q: 1.4 });
    v.noise(0.03, 3.8, 2300, { at: 0.06, q: 1.4 });
    v.tone(1500, 0.05, 0.5, { at: 0.13, to: 1900 });
  },
  officer: (v) => {
    v.sing([165, 205, 140], 0.24, 1, ['eh', 'eh'], { size: 1.08, breath: 0.25, rise: 0.015 });
    v.sing([150, 120], 0.2, 0.8, ['oh', 'uh'], { at: 0.26, size: 1.08, breath: 0.25 });
  },
  rider: (v, k) => [0, 0.14, 0.27].forEach((at) => v.sing([105 * k, 80 * k], 0.12, 2.2, ['ah', 'uh'], {
    at, rough: 30, size: 1.25, breath: 0.4,
  })),
};

// ----------------------------------------------------------------- the recipes
// `e` is the event as the game sent it. Player events also know `under`, what
// the board is on, and `folk`, how many people are close.
export const SOUNDS = {
  // The skater ---------------------------------------------------------------
  push: (v, { under, hard = 1 }) => {
    const soft = under === 'grass' || under === 'dirt';
    [0, 0.02, 0.045].forEach((at) => v.noise(0.06, hard * (soft ? 0.4 : 0.55), soft ? 1300 : 3000, {
      at, to: soft ? 800 : 1900, q: 1.5, rise: 0.012,
    }));
    v.tone(170, 0.07, 0.6 * hard, { at: 0.05, to: 85 });
    v.noise(0.05, 0.5 * hard, 600, { at: 0.05, type: 'lowpass' });
  },
  ollie: (v, { under = 'concrete', power = 7 }) => {
    const [knock, ring, crack, low] = UNDER[under];
    const k = 0.75 + (power - 6) * 0.12;
    v.noise(0.012, 0.9 * crack * k, 4200, { type: 'highpass' });
    v.noise(0.05, 0.9 * k * Math.max(0.35, crack), 1700, { q: 0.7 });
    v.strike(knock * 1.5, WOOD, 0.75 * k, { ring });
    v.tone(200, 0.09, 0.6 * low, { to: 82 });
  },
  // Harder from higher up, and ragged if the board was not pointing the right way.
  land: (v, { under = 'concrete', impact = 5, clean = 1 }) => {
    const [knock, ring, crack, low] = UNDER[under];
    const k = clamp(0.4 + impact * 0.055, 0.45, 1.15);
    [0, rand(0.012, 0.03)].forEach((at, i) => {
      v.noise(0.05, k * Math.max(0.3, crack) * (i ? 0.6 : 0.9), 1300, { at, q: 0.6 });
      v.strike(knock, WOOD, 0.6 * k, { at, ring });
      v.strike(rand(1700, 2300), TRUCK, 0.28 * k * crack, { at: at + 0.003 });
    });
    v.tone(135, 0.12 + k * 0.1, 0.95 * k * low, { to: 46 });
    if (under === 'metal') v.strike(410, STEEL, 0.3 * k);
    if (clean < 0.9) {
      v.noise(0.2, 0.7 * (1.6 - clean), 1700, {
        at: 0.02, to: 1050, q: 7, rise: 0.015,
      });
      clack(v, 0.09, 0.3 * k);
    }
  },
  launch: (v) => {
    v.noise(0.4, 0.5, 500, { to: 1900, q: 1.3, rise: 0.12 });
    v.strike(700, TRUCK, 0.5);
  },
  trick: (v, { kind, name, ride = PLAIN }) => {
    if (kind === 'grab') {
      v.noise(0.035, 0.9, 1500, { q: 0.9, at: 0.03 });
      v.strike(520, WOOD, 0.45, { at: 0.03 });
      v.noise(0.16, 0.3, 700, { to: 1700, q: 1.4, rise: 0.05 });
      if (name === 'Chomp Grab') {
        v.noise(0.03, 1, 2500, { q: 1.4, at: 0.15 });
        v.strike(1150, WOOD, 0.6, { at: 0.15 });
      }
      return;
    }
    // The deck passes the ear once a turn.
    const roll = kind === 'special';
    const turns = roll ? 5 : 2;
    const dur = roll ? 0.8 : 0.36;
    v.noise(dur, 1.1, 520, { to: roll ? 3200 : 2300, q: 1.5, rise: dur * 0.45 });
    for (let i = 0; i < turns; i += 1) {
      v.noise(0.12, 1.2, 900 + i * 180, {
        at: 0.02 + (i * dur) / turns, to: 1700 + i * 200, q: 2, rise: 0.05,
      });
    }
    if (roll) {
      snarl(v, ride, 0.8, 0.5);
      v.tone(90, 0.8, 0.5, { to: 260, rise: 0.3, type: 'triangle' });
    }
  },
  catch: (v) => {
    [0, 0.011, 0.02, 0.034].forEach((at) => v.noise(0.012, rand(0.5, 0.9), rand(2400, 3900), { at, q: 1.6 }));
    v.strike(390, WOOD, 0.55, { at: 0.012 });
  },
  manual: (v) => {
    v.strike(560, WOOD, 0.5);
    v.strike(1500, TRUCK, 0.35, { at: 0.02 });
  },
  grind: (v, { kind }) => {
    const on = grindKind(kind);
    if (on === 'rail') {
      v.strike(1180, STEEL, 0.42);
      v.noise(0.045, 0.8, 3600, { type: 'highpass' });
    } else if (on === 'coping') {
      v.strike(760, STEEL, 0.4, { ring: 0.6 });
      v.noise(0.09, 0.9, 950, { q: 0.7 });
    } else if (on === 'stone') {
      v.noise(0.1, 1, 1500, { q: 0.6, to: 900 });
      v.strike(1900, TRUCK, 0.45, { ring: 1.6 });
    } else {
      v.strike(215, WOOD, 0.8, { ring: 1.6 });
      v.noise(0.06, 0.8, 800, { q: 0.8 });
    }
    v.strike(330, WOOD, 0.5, { at: 0.008 });
    v.tone(170, 0.09, 0.45, { to: 75 });
  },
  release: (v, { kind }) => {
    const on = grindKind(kind);
    if (on === 'rail' || on === 'coping') v.strike(on === 'rail' ? 1560 : 980, STEEL, 0.36, { ring: 0.8 });
    else v.strike(on === 'stone' ? 420 : 260, WOOD, 0.6);
    v.noise(0.05, 0.6, 2300, { q: 0.9 });
  },
  bonk: (v, { force = 6, ride = PLAIN }) => {
    const k = clamp(0.35 + force * 0.03, 0.45, 0.85);
    thud(v, 0, k, 150);
    clack(v, 0.006, 0.6 * k, 250);
    clack(v, 0.07, 0.3 * k, 330);
    if (force > 9) {
      rider(v, ride, [150, 105], 0.17, 0.45, ['uh', 'uh'], {
        at: 0.03, rough: 34, size: 1.3, breath: 0.4,
      });
    }
  },
  bail: (v, {
    reason, lost, folk = 0, ride = PLAIN,
  }) => {
    if (reason !== 'Splash!') {
      thud(v, 0.02, 1, 105);
      let at = 0;
      for (let i = 0; i < 6; i += 1) { // the board goes on without its rider
        clack(v, at, 0.75 - i * 0.1, 290);
        at += 0.17 - i * 0.022;
      }
      v.noise(0.45, 0.45, 850, {
        at: 0.08, to: 320, q: 0.8, rise: 0.04,
      });
    }
    rider(v, ride, [175, 130, 82], 0.36, 1.2, ['uh', 'oh'], {
      at: 0.09, rough: 31, size: 1.3, breath: 0.4, rise: 0.015,
    });
    if (lost) { // the combo runs down the drain
      v.tone(620, 0.55, 0.16, {
        at: 0.12, to: 88, type: 'square', soft: 1500, wobble: [17, 0.06],
      });
      v.noise(0.5, 0.2, 3200, { at: 0.12, to: 500, q: 2 });
    }
    v.force = 0.6;
    if (folk > 2) SOUNDS.gasp(v);
  },
  recover: (v, { folk = 0 }) => {
    clack(v, 0, 0.6, 320);
    v.noise(0.16, 0.4, 1100, {
      at: 0.06, q: 1.2, to: 700, rise: 0.05,
    }); // a huff
    if (folk > 2) SOUNDS.laugh(v, { id: folk }); // no harm done
  },
  splash: (v) => {
    v.tone(240, 0.2, 0.8, { to: 62 });
    v.noise(0.55, 1, 2400, { to: 380, q: 0.5, rise: 0.012 });
    v.noise(0.8, 0.5, 4200, {
      at: 0.07, to: 1400, q: 0.7, rise: 0.06,
    });
    drops(v, 11, 0.2, 1, 0.3);
  },

  // The score --------------------------------------------------------------
  combo: (v, { n = 1 }) => {
    v.notes([74 + rung(Math.min(n, 13) - 1)], 0, 0.11, 0.42);
    v.strike(1500, WOOD, 0.25);
  },
  bank: (v, { points = 0 }) => {
    if (points < 300) v.strike(880, WOOD, 0.3);
    else if (points < 1000) v.notes([76, 83], 0.055, 0.16, 0.32);
    else if (points < 5000) {
      v.notes([76, 80, 83, 88], 0.05, 0.26, 0.34);
      v.noise(0.3, 0.12, 7000, { at: 0.1, rise: 0.04 });
    } else {
      v.notes([76, 80, 83, 88, 92, 95], 0.05, 0.42, 0.34);
      v.notes([64, 71, 76], 0, 0.6, 0.2, { at: 0.24, type: 'sawtooth', soft: 1800 });
      v.noise(0.8, 0.2, 7600, { at: 0.2, rise: 0.08 });
    }
  },
  gap: (v) => {
    v.notes([72, 77, 81, 84], 0.055, 0.22, 0.24, { type: 'square', soft: 3200 });
    v.noise(0.3, 0.25, 1400, { to: 5200, q: 1.6, rise: 0.18 });
  },
  hot: (v, { ride = PLAIN }) => {
    v.noise(0.5, 0.35, 500, { to: 5200, q: 1.8, rise: 0.42 });
    v.notes([52, 59, 64, 68], 0, 0.75, 0.2, { at: 0.36, type: 'sawtooth', soft: 2300 });
    v.notes([76, 83, 88], 0.06, 0.4, 0.22, { at: 0.36 });
    snarl(v, ride, 0.5, 0.6, 0.4);
  },
  // Every letter is a step up from the one before.
  collect: (v, { item, n = 1 }) => {
    const { kind } = item;
    if (kind === 'letter') {
      const top = 72 + rung(n - 1);
      v.notes([top, top + 7, top + 12], 0.055, 0.34, 0.3);
      v.strike(hz(top + 24), STEEL, 0.1, { ring: 1.4 });
      return;
    }
    if (PICKUPS[kind]) PICKUPS[kind](v);
    else if (WINGED.includes(kind)) flutter(v, 0.8);
    v.notes([79, 86], 0.06, 0.2, 0.24, { at: 0.05 });
  },
  goal: (v) => {
    v.notes([67, 71, 74], 0.075, 0.16, 0.3, { type: 'sawtooth', soft: 2600 });
    [55, 67, 74, 79, 83].forEach((n) => v.tone(hz(n), 0.85, 0.2, {
      at: 0.24, type: 'sawtooth', soft: 2900, rise: 0.012,
    }));
    v.notes([86, 91, 95, 98], 0.07, 0.4, 0.16, { at: 0.32 });
    v.noise(1, 0.3, 6800, { at: 0.24 });
    thud(v, 0.24, 0.5, 120);
  },
  accept: (v) => {
    [0, 0.13].forEach((at) => v.noise(0.05, 0.8, 1300, { at, q: 1 })); // shake on it
    v.notes([67, 74], 0.1, 0.24, 0.3, { at: 0.16 });
  },
  helped: (v) => {
    v.notes([65, 69, 72, 77, 72, 77, 81], 0.09, 0.32, 0.3);
    v.notes([53, 60, 65], 0, 0.8, 0.18, { at: 0.54, type: 'sawtooth', soft: 1700 });
    claps(v, 14, 0.5, 1.3, 0.4);
  },
  late: (v) => [57, 55, 51].forEach((n, i) => v.tone(hz(n), i === 2 ? 0.65 : 0.24, 0.42, {
    at: i * 0.24, to: hz(n) * (i === 2 ? 0.86 : 1), type: 'sawtooth', soft: 900, rise: 0.02, wobble: i === 2 ? [6, 0.02] : undefined,
  })),
  busted: (v) => {
    v.strike(300, STEEL, 0.5, { ring: 2 }); // the cage door
    v.noise(0.2, 0.7, 1500, { q: 0.8 });
    [55, 54, 53, 48].forEach((n, i) => v.tone(hz(n), i === 3 ? 0.95 : 0.26, 0.42, {
      at: 0.3 + i * 0.27, to: hz(n) * (i === 3 ? 0.84 : 1), type: 'sawtooth', soft: 850, rise: 0.02, wobble: i === 3 ? [5.5, 0.025] : undefined,
    }));
  },
  lead: (v, { you }) => v.notes(you ? [72, 76, 79, 84] : [69, 65, 62], 0.07, 0.24, 0.28),
  tick: (v, { left = 5 }) => {
    v.bend = 1;
    v.strike(left % 2 ? 1250 : 1050, WOOD, 0.8);
    v.tone(left === 1 ? 1320 : 880, left === 1 ? 0.3 : 0.08, 0.2 + (10 - left) * 0.02, { type: 'square', soft: 3600 });
  },
  // The board hits the deck and somebody leans on an air horn.
  start: (v) => {
    clack(v, 0, 0.9, 260);
    clack(v, 0.07, 0.6, 300);
    thud(v, 0, 0.7, 130);
    [[0.2, 0.11], [0.35, 0.11], [0.5, 0.5]].forEach(([at, dur]) => [349, 440, 523].forEach((f) => v.tone(f, dur, 0.2, {
      at, to: f * 0.97, type: 'sawtooth', soft: 2600, rise: 0.012, hold: 1,
    })));
  },
  // The buzzer, and then Century Tower has the last word.
  chimes: (v) => {
    [117, 156, 233].forEach((f) => v.tone(f, 0.85, 0.3, {
      type: 'sawtooth', soft: 1500, hold: 1, rough: 60,
    }));
    v.bend = 1;
    [64, 60, 62, 55].forEach((n, i) => toll(v, n, 1 + i * 0.55, 0.42));
  },
  leave: (v, { kind = 'manhole' }) => EXITS[kind](v),

  // Company --------------------------------------------------------------------
  // The animal's own call, and then a sentence's worth of its voice.
  talk: (v, { who = 'raccoon' }) => {
    const [pitch, size, call, chat] = TALKS[who];
    v.force = call;
    CALLS[who](v);
    v.force = chat;
    const from = v.ends - v.t + 0.05;
    for (let i = 0; i < 9; i += 1) {
      const p = pitch * pick([0.89, 1, 1, 1.12, 1.26]);
      v.sing([p, p * rand(0.9, 1.12)], 0.075, 0.55, [pick(['ah', 'oh', 'eh', 'ee', 'uh'])], {
        at: from + i * 0.092, size, rise: 0.008, breath: 0.1,
      });
    }
  },
  say: (v, { kind = 'rider', id }) => (LINES[kind] || LINES.rider)(v, pitchOf(id)),
  yelp: (v, { pitch = 0.5 }) => v.sing([380 + pitch * 330, 720 + pitch * 420, 560 + pitch * 300], 0.24, 1, ['eh', 'ee'], { rise: 0.01, breath: 0.2, size: 0.95 }),
  cheer: (v, { count = 4 }) => {
    const loud = Math.min(1, 0.4 + count * 0.07);
    for (let i = 0; i < Math.min(6, 2 + count / 2); i += 1) {
      const k = rand(0.8, 1.7);
      v.sing([200 * k, 330 * k, 270 * k], rand(0.7, 1.2), 0.55 * loud, pick([['oo', 'oo'], ['eh', 'ah'], ['ee', 'ah']]), { at: rand(0, 0.3), rise: 0.12, breath: 0.35 });
    }
    [620, 1100, 2400].forEach((f, i) => v.noise(1.5, loud * [0.5, 0.4, 0.16][i], f, { to: f * 1.12, q: 1.5, rise: 0.25 }));
    claps(v, 10 + count * 2, 0.2, 1.6, 0.5 * loud);
  },
  gasp: (v) => {
    v.noise(0.26, 0.5, 1300, {
      at: 0.1, to: 2300, q: 1.5, rise: 0.2,
    });
    [150, 215, 270].forEach((p) => v.sing([p * 1.25, p * 1.3, p * 0.85], 0.62, 0.45, ['oo', 'oh'], { at: 0.32 + rand(0, 0.08), rise: 0.09, breath: 0.35 }));
  },
  laugh: (v, { id }) => {
    const k = pitchOf(id) * 1.2;
    for (let i = 0; i < 6; i += 1) v.sing([(270 - i * 14) * k, (205 - i * 12) * k], 0.1, 0.75 - i * 0.08, ['ah', 'eh'], { at: i * 0.135, breath: 0.45, rise: 0.012 });
  },

  // The gator catcher
  whistle: (v) => [[0, 0.16], [0.24, 0.42]].forEach(([at, dur]) => {
    v.tone(2650, dur, 0.5, {
      at, wobble: [36, 0.07], hold: 1, rise: 0.012,
    });
    v.tone(2980, dur, 0.22, {
      at, wobble: [36, 0.05], hold: 1, rise: 0.012,
    });
    v.noise(dur, 0.22, 3000, {
      at, q: 1.6, hold: 1, rise: 0.012,
    });
  }),
  step: (v, { run }) => {
    const k = run ? 1 : 0.6;
    v.noise(0.045, 0.8 * k, 750, { q: 0.7 });
    v.tone(140, 0.07, 0.8 * k, { to: 62 });
    if (Math.random() < 0.4) v.strike(4300, TRUCK, 0.1, { at: 0.03 }); // keys on a belt
  },
  // The snare whips round, cracks and pulls tight.
  caught: (v, { ride = PLAIN }) => {
    v.noise(0.13, 0.7, 700, { to: 5200, q: 1.6, rise: 0.1 });
    v.noise(0.03, 1, 2600, { at: 0.12, type: 'highpass' });
    v.tone(1500, 0.06, 0.5, { at: 0.12, to: 240 });
    v.noise(0.5, 0.7, 640, {
      at: 0.17, to: 980, q: 11, rough: 38, rise: 0.05, hold: 0.6,
    });
    snarl(v, ride, 0.8, 1, 0.22, 88);
  },
  tug: (v, { grip = 0, ride = PLAIN }) => {
    for (let i = 0; i < 5; i += 1) v.noise(0.022, 0.8, 620 + grip * 900 + i * 60, { at: i * 0.017, q: 8 });
    v.tone(120 + grip * 170, 0.1, 0.5, { to: 90 + grip * 130, type: 'triangle' });
    if (Math.random() < 0.4) rider(v, ride, [110 + grip * 60, 85], 0.14, 0.6, ['uh', 'uh'], { rough: 32, size: 1.3, breath: 0.4 });
  },
  free: (v, { ride = PLAIN }) => {
    v.noise(0.03, 1, 2200, { type: 'highpass' });
    v.strike(260, WOOD, 0.8);
    v.noise(0.35, 0.6, 2600, { at: 0.02, to: 600, q: 1.4 });
    snarl(v, ride, 0.6, 1, 0.08, 96);
    v.notes([60, 67, 72, 79], 0.065, 0.3, 0.26, { at: 0.14, type: 'square', soft: 2800 });
  },
  missed: (v) => {
    v.noise(0.24, 0.8, 520, { to: 2300, q: 1.5, rise: 0.12 });
    thud(v, 0.24, 0.6, 130);
    v.strike(620, TRUCK, 0.4, { at: 0.25, ring: 2 });
  },

  // Traffic: students on bikes, scooters and boards ------------------------------
  bell: (v) => [0, 0.24].forEach((at) => {
    v.tone(2350, 0.42, 0.4, { at, rough: 24 });
    v.tone(3870, 0.3, 0.22, { at, rough: 24 });
    v.tone(6100, 0.16, 0.1, { at });
  }),
  beep: (v) => [0, 0.15].forEach((at) => v.tone(1850, 0.1, 0.4, {
    at, type: 'square', soft: 3000, hold: 1,
  })),
  swerve: (v) => {
    v.noise(0.26, 0.8, 1650, { to: 1050, q: 7, rise: 0.03 });
    v.noise(0.2, 0.35, 700, { to: 1500, q: 1.3, rise: 0.08 });
  },
  // Nobody is hurt. A wheel is still going round.
  crash: (v) => {
    [0, 0.2, 0.38].forEach((at, i) => v.strike(rand(420, 900), STEEL, 0.36 - i * 0.08, { at, ring: 0.6 }));
    [0.01, 0.1, 0.28].forEach((at, i) => clack(v, at, 0.6 - i * 0.12, 270));
    v.tone(2350, 0.5, 0.25, { at: 0.05 });
    v.tone(170, 0.5, 0.45, {
      at: 0.28, to: 330, type: 'triangle', wobble: [15, 0.22],
    }); // boing
    v.sing([260, 170], 0.2, 0.7, ['oh', 'uh'], { at: 0.12, breath: 0.4 });
    for (let i = 0; i < 6; i += 1) v.tone(3100, 0.05, 0.12, { at: 0.5 + i * (0.05 + i * 0.012), rise: 0.001 });
  },

  // Menus -------------------------------------------------------------------------
  move: (v) => v.strike(1150, WOOD, 0.5),
  choose: (v) => {
    v.strike(420, WOOD, 0.8);
    v.noise(0.03, 0.7, 2100, { q: 0.8 });
    v.strike(1700, TRUCK, 0.3, { at: 0.03, ring: 1.5 });
  },
  back: (v) => {
    v.strike(520, WOOD, 0.6);
    v.strike(330, WOOD, 0.7, { at: 0.06 });
  },
  page: (v) => {
    v.noise(0.17, 0.7, 2100, {
      to: 4600, q: 0.8, rise: 0.07, rough: 42, hold: 0.5,
    });
    v.noise(0.05, 0.5, 900, { at: 0.15, q: 0.8 });
  },

  // Far off --------------------------------------------------------------------------
  bird: (v) => pick([
    () => { // whistles, sliding down
      const f = rand(3000, 3900);
      for (let i = 0; i < 4; i += 1) v.tone(f, 0.19, 0.5, { at: i * 0.24, to: f * 0.6, rise: 0.03 });
    },
    () => { // a trill
      const f = rand(3600, 4700);
      for (let i = 0; i < 13; i += 1) v.tone(f, 0.05, 0.42, { at: i * 0.065, to: f * 1.15, rise: 0.01 });
    },
    () => [0, 0.15, 0.3, 0.55, 0.7, 0.85].forEach((at, i) => { // two phrases, said twice
      const f = [2500, 3300, 2900][i % 3];
      v.tone(f, 0.12, 0.5, { at, to: f * 1.12, rise: 0.02 });
    }),
  ])(),
  caw: (v) => [0, 0.42].forEach((at) => v.sing([540, 560, 420], 0.28, 0.9, ['ah', 'ah'], {
    at, breath: 1, rough: 80, size: 0.75, rise: 0.015,
  })),
  // Somebody saying something, too far away to hear what.
  chat: (v) => {
    const p = rand(110, 230);
    let at = 0;
    for (let i = 0; i < 6; i += 1) {
      const dur = rand(0.09, 0.2);
      const q = p * rand(0.88, 1.2);
      v.sing([q, q * rand(0.9, 1.08)], dur, rand(0.4, 0.8), [pick(['ah', 'eh', 'uh']), pick(['oh', 'ee', 'oo'])], { at, breath: 0.2, rise: 0.02 });
      at += dur + rand(0.01, 0.07);
    }
  },
  toll: (v) => {
    v.bend = 1;
    pick([[52], [64, 60, 62, 55], [55, 62, 64, 60]]).forEach((n, i) => toll(v, n, i * 0.9, 0.5));
  },
  frog: (v) => pick([
    () => { // green treefrogs: quank, quank, quank
      for (let i = 0; i < 6; i += 1) {
        v.sing([900, 860], 0.13, 0.9, ['eh', 'eh'], {
          at: i * 0.21, rough: 95, size: 0.8, breath: 0.2, rise: 0.01,
        });
      }
    },
    () => [0, 0.36, 0.62].forEach((at) => v.sing([115, 105], 0.3, 1.2, ['oh', 'uh'], {
      at, rough: 18, size: 1.2, rise: 0.04,
    })), // a bullfrog
    () => { // two pebbles, knocked together
      for (let i = 0; i < 10; i += 1) v.strike(2500, WOOD, 0.35, { at: i * (0.13 - i * 0.004), ring: 0.5 });
    },
  ])(),
  cricket: (v) => {
    const f = rand(4100, 4900);
    for (let i = 0; i < 9; i += 1) v.tone(f, 0.055, 0.4, { at: Math.floor(i / 3) * 0.33 + (i % 3) * 0.06, rise: 0.012 });
  },
  bats: (v) => {
    for (let i = 0; i < 12; i += 1) v.tone(rand(6500, 9000), 0.022, rand(0.2, 0.45), { at: i * 0.075 + rand(0, 0.03), to: 4200 });
    for (let i = 0; i < 7; i += 1) v.noise(0.05, 0.25, 520, { at: i * 0.085, q: 1.2, rise: 0.02 });
  },
  drip: (v) => {
    const f = rand(700, 1400);
    v.tone(f, 0.05, 0.7, { to: f * 1.7 });
    if (Math.random() < 0.5) v.tone(f * 0.8, 0.045, 0.4, { at: rand(0.14, 0.3), to: f * 1.5 });
  },
  quack: (v) => {
    for (let i = 0; i < 4; i += 1) {
      v.sing([340 - i * 18, 270 - i * 16], 0.13, 1 - i * 0.16, ['eh', 'ah'], {
        at: i * 0.19, size: 0.8, rough: 70, rise: 0.012,
      });
    }
  },
  ripple: (v) => drops(v, 6, 0, 0.9, 0.5),
  // Two towns away, and in no hurry.
  train: (v) => [[0, 1.5], [1.9, 1.5], [3.8, 0.5], [4.6, 1.9]].forEach(([at, dur]) => [311, 370, 415, 494].forEach((f) => v.tone(f, dur, 0.24, {
    at, type: 'sawtooth', soft: 760, rise: 0.14, hold: 1, to: f * 0.985,
  }))),
  cups: (v) => pick([
    () => [0, rand(0.05, 0.12)].forEach((at) => v.strike(rand(1900, 2900), CHINA, 0.5, { at })),
    () => { // the milk steamer
      v.noise(1.1, 0.4, 4200, { q: 0.8, to: 5600, rise: 0.15 });
      v.noise(0.9, 0.25, 900, { q: 4, to: 1400, rise: 0.2 });
    },
    () => [0, 0.1, 0.16].forEach((at) => v.strike(rand(3300, 4400), TRUCK, 0.4, { at, ring: 2 })),
  ])(),
  // Shoes on a hard floor, going away.
  heels: (v) => {
    for (let i = 0; i < 5; i += 1) v.strike(rand(620, 700), WOOD, 0.5 - i * 0.07, { at: i * 0.46 });
  },
  jungle: (v) => pick([
    () => [0, 0.3, 0.55].forEach((at, i) => v.tone(620 + i * 90, 0.26, 0.5, { at, to: 1250 + i * 120, rise: 0.05 })),
    () => {
      for (let i = 0; i < 7; i += 1) {
        v.tone(1500 - i * 80, 0.09, 0.4, {
          at: i * 0.1, to: 1100 - i * 60, rise: 0.012, type: 'triangle',
        });
      }
    },
    () => flutter(v, 0.4),
  ])(),
  // Someone else's session, across the park.
  session: (v) => {
    clack(v, 0, 0.7, 380);
    v.noise(0.9, 0.35, 620, {
      at: 0.35, q: 1, to: 480, rise: 0.12,
    });
    clack(v, 0.34, 0.8, 270);
  },
  chant: (v) => {
    [0, 0.42, 0.84, 1.05, 1.26].forEach((at) => claps(v, 5, at, at + 0.05, 0.8));
    v.sing([190, 210, 180], 0.4, 0.5, ['oh', 'ah'], { at: 1.6, breath: 0.6, rise: 0.08 });
  },
};

// Evens the recipes out, so that a bail is louder than a push by as much as it
// should be. Set from measurements, each sound rendered several times.
export const LEVELS = {
  push: 0.71, ollie: 0.74, land: 0.74, launch: 1.05, trick: 0.87, catch: 0.81, manual: 0.69, grind: 0.82,
  release: 0.86, bonk: 1.16, bail: 0.56, recover: 0.77, splash: 0.76, combo: 0.94, bank: 0.87, gap: 0.96, hot: 0.92,
  collect: 0.86, goal: 0.81, accept: 1.28, helped: 1.05, late: 0.99, busted: 0.7, lead: 1.19, tick: 0.48, start: 0.64,
  chimes: 0.62, leave: 1.04, talk: 0.62, say: 0.41, yelp: 0.36, cheer: 0.48, laugh: 0.9, gasp: 0.33, whistle: 0.28,
  step: 1.25, caught: 0.79, tug: 1.27, free: 0.57, missed: 0.77, bell: 0.53, beep: 0.28, swerve: 2.31, crash: 0.89,
  move: 0.36, choose: 0.43, back: 0.38, page: 0.5, bird: 0.52, caw: 0.23, chat: 0.79, toll: 0.31, frog: 0.44,
  cricket: 0.53, bats: 0.89, drip: 0.95, quack: 0.48, ripple: 1, train: 0.44, cups: 0.54, heels: 0.67, jungle: 1.68,
  session: 0.54, chant: 0.67,
};
