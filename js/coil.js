// The bones of a snake: one long chain, laid along a line that is worked out
// afresh for every pose. It has nothing to kick with, so it throws a loop of
// itself over the edge of the deck and shoves off with that.
import { Bone, Vector3 } from '../vendor/three.module.min.js';
import { MODELS } from './animals.js';
import { DECK } from './board.js';
import {
  aim, clamp, deckAt, down, dressed, ease, lerp, reach, skinned, smooth,
} from './limbs.js';
import { DETAIL } from './sculpt.js';

const TAU = Math.PI * 2;
const JOINTS = 40;
const NECK = 0.72; // how far along from the tail it leaves the deck
const LOOPS = [[1, 0.6], [-1, 0.6], [1, 0.3], [-1, 0.3]]; // for each foot it has not got: side, and which part of the body

let plan = null;
function made() {
  if (plan) return plan;
  DETAIL.fine = true;
  const { body, long } = MODELS.snake[0]();
  const [tongue] = body.limbs;
  const step = long / JOINTS;
  plan = {
    long,
    step,
    geometry: skinned([body], (i, x, y, z) => {
      if (i >= tongue.from && i < tongue.to) return [[JOINTS + 1, 1]];
      const u = clamp(z / step, 0, JOINTS);
      const n = Math.min(JOINTS - 1, Math.floor(u));
      return [[n, 1 - (u - n)], [n + 1, u - n]];
    }),
  };
  DETAIL.fine = false;
  return plan;
}

const make = () => Array.from({ length: JOINTS + 1 }, () => new Vector3());
const [ahead, up, other] = [new Vector3(), new Vector3(), new Vector3()];

export class Coil {
  constructor(kind, build, coat) {
    const { geometry, long, step } = made();
    this.build = build;
    this.step = step;
    this.bones = make().map((p, i) => {
      const b = new Bone();
      b.position.z = i * step;
      return b;
    });
    this.tongue = new Bone();
    this.tongue.position.z = long + 0.1 - JOINTS * step;
    this.bones[JOINTS].add(this.tongue);
    this.mesh = dressed(geometry, [...this.bones, this.tongue], coat);
    this.mesh.scale.setScalar(build.scale);
    this.line = make();
    this.at = make();
    this.primed = false;
  }

  // Bends along the deck, then up into the neck. All in metres of its own size,
  // from the ground under the wheels.
  lie(c, sk) {
    const { line, step } = this;
    const { pose, time } = c;
    const { scale } = this.build;
    const neck = Math.round(NECK * JOINTS);
    const travel = sk.pushPhase * TAU;
    const wide = 1.22 - pose.push * 0.12 - pose.crouch * -0.16 - pose.fast * 0.25;
    // Back from the foot of the neck: a sine wave of headings, one bend after another.
    let mean = 0;
    line[neck].set(0, 0, 0.2);
    for (let i = neck - 1; i >= 0; i -= 1) {
      const s = i / JOINTS;
      const tail = smooth(0.24, 0.05, s);
      const heading = wide * (1 - tail * 0.72) * Math.cos(i * 0.6 + travel) + tail * (pose.rudder * -0.9 + pose.balance * 0.7 + Math.sin(time * (3 + pose.joy * 7) + i * 0.5) * (0.2 + pose.joy * 0.35));
      line[i].set(line[i + 1].x - Math.sin(heading) * step, 0, line[i + 1].z - Math.cos(heading) * step);
      if (!tail) mean += line[i].x;
    }
    mean /= neck - 0.24 * JOINTS;
    const sit = (i) => {
      const s = i / JOINTS;
      const p = line[i];
      const thick = 0.004 + 0.046 * Math.sin(Math.min(1, s * 1.5) * Math.PI * 0.5);
      p.x -= mean * (1 - smooth(0.6, NECK, s) * 0.5);
      const z = clamp(p.z * scale, -0.47, 0.47);
      const off = smooth(0.15, 0.24, Math.abs(p.x * scale)) * 0.05; // sags over the edge
      p.y = (deckAt(Math.min(0.14, Math.abs(p.x * scale)), z) - off) / scale + thick + smooth(0.16, 0, s) * (0.05 + pose.up * 0.12 + pose.rear * 0.1);
    };
    for (let i = 0; i <= neck; i += 1) {
      sit(i);
      const drag = pose.brake * smooth(0.2, 0.1, i / JOINTS); // to stop, it drags its tail
      line[i].y = lerp(line[i].y, 0.02, drag);
      line[i].z -= drag * 0.12;
    }
    // The neck: up, over, and level again behind the head.
    const rise = 1.42 - pose.crouch * 0.85 - pose.fast * 0.5 - pose.heft * 0.35 - pose.grip * 0.3 + pose.rear * 0.12 + pose.brake * 0.2 + pose.idle * 0.06 - pose.fright * 0.3;
    let yaw = -pose.bank * 0.25;
    for (let i = neck + 1; i <= JOINTS; i += 1) {
      const u = (i - neck) / (JOINTS - neck);
      const pitch = rise * Math.sin(Math.PI * u ** 0.85) * (1 + 0.1 * Math.sin(time * 2.3)) - (u > 0.86 ? pose.headPitch * 0.8 : 0);
      yaw += (pose.head * 1.1 + Math.sin(time * 1.7 + u * 2) * 0.1 + pose.balance * Math.sin(u * 5) * 0.9) / (JOINTS - neck);
      const lean = pose.bank * 0.55 * Math.sin(u * Math.PI);
      const flat = Math.cos(pitch) * step;
      line[i].set(line[i - 1].x + (Math.sin(yaw) * flat - lean * step * Math.sin(pitch)), line[i - 1].y + Math.sin(pitch) * step, line[i - 1].z + Math.cos(yaw) * flat);
    }
  }

  // A kick: the bend nearest swings out, comes down, and is dragged back.
  shove(sk) {
    const { scale } = this.build;
    LOOPS.forEach(([side, s0], n) => {
      const k = sk.kicks[n];
      if (k >= 1) return;
      const w = down(k);
      const lift = Math.sin(clamp(k / 0.3, 0, 1) * Math.PI) * 0.06;
      const z = (s0 - 0.5) * 0.7 + reach(k) * 0.2;
      this.line.forEach((p, i) => {
        const g = Math.exp(-(((i / JOINTS - s0) / 0.085) ** 2)) * w;
        if (g < 0.01) return;
        p.x = lerp(p.x, (side * 0.27) / scale, g);
        p.z = lerp(p.z, z / scale + (i / JOINTS - s0) * 1.5, g * 0.85);
        p.y = lerp(p.y, 0.045, Math.min(1, g * 1.15)) + lift * g;
      });
    });
  }

  // Swaps the line for another shape by so much: `shape(s, out)`.
  into(w, shape) {
    if (w < 0.004) return;
    this.line.forEach((p, i) => {
      shape(i / JOINTS, other);
      p.lerp(other, Math.min(1, w));
    });
  }

  update(c, sk, dt) {
    const {
      pose, time, heave, swing, squash: [flat],
    } = c;
    const { build: { scale }, line } = this;
    const bail = sk.mode === 'bail';
    this.lie(c, sk);
    if (sk.mode === 'ground') this.shove(sk);
    const deck = DECK / scale;
    // Grabs: a turn and a half round the deck, and the rest of it for show.
    const held = pose.indy + pose.melon + pose.method;
    const way = pose.melon > pose.indy ? -1 : 1;
    this.into(held, (s, out) => {
      if (s < NECK) {
        const a = way * (s / NECK) * TAU * 1.75 - Math.PI / 2;
        out.set(Math.cos(a) * 0.17, deck - 0.02 + Math.sin(a) * 0.085, (s / NECK - 0.5) * 0.5);
      } else {
        const u = (s - NECK) / (1 - NECK);
        out.set(way * -0.42 * Math.sin(u * 1.7) * (1 - pose.method), deck + 0.05 + u * (0.18 + pose.method * 0.3), 0.22 + Math.sin(u * 3) * 0.12 - pose.method * u * 0.36);
      }
    });
    // Tail grab: its own tail comes over its head to touch the nose of the board.
    this.into(pose.tail, (s, out) => {
      const a = (s - 0.72) * 4.4;
      out.set(Math.sin(s * 9) * 0.05, deck + 0.05 + Math.max(0, Math.sin(-a) * 0.42), s < 0.72 ? -0.02 - Math.cos(a) * 0.34 + 0.22 : 0.2 + (s - 0.72) * 1.4);
    });
    // Nose grab: stretched out flat, teeth in the front of the deck.
    this.into(pose.chomp, (s, out) => {
      out.set(Math.sin(s * 12) * 0.07 * (1 - s), deck + 0.05 + Math.sin(clamp((s - 0.6) / 0.4, 0, 1) * Math.PI) * 0.17, -0.62 + s * 1.1 - smooth(0.86, 1, s) * 0.02);
    });
    // Flips: gathered in a loose spring above the board.
    this.into(pose.loose * (1 - pose.hoop), (s, out) => {
      const a = s * TAU * 2.4 + time * 2;
      out.set(Math.cos(a) * 0.15, deck + 0.16 + pose.lift / scale + Math.sin(a) * 0.05 + smooth(NECK, 1, s) * 0.2, -0.32 + s * 0.62);
    });
    // On a rail: neck up, and loops out to both sides, like a tightrope walker's pole.
    this.into(pose.rear * 0.8, (s, out) => {
      if (s > NECK) {
        out.copy(line[Math.round(s * JOINTS)]);
        out.x += sk.balance * -0.2 * Math.sin(((s - NECK) / (1 - NECK)) * 2.4);
        return;
      }
      const a = (s / NECK) * TAU * 1.5;
      const wide = Math.sin(a);
      out.set(wide * 0.3, deck + 0.06 + wide * sk.balance * 0.14 + Math.abs(wide) * 0.05 * Math.sin(time * 7 + s * 9), -0.36 + (s / NECK) * 0.56);
    });
    // The special: a hoop, tail in mouth, with the board going round inside it.
    this.into(pose.hoop, (s, out) => {
      const a = s * TAU * 0.97 + time * 3;
      out.set(Math.cos(a) * 0.285, deck + 0.04 + Math.sin(a) * 0.285, (s - 0.5) * 0.1);
    });
    if (bail) c.tumble(sk, this);

    // Each joint follows at its own pace, the tail last.
    line.forEach((p, i) => {
      const s = i / JOINTS;
      p.y += heave[Math.min(4, Math.round((1 - s) * 4))][0] * 0.22 * (1 - s) - Math.max(0, flat) * 0.4 * smooth(NECK, 1, s);
      p.x += swing[2][0] * (s - 0.4) * 0.12;
      if (this.primed) this.at[i].lerp(p, 1 - Math.exp(-(18 + s * 14) * dt));
      else this.at[i].copy(p);
    });
    this.primed = true;
    this.string();
    const flick = Math.max(0, Math.sin(time * 1.9)) ** 6;
    this.tongue.scale.set(1, 1, 0.12 + flick * 1.1);
    this.tongue.rotation.x = Math.sin(time * 42) * 0.3 * flick;
  }

  // Threads the bones along the line, belly down.
  string() {
    const { bones, at } = this;
    up.set(0, 1, 0);
    at.forEach((p, i) => {
      ahead.copy(at[Math.min(JOINTS, i + 1)]).sub(at[Math.max(0, i - 1)]).normalize();
      up.addScaledVector(ahead, -up.dot(ahead)).normalize();
      if (Math.abs(ahead.y) < 0.6) up.y += 0.12; // rights itself wherever it lies level
      bones[i].position.copy(p);
      aim(ahead, up, bones[i].quaternion);
    });
  }

  // Off the board: a knot, bouncing, that undoes itself.
  knot(t, w) {
    const roll = t * 7;
    const hop = Math.abs(Math.sin(t * 6)) * 0.3 * Math.exp(-t * 2.6);
    this.into(w, (s, out) => {
      const a = s * TAU * 0.96;
      const [x, y, z] = [(Math.sin(a) + 2 * Math.sin(2 * a)) * 0.075, (Math.cos(a) - 2 * Math.cos(2 * a)) * 0.075, Math.sin(3 * a) * -0.06];
      const [cos, sin] = [Math.cos(roll), Math.sin(roll)];
      out.set(x, 0.25 + hop + y * cos - z * sin, y * sin + z * cos);
      out.y = Math.max(0.045, out.y - ease(clamp(t * 2, 0, 1)) * 0.06);
    });
  }
}
