// Effects are synthesised. Music is the songs in music/, two for each map and a
// theme for the menus. Where a song is missing, a synthesised loop stands in.
const BPM = 172;
const BEAT = 60 / BPM;
const BARS = 16;

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

const noiseBuffer = (ctx, seconds) => {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const d = buffer.getChannelData(0);
  for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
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

export class Sound {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.turns = {};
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
    this.ctx = new Context();
    const { ctx } = this;
    this.master = ctx.createDynamicsCompressor();
    this.master.connect(ctx.destination);
    this.sfx = ctx.createGain();
    this.sfx.connect(this.master);
    this.music = ctx.createGain();
    this.music.connect(this.master);
    this.noise = noiseBuffer(ctx, 2);
    this.roll = this.loop(420, 0.7);
    this.rumble = this.loop(130, 0.9);
    this.scrape = this.loop(2600, 3);
    this.ring = this.loop(4300, 9);
    this.spare = ctx.createGain();
    this.spare.gain.value = 0;
    this.spare.connect(this.music);
    // One player for every song: iPhones only trust an element that has already
    // played from a tap.
    this.tape = new Audio();
    this.tape.crossOrigin = 'anonymous'; // a sandboxed page gets silence from it otherwise
    this.tape.preload = 'none';
    ctx.createMediaElementSource(this.tape).connect(this.music);
    this.tape.addEventListener('playing', () => { this.spare.gain.value = 0; });
    this.tape.addEventListener('ended', () => this.spin(this.track + 1));
    this.tape.addEventListener('error', () => this.standIn());
    this.cue(this.place);
    this.applySettings();
  }

  // Music for a place: a map id, or 'theme'. Every try at a run moves on a song.
  cue(place, run = place) {
    this.place = place;
    if (!this.ctx) return;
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

  loop(freq, q) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    s.connect(f).connect(g).connect(this.sfx);
    s.start();
    return { f, g };
  }

  // Continuous wheel and grind noise, driven by the skater every frame.
  drive(sk, live) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const speed = sk.speed / 12;
    const rolling = live && sk.mode === 'ground' ? speed : 0;
    const grinding = live && sk.mode === 'grind' ? 1 : 0;
    const metal = grinding && sk.grind && ['rail', 'coping', 'beam'].includes(sk.grind.rail.kind) ? 1 : 0;
    this.roll.g.gain.setTargetAtTime(rolling * (sk.onGrass ? 0.05 : 0.17), t, 0.04);
    this.roll.f.frequency.setTargetAtTime((sk.onGrass ? 260 : 380) + speed * 520, t, 0.05);
    this.rumble.g.gain.setTargetAtTime(rolling * 0.3, t, 0.04);
    this.scrape.g.gain.setTargetAtTime(grinding * (metal ? 0.13 : 0.3), t, 0.02);
    this.scrape.f.frequency.setTargetAtTime(metal ? 2900 : 1150, t, 0.02);
    this.ring.g.gain.setTargetAtTime(metal * 0.5, t, 0.02);
  }

  burst(dur, gain, freq, {
    type = 'bandpass', q = 1, to = freq, at = 0,
  } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + at;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.sfx);
    s.start(t, Math.random(), dur + 0.02);
  }

  tone(freq, dur, gain, { type = 'sine', to = freq, at = 0 } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + at;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.sfx);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  growl(dur, gain) {
    if (!this.ctx) return;
    for (let i = 0; i < dur * 26; i += 1) this.burst(0.05, gain * (1 - i / (dur * 30)), 170 + Math.random() * 90, { q: 3, at: i / 26 });
    this.tone(62, dur, gain * 0.7, { type: 'sawtooth', to: 46 });
  }

  bell(midi, at = 0) {
    const f = hz(midi);
    [[1, 0.2, 2.6], [2, 0.12, 1.8], [2.4, 0.09, 1.4], [3, 0.05, 1], [0.5, 0.12, 3]].forEach(([k, g, d]) => this.tone(f * k, d, g, { at }));
  }

  play(e) {
    const { type } = e;
    if (type === 'push') this.burst(0.13, 0.16, 900, { to: 380, q: 0.8 });
    else if (type === 'ollie') {
      this.burst(0.05, 0.75, 1900, { q: 0.7 });
      this.tone(210, 0.09, 0.5, { to: 90 });
    } else if (type === 'land') {
      this.burst(0.07, 0.35 + Math.min(0.5, e.impact * 0.05), 1000, { q: 0.6 });
      this.tone(120, 0.13, 0.55, { to: 52 });
    } else if (type === 'trick') {
      this.burst(0.24, 0.22, 700, { to: 2400, q: 1.6 });
      if (e.kind === 'special') this.growl(0.7, 0.5);
      if (e.name === 'Chomp Grab') this.burst(0.05, 0.8, 2300, { q: 2, at: 0.13 });
    } else if (type === 'grind') {
      this.burst(0.1, 0.6, 2600, { q: 2 });
      this.tone(e.kind === 'ledge' || e.kind === 'bench' ? 180 : 740, 0.12, 0.2, { type: 'triangle' });
    } else if (type === 'bonk') this.tone(110, 0.16, 0.6, { to: 60, type: 'triangle' });
    else if (type === 'bail') {
      this.tone(100, 0.25, 0.8, { to: 40 });
      this.burst(0.35, 0.5, 500, { to: 160, q: 0.6 });
      this.growl(0.4, 0.45);
    } else if (type === 'bank' && e.points >= 1000) {
      [0, 4, 7].forEach((n, i) => this.tone(hz(76 + n), 0.16, 0.14, { type: 'triangle', at: i * 0.05 }));
    } else if (type === 'gap') [0, 5, 9, 12].forEach((n, i) => this.tone(hz(72 + n), 0.2, 0.16, { type: 'square', at: i * 0.055 }));
    else if (type === 'collect') [0, 7, 12].forEach((n, i) => this.tone(hz(79 + n), 0.26, 0.2, { type: 'triangle', at: i * 0.06 }));
    else if (type === 'goal') [0, 4, 7, 12, 16].forEach((n, i) => this.tone(hz(67 + n), 0.36, 0.2, { type: 'triangle', at: i * 0.085 }));
    else if (type === 'splash') {
      this.burst(0.5, 0.6, 900, { to: 260, q: 0.5 });
      this.burst(0.7, 0.3, 2600, { to: 700, q: 0.8, at: 0.06 });
    } else if (type === 'talk') [0, 4, 2].forEach((n, i) => this.tone(hz(64 + n), 0.1, 0.18, { type: 'square', at: i * 0.09 }));
    else if (type === 'helped') [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => this.tone(hz(65 + n), 0.3, 0.2, { type: 'triangle', at: i * 0.09 }));
    else if (type === 'leave') {
      this.tone(96, 0.5, 0.7, { to: 44 });
      this.burst(0.9, 0.4, 900, { to: 140, q: 0.8, at: 0.05 });
    } else if (type === 'late') [7, 4, 0].forEach((n, i) => this.tone(hz(57 + n), 0.3, 0.22, { type: 'triangle', at: i * 0.16 }));
    else if (type === 'whistle') {
      [0, 0.2].forEach((at) => {
        for (let i = 0; i < 6; i += 1) this.tone(2300 + (i % 2) * 260, 0.035, 0.16, { type: 'square', at: at + i * 0.026 });
      });
    } else if (type === 'yelp') this.tone(420 + e.pitch * 380, 0.2, 0.12, { to: 820 + e.pitch * 520, type: 'triangle' });
    else if (type === 'cheer') {
      // A small crowd: noise shaped by a few vowels, with a whoop on top.
      const loud = Math.min(1, 0.35 + e.count * 0.07);
      [620, 1050, 2400].forEach((f, i) => this.burst(1.3, loud * [0.32, 0.26, 0.09][i], f, { to: f * 1.15, q: 1.6, at: i * 0.03 }));
      [0, 0.24, 0.42].forEach((at, i) => this.tone(430 + i * 120, 0.3, 0.05 * loud, { to: 880 + i * 90, type: 'sawtooth', at }));
    } else if (type === 'caught') {
      this.burst(0.18, 0.7, 1800, { to: 300, q: 1.2 });
      this.growl(0.7, 0.5);
    } else if (type === 'tug') {
      this.burst(0.06, 0.4, 700 + e.grip * 900, { q: 1.4 });
      this.tone(130 + e.grip * 160, 0.08, 0.25, { type: 'triangle' });
    } else if (type === 'free') {
      this.growl(0.5, 0.55);
      [0, 7, 12, 19].forEach((n, i) => this.tone(hz(60 + n), 0.24, 0.2, { type: 'square', at: i * 0.06 }));
    } else if (type === 'missed') this.burst(0.22, 0.4, 500, { to: 1700, q: 1.4 });
    else if (type === 'chimes') [76, 72, 74, 67].forEach((n, i) => this.bell(n - 12, i * 0.55));
    else if (type === 'tick') this.tone(e.last ? 1320 : 880, 0.08, 0.2, { type: 'square' });
  }
}
