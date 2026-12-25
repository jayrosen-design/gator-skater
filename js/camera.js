// Chase camera: follows travel rather than spin, and stays out of buildings.
import { PerspectiveCamera, Vector3 } from '../vendor/three.module.min.js';
import { World } from './world.js';

const EASE = 0.5; // how far under a roof the camera starts to slow down
const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// How big each animal looks from behind, next to a gator of the same size: the
// camera comes that much closer, so that they all fill the picture alike.
const LOOKS = {
  gator: 1, possum: 0.82, turtle: 0.67, armadillo: 0.74, iguana: 0.61, snake: 0.55,
};

// Follows a goal without ever changing speed at a stroke. A critically damped
// spring, solved for a goal that moves steadily from one frame to the next: any
// frame rate, even an uneven one, gives the same motion.
class Glide {
  constructor(x = 0) {
    this.set(x);
  }

  set(x) {
    this.x = x;
    this.goal = x;
    this.vel = 0;
  }

  to(goal, rate, dt) {
    const pace = (goal - this.goal) / dt;
    const behind = (2 * pace) / rate;
    const a = this.x - this.goal + behind;
    const b = this.vel - pace + rate * a;
    const k = Math.exp(-rate * dt);
    this.x = goal - behind + (a + b * dt) * k;
    this.vel = pace + (b - rate * (a + b * dt)) * k;
    this.goal = goal;
    return this.x;
  }
}

export class ChaseCamera {
  constructor(world, calm) {
    this.world = world;
    this.calm = calm; // prefers-reduced-motion
    this.camera = new PerspectiveCamera(60, 1, 0.1, 1400);
    this.target = new Vector3();
    this.want = new Vector3();
    this.track = { x: new Glide(), y: new Glide(), z: new Glide() };
    this.yaw = new Glide();
    this.bend = new Glide(); // how hard it is turning
    this.rush = new Glide(); // how fast it is going, 0 to 1
    this.vert = new Glide(); // 1 over a quarter pipe
    this.boom = new Glide(5);
    this.nudge = new Glide(); // up off the floor, or down from the ceiling
    this.lid = new Glide(); // how high it may go
    this.fov = new Glide(60);
    this.hold = 20; // how tightly it follows the heading
    this.shake = 0;
    this.jolt = new Glide();
    this.time = 0;
    this.hit = {};
    this.room = null;
  }

  resize(aspect) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  // Tall phone screens need a wider lens to see the same width of ground.
  applyFov(base) {
    const { camera } = this;
    const minWidth = (52 * Math.PI) / 360;
    const vertical = (base * Math.PI) / 360;
    const half = Math.max(vertical, Math.atan(Math.tan(minWidth) / camera.aspect));
    camera.fov = Math.min(84, (half * 360) / Math.PI);
    camera.updateProjectionMatrix();
  }

  // Straight to where it would settle.
  snap(sk) {
    const { pos, quat } = sk.view;
    ['x', 'y', 'z'].forEach((k) => this.track[k].set(pos[k]));
    this.yaw.set(2 * Math.atan2(quat.y, quat.w));
    this.lid.set(pos.y + 8);
    for (let i = 0; i < 40; i += 1) this.update(sk, 0.05);
  }

  blocked(x, y, z) {
    const b = this.world.bounds;
    if (x < b.x0 - 0.2 || x > b.x1 + 0.2 || z < b.z0 - 0.2 || z > b.z1 + 0.2) return true;
    const s = this.world.sample(x, z, this.hit);
    if (s.solid && Math.max(s.solid.w, s.solid.d) < 1.2 && s.h > 4) return false; // tree trunks
    return s.h + 0.25 > y;
  }

  // Walks out along the boom and stops short of anything solid. With its back to a
  // wall there is next to no room, and the camera looks down from above.
  clear(yaw, back, rise, up) {
    const { target } = this;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    for (let d = 0.2; d < 1.6; d += 0.2) {
      if (this.blocked(target.x - sin * d, target.y + up, target.z - cos * d)) return Math.max(0.1, d - 0.45);
    }
    for (let d = 0.8; d <= back; d += 0.4) {
      if (this.blocked(target.x - sin * d, target.y + rise(d), target.z - cos * d)) return Math.max(1.2, d - 0.5);
    }
    return back;
  }

  update(sk, dt) {
    if (!dt) return;
    const { target, camera, track } = this;
    const { pos, quat } = sk.view;
    const { mode, vel } = sk;
    const size = sk.ride.size * LOOKS[sk.ride.kind];
    const tall = camera.aspect < 0.8;
    const over = mode === 'air' && sk.vert;
    const rush = this.rush.to(Math.min(1, sk.speed / 15), 12, dt);
    const vert = this.vert.to(over ? 1 : 0, 6, dt);
    const bend = this.bend.to(mode === 'ground' ? sk.steer : 0, 16, dt);

    let heading = this.yaw.goal;
    if (mode === 'ground' && sk.speed > 0.6) heading = 2 * Math.atan2(quat.y, quat.w); // as if the slope were laid flat
    else if (mode === 'grind') heading = Math.atan2(sk.grind.heading.x, sk.grind.heading.z);
    else if (mode === 'air' && !over && Math.hypot(vel.x, vel.z) > 1.5) heading = Math.atan2(vel.x, vel.z);
    const turn = wrap(heading - this.yaw.x);
    // Unhurried when it has to come right round.
    this.hold = damp(this.hold, mode === 'ground' ? 20 : 10, 5, dt);
    this.yaw.to(this.yaw.x + turn, this.hold / (1 + Math.max(0, Math.abs(turn) - 0.6)), dt);
    // In a bend, look where it is going: a tall screen sees so little either side.
    const yaw = this.yaw.x - bend * (tall ? 0.26 : 0.16);

    target.set(track.x.to(pos.x, 36, dt), track.y.to(pos.y, mode === 'air' ? 14 : 22, dt), track.z.to(pos.z, 36, dt));
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const lift = (0.55 - 0.15 * vert) * size;
    const back = (4.5 + 1.9 * vert + rush * 0.7 + (tall ? 0.7 : 0)) * size;
    const up = (1.75 - 0.35 * vert + rush * 0.2) * size;
    // Room enough both where it is and where it is swinging to.
    const rise = (d) => lift + ((up - lift) * d) / back + 0.15;
    const reach = Math.min(this.clear(yaw, back, rise, up), this.clear(this.yaw.goal, back, rise, up));
    const boom = this.boom.to(reach, reach < this.boom.x ? 22 : 4, dt);
    const k = boom / back;

    // Coming down a slope, look over the ground behind rather than along it, and
    // stay under the ceiling that the gator is under.
    const x = target.x - sin * boom;
    const y = target.y + up + (1 - k) * 0.7;
    const z = target.z - cos * boom;
    const floor = this.world.sample(x, z, this.hit).h;
    let nudge = floor < target.y + 3 ? Math.max(0, floor + 0.95 - y) : 0;
    this.room = this.world.roomAt(target.x, target.z);
    if (this.room && !this.room.open) nudge = Math.min(nudge, World.roofAt(this.room, x, z) - 0.3 - y);
    // The camera has a roof of its own, with ribs under it if it is a vault, and
    // the spring is late on a fast climb: it eases up against that rather than come
    // out on top. Out from under a low one it takes its time to rise. Doorways and
    // low things in a tall room do not count.
    const here = this.world.rooms.find((r) => r.id !== 'door' && r.id !== 'low' && x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
    const roof = here && !here.open ? World.roofAt(here, x, z) - (here.arch ? 0.45 : 0.1) : Infinity;
    const lid = this.lid.to(Math.min(roof, y + 8, this.lid.goal + 4 * dt), 30, dt) - y;
    let raise = this.nudge.to(Math.min(nudge, lid - 0.2), 16, dt);
    if (raise > lid - EASE) raise = lid - EASE * Math.exp((lid - raise) / EASE - 1);

    this.shake = damp(this.shake, 0, 7, dt);
    this.time += dt;
    const jolt = this.calm ? 0 : this.jolt.to(this.shake, 40, dt) * 0.04;
    camera.position.set(
      x + Math.sin(this.time * 47) * jolt,
      y + raise + Math.sin(this.time * 41) * jolt,
      z + Math.sin(this.time * 53) * jolt,
    );
    this.want.set(target.x + sin * 1.1 * size, target.y + lift + (1 - k) * 0.15, target.z + cos * 1.1 * size);
    camera.lookAt(this.want);
    // Lean into the bends with the gator.
    if (!this.calm) camera.rotateZ(-bend * rush * 0.06);
    this.applyFov(this.fov.to(this.calm ? 60 : 58 + rush * 13, 8, dt));
  }

  // Slow orbit behind the title screen.
  pose(centre, yaw, distance, height, look, side = 0) {
    const { camera } = this;
    camera.position.set(centre.x + Math.sin(yaw) * distance, centre.y + height, centre.z + Math.cos(yaw) * distance);
    this.want.set(centre.x + Math.cos(yaw) * side, centre.y + look, centre.z - Math.sin(yaw) * side);
    camera.lookAt(this.want);
    this.applyFov(46);
  }
}
