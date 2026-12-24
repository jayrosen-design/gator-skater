// The gator catcher: a campus officer with a snare pole, good intentions and
// not quite enough breath. No rendering in here.
import { CLEARANCE, room, travel } from './crowd.js';
import { quip } from './talk.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const extra = (sk) => room(sk) - CLEARANCE; // the big ones are held at a longer arm

export const DOWN_TIME = 2.4; // flat on the ground after a miss

const LINES = {
  spot: ['Hey! No skating!', 'Freeze, {it}!', 'Stop that {formal}!', 'License and registration!'],
  miss: ['Oof!', 'Almost had it!', 'Slippery thing!', 'My hat!'],
  puff: ['Too... fast...', 'I need... a minute...', 'Should have brought the cart.'],
  hold: ['Gotcha!'],
  dazed: ['Who put {a} on WHEELS?', 'I am too old for this.'],
};
const OWN = {
  gator: { hold: ['Easy now, big fella!'] },
  big: { hold: ['I am going to need a bigger pole.'], spot: ['Backup! BACKUP!'] },
  little: { hold: ['Easy now, little fella!'] },
  animal: { dazed: ['They only trained me for gators.'], spot: ['You are not even a gator!'] },
  possum: { hold: ['Do not play dead. I know that one.'] },
  turtle: { hold: ['I caught a turtle. Do not clap.'], puff: ['Outrun... by a turtle...'] },
  armadillo: { hold: ['It is a ball. Now what?'] },
  iguana: { hold: ['Easy now, tiny dragon!'] },
  snake: { hold: ['Hold still! Which end is which?'], spot: ['Hands up! ...Never mind.'] },
};

// The tug of war once the snare is on. Every tap pulls; the rope pulls back.
export class Struggle {
  constructor(round) {
    this.limit = 6; // seconds until the officer wins
    this.pull = Math.max(0.06, 0.09 * 0.9 ** round);
    this.left = this.limit;
    this.grip = 0;
  }

  tap() {
    this.grip = Math.min(1, this.grip + this.pull);
  }

  // Returns 'free', 'lost' or null while it is still going on.
  update(dt) {
    if (this.grip >= 1) return 'free';
    this.left = Math.max(0, this.left - dt);
    this.grip = Math.max(0, this.grip - 0.15 * dt);
    return this.left === 0 ? 'lost' : null;
  }
}

export class Officer {
  constructor(world, nav, spots, random = Math.random) {
    this.world = world;
    this.nav = nav;
    this.spots = spots;
    this.random = random;
    this.said = [];
    this.events = [];
    this.round = 0;
    Object.assign(this, {
      id: 99, officer: true, x: 0, y: 0, z: 0, yaw: 0, lift: 0, duck: 0, speed: 0, phase: 0, state: 'patrol', t: 0, act: 'pole', distance: Infinity,
    });
    this.path = null;
    this.leg = 0;
    this.repath = 0;
    this.breath = 9;
    this.grace = 0;
  }

  // Starts a run well away from the gator.
  start(sk) {
    const far = this.spots
      .map((s) => [Math.abs(Math.hypot(s.x - sk.pos.x, s.z - sk.pos.z) - 45), s])
      .sort((a, b) => a[0] - b[0])[0][1];
    this.x = far.x;
    this.z = far.z;
    this.y = this.nav.h[this.nav.cell(far.x, far.z)];
    this.round = 0;
    this.breath = 9;
    this.grace = 5;
    this.path = null;
    this.become('patrol');
  }

  become(state) {
    this.state = state;
    this.t = 0;
  }

  say(kind) {
    this.said.push({ who: this, text: quip(this.random, kind, this.prey, LINES, OWN), kind: 'officer' });
  }

  // On its belly on the ground, wheels down, and not just picked up.
  catchable(sk) {
    return this.grace <= 0 && sk.mode === 'ground' && sk.time > 1 && Math.abs(sk.pos.y - this.y) < 1;
  }

  update(dt, sk) {
    this.t += dt;
    this.prey = sk.ride;
    if (sk.mode === 'bail') this.grace = Math.max(this.grace, 1.6);
    else this.grace -= dt;
    this.distance = Math.hypot(sk.pos.x - this.x, sk.pos.z - this.z);
    this[this.state](dt, sk, this.distance);
  }

  go(dt, heading, pace) {
    this.speed += (pace - this.speed) * (1 - Math.exp(-5 * dt));
    const far = this.speed * dt;
    const moved = [0, 0.5, -0.5, 1.1, -1.1, 1.7, -1.7, 2.3, -2.3].some((turn) => {
      const x = this.x + Math.sin(heading + turn) * far;
      const z = this.z + Math.cos(heading + turn) * far;
      const h = this.nav.footing(x, z);
      if (!(Math.abs(h - this.y) < 0.5)) return false;
      this.x = x;
      this.z = z;
      this.y += (h - this.y) * Math.min(1, dt * 14);
      this.yaw += wrap(heading + turn - this.yaw) * (1 - Math.exp(-9 * dt));
      return true;
    });
    if (!moved) this.speed = 0;
    this.phase += this.speed * dt * (this.speed > 2.6 ? 2.7 : 4.2);
    return moved;
  }

  // Heads for a point, straight if the way is clear and round if it is not.
  seek(dt, x, z, pace) {
    this.repath -= dt;
    if (!this.path || this.repath <= 0) {
      this.direct = this.nav.clear(this.x, this.z, x, z);
      this.path = this.direct ? [] : this.nav.path(this.x, this.z, x, z);
      this.repath = this.direct ? 0.25 : 1.2;
      this.leg = this.path && this.path.length > 1 && this.nav.clear(this.x, this.z, ...this.path[1]) ? 1 : 0;
    }
    const target = this.direct ? [x, z] : this.path && this.path[this.leg];
    if (!target) {
      this.path = null;
      return false;
    }
    if (!this.direct && Math.hypot(target[0] - this.x, target[1] - this.z) < 0.5) this.leg += 1;
    return this.go(dt, Math.atan2(target[0] - this.x, target[1] - this.z), pace);
  }

  // Works round towards wherever the noise is coming from.
  patrol(dt, sk, d) {
    if (d < 27 && this.grace <= 0 && Math.abs(sk.pos.y - this.y) < 4) {
      this.become('spot');
      this.say('spot');
      this.events.push({ type: 'whistle' });
      return;
    }
    if (!this.beat || Math.hypot(this.beat.x - this.x, this.beat.z - this.z) < 1.5 || this.t > 9) {
      const near = [...this.spots].sort((a, b) => Math.hypot(a.x - sk.pos.x, a.z - sk.pos.z) - Math.hypot(b.x - sk.pos.x, b.z - sk.pos.z));
      this.beat = near[Math.floor(this.random() * 3)];
      this.t = 0;
      this.path = null;
    }
    this.seek(dt, this.beat.x, this.beat.z, 3);
  }

  spot(dt, sk) {
    this.speed = 0;
    this.yaw += wrap(Math.atan2(sk.pos.x - this.x, sk.pos.z - this.z) - this.yaw) * (1 - Math.exp(-9 * dt));
    if (this.t > 0.7) this.become('chase');
  }

  chase(dt, sk, d) {
    this.breath -= dt;
    if (d > 46) {
      this.become('patrol');
      return;
    }
    if (this.breath <= 0) {
      this.become('puff');
      this.say('puff');
      return;
    }
    if (d < 2.9 + extra(sk) && this.catchable(sk)) {
      this.become('lunge');
      return;
    }
    // Quicker from far off than close up, so a gator at speed always gets away.
    const [vx, vz] = travel(sk);
    const lead = clamp(d / 14, 0, 0.6);
    const pace = 6.3 + clamp((d - 6) / 12, 0, 1) * 2.7;
    if (d < 1.9 + extra(sk)) {
      this.spot(dt, sk);
      this.state = 'chase';
      return;
    }
    if (!this.seek(dt, sk.pos.x + vx * lead, sk.pos.z + vz * lead, pace)) this.seek(dt, sk.pos.x, sk.pos.z, pace);
  }

  // Draw back, then thrust. The wind-up is the moment to jump.
  lunge(dt, sk) {
    if (this.t < 0.34) {
      this.yaw += wrap(Math.atan2(sk.pos.x - this.x, sk.pos.z - this.z) - this.yaw) * (1 - Math.exp(-10 * dt));
      this.go(dt, this.yaw, 2.5);
      return;
    }
    this.go(dt, this.yaw, 5.2);
    const tipX = this.x + Math.sin(this.yaw) * 1.5;
    const tipZ = this.z + Math.cos(this.yaw) * 1.5;
    if (this.catchable(sk) && Math.hypot(tipX - sk.pos.x, tipZ - sk.pos.z) < 1.1 + extra(sk)) {
      this.become('hold');
      this.say('hold');
      this.events.push({ type: 'caught' });
    } else if (this.t > 0.62) {
      this.become('down');
      this.say('miss');
      this.events.push({ type: 'missed' });
    }
  }

  hold(dt, sk) {
    this.speed = 0;
    this.yaw = Math.atan2(sk.pos.x - this.x, sk.pos.z - this.z);
  }

  // The gator got loose.
  lose() {
    this.round += 1;
    this.grace = 4.5;
    this.breath = 9;
    this.become('dazed');
    this.say('dazed');
  }

  down() {
    this.speed = 0;
    if (this.t > DOWN_TIME) this.become('chase');
  }

  puff() {
    this.speed = 0;
    if (this.t < 3) return;
    this.breath = 9;
    this.become('chase');
  }

  dazed() {
    this.speed = 0;
    if (this.t > 4.6) this.become('patrol');
  }
}
