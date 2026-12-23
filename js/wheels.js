// Draws what the students ride: bicycles, electric scooters and skateboards.
// One instanced mesh for each kind of part, whatever the number of riders.
import {
  Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, MeshStandardMaterial,
} from '../vendor/three.module.min.js';
import { Batch } from './batch.js';
import { RIDE } from './people.js';

const BLACK = [0.035, 0.034, 0.033];
const STEEL = [0.55, 0.56, 0.56];
const RUBBER = [0.03, 0.03, 0.032];
const WOOD = [0.62, 0.44, 0.26];
const WHEEL = 0.34; // radius of a bicycle wheel
const HUBS = { bike: [[0.56, WHEEL], [-0.5, WHEEL]], scooter: [[0.5, 0.115], [-0.47, 0.115]] };
const PAINTS = {
  bike: ['#4a7c8c', '#b5533c', '#d9b657', '#5d7a4f', '#e3dcc9', '#7d3f52'],
  scooter: ['#c9652f', '#5f8f86', '#d8d2c2'],
  board: ['#c79b43', '#a8553a', '#4d6674', '#7f8a52'],
};
const TAU = Math.PI * 2;

const rod = (b, a, c, r, tint = 1, sides = 7) => b.tube([[...a, r], [...c, r]], sides, tint);
const ring = (b, r, thick, tint, x = 0, sides = 20) => b.tube(Array.from({ length: sides + 1 }, (_, i) => {
  const a = (i / sides) * TAU;
  return [x, Math.cos(a) * r, Math.sin(a) * r, thick];
}), 6, tint, { cap: false });

// Anything tinted 1 takes the owner's colour.
function bicycle() {
  const b = new Batch();
  const { saddle, grip, crank } = RIDE.bike;
  const [seat, head] = [[0, 0.76, -0.2], [0, 0.84, 0.38]];
  const foot = [0, crank[1], crank[2]];
  rod(b, foot, seat, 0.019);
  rod(b, [0, 0.72, -0.18], [0, 0.8, 0.39], 0.018);
  rod(b, foot, [0, 0.7, 0.42], 0.022);
  rod(b, [0, 0.68, 0.43], [0, 0.88, 0.36], 0.023);
  [-1, 1].forEach((k) => {
    rod(b, foot, [k * 0.055, WHEEL, -0.5], 0.011);
    rod(b, [0, 0.7, -0.18], [k * 0.055, WHEEL, -0.5], 0.01);
    rod(b, [k * 0.045, 0.68, 0.44], [k * 0.055, WHEEL, 0.56], 0.013);
    // Bars swept back to the hands, with rubber grips.
    b.tube([[0, 1.02, 0.39, 0.012], [k * 0.12, 1.06, 0.42, 0.012], [k * 0.21, 1.06, 0.4, 0.012], [k * grip[0], grip[1], grip[2] - 0.05, 0.012]], 6, STEEL);
    rod(b, [k * 0.23, 1.055, 0.38], [k * (grip[0] + 0.015), grip[1], grip[2] - 0.07], 0.019, BLACK);
  });
  rod(b, head, [0, 1.03, 0.385], 0.014, STEEL);
  rod(b, seat, [0, saddle[1] - 0.04, saddle[2]], 0.013, STEEL);
  b.tube([[0, saddle[1] - 0.02, saddle[2] - 0.13, 0.055], [0, saddle[1] - 0.015, saddle[2] - 0.05, 0.075], [0, saddle[1] - 0.02, saddle[2] + 0.06, 0.035], [0, saddle[1] - 0.03, saddle[2] + 0.15, 0.022]], 8, [0.1, 0.055, 0.03]);
  // Mudguards, a front basket, a lamp and a reflector.
  [[0.56, -0.9, 1.0], [-0.5, -1.9, 0.6]].forEach(([z, from, to]) => {
    b.tube(Array.from({ length: 8 }, (_, i) => {
      const a = from + ((to - from) * i) / 7;
      return [0, WHEEL + Math.cos(a) * (WHEEL + 0.03), z + Math.sin(a) * (WHEEL + 0.03), 0.021];
    }), 5, 1);
  });
  const wire = [0.36, 0.27, 0.16];
  [0.84, 0.92, 1].forEach((y) => {
    const w = 0.13 + (y - 0.84) * 0.25;
    b.bar([-w, y, 0.47], [w, y, 0.47], 0.012, 0.03, wire);
    b.bar([-w, y, 0.7 + (y - 0.84) * 0.2], [w, y, 0.7 + (y - 0.84) * 0.2], 0.012, 0.03, wire);
    [-w, w].forEach((x) => b.bar([x, y, 0.47], [x, y, 0.7 + (y - 0.84) * 0.2], 0.012, 0.03, wire));
  });
  b.box(-0.13, 0.82, 0.47, 0.13, 0.835, 0.7, wire, { bottom: true });
  b.box(-0.035, 0.74, 0.7, 0.035, 0.8, 0.74, [0.9, 0.86, 0.7], { bottom: true });
  b.box(-0.025, 0.66, -0.55, 0.025, 0.71, -0.53, [0.6, 0.03, 0.02], { bottom: true });
  // Chain and chainring.
  b.bar([0.05, crank[1] + 0.07, crank[2]], [0.05, WHEEL + 0.03, -0.5], 0.008, 0.012, BLACK);
  b.bar([0.05, crank[1] - 0.07, crank[2]], [0.05, WHEEL - 0.03, -0.5], 0.008, 0.012, BLACK);
  ring(b.at(0, crank[1], crank[2]), 0.075, 0.008, STEEL, 0.05, 12);
  return b.geometry();
}

function cranks() {
  const b = new Batch();
  const { crank, arm } = RIDE.bike;
  [-1, 1].forEach((k) => {
    const x = k * crank[0];
    b.bar([k * 0.06, 0, 0], [x * 0.75, arm * k, 0], 0.014, 0.024, STEEL);
    b.box(x - 0.045, arm * k - 0.012, -0.05, x + 0.045, arm * k + 0.012, 0.05, BLACK, { bottom: true });
  });
  return b.geometry();
}

function wheel() {
  const b = new Batch();
  ring(b, WHEEL - 0.018, 0.021, RUBBER);
  ring(b, WHEEL - 0.045, 0.011, STEEL);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU;
    b.bar([(i % 2 ? 1 : -1) * 0.022, 0, 0], [0, Math.cos(a) * (WHEEL - 0.045), Math.sin(a) * (WHEEL - 0.045)], 0.004, 0.004, STEEL);
  }
  rod(b, [-0.05, 0, 0], [0.05, 0, 0], 0.02, STEEL);
  return b.geometry();
}

function scooter() {
  const b = new Batch();
  const { deck, grip } = RIDE.scooter;
  b.box(-0.085, deck - 0.055, -0.4, 0.085, deck - 0.006, 0.34, 1, { bottom: true });
  b.box(-0.075, deck - 0.006, -0.36, 0.075, deck, 0.3, BLACK);
  b.bar([0, deck - 0.02, 0.32], [0, 0.25, 0.44], 0.06, 0.05, 1);
  b.tube([[0, 0.13, 0.5, 0.026], [0, 0.3, 0.465, 0.026], [0, 0.72, 0.42, 0.025], [0, grip[1], 0.375, 0.022]], 8, 1);
  rod(b, [-0.16, grip[1], 0.37], [0.16, grip[1], 0.37], 0.014, BLACK);
  [-1, 1].forEach((k) => {
    rod(b, [k * 0.15, grip[1], 0.37], [k * (grip[0] + 0.05), grip[1], grip[2] - 0.01], 0.02, BLACK);
    b.box(k * 0.05 - 0.012, 0.06, 0.47, k * 0.05 + 0.012, 0.2, 0.52, BLACK);
  });
  b.box(-0.03, grip[1] - 0.02, 0.385, 0.03, grip[1] + 0.045, 0.42, [0.1, 0.12, 0.13], { bottom: true });
  b.box(-0.025, 0.86, 0.42, 0.025, 0.91, 0.45, [0.95, 0.92, 0.8], { bottom: true });
  b.tube([[0, 0.18, -0.36, 0.035], [0, 0.245, -0.44, 0.035], [0, 0.23, -0.55, 0.03]], 6, BLACK);
  b.box(-0.03, 0.2, -0.575, 0.03, 0.225, -0.55, [0.7, 0.04, 0.03], { bottom: true });
  // Fat little wheels, hub and all: too small to need spokes.
  HUBS.scooter.forEach(([z, r]) => rod(b, [-0.026, r, z], [0.026, r, z], r, RUBBER, 14));
  HUBS.scooter.forEach(([z, r]) => rod(b, [-0.03, r, z], [0.03, r, z], r * 0.5, STEEL, 10));
  return b.geometry();
}

function skateboard() {
  const b = new Batch();
  const { deck } = RIDE.board;
  // Along its length: height of the kicks, then half the width.
  const rows = [[-0.42, 0.065, 0.05], [-0.38, 0.05, 0.085], [-0.29, 0.008, 0.103], [0, 0, 0.105], [0.29, 0.008, 0.103], [0.38, 0.05, 0.085], [0.42, 0.065, 0.05]];
  rows.slice(1).forEach(([z, up, w], i) => {
    const [z0, up0, w0] = rows[i];
    const [y0, y1] = [deck + up0, deck + up];
    b.poly([[-w0, y0, z0], [-w, y1, z], [w, y1, z], [w0, y0, z0]], BLACK);
    b.poly([[w0, y0 - 0.014, z0], [w, y1 - 0.014, z], [-w, y1 - 0.014, z], [-w0, y0 - 0.014, z0]], 1);
    b.poly([[w0, y0 - 0.014, z0], [w0, y0, z0], [w, y1, z], [w, y1 - 0.014, z]], WOOD);
    b.poly([[-w0, y0, z0], [-w0, y0 - 0.014, z0], [-w, y1 - 0.014, z], [-w, y1, z]], WOOD);
  });
  [-0.23, 0.23].forEach((z) => {
    b.box(-0.03, deck - 0.03, z - 0.04, 0.03, deck - 0.014, z + 0.04, STEEL);
    rod(b, [-0.075, 0.04, z], [0.075, 0.04, z], 0.014, STEEL);
    [-1, 1].forEach((k) => rod(b, [k * 0.066, 0.031, z], [k * 0.1, 0.031, z], 0.031, [0.86, 0.8, 0.66], 10));
  });
  return b.geometry();
}

const m1 = new Matrix4();
const m2 = new Matrix4();

export class Wheels {
  constructor(people) {
    this.group = new Group();
    this.skin = new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
    this.of = (kind) => people.filter((p) => p.kind === kind);
    this.parts = [];
    this.add(bicycle, 'bike');
    this.add(cranks, 'bike', 1, (p, i, m) => m.multiply(m2.makeTranslation(0, RIDE.bike.crank[1], RIDE.bike.crank[2])).multiply(m2.makeRotationX(p.phase)), false);
    this.add(wheel, 'bike', 2, (p, i, m) => {
      const [z, r] = HUBS.bike[i];
      return m.multiply(m2.makeTranslation(0, r, z)).multiply(m2.makeRotationX(p.spun / r));
    }, false);
    this.add(scooter, 'scooter');
    this.add(skateboard, 'board');
  }

  // `each` places the i-th copy of a part on its vehicle.
  add(shape, kind, copies = 1, each = null, painted = true) {
    const list = this.of(kind);
    if (!list.length) return;
    const mesh = new InstancedMesh(shape(), this.skin, list.length * copies);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    const white = new Color(1, 1, 1);
    for (let i = 0; i < mesh.count; i += 1) mesh.setColorAt(i, painted ? new Color(PAINTS[kind][i % PAINTS[kind].length]) : white);
    this.group.add(mesh);
    this.parts.push({
      mesh, list, copies, each,
    });
  }

  update() {
    this.parts.forEach(({
      mesh, list, copies, each,
    }) => {
      list.forEach((p, n) => {
        for (let i = 0; i < copies; i += 1) {
          m1.makeTranslation(p.vx, p.vy, p.vz).multiply(m2.makeRotationY(p.vyaw)).multiply(m2.makeRotationZ(p.roll));
          mesh.setMatrixAt(n * copies + i, each ? each(p, i, m1) : m1);
        }
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
}
