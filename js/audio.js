// The mixing desk. Effects are synthesised: js/sounds.js has the recipes and
// js/ambience.js the loops and the places. Music is the songs in music/, two for
// each map and a theme for the menus. Where a song is missing, a synthesised
// loop stands in.
import {
  ECHOES, LOOPS, SCENES, bake, echo, floorPlan, sceneAt, underfoot,
} from './ambience.js';
import { MAPS } from './maps/index.js';
import {
  LEVELS, SOUNDS, Voice, grindKind,
} from './sounds.js';

const BPM = 172;
const BEAT = 60 / BPM;
const BARS = 16;

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

const noiseBuffer = (ctx, seconds) => {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const d = buffer.getChannelData(0);
  for (let i = 0; i < d.length / 2; i += 1) {
    d[i] = Math.random() * 2 - 1;
    d[d.length - 1 - i] = d[i]; // the second half is the first, backwards: half the work
  }
  return buffer;
};

const driveCurve = (amount) => {
  const curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i += 1) {
    const x = (i / 511.5) - 1;
    curve[i] = Math.tanh(x * amount);
  }
  return curve;
};

// A fast three-chord punk loop: palm-muted verse, open chorus with a lead line.
async function renderMusic(sampleRate) {
  const length = BARS * 4 * BEAT;
  const ctx = new OfflineAudioContext(2, Math.floor(length * sampleRate), sampleRate);
  const master = ctx.createDynamicsCompressor();
  master.threshold.value = -14;
  master.ratio.value = 4;
  master.connect(ctx.destination);
  const noise = noiseBuffer(ctx, 1);

  const channel = (gain, pan = 0) => {
    const g = ctx.createGain();
    g.gain.value = gain;
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    g.connect(p).connect(master);
    return g;
  };
  const amp = (gain, pan, drive, tone) => {
    const input = ctx.createGain();
    const shaper = ctx.createWaveShaper();
    shaper.curve = driveCurve(drive);
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = tone;
    const high = ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 90;
    input.connect(shaper).connect(low).connect(high)
      .connect(channel(gain, pan));
    return input;
  };
  const left = amp(0.2, -0.65, 9, 3600);
  const right = amp(0.2, 0.65, 11, 3200);
  const bassAmp = amp(0.34, 0, 2.2, 900);
  const leadAmp = amp(0.15, 0.12, 5, 4200);
  const drums = channel(0.9);

  const note = (dest, type, midi, t, dur, gain, detune = 0) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = hz(midi);
    o.detune.value = detune;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.setTargetAtTime(gain * 0.55, t + 0.01, dur * 0.5);
    g.gain.setTargetAtTime(0, t + dur, 0.012);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(Math.min(length, t + dur + 0.08));
  };
  const chord = (root, t, dur, gain) => {
    [0, 7, 12].forEach((n) => {
      note(left, 'sawtooth', root + n, t, dur, gain, -7);
      note(right, 'sawtooth', root + n, t, dur, gain, 6);
    });
  };
  const hit = (t, dur, gain, freq, type, q = 0.8) => {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(drums);
    s.start(t, Math.random() * 0.4, dur);
  };
  const drum = (t, from, to, dur, gain) => {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(drums);
    o.start(t);
    o.stop(Math.min(length, t + dur));
  };
  const kick = (t) => {
    drum(t, 160, 44, 0.2, 0.9);
    hit(t, 0.02, 0.25, 3000, 'highpass');
  };
  const snare = (t, gain = 1) => {
    drum(t, 240, 150, 0.11, 0.4 * gain);
    hit(t, 0.15, 0.5 * gain, 2100, 'highpass');
  };

  const verse = [40, 40, 43, 45, 40, 40, 48, 47];
  const chorus = [43, 38, 40, 36, 43, 38, 36, 38];
  const lead = [
    [71, 1.5], [74, 0.5], [76, 1], [74, 1], [69, 1.5], [66, 0.5], [69, 2], [67, 1.5], [71, 0.5], [76, 1], [74, 1], [72, 1.5], [71, 0.5], [67, 2],
    [71, 1.5], [74, 0.5], [79, 1], [78, 1], [74, 1.5], [69, 0.5], [74, 2], [76, 1], [74, 1], [72, 1], [71, 1], [69, 2], [66, 1], [69, 1],
  ];
  for (let bar = 0; bar < BARS; bar += 1) {
    const t0 = bar * 4 * BEAT;
    const open = bar >= 8;
    const root = open ? chorus[bar - 8] : verse[bar];
    for (let e = 0; e < 8; e += 1) {
      const t = t0 + e * BEAT * 0.5;
      const accent = e % 4 === 0;
      if (open) {
        if (e % 2 === 0 || e === 3 || e === 7) chord(root, t, BEAT * (e % 2 === 0 ? 0.62 : 0.4), 0.34);
      } else if (e === 6 && bar % 2 === 1) chord(root + 3, t, BEAT * 0.9, 0.32);
      else if (!(e === 7 && bar % 2 === 1)) chord(root, t, accent ? BEAT * 0.42 : BEAT * 0.14, accent ? 0.34 : 0.24);
      note(bassAmp, 'sawtooth', root - 12 + (open && e === 7 ? 2 : 0), t, BEAT * 0.42, 0.5);
      hit(t, open ? 0.12 : 0.045, open ? 0.2 : 0.14, 7800, 'highpass');
    }
    [0, 1.5, 2].forEach((b) => kick(t0 + b * BEAT));
    if (bar % 4 === 3) kick(t0 + 2.5 * BEAT);
    [1, 3].forEach((b) => snare(t0 + b * BEAT));
    if (bar === 7 || bar === 15) {
      for (let i = 0; i < 6; i += 1) snare(t0 + (2.5 + i * 0.25) * BEAT, 0.45 + i * 0.1);
    }
    if (bar % 8 === 0) hit(t0, 1.1, 0.42, 5200, 'highpass');
  }
  let at = 8 * 4 * BEAT;
  lead.forEach(([midi, beats]) => {
    note(leadAmp, 'square', midi, at, beats * BEAT * 0.86, 0.3, 4);
    note(leadAmp, 'sawtooth', midi, at, beats * BEAT * 0.86, 0.22, -5);
    at += beats * BEAT;
  });
  return ctx.startRendering();
}

// What plays where: the main song first, then what comes on at the next try.
export const SONGS = {
  theme: ['theme'],
  campus: ['campus-1', 'theme'],
  stadium: ['stadium-2', 'theme'],
  norman: ['norman-1', 'norman-2'],
  lake: ['lake-1', 'lake-2'],
  museum: ['museum-1', 'museum-2'],
  sewers: ['sewers-1', 'theme'],
  depot: ['depot-1', 'depot-2'],
  possum: ['possum-1', 'possum-2'],
};

const MOST = 20; // sounds at once; phones run short of breath beyond that
// Menus and tunes play in the player's head, not in the room.
const FLAT = new Set(['move', 'choose', 'back', 'page', 'combo', 'bank', 'gap', 'hot', 'collect', 'goal', 'accept', 'helped', 'late', 'busted', 'lead', 'tick', 'start', 'chimes']);
const MENU = new Set(['move', 'choose', 'back', 'page']);
const BIG = new Set(['goal', 'bail', 'hot', 'helped', 'caught']); // the music makes way
// Metres at which a sound has dropped to half.
const REACH = {
  whistle: 34, cheer: 24, say: 14, step: 8, bell: 16, crash: 16,
};
// How loud the wheels are on each surface, at 10 metres a second.
const ROLL = {
  concrete: 0.33, brick: 0.38, wood: 0.44, floor: 0.31, metal: 0.37, grass: 0.24, dirt: 0.27,
};
const JOINTED = new Set(['brick', 'wood', 'floor']); // the clacks keep time with the speed
// Songs are mastered 3.4 dB below the stand-in tune.
const SONG_GAIN = 1.48;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });

// A setting that is left alone until it has somewhere to go.
class Dial {
  constructor(param, slow = 0.05) {
    this.param = param;
    this.slow = slow;
    this.at = param.value;
  }

  to(value, t) {
    if (Math.abs(value - this.at) < Math.abs(this.at) * 0.015 + 0.0002) return;
    this.at = value;
    this.param.setTargetAtTime(value, t, this.slow);
  }
}

// Plays one loop out of a family at a time, and fades from one to the next.
class Reel {
  constructor(ctx, out, type = 'highpass', freq = 20) {
    this.ctx = ctx;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = type;
    this.filter.frequency.value = freq;
    this.tone = new Dial(this.filter.frequency);
    const level = ctx.createGain();
    level.gain.value = 0;
    this.level = new Dial(level.gain, 0.04);
    this.filter.connect(level).connect(out);
    this.kind = null;
  }

  turn(kind, buffer, t) {
    if (kind === this.kind || (kind && !buffer)) return;
    this.kind = kind;
    if (this.source) {
      this.fade.gain.setTargetAtTime(0, t, 0.025);
      this.source.stop(t + 0.2);
      this.source = null;
    }
    if (!kind) return;
    this.fade = this.ctx.createGain();
    this.fade.gain.setValueAtTime(0, t);
    this.fade.gain.setTargetAtTime(1, t, 0.012);
    this.source = this.ctx.createBufferSource();
    this.source.buffer = buffer;
    this.source.loop = true;
    this.source.connect(this.fade).connect(this.filter);
    this.source.start(t, Math.random() * buffer.duration);
    this.rate = new Dial(this.source.playbackRate);
  }

  set(level, rate, t) {
    if (!this.source) return;
    this.level.to(level, t);
    this.rate.to(rate, t);
  }
}

export class Sound {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.turns = {};
    this.voices = [];
    this.heard = {};
    this.loops = {};
    this.was = {}; // the skater, a frame ago
    this.scene = null;
    this.next = [];
    this.frames = 0;
    this.folk = 0;
    this.stir = 0;
    this.chain = 0;
    this.letters = 0;
  }

  // Browsers only allow audio after a tap or key press.
  start() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      this.asleep = false;
      this.duck(this.quiet);
      return;
    }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    this.build(new Context());
    // One player for every song: iPhones only trust an element that has already
    // played from a tap.
    this.tape = new Audio();
    this.tape.crossOrigin = 'anonymous'; // a sandboxed page gets silence from it otherwise
    this.tape.preload = 'none';
    this.ctx.createMediaElementSource(this.tape).connect(this.songs);
    this.tape.addEventListener('playing', () => { this.spare.gain.value = 0; });
    this.tape.addEventListener('ended', () => this.spin(this.track + 1));
    this.tape.addEventListener('error', () => this.standIn());
    this.cue(this.place);
    this.applySettings();
  }

  // The desk itself, everything but the song player. Any audio context will do,
  // so the tests can listen in faster than real time.
  build(ctx) {
    this.ctx = ctx;
    const channel = (to, gain = 1) => {
      const g = ctx.createGain();
      g.gain.value = gain;
      g.connect(to);
      return g;
    };
    // Holds the peaks down and leaves the rest of the mix alone.
    this.master = ctx.createDynamicsCompressor();
    Object.entries({
      threshold: -9, knee: 6, ratio: 14, attack: 0.001, release: 0.12,
    }).forEach(([k, v]) => { this.master[k].value = v; });
    this.master.connect(channel(ctx.destination, 0.9));
    this.sfx = channel(this.master);
    this.dip = channel(this.master);
    this.music = channel(this.dip);
    this.songs = channel(this.music, SONG_GAIN);
    this.spare = channel(this.music, 0);
    this.noise = noiseBuffer(ctx, 2);
    // Whatever goes on in the level itself, and the echo it may have.
    this.air = channel(this.sfx);
    this.walls = ctx.createConvolver();
    this.walls.connect(this.sfx);
    const send = channel(this.walls, 0);
    this.air.connect(send);
    this.echo = new Dial(send.gain, 0.15);

    this.wheels = new Reel(ctx, this.air);
    this.slide = new Reel(ctx, this.air);
    this.skid = new Reel(ctx, this.air);
    this.wind = this.loop('bandpass', 0.05);
    this.low = this.loop('lowpass', 0.3);
    this.high = this.loop('bandpass', 0.3);
    // Leaves and insects come and go; the lights just hum.
    const swing = ctx.createGain();
    const [flutter, hum] = [ctx.createOscillator(), ctx.createOscillator()];
    flutter.connect(swing).connect(this.high.out.gain);
    this.flutter = { rate: new Dial(flutter.frequency), depth: new Dial(swing.gain, 0.3) };
    hum.type = 'triangle';
    hum.frequency.value = 120;
    const lights = channel(this.air, 0);
    this.hum = new Dial(lights.gain, 0.3);
    hum.connect(lights);
    [flutter, hum].forEach((o) => o.start());
    this.crowd = new Reel(ctx, this.air, 'lowpass', 1000);

    // The loops are drawn while the menus are up, with a breather before each so
    // that nothing stutters.
    this.ready = Object.keys(LOOPS).reduce((line, name) => line.then(() => pause(40)).then(() => bake(name, this.noise)).then((buffer) => {
      this.loops[name] = buffer;
    }), Promise.resolve()).catch(() => {});
  }

  // Music for a place: a map id, or 'theme'. Every try at a run moves on a song.
  cue(place, run = place) {
    this.place = place;
    this.chain = 0;
    this.letters = 0;
    if (!this.ctx) return;
    this.furnish(place);
    const turn = this.turns[run] || 0;
    this.turns[run] = turn + 1;
    this.spin(turn);
  }

  spin(track) {
    const songs = SONGS[this.place];
    this.track = track;
    this.tape.src = `music/${songs[track % songs.length]}.mp3`;
    this.duck(this.quiet);
  }

  standIn() {
    this.spare.gain.value = 1;
    if (this.loopReady) return;
    this.loopReady = true;
    renderMusic(this.ctx.sampleRate).then((buffer) => {
      const track = this.ctx.createBufferSource();
      track.buffer = buffer;
      track.loop = true;
      track.connect(this.spare);
      track.start();
    }).catch(() => {});
  }

  sleep() {
    this.asleep = true;
    if (!this.ctx) return;
    this.ctx.suspend();
    this.tape.pause();
  }

  applySettings() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfx.gain.setTargetAtTime(this.settings.sound ? 0.9 : 0, t, 0.03);
    this.duck(this.quiet);
  }

  // Music drops back in menus and pauses.
  duck(quiet) {
    this.quiet = quiet;
    if (!this.ctx) return;
    if (quiet) this.still();
    const on = this.settings.music && !this.hushed;
    this.music.gain.setTargetAtTime(on ? (quiet && 0.12) || 0.34 : 0, this.ctx.currentTime, 0.15);
    if (!on || this.asleep) this.tape.pause();
    else if (this.tape.paused && !this.tape.error) this.tape.play().catch(() => {});
  }

  // Silent while something else, such as the trailer, has the floor.
  hush(on) {
    this.hushed = on;
    this.duck(this.quiet);
  }

  // The music takes a step back, about 3 dB, while something big happens.
  bow() {
    const t = this.ctx.currentTime;
    const { gain } = this.dip;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(0.72, t, 0.02);
    gain.setTargetAtTime(1, t + 0.7, 0.25);
  }

  // Noise that never stops, turned up and down.
  loop(type, slow) {
    const { ctx } = this;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    const out = ctx.createGain();
    const g = ctx.createGain();
    g.gain.value = 0;
    s.connect(f).connect(out).connect(g).connect(this.air);
    s.start(0, Math.random());
    return {
      out, freq: new Dial(f.frequency, slow), sharp: new Dial(f.Q, slow), level: new Dial(g.gain, slow),
    };
  }

  // -------------------------------------------------------------- what is heard
  // Plays an event from the game. One with an `x` and a `z` comes from that spot
  // in the level, as heard from the camera; the rest are the player's own.
  play(e, level = 1) {
    const { type } = e;
    if (!this.ctx || !this.settings.sound || this.asleep || !SOUNDS[type]) return;
    if (type === 'combo') this.chain += 1;
    if (type === 'talk') this.still();
    const t = this.ctx.currentTime;
    const family = (MENU.has(type) && 'menu') || (e.x === undefined ? type : `their ${type}`);
    if (t - this.heard[family] < 0.04) return; // two at once is only twice as loud
    let { pan } = e;
    let loud = level;
    if (e.x !== undefined && this.ears) {
      const m = this.ears.matrixWorld.elements;
      const dx = e.x - m[12];
      const dz = e.z - m[14];
      const d = Math.hypot(dx, dz);
      pan = clamp((dx * m[0] + dz * m[2]) / Math.max(d, 5), -0.85, 0.85);
      loud /= 1 + (Math.max(0, d - 6) / (REACH[type] || 11)) ** 2;
    }
    if (loud < 0.03 || !this.makeRoom(t, loud)) return;
    this.heard[family] = t;
    const v = new Voice(this.ctx, this.noise, t);
    v.weight = loud;
    v.out.gain.value = loud * (LEVELS[type] || 1) * (0.9 + Math.random() * 0.2);
    v.end = v.out;
    if (pan) {
      v.end = this.ctx.createStereoPanner();
      v.end.pan.value = pan;
      v.out.connect(v.end);
    }
    v.end.connect(FLAT.has(type) ? this.sfx : this.air);
    const ride = this.sk ? this.sk.ride : undefined;
    SOUNDS[type](v, { ...(e.x === undefined && this.sk ? this.detail(e) : e), ride });
    this.voices.push(v);
    if (type === 'bank' || type === 'bail') this.chain = 0;
    if (BIG.has(type) || e.kind === 'special') this.bow();
  }

  // What a sound needs to know about the player beyond the event itself.
  detail(e) {
    const { sk, folk } = this;
    const more = { ...e, folk };
    if (['push', 'ollie', 'land'].includes(e.type)) more.under = underfoot(sk, this.plan);
    if (e.type === 'land') {
      const speed = Math.hypot(sk.vel.x, sk.vel.z);
      more.clean = speed > 3 ? Math.abs(sk.vel.x * sk.fwd.x + sk.vel.z * sk.fwd.z) / speed : 1;
    } else if (e.type === 'combo') more.n = this.chain;
    else if (e.type === 'collect' && e.item.kind === 'letter') {
      this.letters += 1;
      more.n = this.letters;
    }
    return more;
  }

  // Lets go of whatever has ended and, at the limit, of the quietest and oldest.
  makeRoom(t, loud) {
    const { voices } = this;
    for (let i = voices.length - 1; i >= 0; i -= 1) {
      if (voices[i].ends < t) voices.splice(i, 1)[0].end.disconnect();
    }
    if (voices.length < MOST) return true;
    let least = 0;
    for (let i = 1; i < voices.length; i += 1) if (voices[i].weight < voices[least].weight) least = i;
    if (voices[least].weight > loud) return false;
    voices.splice(least, 1)[0].cut(t);
    return true;
  }

  // --------------------------------------------------------- what goes on and on
  // Wheels, grinds and wind, driven by the skater every frame, and the place
  // around them a few times a second.
  drive(sk, live, camera, crowd, officer) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (sk.world !== this.world) {
      this.world = sk.world;
      this.plan = floorPlan(MAPS[sk.world.id]);
    }
    this.sk = sk;
    this.ears = camera;
    this.frames += 1;
    if (live) this.notice(sk);
    const { mode, speed } = sk;
    const pace = speed / 10;

    const rolling = live && mode === 'ground' && speed > 0.3;
    if (rolling && this.frames % 6 === 0) this.under = underfoot(sk, this.plan);
    if (rolling) this.wheels.turn(this.under, this.loops[this.under], t);
    this.wheels.set(rolling ? pace ** 1.1 * ROLL[this.under] : 0, clamp(JOINTED.has(this.under) ? pace : 0.6 + pace * 0.4, 0.25, 1.7), t);
    this.wheels.tone.to(sk.manual ? 420 : 20, t); // two wheels have less to say

    const kind = live && mode === 'grind' ? grindKind(sk.grind.rail.kind) : null;
    this.slide.turn(kind, this.loops[kind], t);
    this.slide.set(kind ? 0.4 + pace * 0.25 : 0, 0.7 + pace * 0.3, t);
    const braking = rolling && sk.braking && speed > 1.5;
    this.skid.turn(braking ? 'skid' : null, this.loops.skid, t);
    this.skid.set(braking ? pace * 0.55 : 0, 0.75 + pace * 0.3, t);

    const rush = live ? Math.max(0, (mode === 'air' ? sk.vel.length() * 1.15 : speed) - 5) / 12 : 0;
    this.wind.level.to(rush * rush * 0.14, t);
    this.wind.freq.to(420 + rush * 900, t);

    if (this.frames % 15 === 0) this.look(sk, crowd, t);
    if (live && this.scene) this.background(t);
    if (live && officer && !officer.away && officer.speed > 1) this.boots(officer);
  }

  // Things that happen to the skater that the game does not send word of.
  notice(sk) {
    const { was } = this;
    if (sk.hot && !was.hot) this.play({ type: 'hot' });
    if (sk.mode === 'air') {
      if (was.trick && !sk.trick) this.play({ type: 'catch' });
      if (was.mode === 'grind') this.play({ type: 'release', kind: was.rail });
    }
    if (sk.mode === 'grind') was.rail = sk.grind.rail.kind;
    was.hot = sk.hot;
    was.trick = sk.trick;
    was.mode = sk.mode;
  }

  boots(officer) {
    const stride = Math.floor(officer.phase / Math.PI);
    if (stride === this.stride) return;
    this.stride = stride;
    this.play({
      type: 'step', x: officer.x, z: officer.z, run: officer.speed > 4,
    });
  }

  // Sets out the background of a level, and the echo that belongs to it.
  furnish(place) {
    this.enter(null, this.ctx.currentTime);
    this.walls.buffer = null;
    if (!ECHOES[place]) return;
    echo(ECHOES[place], this.noise, this.ctx.sampleRate).then((buffer) => {
      if (this.place === place) this.walls.buffer = buffer;
    }).catch(() => {});
  }

  // Which part of the level this is, and who is about.
  look(sk, crowd, t) {
    if (this.place === 'theme') return;
    const id = sceneAt(sk.world, sk.pos.x, sk.pos.z);
    if (id && SCENES[id] !== this.scene) this.enter(SCENES[id], t);
    this.folk = 0;
    this.stir = 0;
    if (crowd) {
      for (let i = 0; i < crowd.people.length; i += 1) {
        const p = crowd.people[i];
        if (Math.hypot(p.x - sk.pos.x, p.z - sk.pos.z) < 17) {
          this.folk += 1;
          if (p.state === 'cheer' || p.state === 'gawk' || p.state === 'film') this.stir += 1;
        }
      }
    }
    const { crowd: [bright, level] = [900, 0], stands } = this.scene || {};
    const cheer = stands ? sk.world.cheer || 0 : 0;
    this.crowd.turn('babble', this.loops.babble, t);
    this.crowd.set(level * (1 + cheer * 2.4) + Math.min(6, this.folk) * 0.012 + Math.min(6, this.stir) * 0.022, 1 + Math.min(1, cheer + this.stir * 0.05) * 0.14, t);
    this.crowd.tone.to(bright * (1 + cheer) + this.stir * 160, t);
  }

  enter(scene, t) {
    this.scene = scene;
    const {
      low = [200, 0], high = [3000, 0.5, 0, 0.3], hum = 0, calls = [], echo: back = 0,
    } = scene || {};
    this.low.freq.to(low[0], t);
    this.low.level.to(low[1], t);
    this.high.freq.to(high[0], t);
    this.high.sharp.to(high[1], t);
    this.high.level.to(high[2], t);
    this.flutter.rate.to(high[3], t);
    this.flutter.depth.to(0.55, t);
    this.hum.to(hum, t);
    this.echo.to(back, t);
    if (!scene) this.crowd.turn(null, null, t);
    this.next = calls.map(([, gap]) => t + gap * Math.random());
  }

  // A bird, a frog, a train a long way off.
  background(t) {
    const { calls } = this.scene;
    for (let i = 0; i < calls.length; i += 1) {
      if (t > this.next[i]) {
        const [type, gap, level] = calls[i];
        this.next[i] = t + gap * (0.5 + Math.random());
        this.play({ type, pan: Math.random() * 1.6 - 0.8, x: undefined }, level * (0.6 + Math.random() * 0.4));
      }
    }
  }

  // Everything the skater does that goes on and on, stopped.
  still() {
    const t = this.ctx.currentTime;
    [this.wheels, this.slide, this.skid].forEach((reel) => reel.turn(null, null, t));
    this.wind.level.to(0, t);
  }
}
