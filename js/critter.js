// The small animals that skate. What each is up to is worked out here, as poses
// and springs; limbs.js and coil.js turn that into bones.
import {
  Euler, Group, Quaternion, Vector3,
} from '../vendor/three.module.min.js';
import {
  DECK, WHEEL, ownBoard, plainBoard,
} from './board.js';
import { Coil } from './coil.js';
import { JOBS } from './jobs.js';
import {
  Limbs, clamp, down, ease, lerp, reach,
} from './limbs.js';
import { pelt } from './pelt.js';

const TAU = Math.PI * 2;
const SCALE = 1.2;
const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const spring = (s, to, stiff, drag, dt) => {
  s[1] += ((to - s[0]) * stiff - s[1] * drag) * dt;
  s[0] += s[1] * dt;
};

// Sits up on its haunches for a sniff round.
const sniff = (w, time, hips, chest, head) => {
  hips.rotation.x -= w * 0.4;
  hips.position.z -= w * 0.03;
  chest.rotation.x -= w * 0.4;
  head.rotation.x += w * (0.5 + Math.sin(time * 14) * 0.06);
  head.rotation.y += w * Math.sin(time * 1.9) * 0.5;
};

// Coming off, over `t` seconds. All of them are back on the board by 1.33 s.
const home = (t) => ease(clamp((t - 1.08) / 0.24, 0, 1));
const slowing = (t) => 1 - (1 - clamp(t / 1.3, 0, 1)) ** 2.4; // of a spin that ends facing forward
const slam = {
  // Plays dead: flat on its back, legs in the air. It is not fooling anybody.
  possum(t, c, { hips }) {
    const over = ease(clamp(t * 3.2, 0, 1)) + ease(clamp((t - 1.0) / 0.26, 0, 1));
    const twitch = Math.sin(t * 40) * 0.05 * Math.exp(-((t - 0.8) ** 2) * 60);
    hips.rotation.set(twitch, t < 0.4 ? Math.sin(t * 8) * 0.3 : 0.1 * (1 - home(t)), over * Math.PI);
    hips.position.y += -0.03 * (1 - home(t)) + Math.sin(clamp(over, 0, 2) * Math.PI * 0.5) * -0.05 + Math.abs(Math.sin(t * 7)) * 0.2 * Math.exp(-t * 4);
    c.stiff = clamp((t - 0.35) * 5, 0, 1) * (1 - home(t));
  },
  // Goes indoors, and spins on its shell until the world has calmed down.
  turtle(t, c, { hips, head }) {
    const over = ease(clamp(t * 3, 0, 1)) + ease(clamp((t - 0.98) / 0.28, 0, 1));
    hips.rotation.set(0, 0, over * Math.PI);
    c.turned = TAU * 3 * slowing(t);
    hips.position.y += Math.sin(over * Math.PI * 0.5) * 0.05 + Math.abs(Math.sin(t * 8)) * 0.16 * Math.exp(-t * 4) - 0.09 * (1 - home(t));
    c.shy = clamp(t * 6, 0, 1) * (1 - ease(clamp((t - 0.8) / 0.25, 0, 1)));
    head.position.z -= c.shy * 0.19;
    head.scale.multiplyScalar(1 - c.shy * 0.2);
  },
  // Straight up in the air, which is what they do, and then a ball.
  armadillo(t, c, { hips, chest, head }) {
    const curl = clamp(t * 5, 0, 1) * (1 - ease(clamp((t - 1) / 0.25, 0, 1)));
    const roll = -0.55 * curl - ease(clamp(t * 1.02, 0, 1)) * TAU * 2;
    hips.rotation.set(roll, 0, 0);
    chest.rotation.x = 1.45 * curl;
    head.rotation.x = 2 * curl;
    head.position.y -= 0.07 * curl;
    head.position.z -= 0.09 * curl;
    c.wrap = curl * 0.6;
    // Turns about the middle of the ball, not about its own hips.
    hips.position.y += curl * (Math.sin(roll) * 0.15 - 0.02) + Math.abs(Math.sin(t * 5.2)) * 0.62 * Math.exp(-t * 2.4);
    hips.position.z += curl * (0.15 - Math.cos(roll) * 0.15);
    c.shy = curl * 0.85;
  },
  // A belly slide with everything out, then legs going before it has any grip.
  iguana(t, c, { hips, chest }) {
    const flat = clamp(t * 6, 0, 1) * (1 - home(t));
    hips.position.y += Math.abs(Math.sin(t * 7)) * 0.3 * Math.exp(-t * 5) - 0.1 * flat;
    c.turned = -TAU * slowing(t);
    hips.rotation.set(-0.12 * flat + Math.sin(t * 9) * 0.3 * Math.exp(-t * 4), 0, Math.sin(t * 8) * 0.5 * Math.exp(-t * 3.4));
    chest.rotation.y = Math.sin(t * 24) * 0.28 * flat;
    c.stiff = 0;
  },
  snake(t, c, coil) {
    coil.knot(t, clamp(t * 7, 0, 1) * (1 - ease(clamp((t - 0.92) / 0.36, 0, 1))));
  },
};

// How each is built and sits: `scale` and `lift` on the board, where the paws
// stand (front, back), how far a kick goes out and along, how far it dips to make
// it, which way elbows and knees point, how much the spine gives (and to `bite` the
// nose of the board), and how the tail is held. `neck` is how much of the head end stretches.
const BUILD = {
  possum: {
    scale: 1.15, lift: 0, head: 1.08, neck: 0.1, clutch: 1.05, stance: [[0.105, 0.22], [0.112, -0.25]], kick: 0.24, stride: 0.17, dip: 0.085, bite: 0.3, flex: 1, knees: [[0.5, 0, -1], [0.6, 0.1, 1]], tail: 1.1, perk: 0.22, splay: 1.7, dangle: 0.02, fidget: sniff, paint: '#4d6674', word: 'HISS',
  },
  turtle: {
    scale: 0.8, lift: -0.012, head: 1.12, neck: 0.17, stance: [[0.13, 0.23], [0.13, -0.23]], kick: 0.32, stride: 0.13, dip: 0.055, bite: 0.3, flex: 0, knees: [[1, 0.8, 0.2], [1, 0.8, -0.2]], tail: 1.5, perk: 0, splay: 1.25, dangle: 0.06, paint: '#a8553a', word: 'SLOW',
    // Upside down you can see between its two shells, so there is somebody in there.
    inside: (body) => body.loft([[0, 0.14, -0.39, 0.02], [0, 0.14, -0.3, 0.22, 0.04], [0, 0.14, 0, 0.3, 0.045], [0, 0.14, 0.3, 0.22, 0.04], [0, 0.14, 0.39, 0.02]], [0.03, 0.036, 0.02]),
    // In, a think, and out again further than before.
    fidget: (w, time, hips, chest, head) => {
      head.position.z -= Math.max(0, Math.sin(w * Math.PI * 1.5)) * 0.1 - Math.max(0, w - 0.8) * 0.2;
      head.rotation.y += Math.sin(time * 1.2) * 0.8 * w;
    },
  },
  armadillo: {
    scale: 1.06, lift: 0, head: 1.06, neck: 0.1, stance: [[0.112, 0.24], [0.115, -0.21]], kick: 0.25, stride: 0.15, dip: 0.075, bite: 0.3, flex: 0.75, knees: [[0.5, 0, -1], [0.6, 0.1, 1]], tail: 0.8, perk: 0.12, splay: 1.6, dangle: 0.02, fidget: sniff, paint: '#c79b43', word: 'GRIND',
  },
  iguana: {
    scale: 1.15, lift: 0.03, head: 1.1, neck: 0.1, stance: [[0.132, 0.27], [0.132, -0.28]], kick: 0.33, stride: 0.21, dip: 0.04, bite: 0.05, flex: 1.25, knees: [[0.6, 1, -0.2], [0.6, 1, 0.2]], tail: 0.95, perk: 0.1, splay: 1.1, dangle: 0.05, paint: '#8a4a63', word: 'WHIP',
    // Bobs its head, which means something rude in iguana.
    fidget: (w, time, hips, chest, head) => {
      chest.rotation.x -= w * (0.22 + Math.max(0, Math.sin(time * 9)) * 0.16);
      head.rotation.x += w * (Math.max(0, Math.sin(time * 9)) * 0.3 - 0.1);
    },
  },
  snake: { scale: 1.08, paint: '#7f8a52', word: 'NO LEGS' },
};

const [v1, at] = [new Vector3(), new Vector3()];
const [e1, q1] = [new Euler(), new Quaternion()];

// `plain` is for the ones who are only passing: no art on the deck, no rolling wheels.
export class Critter {
  constructor(kind, size, high, plain = false) {
    const build = BUILD[kind];
    this.kind = kind;
    this.root = new Group();
    this.root.scale.setScalar(SCALE * size);
    this.tilt = new Group();
    this.root.add(this.tilt);
    this.board = new Group();
    this.board.position.y = 0.09;
    this.plain = plain;
    if (plain) this.board.add(plainBoard(build.paint));
    else {
      const { mesh, roll } = ownBoard(build.paint, build.word);
      this.roll = roll;
      this.board.add(mesh);
    }
    const coat = pelt(kind, high);
    this.face = coat.face;
    [, this.open] = coat.face.lids.value;
    this.frame = new (kind === 'snake' ? Coil : Limbs)(kind, build, coat);
    this.body = new Group(); // what turns when it comes off
    this.body.add(this.frame.mesh);
    this.tilt.add(this.board, this.body);
    this.time = size * 7;
    this.pose = {};
    ['push', 'lean', 'twist', 'wring', 'heft', 'rudder', 'dab', 'bank', 'curl', 'crouch', 'brake', 'fast', 'grip', 'loose', 'hoop', 'rear', 'lift', 'balance', 'indy', 'melon', 'method', 'chomp', 'tail',
      'joy', 'fright', 'grit', 'idle', 'up', 'head', 'headPitch', 'roll', 'pitch', 'boardRoll', 'boardPitch'].forEach((k) => {
      this.pose[k] = 0;
    });
    // Whatever hangs loose: springs of [where it is, how fast it is going].
    this.swing = Array.from({ length: 5 }, () => [0, 0]);
    this.heave = Array.from({ length: 5 }, () => [0, 0]);
    this.squash = [0, 0];
    this.was = { score: 0, joy: 0 };
    this.glance = { yaw: 0, pitch: 0, tilt: 0 };
    this.blink = { next: 2, t: 9 };
  }

  // The shape is shared by everyone of a kind and stays; the rest is its own.
  dispose() {
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.skeleton) o.skeleton.dispose();
      if (o.material.map) o.material.map.dispose();
      o.material.dispose();
      if (o.parent === this.board && this.plain) o.geometry.dispose();
    });
  }

  // `sights` is anything worth a look: a list of things with x, y and z.
  update(sk, dt, sights = null) {
    this.time += dt;
    const { pose, tilt, board } = this;
    const { trick, mode, balance } = sk;
    const air = mode === 'air';
    const bail = mode === 'bail';
    const ground = mode === 'ground';
    const doing = (type) => (trick && trick.type === type ? 1 : 0);
    const grab = doing('grab') ? trick.def.pose : null;
    const flipping = doing('flip');
    const rolling = doing('special');
    const crouch = sk.input.jump && !air && !bail ? 1 : 0;
    const style = sk.grind ? sk.grind.style : '';
    const onTail = style === 'tail' || sk.manual;
    this.carry(sk, dt);

    const set = (key, value, rate = 14) => {
      pose[key] = damp(pose[key], value, rate, dt);
    };
    const [fl, fr, bl, br] = sk.kicks;
    set('push', sk.pushing ? 1 : 0, 10);
    set('lean', down(fl) + down(bl) - down(fr) - down(br), 26);
    set('twist', reach(fr) - reach(fl), 26);
    set('wring', reach(br) - reach(bl), 26);
    set('heft', down(Math.min(fl, fr, bl, br)), 26);
    set('rudder', sk.sliding ? Math.sign(sk.steer) * 1.3 : sk.rudder, 9);
    set('bank', ground ? sk.steer * Math.min(1, sk.speed / 5) : 0, 10);
    set('dab', ground && sk.speed > 4 ? sk.rudder * 0.95 : 0, 9);
    set('crouch', crouch, 16);
    set('brake', sk.braking && ground ? 1 : 0, 12);
    set('fast', ground && !sk.pushing ? clamp((sk.speed - 9) / 5, 0, 1) : 0, 5);
    set('loose', flipping || rolling || bail ? 1 : 0, bail ? 30 : 16);
    set('hoop', rolling, 18);
    set('grip', air && !flipping && !rolling ? 1 : 0, 14);
    set('rear', mode === 'grind' || sk.manual ? 1 : 0, 9);
    set('balance', mode === 'grind' || sk.manual ? balance : 0, 12);
    set('lift', flipping ? 0.27 * Math.sin(Math.min(1, trick.t / trick.duration) * Math.PI) : 0, 30);
    ['indy', 'melon', 'method', 'chomp', 'tail'].forEach((k) => set(k, grab === k ? 1 : 0, 15));
    set('up', air ? 1 : 0.35 + pose.push * 0.2, 7);
    // Pleased with itself, frightened, or teeth gritted.
    set('joy', bail ? 0 : Math.min(1, this.was.joy), 7);
    set('fright', bail ? 1 : 0, bail ? 18 : 4);
    set('grit', !bail && (sk.speed > 10 || crouch || mode === 'grind' || sk.manual || air) ? 1 : 0, 5);
    set('idle', sk.speed < 1.5 && ground ? 1 : 0, 2);
    this.notice(sk, dt, sights);
    const show = pose.indy * -0.7 + pose.melon * 0.7;
    set('head', -sk.steer * 0.55 + this.glance.yaw * 0.7 + show, 11);
    set('curl', show, 11);
    set('headPitch', (crouch ? 0.1 : -0.06) + (air ? 0.14 : 0) + pose.heft * 0.16 - pose.fast * 0.06 + (grab === 'chomp' ? 0.55 : 0) - (grab === 'method' ? 0.35 : 0) - (grab === 'tail' ? 0.4 : 0) - this.glance.pitch * 0.5, 14);
    set('roll', { indy: 0.62, melon: -0.62, method: -0.25 }[grab] || 0, 10);
    set('pitch', { chomp: -0.7, tail: 0.42, method: -0.35 }[grab] || 0, 10);
    set('boardRoll', ground && !sk.manual ? sk.steer * 0.2 - pose.lean * 0.035 : (mode === 'grind' && balance * 0.34) || 0, 12);
    set('boardPitch', (onTail && -0.27 + balance * 0.1) || (style === 'nose' && 0.24) || (air && sk.airTime < 0.16 && sk.jumped ? -0.42 : 0), onTail || style === 'nose' ? 16 : 12);

    // Board and rider together, turning on whichever truck is down.
    const pitch = pose.boardPitch + pose.pitch;
    tilt.rotation.set(pitch, sk.switchYaw, pose.boardRoll + pose.roll, 'YXZ');
    tilt.position.set(0, 0, 0);
    if (!air) tilt.position.y = -v1.set(0, 0, pitch < 0 ? -0.31 : 0.31).applyEuler(e1.set(pitch, 0, 0)).y;
    if (rolling) {
      const spin = ease(Math.min(1, trick.t / trick.duration)) * TAU * 2;
      tilt.rotation.z += spin;
      tilt.position.x = Math.sin(spin) * 0.24;
      tilt.position.y = 0.24 - Math.cos(spin) * 0.24;
    }
    // The board spins under it during flips, and leaves without it on a bail.
    if (this.roll && mode !== 'grind') this.roll.value = (this.roll.value + ((air ? 9 : sk.speed) * dt) / (WHEEL * this.root.scale.x)) % TAU;
    board.rotation.set(0, 0, 0);
    board.position.set(0, 0.09, 0);
    if (flipping) {
      const k = ease(Math.min(1, trick.t / trick.duration));
      const [x, y, z] = trick.def.turns;
      board.rotation.set(-x * TAU * k, y * TAU * k, z * TAU * k);
      board.position.y -= Math.sin(k * Math.PI) * 0.05;
    } else if (bail) {
      const t = sk.bailTime;
      const out = 1 - home(t);
      const slide = (1 - Math.exp(-t * 3)) * out;
      board.position.set(slide * 0.75, 0.09 + Math.abs(Math.sin(t * 9)) * 0.22 * Math.exp(-t * 4), slide * 1.5);
      board.rotation.set(0, t * 7 * out * Math.exp(-t * 1.2), Math.sin(t * 8) * Math.exp(-t * 3) * 2);
    }
    this.turned = 0;
    this.stiff = 0;
    this.wrap = pose.tail * (BUILD[this.kind].clutch || 0.5);
    this.frame.update(this, sk, dt);
    this.body.rotation.y = this.turned;
    this.body.position.y = bail ? -(DECK - 0.01) * Math.min(1, sk.bailTime * 5) * (1 - home(sk.bailTime)) : 0;
    this.express(dt);
  }

  tumble(sk, frame) {
    slam[this.kind](sk.bailTime, this, frame);
  }

  // Follow-through: tail and ears lag behind, overshoot and settle, and a landing
  // flattens the whole animal for a moment.
  carry(sk, dt) {
    const { was, root } = this;
    const ahead = v1.set(0, 0, 1).applyQuaternion(root.quaternion);
    const yaw = Math.atan2(ahead.x, ahead.z) + sk.switchYaw;
    const step = Math.max(dt, 1e-3);
    const fresh = was.y === undefined || Math.abs(root.position.y - was.y) > 3;
    const turn = fresh ? 0 : clamp(wrap(yaw - was.yaw) / step, -9, 9);
    const rise = fresh ? 0 : clamp((root.position.y - was.y) / step, -12, 12);
    const air = sk.mode === 'air';
    if (was.air && !air && !fresh) {
      const hit = clamp(-was.rise, 1.5, 9);
      this.squash[1] += hit * 0.5;
      this.heave.forEach((s, i) => {
        s[1] -= hit * (0.3 + i * 0.12);
      });
    }
    for (let i = 0; i < 5; i += 1) {
      spring(this.swing[i], -turn * (0.03 + i * 0.012), 110 - i * 11, 8, dt);
      spring(this.heave[i], air ? clamp(rise, -7, 7) * 0.014 : 0, 120 - i * 9, 8.5, dt);
    }
    spring(this.squash, 0, 240, 15, dt);
    this.squash[0] = clamp(this.squash[0], -0.12, 0.24);
    const gain = sk.score - was.score;
    was.joy = gain > 200 ? 1.5 + Math.min(1.5, gain / 4000) : Math.max(0, was.joy - dt);
    was.yaw = yaw;
    was.y = root.position.y;
    was.rise = rise;
    was.air = air;
    was.score = sk.score;
  }

  // Turns to whatever is near and more or less ahead: eyes first, then the head.
  notice(sk, dt, sights) {
    const { glance, root, pose } = this;
    let best = 9;
    let yaw = Math.sin(this.time * 0.41) * Math.sin(this.time * 0.17) * 0.8 * pose.idle; // nothing doing: look about
    let pitch = 0;
    const consider = (x, y, z) => {
      at.set(x, y, z).sub(root.position);
      const far = at.length();
      if (far > best || far < 0.5) return;
      at.applyQuaternion(q1.copy(root.quaternion).invert());
      const side = Math.atan2(at.x, at.z);
      if (Math.abs(side) > 1.7) return;
      best = far;
      yaw = clamp(side, -1.1, 1.1);
      pitch = clamp(Math.atan2(at.y, Math.hypot(at.x, at.z)), -0.4, 0.6);
    };
    if (sk.mode !== 'bail') {
      const cast = (sk.world && JOBS[sk.world.id]) || [];
      for (let i = 0; i < cast.length; i += 1) consider(cast[i].at[0], cast[i].at[1] + 0.6, cast[i].at[2]);
      if (sights) for (let i = 0; i < sights.length; i += 1) consider(sights[i].x, sights[i].y, sights[i].z);
    }
    glance.yaw = damp(glance.yaw, yaw, 5, dt);
    glance.pitch = damp(glance.pitch, pitch, 5, dt);
    glance.tilt = damp(glance.tilt, best < 5 ? 0.16 : 0, 3, dt);
    const gaze = this.face.gaze.value;
    gaze.x = damp(gaze.x, clamp((yaw - pose.head) * 0.4 + Math.sin(this.time * 0.7) * 0.06, -0.26, 0.26), 14, dt);
    gaze.y = damp(gaze.y, clamp(pitch * 0.5, -0.2, 0.2), 14, dt);
  }

  // Lids: wide with fright, narrow with effort, screwed up with pleasure.
  express(dt) {
    const { pose, blink, face } = this;
    blink.t += dt;
    blink.next -= dt;
    if (blink.next < 0) {
      blink.t = 0;
      blink.next = Math.random() < 0.2 ? 0.32 : 1.6 + Math.random() * 3.6;
    }
    const long = this.kind === 'turtle' ? 0.42 : 0.18;
    const shut = blink.t < long && pose.fright < 0.5 ? Math.sin((blink.t / long) * Math.PI) ** 0.6 : 0;
    const dead = this.kind === 'possum' ? this.stiff : 0;
    face.blink.value = Math.max(shut, dead, pose.joy * 0.45);
    face.lids.value[1] = this.open * lerp(1 - pose.grit * 0.22, 1.25, pose.fright);
  }
}
