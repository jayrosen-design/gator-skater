// The bodies of everybody else on a skateboard: light alligators, and small
// animals whose head, tail and board move as separate pieces.
import {
  Frustum, Group, Matrix4, Mesh, Sphere, Vector3,
} from '../vendor/three.module.min.js';
import { MODELS } from './animals.js';
import { Gator, plainBoard } from './gator.js';
import { LOCALS } from './parts.js';
import { pelt } from './pelt.js';
import { DETAIL, mix } from './sculpt.js';

const TAU = Math.PI * 2;
const FAR = 75;
const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
const ease = (t) => t * t * (3 - 2 * t);

// Hides from around the swamp. Red bits are mouths, and stay red.
const hide = (low, high, k = 1.6) => ([r, g, b]) => (r > g * 1.9 ? [r, g, b] : mix(low, high, (r + g + b) * k));
export const LOOKS = {
  mud: { tone: hide([0.05, 0.03, 0.018], [0.5, 0.36, 0.2]), paint: '#c79b43' },
  moss: { tone: hide([0.03, 0.055, 0.015], [0.42, 0.5, 0.18]), paint: '#a8553a' },
  croc: { tone: hide([0.12, 0.09, 0.03], [0.72, 0.6, 0.32]), paint: '#4d6674' },
  dark: { tone: hide([0.012, 0.014, 0.016], [0.26, 0.27, 0.25]), paint: '#8d8f86' },
  rival: { tone: hide([0.09, 0.025, 0.012], [0.62, 0.34, 0.17]), paint: '#1f2a33' },
};
// How big each animal is on its board, and how high it sits.
const SEAT = {
  turtle: [0.74, -0.03], snake: [1.1, 0], iguana: [1.1, 0], possum: [1.15, 0], armadillo: [1, 0],
};
const PAINT = {
  turtle: '#7f8a52', snake: '#211d1c', iguana: '#c4566d', possum: '#e6dac0', armadillo: '#a8553a',
};
const DECK = 0.15;

const shapes = {};

// Moves like the player's gator does, with fewer joints.
export class Critter {
  constructor(kind, size, high) {
    this.root = new Group();
    this.root.scale.setScalar(1.2 * size);
    this.tilt = new Group();
    this.root.add(this.tilt);
    this.board = new Group();
    this.board.position.y = 0.09;
    this.board.add(plainBoard(PAINT[kind]));
    this.body = new Group();
    this.tilt.add(this.board, this.body);
    DETAIL.fine = true;
    if (!shapes[kind]) shapes[kind] = MODELS[kind][0]();
    const model = shapes[kind];
    const [scale, lift] = SEAT[kind];
    this.seat = DECK + lift;
    const coat = pelt(kind, high);
    this.face = coat.face;
    [, this.open] = coat.face.lids.value;
    const add = (sculpt, pivot = [0, 0, 0]) => {
      const part = new Mesh(sculpt.geometry().translate(...pivot.map((v) => -v)), coat.skin);
      part.position.set(...pivot).multiplyScalar(scale);
      part.scale.setScalar(scale);
      part.castShadow = true;
      part.receiveShadow = true;
      part.frustumCulled = false;
      coat.grow(part);
      this.body.add(part);
      return part;
    };
    add(model.body);
    this.head = add(model.head, model.pivot);
    if (model.tail) this.tail = add(model.tail, model.tailPivot);
    DETAIL.fine = false;
    this.time = size * 7;
    this.pose = {
      roll: 0, pitch: 0, crouch: 0, lift: 0, push: 0, look: 0, boardPitch: 0,
    };
  }

  dispose() {
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.dispose();
    });
  }

  update(sk, dt) {
    this.time += dt;
    const { pose, time } = this;
    const { trick, mode } = sk;
    const air = mode === 'air';
    const flipping = trick && trick.type === 'flip';
    const grab = trick && trick.type === 'grab' ? trick.def.pose : null;
    const set = (key, value, rate = 12) => {
      pose[key] = damp(pose[key], value, rate, dt);
    };
    set('roll', { indy: 0.62, melon: -0.62, method: -0.3 }[grab] || (mode === 'grind' ? sk.balance * 0.3 : sk.steer * 0.16));
    set('pitch', { chomp: -0.7, tail: 0.5, method: -0.3 }[grab] || 0, 10);
    set('crouch', sk.input.jump && !air ? 1 : 0, 16);
    set('push', sk.pushing ? 1 : 0, 9);
    set('look', -sk.steer * 0.5, 8);
    set('lift', flipping ? 0.26 * Math.sin(Math.min(1, trick.t / trick.duration) * Math.PI) : 0, 30);
    set('boardPitch', air && sk.airTime < 0.16 && sk.jumped ? -0.42 : 0, 14);
    this.tilt.rotation.set(pose.pitch + pose.boardPitch, sk.switchYaw, pose.roll, 'YXZ');

    const { board, body } = this;
    board.rotation.set(0, 0, 0);
    board.position.set(0, 0.09, 0);
    if (flipping) {
      const k = ease(Math.min(1, trick.t / trick.duration));
      const [x, y, z] = trick.def.turns;
      board.rotation.set(-x * TAU * k, y * TAU * k, z * TAU * k);
    }
    const kick = Math.sin(sk.pushPhase * TAU) * pose.push;
    body.rotation.set(0, kick * 0.12, kick * 0.07);
    body.position.set(0, this.seat + pose.lift - pose.crouch * 0.03 + Math.abs(kick) * 0.02, 0);
    body.scale.set(1 + pose.crouch * 0.05, 1 - pose.crouch * 0.13, 1);
    if (mode === 'bail') {
      const t = sk.bailTime;
      const over = ease(Math.min(1, t * 2.4)) + ease(Math.max(0, Math.min(1, (t - 0.95) * 3)));
      body.rotation.set(0, t * 5 * Math.exp(-t * 2), over * Math.PI);
      body.position.y = 0.05 + (1 - Math.cos(over * Math.PI)) * 0.2 + Math.abs(Math.sin(t * 6)) * 0.2 * Math.exp(-t * 3);
      const slide = (1 - Math.exp(-t * 3)) * (1 - ease(Math.max(0, Math.min(1, (t - 1.1) * 4))));
      board.position.set(slide * 0.7, 0.09, slide * 1.4);
      board.rotation.set(0, t * 6 * Math.exp(-t), 0);
    }
    this.head.rotation.set(Math.sin(time * 2.1) * 0.06 - (air ? 0.15 : 0), pose.look + Math.sin(time * 1.3) * 0.12, 0);
    // Breath, a blink now and then, and eyes that go wide when things go wrong.
    body.scale.x *= 1 + Math.sin(time * 3.2) * 0.012;
    const { gaze, blink, lids } = this.face;
    const wide = mode === 'bail' || flipping || (air && sk.airTime > 0.5) ? 1.22 : 1;
    gaze.value.set(Math.max(-0.26, Math.min(0.26, pose.look * 0.6 + Math.sin(time * 0.7) * 0.08)), 0);
    lids.value[1] = damp(lids.value[1], this.open * wide, 9, dt);
    const shut = (time * 0.31) % 1;
    blink.value = shut < 0.05 && wide === 1 ? Math.sin((shut / 0.05) * Math.PI) : 0;
    if (this.tail) this.tail.rotation.set(air ? 0.3 : 0, Math.sin(time * (2 + pose.push * 5)) * (0.14 + pose.push * 0.16), 0);
  }
}

const eyeSight = new Frustum();
const m1 = new Matrix4();
const ball = new Sphere(new Vector3(), 2);

export class Rides {
  constructor(list, tex, high) {
    this.group = new Group();
    this.list = list.map((rider) => {
      const { kind, look, size = 1 } = rider;
      const model = kind === 'gator' ? new Gator(tex, { ...LOOKS[look], ...LOCALS[rider.name], size, lite: high ? 0.6 : 0.4 }) : new Critter(kind, size, high);
      if (kind === 'gator') model.root.scale.multiplyScalar(size);
      this.group.add(model.root);
      return { rider, model };
    });
  }

  // Only those on screen are posed at all.
  update(dt, camera) {
    eyeSight.setFromProjectionMatrix(m1.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    this.list.forEach(({ rider, model }) => {
      const { sk } = rider;
      const { root } = model;
      ball.center.copy(sk.pos);
      root.visible = camera.position.distanceTo(sk.pos) < FAR && eyeSight.intersectsSphere(ball);
      if (!root.visible) return;
      root.position.copy(sk.pos);
      root.quaternion.copy(sk.quat);
      model.update(sk, dt);
    });
  }
}
