// Puts the animals of a map on stage, with a marker over anyone who still has a
// job to give, and a beacon at the place a job sends you.
import {
  AdditiveBlending, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, ShaderMaterial, TorusGeometry,
} from '../vendor/three.module.min.js';
import { Animal } from './animals.js';
import { JOBS } from './jobs.js';
import { Sculpt } from './sculpt.js';

const HEIGHT = {
  heron: 2.2, crane: 2.3, raccoon: 1.5, crows: 1.4, elder: 1.9, squirrel: 1.4, hawk: 1.5, bat: 2.4, turtle: 1.2, armadillo: 1.3, tortoise: 1.4, rat: 1.5, pale: 1.6, otter: 1.6, spoonbill: 2, possum: 1.3, owl: 1.7,
};

// What is waiting at a hard spot, if anything.
const PROPS = {
  nest(s) {
    for (let k = 0; k < 46; k += 1) { // twigs, laid roughly round
      const a = k * 2.4;
      const r = 0.42 + (k % 5) * 0.035;
      const y = 0.03 + (k % 7) * 0.026;
      const bend = 0.5 + (k % 3) * 0.12;
      const at = (t, up) => [Math.cos(a + t) * r * (1 + Math.abs(t) * 0.12), y + up, Math.sin(a + t) * r * (1 + Math.abs(t) * 0.12), 0.014];
      const v = 0.6 + (k % 4) * 0.16;
      s.loft([at(-bend, 0.03), at(0, 0), at(bend, 0.05 * (k % 2))], [0.2 * v, 0.125 * v, 0.06 * v], { sides: 5 });
    }
    s.loft([[0, 0.012, 0, 0.42], [0, 0.03, 0, 0.36], [0, 0.034, 0, 0.02]], [0.16, 0.11, 0.05], { sides: 16 });
    s.ball(0.02, 0.13, 0.02, 0.1, [0.72, 0.62, 0.44], 1.3, 14);
  },
  mat(s) {
    s.box(-0.85, 0, -0.5, 0.85, 0.035, 0.5, [0.26, 0.15, 0.06]);
    s.box(-0.76, 0.035, -0.41, 0.76, 0.04, 0.41, [0.42, 0.26, 0.11]);
    [-0.45, -0.15, 0.15, 0.45].forEach((x) => s.box(x - 0.08, 0.04, -0.2, x + 0.08, 0.044, 0.2, [0.75, 0.13, 0.02]));
  },
};

export class Cast {
  constructor(world, tex, high) {
    this.group = new Group();
    this.marks = new Group(); // floats above it all, and throws no shade
    this.group.add(this.marks);
    const mark = new Sculpt();
    mark.loft([[0, 0.16, 0, 0.035], [0, 0.24, 0, 0.055], [0, 0.55, 0, 0.09], [0, 0.6, 0, 0.05]], [1, 1, 1], { sides: 12 });
    mark.ball(0, 0.05, 0, 0.06, [1, 1, 1]);
    this.markShape = mark.geometry();
    this.markMaterial = new MeshStandardMaterial({
      color: 0xe0486c, emissive: 0xc42a50, emissiveIntensity: 0.7, roughness: 0.3,
    });
    this.members = JOBS[world.id].map((job) => {
      const animal = new Animal(job.id, tex, world, high);
      const [x, y, z, yaw] = job.at;
      animal.root.position.set(x, y, z);
      animal.root.rotation.y = yaw;
      const marker = new Mesh(this.markShape, this.markMaterial);
      this.group.add(animal.root);
      this.marks.add(marker);
      return { job, animal, marker };
    });
    this.members.filter(({ job }) => job.prop).forEach(({ job }) => {
      const s = new Sculpt();
      PROPS[job.prop](s);
      const prop = new Mesh(s.geometry(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
      prop.position.set(...job.spot);
      prop.receiveShadow = true;
      this.group.add(prop);
    });
    this.beacon = new Group();
    this.shaft = new Mesh(new CylinderGeometry(1.5, 1.5, 9, 28, 1, true).translate(0, 4.5, 0), new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      vertexShader: 'varying float v;\nvoid main() { v = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float v;\nvoid main() { gl_FragColor = vec4(0.95, 0.3, 0.42, 0.5 * pow(1.0 - v, 2.2)); }',
    }));
    this.ring = new Mesh(new TorusGeometry(1.5, 0.05, 8, 40).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: 0xe8607e }));
    this.beacon.add(this.shaft, this.ring);
    this.beacon.visible = false;
    this.marks.add(this.beacon);
  }

  // The nearest animal within `reach` metres, if there is one.
  nearest(p, reach) {
    let best = null;
    let bestD = reach;
    this.members.forEach((m) => {
      const d = Math.hypot(m.job.at[0] - p.x, m.job.at[2] - p.z);
      if (d < bestD && Math.abs(m.job.at[1] - p.y) < 1.8) {
        bestD = d;
        best = m;
      }
    });
    return best;
  }

  point(spot) {
    this.beacon.visible = !!spot;
    if (spot) this.beacon.position.set(...spot);
  }

  update(time, dt, p, open) {
    this.members.forEach(({ job, animal, marker }, i) => {
      const [x, y, z, yaw] = job.at;
      const dx = p.x - x;
      const dz = p.z - z;
      let turn = Math.atan2(dx, dz) - yaw;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      const far = Math.hypot(dx, dz);
      animal.update(time + i * 1.7, dt, turn, far < 9, far);
      const m = marker;
      m.visible = open(job);
      m.position.set(x, y + HEIGHT[job.id] + Math.sin(time * 2.4 + i) * 0.1, z);
      m.rotation.y = time * 1.8;
    });
    if (this.beacon.visible) this.ring.position.y = 0.1 + ((time * 0.8) % 1) * 1.6;
  }
}
