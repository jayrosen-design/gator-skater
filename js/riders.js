// Everybody else on a skateboard. Each rider is a full Skater following a line
// round the level: [x, z, what to do there], where the act is 'lip' (ride up
// it and throw something), 'hop' (jump off the end) or 'grind' (get on here).
import { Skater } from './skater.js';
import { quip } from './talk.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const STICKS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
const LINES = {
  cheer: ['Now that is swamp style.', 'Do it again, {pal}!', 'I felt that in my scales.', 'Cold blood, hot tricks.', 'Teach me that one!'],
  pass: ['On your tail!', 'Coming through!', 'Belly down, {pal}.', 'Mind the slime.', 'Race you to the pool.'],
  bail: ['I meant to do that.', 'My tail broke the fall.', 'Tell nobody.'],
};

const GATOR = {
  kind: 'gator', look: undefined, name: 'The Gator', size: 1,
};

export class Rider {
  constructor(world, spec, random) {
    Object.assign(this, spec);
    this.random = random;
    this.sk = new Skater(world, random);
    this.points = 0;
    this.held = {};
    this.edges = {};
    this.state = {
      x: 0, y: 0, spin: 0, jump: false, flip: false, grab: false, grind: false,
    };
    this.pace = spec.pace || 9;
    this.start();
  }

  start(i = 0) {
    const { line, sk } = this;
    const [ax, az] = line[i];
    const [bx, bz] = line[(i + 1) % line.length];
    sk.spawn(ax, sk.world.sample(ax, az, {}).h, az, Math.atan2(bx - ax, bz - az));
    sk.speed = 5;
    this.at = (i + 1) % line.length;
    this.lost = 0;
    this.trick = 0;
    this.wasAir = false;
    this.dare = null; // the last hard bit tried
  }

  next() {
    const act = this.line[this.at][2];
    if (act === 'hop' || act === 'grind') this.dare = this.at;
    this.at = (this.at + 1) % this.line.length;
    this.lost = 0;
  }

  // Back a few points, for a proper run-up at the hard bit.
  again() {
    this.at = (this.dare + this.line.length - 3) % this.line.length;
    this.lost = 0;
  }

  // `others` are positions to steer round, `far` says nobody would see a reset.
  update(dt, others, far) {
    const { sk, state } = this;
    const [tx, tz, act] = this.line[this.at];
    const dx = tx - sk.pos.x;
    const dz = tz - sk.pos.z;
    const d = Math.hypot(dx, dz);
    this.lost += dt;
    Object.assign(state, {
      x: 0, y: 0, jump: false, flip: false, grab: false, grind: false,
    });

    if (sk.mode === 'air') this.air(dt, act);
    else if (sk.mode === 'grind') {
      sk.balance *= 0.8; // been doing this for years
      state.grind = true;
    } else if (sk.mode === 'ground') {
      if (this.wasAir && act === 'lip' && sk.up.y > 0.4) this.next();
      if (sk.up.y > 0.9) this.wasAir = false;
      let turn = Math.atan2(dx, dz) - Math.atan2(sk.fwd.x, sk.fwd.z);
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      let steer = -turn * 2.2;
      // Room for others: lean away from whoever is close ahead.
      let near = 9;
      others.forEach((p) => {
        if (p === sk.pos || Math.abs(p.y - sk.pos.y) > 1.5) return;
        const ox = p.x - sk.pos.x;
        const oz = p.z - sk.pos.z;
        const o = Math.hypot(ox, oz);
        const ahead = ox * sk.fwd.x + oz * sk.fwd.z;
        if (o > 4.5 || ahead < -0.4) return;
        near = Math.min(near, o);
        const side = ox * sk.fwd.z - oz * sk.fwd.x; // positive: they are on the left
        steer += (side > 0 ? 1 : -1) * (4.5 - o) * 0.55;
      });
      state.x = clamp(steer, -1, 1);
      if (sk.up.y > 0.9) {
        if (sk.speed < this.pace - 1.5) state.y = 1;
        if (sk.speed > this.pace + 2 || (Math.abs(turn) > 1.1 && sk.speed > 6)) state.y = -1;
      } else state.x = 0;
      const window = act === 'grind' ? [5.5, 2.4] : [5, 1];
      const aimed = Math.abs(turn) < 0.5 && (act === 'hop' || act === 'grind');
      if (act === 'hop' && d < 4 && sk.speed < 7) {
        this.dare = this.at;
        this.again();
      } else if (aimed && d < window[0] && d > window[1]) state.jump = true;
      else if (near < 1.5 && sk.up.y > 0.95) state.jump = !this.held.jump; // over the top, then
      if (act === 'grind' && d <= window[1] + 0.4) this.wantRail = 0.9;
      if (act !== 'lip' && d < 2.2 && !state.jump) this.next();
      // Missed it: carry on to the next thing.
      if (this.lost > 7) {
        if (far && this.lost > 11) this.start(this.at);
        else if (this.lost < 7 + dt * 1.5) this.at = (this.at + 1) % this.line.length;
      }
    } else this.wasAir = false;

    this.wantRail = Math.max(0, (this.wantRail || 0) - dt);
    if (this.wantRail > 0) state.grind = true;
    const { held, edges } = this;
    ['jump', 'flip', 'grab', 'grind'].forEach((k) => {
      edges[`${k}Down`] = state[k] && !held[k];
      edges[`${k}Up`] = !state[k] && !!held[k];
      held[k] = state[k];
    });
    sk.update(dt, { state, edges });
    this.happened = sk.events.splice(0);
    this.happened.forEach((e) => {
      if (e.type === 'bank') this.points += e.points * (this.style || 1);
    });
    if (act === 'grind' && this.happened.some((e) => e.type === 'grind')) this.next();
    if (this.dare !== null && this.happened.some((e) => e.type === 'bail')) this.again();
  }

  // One trick per jump, let go in good time.
  air() {
    const { sk, state } = this;
    if (!this.wasAir) {
      this.wasAir = true;
      this.trick = this.random() < 0.6 ? 1 : 2;
      this.stick = STICKS[Math.floor(this.random() * STICKS.length)];
      this.twist = this.random() < 0.5 ? 0 : Math.sign(this.random() - 0.5);
    }
    const rising = sk.vel.y > (sk.vert ? 2.6 : 1);
    if (rising && sk.airTime > 0.08) {
      if (this.trick === 1) state.grab = true;
      if (this.trick === 2 && sk.airTime < 0.2) state.flip = true;
      if (sk.airTime < 0.2) [state.x, state.y] = this.stick;
    } else if (this.trick === 1 && sk.vert && sk.vel.y > -2.2) state.grab = true;
  }
}

export class Riders {
  constructor(world, specs, random = Math.random) {
    this.random = random;
    this.world = world;
    this.specs = specs;
    this.list = specs.map((spec, i) => Object.assign(new Rider(world, spec, random), { id: i, lift: -1 }));
    this.said = [];
    this.quiet = 4;
  }

  // Nobody meets themselves out here: if the player is one of the locals today,
  // The Gator skates that line instead. A gator of your own may share a name.
  welcome({ id, name }) {
    this.list.forEach((r, i) => Object.assign(r, this.specs[i], id !== 'mine' && this.specs[i].name === name && GATOR));
  }

  update(dt, player, crowd = []) {
    this.guest = player.ride;
    const others = [player.pos, ...this.list.map((r) => r.sk.pos), ...crowd];
    this.quiet -= dt;
    this.list.forEach((r) => {
      const { pos } = r.sk;
      const d = Math.hypot(pos.x - player.pos.x, pos.z - player.pos.z);
      r.update(dt, others, d > 24);
      Object.assign(r, { x: pos.x, y: pos.y, z: pos.z });
      if (this.quiet > 0 || d > 7) return;
      if (r.happened.some((e) => e.type === 'bail')) this.say(r, 'bail');
      else if (d < 4 && this.random() < 0.01) this.say(r, 'pass');
    });
  }

  say(who, kind) {
    this.said.push({ who, text: quip(this.random, kind, this.guest, LINES) });
    this.quiet = 5;
  }

  // The player landed something worth `points`.
  applaud(points, p) {
    if (points < 1500) return;
    const near = this.list.filter((r) => Math.hypot(r.x - p.x, r.z - p.z) < 14);
    if (near.length) this.say(near[Math.floor(this.random() * near.length)], 'cheer');
  }
}
