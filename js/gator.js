// The alligator and its board: bones, poses and expressions. The legs are
// solved with inverse kinematics so the feet really kick.
import {
  Bone, Euler, Group, Matrix4, Quaternion, Skeleton, SkinnedMesh, Vector3,
} from '../vendor/three.module.min.js';
import {
  DECK, WHEEL, ownBoard, plainBoard,
} from './board.js';
import { Gear, covered } from './gear.js';
import {
  EYE, buildHide, clamp, ease, hideMaterial, lerp,
} from './hide.js';
import { JOBS } from './jobs.js';
import { COATS, shapesFor } from './shapes.js';
import { KICK } from './skater.js';

export { plainBoard };

const SCALE = 1.2;
const FLOOR = -DECK + 0.018;
const TAU = Math.PI * 2;

// How far forward, from 1 to -1, a foot is at each point of a kick.
const reach = (k) => {
  if (k < KICK.plant) return ease(k / KICK.plant);
  if (k < KICK.lift) return 1 - (2 * (k - KICK.plant)) / (KICK.lift - KICK.plant);
  return ease((k - KICK.lift) / (1 - KICK.lift)) - 1;
};
// And how much of its weight is on it.
const weight = (k) => Math.sin(Math.PI * clamp((k - 0.12) / 0.7, 0, 1));

const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const basisX = new Vector3();
const basisY = new Vector3();
const basisM = new Matrix4();
// Rotation whose +z is `dir` and whose +y leans towards `up`.
const aim = (dir, up, out) => {
  basisX.crossVectors(up, dir);
  if (basisX.lengthSq() < 1e-8) basisX.set(1, 0, 0);
  basisX.normalize();
  basisY.crossVectors(dir, basisX);
  basisM.makeBasis(basisX, basisY, dir);
  return out.setFromRotationMatrix(basisM);
};

const LEGS = [
  {
    name: 'fl', side: 1, front: true,
  },
  {
    name: 'fr', side: -1, front: true,
  },
  {
    name: 'bl', side: 1, front: false,
  },
  {
    name: 'br', side: -1, front: false,
  },
];

// `look` makes a relative: `parts` picks its head, body, arms and legs, `size` how
// far it is from grown up (the scaling is left to whoever places it), `coat` its
// hide, and `gear` what it wears. `tone`, `iris`, `glow` and `marks` do a hide by
// hand. `paint` and `word` do the deck, and `lite`, from 0 to 1, is how detailed a
// plainer model is, for when there are a dozen of them.
export class Gator {
  constructor(tex, look = {}) {
    this.look = { ...COATS[look.coat], ...look };
    this.shape = shapesFor(look.parts, look.size);
    this.bare = covered(look.gear);
    this.root = new Group();
    this.root.scale.setScalar(SCALE);
    this.tilt = new Group();
    this.root.add(this.tilt);
    this.buildBones();
    this.gear = new Gear(this, look.gear || {});
    this.buildSkin();
    this.buildBoard();
    this.head.scale.setScalar(this.shape.head.scale);
    this.time = 0;
    this.pose = {
      lift: 0,
      push: 0,
      lean: 0,
      twist: 0,
      wring: 0,
      rudder: 0,
      dab: 0,
      tuck: 0,
      plant: 0,
      wide: 0,
      pitch: 0,
      roll: 0,
      jaw: 0,
      chest: 0,
      head: 0,
      headPitch: 0,
      tailLift: 0,
      tailCurl: 0,
      sway: 0,
      boardPitch: 0,
      boardRoll: 0,
      arch: 0,
      grabL: 0,
      grabR: 0,
      brake: 0,
      grip: 0,
      joy: 0,
      fright: 0,
      grit: 0,
      idle: 0,
    };
    this.feet = LEGS.map(() => new Vector3());
    // Whatever hangs loose: springs of [where it is, how fast it is going].
    this.swing = this.tail.map(() => [0, 0]);
    this.heave = this.tail.map(() => [0, 0]);
    this.flap = [0, 0];
    this.squash = [0, 0];
    this.was = { score: 0, joy: 0, jaw: 0 };
    this.blink = { next: 2, t: 9 };
    this.glance = { yaw: 0, pitch: 0 };
  }

  // What everybody shares stays: scales, the shape of the board and its paint.
  dispose() {
    this.rig.geometry.dispose();
    this.rig.material.dispose();
    this.rig.skeleton.dispose();
    this.boardPivot.children[0].material.dispose();
    this.gear.dispose();
    if (this.look.lite) this.boardPivot.children[0].geometry.dispose();
  }

  bone(name, parent, x, y, z) {
    const b = new Bone();
    b.name = name;
    b.userData.index = this.bones.length;
    b.userData.origin = new Vector3(x, y, z);
    b.position.set(x, y, z);
    if (parent) {
      b.position.sub(parent.userData.origin);
      parent.add(b);
    }
    this.bones.push(b);
    this[name] = b;
    return b;
  }

  buildBones() {
    const { eye, ruff } = this.shape.head;
    this.bones = [];
    const body = this.bone('body', null, 0, 0.13, -0.08);
    const chest = this.bone('chest', body, 0, 0.135, 0.18);
    const neck = this.bone('neck', chest, 0, 0.15, 0.44);
    const head = this.bone('head', neck, 0, 0.16, 0.58);
    this.bone('jaw', head, 0, 0.135, 0.56);
    this.bone('throat', neck, 0, 0.07, 0.47);
    // Upper and lower lids, turning about a line through the eye's corners.
    this.throat.userData.rest = this.throat.position.y;
    this.lids = [1, -1].flatMap((side) => [1, -1].map((way) => {
      const ahead = EYE.clone().multiply(new Vector3(side, 1, 1));
      return {
        bone: this.bone(`lid${side}${way}`, head, side * eye.at[0], eye.at[1], eye.at[2]), side, way, ahead, axle: new Vector3(0, 1, 0).cross(ahead).normalize(),
      };
    }));
    const hips = this.bone('hips', body, 0, 0.13, -0.3);
    this.tail = [];
    let parent = hips;
    [-0.52, -0.74, -0.96, -1.18, -1.4, -1.6].forEach((z, i) => {
      parent = this.bone(`tail${i}`, parent, 0, 0.128, z);
      this.tail.push(parent);
    });
    // Stops along the spine used to weight the loft.
    this.stops = [
      [0.58, this.head], [0.44, neck], [0.18, chest], [-0.08, body], [-0.3, hips],
      ...this.tail.map((b, i) => [[-0.52, -0.74, -0.96, -1.18, -1.4, -1.6][i], b]),
    ];
    this.legs = LEGS.map((spec) => {
      const { side, front, name } = spec;
      const { lengths, shoulder, out } = front ? this.shape.arms : this.shape.legs;
      const at = front ? new Vector3(side * (0.13 + shoulder), 0.13, 0.33) : new Vector3(side * (0.115 + shoulder), 0.125, -0.37);
      const upper = this.bone(`${name}Upper`, front ? chest : hips, at.x, at.y, at.z);
      const lower = this.bone(`${name}Lower`, upper, at.x, at.y, at.z + lengths[0]);
      const foot = this.bone(`${name}Foot`, lower, at.x, at.y, at.z + lengths[0] + lengths[1]);
      return {
        ...spec, upper, lower, foot, lengths, out, home: new Vector3(side * 0.37 * out, FLOOR, at.z),
      };
    });
    if (ruff) this.bone('ruff', neck, 0, 0.155, 0.53);
  }

  // Which bones hold the skin at `z`; `s` is 1 on the spine and -1 underneath.
  weightAt(z, s = 1) {
    const pouch = s < -0.2 ? Math.exp(-(((z - 0.45) / 0.1) ** 2)) * Math.min(1, (-0.2 - s) * 2) * 0.8 : 0;
    const [i, j = 0, w = 0] = this.spineAt(z);
    return [i, j, w, this.throat.userData.index, pouch];
  }

  spineAt(z) {
    const { stops } = this;
    for (let i = 0; i < stops.length; i += 1) {
      const [edge, b] = stops[i];
      const blend = 0.085;
      if (z > edge + blend) return [b.userData.index];
      if (z > edge - blend && i + 1 < stops.length) {
        const next = stops[i + 1][1];
        return [b.userData.index, next.userData.index, ease((edge + blend - z) / (blend * 2))];
      }
    }
    return [stops[stops.length - 1][1].userData.index];
  }

  // Two-bone IK in rig space. `toe` is the way the foot points.
  solveLeg(leg, target, toe, toeUp) {
    const {
      upper, lower, foot, lengths: [a, b], side,
    } = leg;
    const { parent } = upper;
    const rigInv = Gator.m1.copy(this.rig.matrixWorld).invert();
    const hipM = Gator.m2.multiplyMatrices(rigInv, parent.matrixWorld);
    const hipQ = Gator.q1.setFromRotationMatrix(Gator.m3.extractRotation(hipM));
    const hip = Gator.v1.copy(upper.position).applyMatrix4(hipM);
    const dir = Gator.v2.copy(target).sub(hip);
    const dist = clamp(dir.length(), Math.abs(a - b) + 0.03, a + b - 0.004);
    dir.normalize();
    // Elbows and knees bend up and out, as a sprawling reptile's do.
    const pole = Gator.v3.set(side * 0.55, 1, leg.front ? -0.25 : 0.25);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const cos = clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1);
    const sin = Math.sqrt(1 - cos * cos);
    const d1 = Gator.v4.copy(dir).multiplyScalar(cos).addScaledVector(pole, sin);
    const elbow = Gator.v5.copy(hip).addScaledVector(d1, a);
    const d2 = Gator.v6.copy(hip).addScaledVector(dir, dist).sub(elbow).normalize();
    const w1 = aim(d1, pole, Gator.q2);
    const w2 = aim(d2, pole, Gator.q3);
    const w3 = aim(toe, toeUp, Gator.q4);
    upper.quaternion.copy(hipQ.invert()).multiply(w1);
    lower.quaternion.copy(w1).invert().multiply(w2);
    foot.quaternion.copy(w2).invert().multiply(w3);
  }

  buildSkin() {
    const {
      lite, tone, parts = {}, size = 1,
    } = this.look;
    this.rig = new Group();
    this.rig.add(this.body);
    this.strike();
    const at = (b) => b && b.userData.index;
    const key = Object.fromEntries(['head', 'body', 'arms', 'legs'].map((k) => [k, `${parts[k] || 'classic'} ${size}`]));
    const geometry = buildHide(lite || 1, this.shape, key, {
      bare: this.bare, head: at(this.head), jaw: at(this.jaw), throat: at(this.throat), ruff: at(this.ruff), lids: this.lids.map(({ bone }) => at(bone)), legs: this.legs, weightAt: (z, s) => this.weightAt(z, s),
    });
    const { material, gaze } = hideMaterial(this.shape.head.eye, { marks: this.shape.marks, ...this.look });
    this.gaze = gaze.value;
    if (tone) {
      const { color: { array }, region } = geometry.attributes;
      for (let i = 0; i < array.length; i += 3) if (region.array[(i / 3) * 4 + 1] > -1) array.set(tone(array.subarray(i, i + 3)), i);
    }
    const mesh = new SkinnedMesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.add(this.body);
    const skeleton = new Skeleton(this.bones);
    mesh.bind(skeleton);
    const worn = this.gear.sew(lite || 1, skeleton);
    if (worn) mesh.add(worn);
    this.rig = mesh;
    this.tilt.add(mesh);
  }

  // The pose the skin is modelled in.
  strike() {
    this.rig.updateMatrixWorld(true);
    this.legs.forEach((leg) => {
      this.solveLeg(leg, leg.home, new Vector3(leg.side * 0.55, 0, 0.83), new Vector3(0, 1, 0));
    });
    this.rig.updateMatrixWorld(true);
  }

  buildBoard() {
    const { lite, paint, word } = this.look;
    this.boardPivot = new Group();
    this.boardPivot.position.y = 0.09;
    this.tilt.add(this.boardPivot);
    if (lite) {
      this.boardPivot.add(plainBoard(paint));
      return;
    }
    const { mesh, roll } = ownBoard(paint, word);
    this.roll = roll;
    this.boardPivot.add(mesh);
  }

  // Where each foot wants to be, in rig space.
  footTarget(leg, i, sk, out) {
    const { pose } = this;
    const { side, front } = leg;
    const z0 = leg.home.z;
    // Coasting: paws up on the edge of the deck, out of the way of the next kick.
    out.set(side * 0.255, 0.004 + Math.sin(this.time * 3 + i) * 0.005, z0 + (front ? 0.07 : -0.09));

    // In a hard bend the hand on the inside comes down to feel for the ground.
    const dab = front ? Math.max(0, -side * pose.dab) : 0;
    if (dab > 0.01) {
      Gator.v7.set(side * 0.4, FLOOR + 0.012 + Math.sin(this.time * 23) * 0.006, z0 + 0.1);
      out.lerp(Gator.v7, dab);
    }
    // A kick: up and forward, down, a long shove back, and home with a flick.
    const k = sk.kicks[i];
    if (k < 1) {
      const going = clamp(k / KICK.plant, 0, 1);
      const home = clamp((k - KICK.lift) / (1 - KICK.lift), 0, 1);
      Gator.v7.set(side * 0.37, FLOOR, z0 + reach(k) * 0.23 * leg.out + (front ? 0.02 : -0.03));
      out.lerp(Gator.v7, ease(going) - ease(home));
      out.add(Gator.v7.set(0, (Math.sin(going * Math.PI) + Math.sin(home * Math.PI)) * 0.1, 0));
    }
    if (pose.plant > 0.01) {
      Gator.v7.set(side * 0.35, FLOOR, z0 + (front ? 0.06 : -0.02));
      out.lerp(Gator.v7, pose.plant);
    }
    if (pose.brake > 0.01) {
      Gator.v7.set(side * 0.33, FLOOR, z0 + (front ? 0.21 * leg.out : 0.12));
      out.lerp(Gator.v7, pose.brake);
    }
    if (pose.tuck > 0.01) {
      Gator.v7.set(side * 0.33, 0.06, z0 + (front ? 0.12 : -0.17));
      out.lerp(Gator.v7, pose.tuck);
    }
    if (pose.grip > 0.01) { // both hands on the rails, feet on the tail
      Gator.v7.set(side * (front ? 0.185 : 0.2), front ? -0.02 : 0.01, z0 + (front ? 0.13 : -0.2));
      out.lerp(Gator.v7, pose.grip);
    }
    if (pose.wide > 0.01) {
      const tip = side * (sk.balance || 0) * 0.12;
      Gator.v7.set(side * 0.42, 0.13 + tip + Math.sin(this.time * 11 + i * 2) * 0.012, z0 + (front ? 0.1 : -0.1));
      out.lerp(Gator.v7, pose.wide);
    }
    const grab = side > 0 ? pose.grabL : pose.grabR;
    if (front && grab > 0.01) {
      Gator.v7.set(side * 0.15, -0.012, 0.12);
      out.lerp(Gator.v7, grab);
    }
    out.x += side * Math.max(0, Math.abs(out.x) - 0.15) * (leg.out - 1); // short limbs keep close to the board
  }

  // `sights` is anything worth a look: a list of things with x, y and z.
  update(sk, dt, sights = null) {
    this.time += dt;
    const { pose, time } = this;
    const { trick, mode } = sk;
    const air = mode === 'air';
    const bail = mode === 'bail';
    const grabbing = trick && trick.type === 'grab' ? trick.def.pose : null;
    const flipping = trick && trick.type === 'flip';
    const rolling = trick && trick.type === 'special';
    const crouch = sk.input.jump && !air && !bail ? 1 : 0;
    const style = sk.grind ? sk.grind.style : '';
    const nose = style === 'nose';
    const tail = style === 'tail' || sk.manual;
    this.carry(sk, dt);

    const set = (key, value, rate = 14) => {
      pose[key] = damp(pose[key], value, rate, dt);
    };
    set('push', sk.pushing ? 1 : 0, 10);
    // The body goes with the kick: down over the foot, shoulders and hips
    // drawn forward and then thrown back with it.
    const [fl, fr, bl, br] = sk.kicks;
    set('lean', weight(fl) + weight(bl) - weight(fr) - weight(br), 26);
    set('twist', reach(fr) - reach(fl), 26);
    set('wring', reach(br) - reach(bl), 26);
    const heft = weight(Math.min(fl, fr, bl, br));
    set('rudder', sk.sliding ? Math.sign(sk.steer) * 1.3 : sk.rudder, 9);
    set('dab', mode === 'ground' && sk.speed > 4 ? sk.rudder * 0.95 : 0, 9);
    set('plant', crouch, 16);
    set('brake', sk.braking && mode === 'ground' ? 1 : 0, 12);
    set('tuck', air && !flipping ? 1 : 0, 14);
    set('grip', (air && !flipping && !rolling) || (sk.speed > 13 && !sk.pushing && mode === 'ground') ? 1 : 0, 12);
    set('wide', flipping || rolling || mode === 'grind' || sk.manual || bail ? 1 : 0, 14);
    set('lift', flipping ? 0.24 * Math.sin(Math.min(1, trick.t / trick.duration) * Math.PI) : 0, 30);
    set('grabL', grabbing === 'melon' || grabbing === 'method' ? 1 : 0, 18);
    set('grabR', grabbing === 'indy' || grabbing === 'method' ? 1 : 0, 18);
    set('arch', { method: -0.55, chomp: 0.5, tail: -0.2 }[grabbing] || (crouch ? 0.12 : 0) + (air ? -0.08 : 0), 12);
    set('roll', { indy: 0.62, melon: -0.62, method: -0.25 }[grabbing] || 0, 10);
    set('pitch', { chomp: -0.75, tail: 0.5, method: -0.3 }[grabbing] || 0, 10);
    // Pleased with itself, frightened, or teeth gritted.
    set('joy', bail ? 0 : Math.min(1, this.was.joy), 7);
    set('fright', bail || this.was.held ? 1 : 0, bail ? 18 : 4);
    set('grit', !bail && (sk.speed > 10 || crouch || mode === 'grind' || sk.manual || air) ? 1 : 0, 5);
    set('idle', sk.speed < 1.5 && mode === 'ground' ? 1 : 0, 2);
    const pant = pose.joy * (0.12 + Math.sin(time * 13) * 0.025);
    const yawn = Math.max(0, Math.sin(time * 0.37) - 0.985) * 40 * pose.idle;
    set('jaw', (grabbing === 'chomp' && trick.t < 0.16) || rolling || bail ? 0.72
      : Math.max(0, Math.sin(time * 0.9) - 0.93) * 2 + (sk.speed > 12 ? 0.1 : 0.012) + pant + yawn, 16);
    this.notice(sk, dt, sights);
    set('head', -sk.steer * 0.48 + this.glance.yaw * 0.62, 11);
    set('headPitch', grabbing === 'chomp' ? 0.75 : (crouch ? 0.05 : -0.2) + (air ? 0.12 : 0) + heft * 0.13 - this.glance.pitch * 0.5, 14);
    set('chest', -sk.steer * 0.24, 12);
    set('tailCurl', grabbing === 'tail' ? 1 : 0, 12);
    set('tailLift', air ? 0.16 : (tail && -0.1) || (crouch ? 0.14 : 0.035) - Math.abs(pose.rudder) * 0.13, 8);
    set('sway', mode === 'grind' || sk.manual ? sk.balance * 0.5 : sk.steer * 0.05 + pose.rudder * 0.1, 9);
    set('boardRoll', mode === 'ground' && !sk.manual ? sk.steer * 0.2 - pose.lean * 0.035 : (mode === 'grind' && sk.balance * 0.34) || 0, 12);
    set('boardPitch', (tail && -0.27 + sk.balance * 0.1) || (nose && 0.24) || (air && sk.airTime < 0.16 && sk.jumped ? -0.42 : 0), tail || nose ? 16 : 12);

    // Whole-body attitude, pivoting on whichever truck is down.
    const pitch = pose.boardPitch + pose.pitch;
    const pivot = pitch < 0 ? -0.31 : 0.31;
    const { tilt, rig } = this;
    tilt.rotation.set(pitch, sk.switchYaw, pose.boardRoll + pose.roll, 'YXZ');
    tilt.position.set(0, 0, 0);
    if (!air) {
      Gator.v7.set(0, 0, pivot).applyEuler(Gator.e1.set(pitch, 0, 0));
      tilt.position.set(0, -Gator.v7.y, 0);
    }
    if (rolling) {
      const spin = ease(Math.min(1, trick.t / trick.duration)) * TAU * 2;
      tilt.rotation.z += spin;
      tilt.position.x = Math.sin(spin) * 0.24;
      tilt.position.y = 0.24 - Math.cos(spin) * 0.24;
    }

    // The board spins under the gator during flips.
    const board = this.boardPivot;
    if (this.roll && mode !== 'grind') this.roll.value = (this.roll.value + ((air ? 9 : sk.speed) * dt) / (WHEEL * SCALE)) % TAU;
    if (flipping) {
      const k = ease(Math.min(1, trick.t / trick.duration));
      const [x, y, z] = trick.def.turns;
      board.rotation.set(-x * TAU * k, y * TAU * k, z * TAU * k);
      board.position.y = 0.09 - Math.sin(k * Math.PI) * 0.05;
    } else {
      board.rotation.set(0, 0, 0);
      board.position.set(0, 0.09, 0);
    }
    const breath = Math.sin(time * (1.7 + pose.push * 3)) * (0.6 + pose.push * 0.4);
    const [flat] = this.squash;
    rig.position.set(pose.lean * 0.022, DECK + pose.lift - Math.abs(pose.lean) * 0.006, 0);
    rig.rotation.set(0, 0, -pose.lean * 0.1);
    rig.scale.set(1 + flat * 0.55, 1 - flat, 1 + flat * 0.12);
    if (bail) this.tumble(sk.bailTime, board, rig);

    // Spine, head and tail.
    const wave = (k, speed) => Math.sin(time * speed - k * 0.75);
    const wag = pose.push * 0.05 + (bail ? 0.4 : 0) + 0.03 + (air ? 0.09 : 0) + pose.joy * 0.09;
    this.body.rotation.set(-pose.arch * 0.2, 0, 0);
    const chest = pose.chest + pose.twist * 0.2;
    this.chest.rotation.set(pose.arch * 0.55, chest, 0);
    this.chest.scale.set(1 + breath * 0.012, 1 + breath * 0.016, 1);
    this.hips.rotation.set(-pose.arch * 0.45, -pose.chest * 0.8 + pose.wring * 0.17, 0);
    this.neck.rotation.set(pose.headPitch * 0.5 + breath * 0.012, pose.head * 0.5 - pose.twist * 0.11, 0);
    this.head.rotation.set(pose.headPitch * 0.5 - pose.jaw * 0.32 + flat * 0.5, pose.head * 0.5 + wave(3, 2.1) * 0.03, pose.head * -0.2 + this.glance.tilt * pose.idle);
    this.was.jaw = Math.max(0, pose.jaw * 0.75 + this.flap[0]) * this.shape.head.gape;
    this.jaw.rotation.x = this.was.jaw;
    this.throat.position.y = this.throat.userData.rest - 0.012 * (0.5 + 0.5 * Math.sin(time * 5.2) * Math.max(0, Math.sin(time * 0.8)));
    const idle = pose.idle * (0.17 + 0.09 * Math.sin(time * 0.5));
    this.tail.forEach((b, i) => {
      const curl = pose.tailCurl * (i < 1 ? -0.2 : 0.52);
      const more = 0.6 + i * 0.12;
      const side = (pose.sway + wave(i, 4 + pose.joy * 5) * wag) * more - pose.wring * (0.1 + i * 0.035)
        + idle * (i > 1 ? 1 : 0.4) + this.swing[i][0];
      b.rotation.set(pose.tailLift * (i < 3 ? 1 : -0.45) + curl + this.heave[i][0], side * (1 - pose.tailCurl), 0);
    });
    this.express(dt);
    this.gear.update(sk, dt);
    // A ruff lies back at speed and goes up in the air, or when things go wrong.
    if (this.ruff) this.ruff.scale.setScalar(damp(this.ruff.scale.x, 0.72 + pose.tuck * 0.35 + pose.wide * 0.3 + pose.joy * 0.15, 9, dt));

    this.root.updateMatrixWorld(true);
    this.legs.forEach((leg, i) => {
      const target = Gator.v8;
      this.footTarget(leg, i, sk, target);
      if (this.primed) this.feet[i].lerp(target, 1 - Math.exp(-28 * dt));
      else this.feet[i].copy(target);
      const k = sk.kicks[i];
      const planted = Math.max(k < 1 ? 1 - Math.max(0, reach(k)) * 0.4 : 0, pose.plant, pose.brake);
      const toe = Gator.v9.set(leg.side * lerp(lerp(0.75, -0.25, pose.grip), 0.42, planted), lerp(-0.28, 0, planted), leg.front ? 0.8 : 0.62).normalize();
      this.solveLeg(leg, Gator.v10.copy(this.feet[i]).sub(Gator.v11.set(0, pose.lift * 0.5, 0)), toe, Gator.v12.set(leg.side * 0.1, 1, 0.15).normalize());
    });
    this.primed = true;
  }

  // Follow-through: the tail and jaw lag behind, overshoot and settle, and a
  // landing flattens the whole animal for a moment.
  carry(sk, dt) {
    const { was, root } = this;
    const ahead = Gator.v7.set(0, 0, 1).applyQuaternion(root.quaternion);
    const yaw = Math.atan2(ahead.x, ahead.z) + sk.switchYaw;
    const step = Math.max(dt, 1e-3);
    const fresh = !this.primed || Math.abs(root.position.y - was.y) > 3;
    const turn = fresh ? 0 : clamp(wrap(yaw - was.yaw) / step, -9, 9);
    const rise = fresh ? 0 : clamp((root.position.y - was.y) / step, -12, 12);
    const air = sk.mode === 'air';
    if (was.air && !air && !fresh) {
      const hit = clamp(-was.rise, 1.5, 9);
      this.squash[1] += hit * 0.42;
      this.flap[1] += hit * 0.9;
      this.heave.forEach((s, i) => {
        s[1] -= hit * (0.25 + i * 0.12);
      });
    }
    const spring = (s, to, stiff, drag) => {
      s[1] += ((to - s[0]) * stiff - s[1] * drag) * dt;
      s[0] += s[1] * dt;
    };
    for (let i = 0; i < 6; i += 1) {
      spring(this.swing[i], -turn * (0.022 + i * 0.012), 110 - i * 11, 8);
      spring(this.heave[i], air ? clamp(rise, -7, 7) * 0.013 : 0, 120 - i * 9, 8.5);
    }
    spring(this.flap, 0, 190, 11);
    this.flap[0] = Math.min(0.5, this.flap[0]);
    spring(this.squash, 0, 260, 17);
    this.squash[0] = clamp(this.squash[0], -0.1, 0.2);
    // Points in the bank are a good feeling. Something tugging at the jaw is not.
    const gain = sk.score - was.score;
    was.joy = gain > 200 ? 1.5 + Math.min(1.5, gain / 4000) : Math.max(0, was.joy - dt);
    was.held = Math.abs(this.jaw.rotation.x - was.jaw) > 1e-6;
    Object.assign(was, {
      yaw, y: root.position.y, rise, air, score: sk.score,
    });
  }

  // Turns to whatever is near and more or less ahead: eyes first, then the head.
  notice(sk, dt, sights) {
    const { glance, root } = this;
    let best = 9;
    let yaw = Math.sin(this.time * 0.31) * Math.sin(this.time * 0.13) * 0.5 * this.pose.idle; // nothing doing: look about
    let pitch = 0;
    const consider = (x, y, z) => {
      const to = Gator.v8.set(x, y, z).sub(root.position);
      const far = to.length();
      if (far > best || far < 0.5) return;
      to.applyQuaternion(Gator.q1.copy(root.quaternion).invert());
      const side = Math.atan2(to.x, to.z);
      if (Math.abs(side) > 1.7) return;
      best = far;
      yaw = clamp(side, -1.1, 1.1);
      pitch = clamp(Math.atan2(to.y, Math.hypot(to.x, to.z)), -0.4, 0.6);
    };
    if (sk.mode !== 'bail') {
      const cast = (sk.world && JOBS[sk.world.id]) || [];
      for (let i = 0; i < cast.length; i += 1) {
        const [x, y, z] = cast[i].at;
        consider(x, y + 0.6, z);
      }
      if (sights) for (let i = 0; i < sights.length; i += 1) consider(sights[i].x, sights[i].y, sights[i].z);
    }
    glance.yaw = damp(glance.yaw, yaw, 5, dt);
    glance.pitch = damp(glance.pitch, pitch, 5, dt);
    glance.tilt = damp(glance.tilt || 0, best < 5 ? 0.16 : 0, 3, dt);
    const { gaze } = this;
    gaze.x = damp(gaze.x, clamp((yaw - this.pose.head) * 0.55, -0.42, 0.42), 14, dt);
    gaze.y = damp(gaze.y, clamp(pitch * 0.5, -0.2, 0.25), 14, dt);
  }

  // Opens the mouth on purpose, for one that is talking.
  mouth(open) {
    this.jaw.rotation.x = open;
    this.was.jaw = open;
  }

  // Lids and pupils.
  express(dt) {
    const { pose, blink, gaze } = this;
    blink.t += dt;
    blink.next -= dt;
    if (blink.next < 0) {
      blink.t = 0;
      blink.next = Math.random() < 0.2 ? 0.32 : 1.6 + Math.random() * 3.6;
    }
    const shut = blink.t < 0.2 && pose.fright < 0.5 ? Math.sin((blink.t / 0.2) * Math.PI) ** 0.6 : 0;
    const top = lerp(0.04 + pose.grit * 0.26 + pose.joy * 0.05 + pose.idle * 0.06, -0.3, pose.fright);
    const low = lerp(pose.grit * 0.1 + pose.joy * 0.42, -0.25, pose.fright);
    const slant = pose.grit * 0.3 - pose.fright * 0.3 - pose.joy * 0.06 - 0.08;
    this.lids.forEach(({
      bone, side, way, axle, ahead,
    }) => {
      const angle = way > 0 ? lerp(top, 0.92, shut) : -lerp(low, 0.36, shut);
      bone.quaternion.setFromAxisAngle(ahead, way > 0 ? side * slant * (1 - shut) : 0).multiply(Gator.q1.setFromAxisAngle(axle, angle));
    });
    gaze.z = damp(gaze.z, lerp(0.17 - pose.grit * 0.07 + pose.joy * 0.05, 0.09, pose.fright), 6, dt);
  }

  // Bail: the board shoots out, the gator rolls onto its back and rights itself.
  tumble(t, board, rig) {
    const over = ease(clamp(t * 2.6, 0, 1)) * Math.PI;
    const back = ease(clamp((t - 0.95) / 0.32, 0, 1)) * Math.PI;
    const roll = over + back;
    const home = ease(clamp((t - 1.12) / 0.22, 0, 1));
    rig.rotation.set(Math.sin(t * 7) * 0.12 * (1 - home), Math.sin(t * 5) * 0.35 * (1 - home), roll);
    rig.position.set(
      Math.sin(roll) * 0.2,
      lerp(0.01, DECK, home) + 0.15 * (1 - Math.cos(roll)) + Math.abs(Math.sin(t * 6)) * 0.16 * Math.exp(-t * 3),
      0,
    );
    const slide = (1 - Math.exp(-t * 3)) * (1 - home);
    board.position.set(slide * 0.7, 0.09 + Math.abs(Math.sin(t * 9)) * 0.22 * Math.exp(-t * 4), slide * 1.5);
    board.rotation.set(0, t * 7 * (1 - home) * Math.exp(-t * 1.2), Math.sin(t * 8) * Math.exp(-t * 3) * 2);
  }
}

// Scratch objects for the solver, so posing never allocates.
['m1', 'm2', 'm3'].forEach((k) => {
  Gator[k] = new Matrix4();
});
['q1', 'q2', 'q3', 'q4'].forEach((k) => {
  Gator[k] = new Quaternion();
});
for (let i = 1; i <= 12; i += 1) Gator[`v${i}`] = new Vector3();
Gator.e1 = new Euler();
