// Arcade skateboard physics, tricks and scoring. No rendering in here.
import { Vector3, Quaternion, Matrix4 } from '../vendor/three.module.min.js';
import { PLAIN } from './roster.js';
import { World } from './world.js';

const STEP = 1 / 120;
const GRAVITY = 19;
const VERT_GRAVITY = 15.5;
const MAX_SPEED = 17;
const ROLL = 8; // where it settles by itself on the flat
const PUSH = 12.7; // and with the player asking for more
const HEADROOM = 0.9;
const KERB = 0.32; // the tallest step it rolls up: anything higher is a wall
const NOSE = 0.75; // how far the snout and the shoulders are from the middle
const SHOULDER = 0.42;
const UP = new Vector3(0, 1, 0);
const HALF_TURN = new Quaternion(0, 1, 0, 0);
const TURN_RATE = 1 - Math.exp(-36 * STEP); // how fast what is drawn turns, in each of two stages
const CATCH_UP = 28; // and how fast it makes up for a jump in position
// Feet are numbered front left, front right, back left, back right.
const HURRY = [[0, 3], [1, 2]];
const CRUISE = [[0, 3], [3], [1, 2], [2]];
export const KICK = { plant: 0.3, lift: 0.64 }; // when, in a kick, the foot is on the ground

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);

// Total board rotation of each flip: roll (z), shuv (y) and pitch (x), in turns.
export const FLIPS = {
  n: { name: 'Kickflip', points: 100, turns: [0, 0, 1] },
  l: { name: 'Varial Kickflip', points: 150, turns: [0, 0.5, 1] },
  r: { name: 'Heelflip', points: 100, turns: [0, 0, -1] },
  u: { name: 'Impossible', points: 200, turns: [1, 0, 0] },
  d: { name: '360 Shove-It', points: 150, turns: [0, 1, 0] },
};
export const GRABS = {
  n: { name: 'Indy', points: 150, pose: 'indy' },
  l: { name: 'Melon', points: 150, pose: 'melon' },
  r: { name: 'Method', points: 175, pose: 'method' },
  u: { name: 'Chomp Grab', points: 250, pose: 'chomp' },
  d: { name: 'Tail Curl', points: 200, pose: 'tail' },
};
export const DEATH_ROLL = { name: 'Death Roll', points: 2500, duration: 0.78 };
const FLIP_TIME = 0.42;
const DONE = 0.6; // how far round a flip has to be to land it
const GRACE = 0.15; // seconds on the ground in which a trick may still be finished
const SQUARE = 0.24; // seconds before touching down that it starts to straighten out
const SNAP = 9; // and how fast, in radians a second
const SIDEWAYS = 0.3; // less in line than this with the way it is going, and it falls
const STALE = [1, 0.8, 0.6, 0.4, 0.25];

const stickDir = (x, y) => {
  if (Math.hypot(x, y) < 0.4) return 'n';
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'l' : 'r';
  return y > 0 ? 'u' : 'd';
};

const q1 = new Quaternion();
const v1 = new Vector3();
const v2 = new Vector3();
const v3 = new Vector3();
const m1 = new Matrix4();

export class Skater {
  constructor(world, random = Math.random) {
    this.world = world;
    this.random = random;
    this.events = [];
    this.pos = new Vector3();
    this.vel = new Vector3();
    this.fwd = new Vector3(0, 0, 1);
    this.up = new Vector3(0, 1, 0);
    this.quat = new Quaternion();
    this.lead = new Quaternion();
    this.slip = new Vector3(); // from `pos` to where the body is drawn
    this.slipVel = new Vector3();
    this.body = new Vector3();
    this.last = { pos: new Vector3(), quat: new Quaternion() };
    this.view = { pos: new Vector3(), quat: new Quaternion() }; // draw it here
    this.safe = new Vector3();
    this.takeoff = new Vector3();
    this.surface = {};
    this.probe = {};
    this.nose = {};
    this.input = {
      x: 0, y: 0, jump: false, flip: false, grab: false, grind: false, spin: 0,
    };
    this.edge = {};
    this.ride = PLAIN; // how whoever is on the board handles
    this.spawn(0, 0, 0, 0);
  }

  spawn(x, y, z, yaw) {
    this.pos.set(x, y, z);
    this.safe.copy(this.pos);
    this.fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
    this.up.copy(UP);
    this.vel.set(0, 0, 0);
    this.speed = 0;
    this.mode = 'ground';
    this.time = 0;
    this.accumulator = 0;
    this.edge = {};
    this.steer = 0;
    this.crouch = 0;
    this.kicks = [1, 1, 1, 1]; // how far through its kick each foot is
    this.kickCount = 0;
    this.kickTime = 0.4;
    this.kickWait = 0;
    this.stopKicking();
    this.sliding = false;
    this.rudder = 0;
    this.skid = 0; // how far into a slide turn it is, 0 to 1
    this.pushPhase = 0;
    this.airTime = 0;
    this.landed = -1;
    this.spin = 0;
    this.spinVel = 0;
    this.vert = null;
    this.jumped = false;
    this.trick = null;
    this.trickQueue = null;
    this.grind = null;
    this.manual = null;
    this.railLock = null;
    this.railLockTime = 0;
    this.grindBuffer = 0;
    this.popBuffer = 0;
    this.parked = false; // braked to a stop, and nobody has asked for more since
    this.balance = 0;
    this.drift = 0;
    this.switchYaw = 0;
    this.bailTime = 0;
    this.lastWall = { t: -1, nx: 0, nz: 0 };
    this.score = 0;
    this.special = 0;
    this.hot = false;
    this.combo = [];
    this.airTricks = [];
    this.used = {};
    this.bestCombo = 0;
    this.world.sample(x, z, this.surface);
    this.appear();
    this.events.length = 0;
  }

  emit(type, data = {}) {
    this.events.push({ type, ...data });
  }

  update(dt, input) {
    Object.assign(this.input, input.state);
    Object.keys(input.edges).forEach((k) => {
      if (input.edges[k]) this.edge[k] = true;
    });
    this.accumulator = Math.min(this.accumulator + dt, 0.1);
    while (this.accumulator >= STEP) {
      this.accumulator -= STEP;
      this.last.pos.copy(this.body);
      this.last.quat.copy(this.quat);
      this.step(STEP);
      this.follow(STEP);
      this.edge = {};
    }
    // Between the last two steps, by as much of the next one as has gone by.
    const { view, last } = this;
    const k = this.accumulator / STEP;
    view.pos.lerpVectors(last.pos, this.body, k);
    view.quat.slerpQuaternions(last.quat, this.quat, k);
    this.switchYaw = damp(this.switchYaw, 0, 9, dt);
  }

  // The snare is on: the ride and the combo are both over for now.
  seize() {
    this.combo = [];
    this.airTricks = [];
    this.manual = null;
    this.trick = null;
    this.stopKicking();
    this.speed = 0;
    this.crouch = 0;
  }

  // And off again, at a gallop.
  breakFree(yaw) {
    this.fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
    this.fwd.addScaledVector(this.up, -this.fwd.dot(this.up)).normalize();
    this.speed = 11.5;
    this.special = Math.min(1, this.special + 0.25);
  }

  // Ran into somebody's bicycle at `closing` metres a second.
  clip(closing) {
    if (this.mode === 'grind') this.vel.copy(this.grind.heading).multiplyScalar(this.speed);
    else if (this.mode === 'ground') this.vel.copy(this.fwd).multiplyScalar(this.speed);
    if (closing > 5) {
      this.vel.multiplyScalar(0.45);
      this.vel.y = 2.6;
      this.bail('Traffic!');
    } else this.speed *= 0.3;
  }

  // The way up and forward say, x right-handed from up × forward.
  facing() {
    v1.crossVectors(this.up, this.fwd).normalize();
    v2.crossVectors(this.fwd, v1);
    m1.makeBasis(v1, v2, this.fwd);
    return q1.setFromRotationMatrix(m1);
  }

  // Somewhere else altogether: nothing to glide from.
  appear() {
    this.slip.set(0, 0, 0);
    this.slipVel.set(0, 0, 0);
    this.quat.copy(this.facing());
    this.lead.copy(this.quat);
    this.body.copy(this.pos);
    [this.last, this.view].forEach((v) => {
      v.pos.copy(this.pos);
      v.quat.copy(this.quat);
    });
  }

  // What is drawn turns after the heading, and glides over any sudden shift.
  follow(dt) {
    const { slip, slipVel } = this;
    this.quat.slerp(this.lead.slerp(this.facing(), TURN_RATE), TURN_RATE);
    slipVel.multiplyScalar(1 - 2 * CATCH_UP * dt).addScaledVector(slip, -CATCH_UP * CATCH_UP * dt);
    slip.addScaledVector(slipVel, dt);
    this.body.copy(this.pos).add(slip);
  }

  // Rolling tail first: the heading turns about at once, and the body swings
  // round after it.
  turnAbout() {
    this.fwd.negate();
    this.switchYaw += Math.PI;
    [this.quat, this.lead, this.last.quat].forEach((q) => q.multiply(HALF_TURN));
  }

  step(dt) {
    this.time += dt;
    this.grindBuffer = this.edge.grindDown ? 0.3 : this.grindBuffer - dt;
    this.popBuffer -= dt;
    this.railLockTime -= dt;
    // Quicker to straighten up or turn back than to lean in.
    this.steer = damp(this.steer, this.input.x, this.input.x * this.steer <= 0 ? 20 : 13, dt);
    if (this.edge.jumpDown) this.crouch = 0;
    if (this.mode !== 'bail') this.readTricks(dt);
    if (this.mode === 'ground') this.stepGround(dt);
    else if (this.mode === 'air') this.stepAir(dt);
    else if (this.mode === 'grind') this.stepGrind(dt);
    else this.stepBail(dt);
    // A full meter stays hot, and usable, until it has drained away.
    if (this.special >= 1) this.hot = true;
    const drain = this.hot ? 0.04 : 0.01;
    if (this.combo.length === 0) this.special = Math.max(0, this.special - drain * dt);
    if (this.special === 0) this.hot = false;
  }

  // ---------------------------------------------------------------- ground
  stepGround(dt) {
    const { input: inp, up, ride } = this;
    const crouching = inp.jump;
    this.crouch = crouching ? Math.min(this.crouch + dt, 0.5) : this.crouch;

    const flat = up.y > 0.93;
    const braking = inp.y < -0.5 && !this.manual;
    // Brake and steer together and the tail comes round: a tight slide turn.
    this.sliding = braking && flat && Math.abs(this.steer) > 0.3 && this.speed > 1.5;
    let grip = clamp(4.03 - 0.14 * this.speed, 1.9, 3.2);
    if (this.manual) grip *= 0.6;
    // Past a lean, the tail goes down on the inside of the bend and pulls it tighter.
    const dig = flat && !this.manual ? Math.max(0, Math.abs(this.steer) - 0.4) / 0.6 : 0;
    this.rudder = damp(this.rudder, Math.sign(this.steer) * dig, 9, dt);
    this.skid = damp(this.skid, this.sliding ? 1 : 0, 16, dt);
    const dug = 1 + Math.abs(this.rudder) * 0.3;
    grip *= dug + (2.1 - dug) * this.skid;
    this.fwd.applyAxisAngle(up, -this.steer * grip * ride.turn * dt);

    const { solid } = this.surface;
    this.onGrass = flat && (solid === null || solid.look === 'ground') && this.world.isGrass(this.pos.x, this.pos.z);
    let target = this.onGrass ? this.world.turf : ROLL;
    if (inp.y > 0.5) target += this.onGrass ? 3.2 : PUSH - ROLL;
    target *= ride.top;
    this.braking = braking && flat && this.speed > 0.5;
    if (braking && flat) {
      let bite = 17;
      if (this.sliding) bite = this.speed > 4 ? 8 : 3.5;
      this.speed = Math.max(0, this.speed - bite * dt);
      this.stopKicking();
      this.parked = this.speed < 0.3;
    } else if (this.parked && !crouching && inp.y < 0.3 && Math.abs(inp.x) < 0.3 && this.speed < 1) {
      this.stopKicking(); // time for a chat
    } else if (this.manual) {
      this.stopKicking();
      this.speed -= 0.35 * dt;
    } else {
      this.parked = false;
      if (flat) this.stepKicks(dt, target, !crouching);
      else this.stopKicking();
      if (this.speed > target) this.speed -= (this.speed - target) * ((this.onGrass && 1.6) || (flat && 1.1) || 0.3) * dt;
      this.speed -= (flat && !crouching ? 0.7 : 0.35) * dt;
    }

    const slopeAccel = -GRAVITY * this.fwd.y;
    this.speed += slopeAccel * (slopeAccel < 0 ? 0.5 : 0.95) * dt;
    this.speed = Math.min(this.speed, MAX_SPEED * ride.top);
    if (this.speed < 0) {
      if (flat) this.speed = 0;
      else {
        this.speed = -this.speed;
        this.turnAbout();
      }
    }

    // Pressed a touch late, just after coming down beside or on top of a rail.
    if (this.edge.grindDown && this.time - this.landed < 0.12 && this.tryGrind()) return;
    if (this.manual) this.stepManual(dt);
    else if (this.wantsManual(true)) this.startManual();
    if (this.mode !== 'ground') return;

    if (this.edge.jumpUp) {
      this.jump();
      return;
    }

    // Move along the surface.
    v1.copy(this.pos).addScaledVector(this.fwd, this.speed * dt);
    const s = this.world.sample(v1.x, v1.z, this.probe);
    if (this.outOfBounds(v1)) {
      const b = this.world.bounds;
      if (this.bounce(...this.boundsNormal(v1))) return;
      v1.x = Math.max(b.x0, Math.min(b.x1, v1.x));
      v1.z = Math.max(b.z0, Math.min(b.z1, v1.z));
      this.world.sample(v1.x, v1.z, this.probe);
    }
    if (s.h - v1.y > KERB) {
      const [nx, nz] = World.sideNormal(s.solid, this.pos.x, this.pos.z);
      if (this.bounce(nx, nz)) return;
      // Glancing: carry on along the wall, a hair off it.
      v1.copy(this.pos).addScaledVector(this.fwd, this.speed * dt);
      v1.x += nx * 0.01;
      v1.z += nz * 0.01;
      this.world.sample(v1.x, v1.z, this.probe);
      if (s.h - v1.y > KERB) {
        // Into another one: that makes a corner, and the way is out of it.
        if (this.bounce(...World.sideNormal(s.solid, this.pos.x, this.pos.z))) return;
        v1.copy(this.pos);
        this.world.sample(v1.x, v1.z, this.probe);
      }
    } else {
      if (up.y > 0.9) {
        const reach = (NOSE * ride.reach) / Math.hypot(this.fwd.x, this.fwd.z);
        v2.copy(v1).addScaledVector(this.fwd, reach);
        if (this.outOfBounds(v2) && this.bounce(...this.boundsNormal(v2))) return;
        const nose = this.world.sample(v2.x, v2.z, this.nose);
        // Coming down a slope, the ground ahead levels out: that is no wall.
        if (this.standsUp(nose, Math.max(v1.y, v2.y), reach) && nose.solid !== s.solid && this.hitSolid(nose.solid)) return;
        this.squeeze(v1);
      }
      this.world.sample(v1.x, v1.z, this.probe);
    }

    if (this.overWater(v1, s)) {
      this.vel.copy(this.fwd).multiplyScalar(this.speed);
      this.splash();
      return;
    }
    v2.set(s.nx, s.ny, s.nz);
    const lift = v2.dot(this.fwd) * this.speed;
    if (lift > 1.9 || v1.y - s.h > 0.3) {
      const wasQuarter = this.surface.solid && this.surface.solid.type === 'quarter' && up.y < 0.6;
      this.vel.copy(this.fwd).multiplyScalar(this.speed);
      this.pos.copy(v1);
      this.enterAir(wasQuarter ? this.surface.solid : null);
      return;
    }
    if (Math.abs(s.h - v1.y) > 0.03) this.slip.y += v1.y - s.h; // over a kerb
    this.pos.set(v1.x, s.h, v1.z);
    this.setUp(v2, true);
    this.swapSurface();
    if (up.y > 0.97 && s.h < this.world.grade + 3 && !this.nearWater()) this.safe.copy(this.pos);
  }

  // The gator keeps itself rolling: one or two feet at a time reach forward,
  // plant and shove. Flat out they hardly stop; up to speed there is a glide
  // between. With `more` false, the kick under way is the last.
  stepKicks(dt, target, more) {
    const { kicks } = this;
    const short = target - this.speed;
    this.kickWait -= dt;
    if (more && this.kickWait <= 0 && short > -1.2) {
      let feet = this.speed < 5 ? HURRY[this.kickCount % 2] : CRUISE[this.kickCount % 4];
      // Leaning into a bend, the two on the outside do the work.
      if (this.speed > 6 && Math.abs(this.steer) > 0.45) feet = this.steer > 0 ? [0, 2] : [1, 3];
      feet.forEach((i) => {
        kicks[i] = 0;
      });
      this.kickCount += 1;
      this.kickAt = 0;
      this.kickTime = 0.36 + 0.14 * clamp(this.speed / 9, 0, 1);
      this.shove = clamp(short + 0.2, 0, this.speed < 5 ? 3.4 : 2.6) * this.ride.kick;
      if (short > 2) this.kickWait = this.speed < 5 ? 0.24 : 0.4;
      else this.kickWait = this.onGrass || this.input.y > 0.5 ? 0.55 : 0.78;
    }
    const step = dt / this.kickTime;
    const was = this.kickAt;
    this.kickAt = Math.min(1, was + step);
    this.pushPhase += (this.kickAt - was) / 2;
    if (was < KICK.plant && this.kickAt >= KICK.plant) this.emit('push', { hard: this.shove > 1 ? 1 : 0.6 });
    if (this.kickAt >= KICK.plant && this.kickAt < KICK.lift) this.speed += (this.shove * step) / (KICK.lift - KICK.plant);
    kicks.forEach((k, i) => {
      kicks[i] = Math.min(1, k + step);
    });
    this.pushing = kicks.some((k) => k < 1);
  }

  stopKicking() {
    this.kicks.fill(1);
    this.kickAt = 1;
    this.shove = 0;
    this.kickWait = 0.06;
    this.pushing = false;
  }

  swapSurface() {
    const t = this.surface;
    this.surface = this.probe;
    this.probe = t;
  }

  // Tilt to a new surface normal, carrying the forward vector with it.
  setUp(n, loseSpeed = false) {
    v3.copy(this.fwd);
    q1.setFromUnitVectors(this.up, n);
    this.fwd.applyQuaternion(q1);
    this.fwd.addScaledVector(n, -this.fwd.dot(n)).normalize();
    this.up.copy(n);
    if (loseSpeed) {
      const keep = v3.dot(this.fwd);
      if (keep < 0.8) this.speed *= Math.max(keep, 0.4);
    }
  }

  outOfBounds(p) {
    const b = this.world.bounds;
    return p.x < b.x0 || p.x > b.x1 || p.z < b.z0 || p.z > b.z1;
  }

  boundsNormal(p) {
    const b = this.world.bounds;
    const out = [[b.x0 - p.x, 1, 0], [p.x - b.x1, -1, 0], [b.z0 - p.z, 0, 1], [p.z - b.z1, 0, -1]];
    return out.sort((m, n) => n[0] - m[0])[0].slice(1);
  }

  // Is this sample, `far` off, the side of something too tall to roll up from
  // height y? A ramp may be as high as its slope takes it.
  standsUp(p, y, far) {
    return p.solid !== null && p.h - y > KERB + (far * Math.sqrt(1 - p.ny * p.ny)) / p.ny;
  }

  // Keeps the shoulders out of walls: eases `p` away from any on either side.
  squeeze(p) {
    const { fwd, world, nose } = this;
    const beside = (k) => this.standsUp(world.sample(p.x + fwd.z * k, p.z - fwd.x * k, nose), p.y, Math.abs(k));
    const wide = SHOULDER * this.ride.reach;
    const left = beside(wide);
    if (left === beside(-wide)) return;
    // Leaning on it: slide along, not round until the snout is in it.
    if (this.steer * (left ? -1 : 1) > 0) fwd.applyAxisAngle(this.up, this.steer * 12 * STEP);
    const k = left ? -0.05 : 0.05;
    const x = p.x + fwd.z * k;
    const z = p.z - fwd.x * k;
    if (Math.abs(world.sample(x, z, nose).h - p.y) < 0.1) {
      this.slip.x += p.x - x;
      this.slip.z += p.z - z;
      p.x = x;
      p.z = z;
    }
  }

  hitSolid(solid) {
    const [nx, nz] = World.sideNormal(solid, this.pos.x, this.pos.z);
    return this.bounce(nx, nz);
  }

  // How far the gator could roll from here along (dx, dz), up to seven metres.
  clear(dx, dz) {
    const { world, pos, nose } = this;
    let floor = pos.y;
    for (let d = 0.5; d <= 7; d += 0.5) {
      v3.set(pos.x + dx * d, 0, pos.z + dz * d);
      if (this.outOfBounds(v3)) return d;
      const { h, solid } = world.sample(v3.x, v3.z, nose);
      if (this.standsUp(nose, floor, 0.5)) return d;
      if (!solid && world.isWater(v3.x, v3.z)) return d;
      floor = h;
    }
    return 7;
  }

  // The best way on from a wall with this normal: open ground, not too far off
  // the way the gator was going, and towards the side the player leans.
  wayOut(nx, nz) {
    const { fwd, input } = this;
    const best = { x: nx, z: nz, score: -Infinity };
    for (let a = -79; a < 80; a += 22.5) {
      const sin = Math.sin((a * Math.PI) / 180);
      const cos = Math.cos((a * Math.PI) / 180);
      const x = nx * cos + nz * sin;
      const z = nz * cos - nx * sin;
      const lean = input.x * (z * fwd.x - x * fwd.z);
      const room = this.clear(x, z);
      const score = room - (room < 1.5 ? 6 : 0) + 3 * (x * fwd.x + z * fwd.z) + 3 * lean;
      if (score > best.score) Object.assign(best, { x, z, score });
    }
    return best;
  }

  // Slides along walls when glancing, and says so with false. Head-on, or in a
  // corner, turns to face a way out, which uses up the step.
  bounce(nx, nz) {
    const into = this.fwd.x * nx + this.fwd.z * nz;
    if (into > -0.02) return false;
    const { lastWall: w } = this;
    const corner = this.time - w.t < 0.25 && nx * w.nx + nz * w.nz < 0.7;
    const hard = into < (corner ? -0.3 : -0.87);
    w.t = this.time;
    w.nx = nx;
    w.nz = nz;
    if (hard || this.speed * -into > 4) this.emit('bonk', { force: this.speed * -into });
    if (hard) {
      const { x, z } = this.wayOut(nx, nz);
      this.fwd.set(x, 0, z);
      this.speed = Math.max(2.5, this.speed * 0.4);
      this.manual = null;
      this.bank();
      this.fwd.addScaledVector(this.up, -this.fwd.dot(this.up)).normalize();
      return true;
    }
    // What is drawn takes the corner off the turn.
    this.slipVel.addScaledVector(this.fwd, this.speed);
    this.fwd.x -= nx * into * 1.05;
    this.fwd.z -= nz * into * 1.05;
    this.fwd.addScaledVector(this.up, -this.fwd.dot(this.up)).normalize();
    this.speed *= 1 - into * into * 0.5;
    this.slipVel.addScaledVector(this.fwd, -this.speed);
    return false;
  }

  // How hard an ollie goes, for as long as it has been wound up.
  get power() {
    return (6.1 + 2.3 * Math.min(1, this.crouch / 0.42)) * this.ride.pop;
  }

  jump() {
    const { power } = this;
    this.crouch = 0;
    this.vel.copy(this.fwd).multiplyScalar(this.speed);
    const solid = this.surface.solid && this.surface.solid.type === 'quarter' && this.up.y < 0.75
      ? this.surface.solid : null;
    if (solid) this.vel.y = Math.max(0, this.vel.y) + power * 0.42;
    else this.vel.y = Math.max(0, this.vel.y * 0.7) + power;
    this.pos.y += 0.02;
    this.jumped = true;
    this.enterAir(solid);
    this.emit('ollie', { power });
  }

  // ------------------------------------------------------------------- air
  enterAir(quarter) {
    this.mode = 'air';
    this.airTime = 0;
    this.grace = GRACE;
    this.spin = 0;
    this.spinVel = 0;
    this.airTricks = [];
    this.manual = null;
    this.stopKicking();
    this.rudder = 0;
    this.takeoff.copy(this.pos);
    this.peak = this.pos.y;
    this.vert = null;
    if (quarter) {
      // Leave the lip straight up and drift out just enough to land back on it.
      const ox = -quarter.sin;
      const oz = -quarter.cos;
      const lateral = this.vel.x * quarter.cos - this.vel.z * quarter.sin;
      const side = clamp(lateral, -5, 5);
      this.vel.x = quarter.cos * side + ox * 0.22;
      this.vel.z = -quarter.sin * side + oz * 0.22;
      const dx = this.pos.x - quarter.x;
      const dz = this.pos.z - quarter.z;
      const over = dx * quarter.sin + dz * quarter.cos - (quarter.d / 2 - 0.12);
      this.slip.add(this.pos);
      if (over > 0) {
        this.pos.x += ox * over;
        this.pos.z += oz * over;
      }
      this.pos.y = Math.max(this.pos.y, this.world.sample(this.pos.x, this.pos.z, {}).h + 0.02);
      this.slip.sub(this.pos);
      this.vert = quarter;
      v2.set(ox * 0.995, 0.1, oz * 0.995).normalize();
      this.setUp(v2);
      this.emit('launch');
    }
  }

  stepAir(dt) {
    const { input: inp, vel, pos } = this;
    this.airTime += dt;
    vel.y -= (this.vert ? VERT_GRAVITY : GRAVITY) * dt;

    // Popping just after rolling off an edge still counts.
    if (inp.jump) this.crouch = Math.min(this.crouch + dt, 0.5);
    if (this.edge.jumpUp) {
      if (!this.jumped && this.airTime < 0.2) {
        const { power } = this;
        vel.y = Math.max(vel.y, 0) + (this.vert ? power * 0.42 : power);
        this.jumped = true;
        this.crouch = 0;
        this.emit('ollie', { power });
      } else this.popBuffer = 0.15; // a touch early: pop on landing instead
    }

    this.stepSpin(dt);
    this.stepTricks(dt);
    if (!this.vert) {
      v2.copy(this.up).lerp(UP, 1 - Math.exp(-3 * dt)).normalize();
      this.setUp(v2);
    }
    if (this.tryGrind()) return;

    v1.copy(pos).addScaledVector(vel, dt);
    this.peak = Math.max(this.peak, v1.y);
    const room = this.world.roomAt(v1.x, v1.z);
    const top = room ? World.roofAt(room, v1.x, v1.z) - HEADROOM : Infinity;
    if (v1.y > top && pos.y <= room.ceil) {
      v1.y = room.arch ? top : Math.min(v1.y, Math.max(pos.y, top)); // a vault turns it back down as it closes in
      vel.y = Math.min(vel.y, 0);
    }
    if (this.vert) this.keepOverQuarter(v1);
    v2.copy(v1);
    const fast = Math.hypot(vel.x, vel.z);
    if (fast > 1 && !this.vert) v2.addScaledVector(vel, (NOSE * this.ride.reach) / fast);
    if (this.outOfBounds(v2)) {
      const [nx, nz] = this.boundsNormal(v2);
      this.deflect(nx, nz);
      v1.x = pos.x;
      v1.z = pos.z;
    }
    let s = this.world.sample(v1.x, v1.z, this.probe);
    if (v1.y <= s.h) {
      if (s.solid && s.h - pos.y > 0.4 && this.isWall(s.solid)) {
        const [nx, nz] = World.sideNormal(s.solid, pos.x, pos.z);
        if (vel.x * nx + vel.z * nz < -6) this.emit('bonk', { force: 6 });
        this.deflect(nx, nz);
        v1.x = pos.x + nx * 0.01;
        v1.z = pos.z + nz * 0.01;
        s = this.world.sample(v1.x, v1.z, this.probe);
      }
      if (v1.y <= s.h) {
        this.slip.y += Math.min(0, pos.y - s.h); // up on to something
        this.pos.set(v1.x, s.h, v1.z);
        if (this.overWater(v1, s)) this.splash();
        else if (!this.nearlyDone(dt)) this.land(s);
        return;
      }
    }
    pos.copy(v1);
  }

  // Touching down with a trick a few hundredths short of done: skim along until
  // it is.
  nearlyDone(dt) {
    const { trick } = this;
    this.grace -= dt;
    if (!trick || this.grace <= 0) return false;
    if (trick.type === 'grab') return this.input.grab && !trick.out;
    const left = trick.duration * DONE - trick.t;
    return left > 0 && left <= this.grace;
  }

  overWater(p, s) {
    return s.solid === null && this.world.isWater(p.x, p.z);
  }

  nearWater() {
    const { x, z } = this.pos;
    return [[3, 0], [-3, 0], [0, 3], [0, -3]].some(([i, j]) => this.world.isWater(x + i, z + j));
  }

  // Ends in the lake: the gator paddles back to where it last stood on land.
  splash() {
    this.emit('splash');
    this.vel.multiplyScalar(0.4);
    this.vel.y = 1.5;
    this.bail('Splash!');
  }

  // Ramps are only walls when hit from the side or the back.
  isWall(s) {
    if (s.type === 'box') return true;
    const dx = this.pos.x - s.x;
    const dz = this.pos.z - s.z;
    const lx = dx * s.cos - dz * s.sin;
    const lz = dx * s.sin + dz * s.cos;
    if (Math.abs(lx) < s.w / 2 && Math.abs(lz) < s.d / 2) return false;
    return s.type === 'pyramid' ? false : lz > -s.d / 2;
  }

  deflect(nx, nz) {
    const into = this.vel.x * nx + this.vel.z * nz;
    if (into >= 0) return;
    this.vel.x -= nx * into * 1.15;
    this.vel.z -= nz * into * 1.15;
  }

  keepOverQuarter(p) {
    const q = this.vert;
    const lx = (p.x - q.x) * q.cos - (p.z - q.z) * q.sin;
    const over = Math.abs(lx) - (q.w / 2 - 0.4);
    if (over > 0) {
      this.slip.x += Math.sign(lx) * over * q.cos;
      this.slip.z -= Math.sign(lx) * over * q.sin;
      p.x -= Math.sign(lx) * over * q.cos;
      p.z += Math.sign(lx) * over * q.sin;
      const lateral = this.vel.x * q.cos - this.vel.z * q.sin;
      this.vel.x -= lateral * q.cos;
      this.vel.z += lateral * q.sin;
    }
  }

  // Seconds until it is down, if it is on the way down.
  fallTime() {
    const { vel: { y }, pos } = this;
    return y > 0 ? Infinity : (Math.sqrt(y * y + 2 * GRAVITY * Math.max(0, pos.y - this.probe.h)) + y) / GRAVITY;
  }

  stepSpin(dt) {
    const x = clamp(this.input.x + this.input.spin, -1, 1);
    const lean = Math.abs(x) > 0.25;
    // Whoever is still leaning when the ground comes up wants to land in one piece.
    const down = !this.vert && this.fallTime() < SQUARE;
    if (lean && !down) {
      this.spinVel = damp(this.spinVel, -x * 7.6 * this.ride.spin, 12, dt);
      this.spin += this.spinVel * dt;
      this.fwd.applyAxisAngle(this.up, this.spinVel * dt);
      return;
    }
    this.spinVel = damp(this.spinVel, 0, 14, dt);
    this.spin += this.spinVel * dt;
    this.fwd.applyAxisAngle(this.up, this.spinVel * dt);
    // Hands off the stick, or about to land: ease towards a landable heading.
    if (this.vert) {
      if (this.vel.y > 2.5) return;
      v2.set(0, -1, 0);
    } else {
      v2.set(this.vel.x, 0, this.vel.z);
      if (v2.lengthSq() < 1) return;
      if (v2.dot(this.fwd) < 0) v2.negate();
    }
    v2.addScaledVector(this.up, -v2.dot(this.up)).normalize();
    const sin = v3.crossVectors(this.fwd, v2).dot(this.up);
    let angle = Math.atan2(sin, this.fwd.dot(v2));
    // Still spinning: on to the next half turn, if there is time for it.
    const on = angle + (angle * x > 0 ? Math.PI * -Math.sign(x) : 0);
    if (down && lean && Math.abs(on) < SNAP * this.fallTime()) angle = on;
    const rate = this.vert ? 6.5 : 4;
    const turn = down ? clamp(angle * 18, -SNAP, SNAP) : clamp(angle * rate, -rate, rate);
    if (down) this.spin += turn * dt;
    this.fwd.applyAxisAngle(this.up, turn * dt);
  }

  // A trick pressed a moment too soon waits its turn.
  readTricks(dt) {
    const { edge, input: inp } = this;
    if (this.trickQueue) {
      this.trickQueue.t -= dt;
      if (this.trickQueue.t <= 0) this.trickQueue = null;
    }
    const early = this.mode !== 'air';
    const queue = (type, t) => {
      this.trickQueue = {
        type, t, early, dir: stickDir(inp.x, inp.y),
      };
    };
    if (edge.specialDown || (edge.flipDown && inp.grab) || (edge.grabDown && inp.flip)) {
      if (this.hot) queue('special', 0.35);
      else if (!edge.specialDown) queue(edge.flipDown ? 'flip' : 'grab', 0.25);
    } else if (edge.flipDown) queue('flip', 0.25);
    else if (edge.grabDown) queue('grab', 0.25);
  }

  stepTricks(dt) {
    const { input: inp, trick } = this;
    if (trick) {
      trick.t += dt;
      if (trick.type === 'grab') {
        if (inp.grab && !trick.out) {
          trick.entry.points += 320 * dt * trick.entry.stale;
        } else {
          trick.out = (trick.out || 0) + dt;
          if (trick.out > 0.12) this.trick = null;
        }
      } else if (trick.t >= trick.duration) {
        this.airTricks.push(this.addTrick(trick.def.name, trick.def.points));
        if (trick.type === 'special') this.special = Math.max(0, this.special - 0.5);
        this.trick = null;
      }
    }

    // One pressed before take-off counts for a jump, not for rolling off a kerb.
    const q = this.trickQueue;
    if (q && !this.trick && (!q.early || this.jumped || this.vert)) {
      if (q.type === 'flip') {
        this.trick = {
          type: 'flip', def: FLIPS[q.dir], t: 0, duration: FLIP_TIME,
        };
      } else if (q.type === 'special') {
        this.trick = {
          type: 'special', def: DEATH_ROLL, t: 0, duration: DEATH_ROLL.duration,
        };
      } else if (inp.grab) {
        const def = GRABS[q.dir];
        const entry = this.addTrick(def.name, def.points);
        this.airTricks.push(entry);
        this.trick = {
          type: 'grab', def, t: 0, entry,
        };
      }
      if (this.trick) this.emit('trick', { name: this.trick.def.name, kind: this.trick.type });
      this.trickQueue = null;
    }
  }

  // Credit the spin of this air: it multiplies whatever was thrown during it.
  settleAir() {
    const halves = Math.floor((Math.abs(this.spin) + 0.7) / Math.PI);
    if (halves > 0) {
      const degrees = halves * 180;
      if (this.airTricks.length === 0) this.addTrick(`${degrees} Ollie`, 100 * halves);
      else {
        this.airTricks.forEach((e) => {
          e.points *= 1 + halves * 0.5;
        });
        const last = this.airTricks[this.airTricks.length - 1];
        last.name = `${degrees} ${last.name}`;
      }
    }
    this.airTricks = [];
    this.checkGaps();
  }

  checkGaps() {
    const inside = (p, r) => p.x >= r[0] && p.x <= r[1] && p.z >= r[2] && p.z <= r[3];
    this.world.gaps.forEach((g) => {
      if (inside(this.takeoff, g.from) && this.takeoff.y >= g.minY
        && inside(this.pos, g.to) && this.pos.y <= g.maxY && this.peak >= (g.over || -1)) {
        this.addTrick(g.name, g.points);
        this.emit('gap', { id: g.id, name: g.name });
      }
    });
  }

  land(s) {
    const { vel } = this;
    const impact = Math.abs(vel.x * s.nx + vel.y * s.ny + vel.z * s.nz);
    v2.set(s.nx, s.ny, s.nz);
    const upright = this.up.dot(v2);
    const { trick } = this;
    this.trickQueue = null;

    v1.copy(vel).addScaledVector(v2, -vel.dot(v2)); // speed along the surface
    const speed = v1.length();
    const wasVert = this.vert;
    this.vert = null;
    this.jumped = false;
    this.setUp(v2);
    const align = speed > 1 ? this.fwd.dot(v1) / speed : 1;
    this.swapSurface();

    let reason = null;
    if (trick && trick.type !== 'grab' && trick.t / trick.duration < DONE) reason = 'Too slow on the flip';
    else if (trick && trick.type === 'grab' && !trick.out && this.input.grab) reason = 'Let go of the board';
    else if (Math.abs(align) < SIDEWAYS && speed > 3.5) reason = 'Landed sideways';
    else if (upright < 0.15 && !wasVert) reason = 'Landed upside down';
    if (reason) {
      this.vel.copy(v1);
      this.bail(reason);
      return;
    }
    if (trick && trick.type !== 'grab') {
      this.airTricks.push(this.addTrick(trick.def.name, trick.def.points));
      if (trick.type === 'special') this.special = Math.max(0, this.special - 0.5);
    }
    this.trick = null;
    if (align < 0) this.turnAbout();
    // Lined up with the travel, a landing gives a little speed; crooked, it costs some.
    const clean = this.airTime > 0.6 && Math.abs(align) > 0.98 && speed > 4;
    this.speed = Math.min(speed, MAX_SPEED * this.ride.top);
    if (clean) this.speed = Math.max(this.speed, Math.min(speed + 1.2, (this.input.y > 0.5 ? PUSH : ROLL) * this.ride.top));
    else if (Math.abs(align) < 0.8 && speed > 3.5) this.speed *= 0.75;
    this.mode = 'ground';
    this.landed = this.time;
    this.emit('land', { impact, clean });
    this.settleAir();
    if (this.wantsManual(false)) this.startManual();
    else {
      this.bank();
      if (this.popBuffer > 0) this.jump();
    }
  }

  // ----------------------------------------------------------------- grind
  tryGrind() {
    if (!this.input.grind && this.grindBuffer <= 0) return false;
    if (this.airTime < 0.06 || this.vel.y > 3.5) return false;
    if (this.trick && this.trick.type === 'special') return false;
    const { pos, vel } = this;
    let best = null;
    let bestD = 1.25;
    this.world.rails.forEach((r) => {
      if (r === this.railLock && this.railLockTime > 0) return;
      const { a, dir } = r;
      const s = clamp(
        (pos.x - a[0]) * dir[0] + (pos.y - a[1]) * dir[1] + (pos.z - a[2]) * dir[2],
        0,
        r.len,
      );
      const dv = pos.y - (a[1] + dir[1] * s);
      if (dv < -0.55 || dv > 0.75) return;
      const d = Math.hypot(pos.x - a[0] - dir[0] * s, pos.z - a[2] - dir[2] * s);
      if (d < bestD) {
        bestD = d;
        best = { r, s };
      }
    });
    if (!best) return false;
    const { r, s } = best;
    const along = vel.x * r.dir[0] + vel.z * r.dir[2];
    const facing = this.fwd.x * r.dir[0] + this.fwd.z * r.dir[2];
    let sign = Math.sign(along);
    if (Math.abs(along) < 0.8) sign = Math.sign(facing) || 1;
    // Do not grab the last bit of a rail we are about to leave.
    if ((sign > 0 ? r.len - s : s) < 0.35) return false;

    const horizontal = Math.hypot(vel.x, vel.z);
    const speed = clamp(Math.max(Math.abs(along), horizontal * 0.8), this.vert ? 6.5 : 5, MAX_SPEED * this.ride.top);
    const cross = Math.abs(facing) < 0.6 && !this.vert;
    const stick = stickDir(this.input.x, this.input.y);
    let style = cross ? 'slide' : '50';
    if (!cross && stick === 'u') style = 'nose';
    if (!cross && stick === 'd') style = 'tail';
    const names = {
      slide: 'Belly Slide', 50: '50-50', nose: 'Nosegrind', tail: '5-0',
    };
    const heading = v1.set(r.dir[0] * sign, 0, r.dir[2] * sign).normalize();
    const side = Math.sign(v2.crossVectors(heading, this.fwd).y) || 1;

    if (this.trick && this.trick.type !== 'grab' && this.trick.t / this.trick.duration > 0.6) {
      this.airTricks.push(this.addTrick(this.trick.def.name, this.trick.def.points));
    }
    this.trick = null;
    this.trickQueue = null;
    this.slip.add(pos);
    pos.set(r.a[0] + r.dir[0] * s, r.a[1] + r.dir[1] * s, r.a[2] + r.dir[2] * s);
    this.slip.sub(pos);
    // It swings on to the rail with the speed it came with, but not down through it.
    this.slipVel.add(vel).addScaledVector(heading, -speed);
    this.slipVel.y = Math.max(this.slipVel.y, -CATCH_UP * Math.max(0, this.slip.y));
    if (this.mode === 'air') this.settleAir();
    const chained = this.combo.some((e) => e.rail === r);
    const entry = this.addTrick(names[style], chained ? 25 : 100);
    entry.rail = r;
    this.mode = 'grind';
    this.vert = null;
    this.grind = {
      rail: r, s, sign, style, side, t: 0, entry, heading: heading.clone(),
    };
    this.speed = speed;
    this.grindBuffer = 0;
    this.crouch = 0;
    this.startBalance(0.7);
    this.emit('grind', { kind: r.kind, name: r.name });
    return true;
  }

  startBalance(ease) {
    this.balance = (this.random() - 0.5) * 0.3;
    this.drift = (this.random() < 0.5 ? -1 : 1) * 0.35 * ease;
  }

  // An inverted pendulum: it falls faster the further it leans, and the longer
  // the trick goes on. Returns true once it has tipped over.
  stepBalance(dt, t, push) {
    const wobble = Math.sin(this.time * 2.3) * 0.25 + this.drift;
    const fall = this.balance * (1.1 + t * 0.3);
    this.balance += ((fall + wobble * (0.6 + t * 0.15)) * 0.7 / this.ride.steady + push * 2.7) * dt;
    return Math.abs(this.balance) >= 1;
  }

  stepGrind(dt) {
    const g = this.grind;
    const { rail: r } = g;
    g.t += dt;
    this.speed += -GRAVITY * r.dir[1] * g.sign * 0.45 * dt - 0.4 * dt;
    this.speed = clamp(this.speed, 4.6, MAX_SPEED * this.ride.top);
    g.s += g.sign * this.speed * dt;
    g.entry.points += 260 * dt * g.entry.stale;

    this.pos.set(r.a[0] + r.dir[0] * g.s, r.a[1] + r.dir[1] * g.s, r.a[2] + r.dir[2] * g.s);
    v1.set(r.dir[0] * g.sign, r.dir[1] * g.sign, r.dir[2] * g.sign);
    v3.crossVectors(UP, v1).normalize();
    v2.crossVectors(v1, v3).normalize();
    this.up.lerp(v2, 1 - Math.exp(-14 * dt)).normalize();
    if (g.style === 'slide') v1.applyAxisAngle(v2, g.side * 1.35);
    this.fwd.lerp(v1, 1 - Math.exp(-14 * dt));
    this.fwd.addScaledVector(this.up, -this.fwd.dot(this.up)).normalize();

    if (this.input.jump) this.crouch = Math.min(this.crouch + dt, 0.5);
    if (this.stepBalance(dt, g.t, this.input.x)) {
      this.leaveRail();
      this.bail('Lost balance');
      return;
    }
    // The rail runs into a wall: hop back off it.
    const ahead = this.world.sample(this.pos.x + g.heading.x * NOSE * this.ride.reach, this.pos.z + g.heading.z * NOSE * this.ride.reach, this.nose);
    if (this.standsUp(ahead, this.pos.y + 0.55, NOSE)) {
      this.leaveRail();
      this.vel.set(-g.heading.x * 2.5, 2.4, -g.heading.z * 2.5);
      this.emit('bonk', { force: this.speed });
      return;
    }
    if (this.edge.jumpUp) {
      this.leaveRail();
      this.vel.y = Math.max(this.vel.y, 0) + (5.6 + 2 * Math.min(1, this.crouch / 0.42)) * this.ride.pop;
      v2.crossVectors(UP, g.heading);
      this.vel.addScaledVector(v2, -this.input.x * 2.8);
      this.crouch = 0;
      this.jumped = true;
      this.emit('ollie', { power: 6.5 });
      return;
    }
    if (g.s < 0 || g.s > r.len) {
      if (!this.input.grind || !this.chainRail()) {
        this.leaveRail();
        this.vel.y = Math.max(this.vel.y, 0) + 1.3;
      }
    }
  }

  // Carry a grind round a corner onto the next rail that starts here.
  chainRail() {
    const { grind: g, pos } = this;
    const next = this.world.rails.find((r) => {
      if (r === g.rail) return false;
      const s = (pos.x - r.a[0]) * r.dir[0] + (pos.z - r.a[2]) * r.dir[2];
      const c = clamp(s, 0, r.len);
      if (c > 0.6 && c < r.len - 0.6) return false;
      return Math.hypot(
        pos.x - r.a[0] - r.dir[0] * c,
        pos.y - r.a[1] - r.dir[1] * c,
        pos.z - r.a[2] - r.dir[2] * c,
      ) < 0.5;
    });
    if (!next) return false;
    const s = (pos.x - next.a[0]) * next.dir[0] + (pos.z - next.a[2]) * next.dir[2];
    g.rail = next;
    g.sign = s < next.len / 2 ? 1 : -1;
    g.s = g.sign > 0 ? 0 : next.len;
    g.heading.set(next.dir[0] * g.sign, 0, next.dir[2] * g.sign).normalize();
    this.slip.add(pos);
    pos.fromArray(g.sign > 0 ? next.a : next.b);
    this.slip.sub(pos);
    return true;
  }

  leaveRail() {
    const g = this.grind;
    const d = g.rail.dir;
    this.vel.set(d[0], d[1], d[2]).multiplyScalar(g.sign * this.speed);
    this.railLock = g.rail;
    this.railLockTime = 0.45;
    this.grind = null;
    this.fwd.copy(g.heading);
    this.up.copy(UP);
    this.jumped = false;
    this.enterAir(null);
    this.pos.y += 0.03;
  }

  // ---------------------------------------------------------------- manual
  wantsManual(onGround) {
    if (this.up.y < 0.93 || this.speed < 3.5) return false;
    return onGround ? this.edge.grindDown : this.input.grind || this.grindBuffer > 0;
  }

  startManual() {
    this.grindBuffer = 0;
    const entry = this.addTrick('Manual', this.combo.some((e) => e.name === 'Manual') ? 25 : 100);
    this.manual = { t: 0, entry };
    this.startBalance(0.5);
    this.emit('manual');
  }

  stepManual(dt) {
    const m = this.manual;
    m.t += dt;
    m.entry.points += 170 * dt * m.entry.stale;
    if (this.stepBalance(dt, m.t, this.input.y)) {
      this.vel.copy(this.fwd).multiplyScalar(this.speed);
      this.bail('Lost balance');
      return;
    }
    if ((!this.input.grind && m.t > 0.12) || this.speed < 2 || this.up.y < 0.9) {
      this.manual = null;
      this.bank();
    }
  }

  // --------------------------------------------------------------- scoring
  addTrick(name, points) {
    const uses = this.used[name] || 0;
    this.used[name] = uses + 1;
    const stale = STALE[Math.min(uses, STALE.length - 1)];
    const entry = { name, points: points * stale, stale };
    this.combo.push(entry);
    this.emit('combo');
    return entry;
  }

  get comboBase() {
    return this.combo.reduce((sum, e) => sum + e.points, 0);
  }

  bank() {
    if (this.combo.length === 0) return;
    const mult = this.combo.length;
    const points = Math.round((this.comboBase * mult) / 10) * 10;
    this.score += points;
    this.bestCombo = Math.max(this.bestCombo, points);
    this.special = Math.min(1, this.special + points / 7000);
    this.emit('bank', { points, mult, names: this.combo.map((e) => e.name) });
    this.combo = [];
  }

  bail(reason) {
    this.mode = 'bail';
    this.bailTime = 0;
    this.eager = 0;
    this.manual = null;
    this.trick = null;
    this.trickQueue = null;
    this.vert = null;
    this.crouch = 0;
    this.stopKicking();
    this.emit('bail', { reason, lost: Math.round(this.comboBase * this.combo.length) });
    this.combo = [];
    this.airTricks = [];
    this.special = Math.max(0, this.special - 0.35);
  }

  stepBail(dt) {
    this.bailTime += dt;
    const { pos, vel } = this;
    vel.y -= GRAVITY * dt;
    const slow = Math.exp(-2.4 * dt);
    vel.x *= slow;
    vel.z *= slow;
    v1.copy(pos).addScaledVector(vel, dt);
    let s = this.world.sample(v1.x, v1.z, this.probe);
    if (this.outOfBounds(v1) || s.h - pos.y > 0.4) {
      vel.x *= -0.3;
      vel.z *= -0.3;
      v1.x = pos.x;
      v1.z = pos.z;
      s = this.world.sample(v1.x, v1.z, this.probe);
    }
    const wet = this.overWater(v1, s);
    if (v1.y <= s.h) {
      if (!wet) this.slip.y += Math.min(0, pos.y - s.h);
      v1.y = wet ? Math.max(v1.y, -0.45) : s.h;
      vel.y = !wet && Math.abs(vel.y) > 3 ? -vel.y * 0.3 : Math.max(vel.y, wet ? -1.2 : 0);
    }
    pos.copy(v1);
    v2.copy(this.up).lerp(UP, 1 - Math.exp(-6 * dt)).normalize();
    this.setUp(v2);
    // Press jump to get up sooner.
    if (this.edge.jumpDown) this.eager = 0.3;
    this.eager -= dt;
    if (this.bailTime > 1.35 || (this.bailTime > 0.65 && this.eager > 0)) this.recover();
  }

  recover() {
    this.world.sample(this.pos.x, this.pos.z, this.surface);
    const wet = this.overWater(this.pos, this.surface);
    this.slip.add(this.pos);
    if (wet || this.surface.ny < 0.97 || this.surface.h > this.world.grade + 3) {
      if (wet) this.fwd.copy(this.safe).sub(this.pos); // set off away from the water
      this.pos.copy(this.safe);
      this.world.sample(this.pos.x, this.pos.z, this.surface);
    }
    this.pos.y = this.surface.h;
    this.slip.sub(this.pos);
    this.up.copy(UP);
    this.fwd.y = 0;
    if (this.fwd.lengthSq() < 0.01) this.fwd.set(0, 0, 1);
    this.fwd.normalize();
    if (this.clear(this.fwd.x, this.fwd.z) < 2) {
      const { x, z } = this.wayOut(-this.fwd.x, -this.fwd.z);
      this.fwd.set(x, 0, z);
    }
    this.speed = 2;
    this.mode = 'ground';
    if (this.slip.length() > 2) this.appear();
    this.emit('recover');
  }
}
