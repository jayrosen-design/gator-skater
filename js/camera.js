// Chase camera: follows travel rather than spin, and stays out of buildings.
import { PerspectiveCamera, Vector3 } from '../vendor/three.module.min.js';

const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class ChaseCamera {
  constructor(world, calm) {
    this.world = world;
    this.calm = calm; // prefers-reduced-motion
    this.camera = new PerspectiveCamera(60, 1, 0.1, 1400);
    this.target = new Vector3();
    this.want = new Vector3();
    this.yaw = 0;
    this.kick = 0;
    this.shake = 0;
    this.roll = 0;
    this.boom = 5;
    this.fov = 60;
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

  snap(sk) {
    this.yaw = Math.atan2(sk.fwd.x, sk.fwd.z);
    this.height = 1.9;
    this.target.copy(sk.pos);
    this.boom = 5;
    this.update(sk, 1);
  }

  blocked(x, y, z) {
    const b = this.world.bounds;
    if (x < b.x0 - 0.2 || x > b.x1 + 0.2 || z < b.z0 - 0.2 || z > b.z1 + 0.2) return true;
    const s = this.world.sample(x, z, this.hit);
    if (s.solid && s.solid.w < 1.2 && s.h > 4) return false; // tree trunks
    return s.h + 0.25 > y;
  }

  update(sk, dt) {
    const { target, camera } = this;
    const vert = sk.mode === 'air' && sk.vert;
    let heading = null;
    let rate = 5.2;
    if (sk.mode === 'ground' && sk.speed > 0.6) {
      rate = 7;
      if (sk.up.y > 0.8) heading = Math.atan2(sk.fwd.x, sk.fwd.z);
      else heading = Math.atan2(sk.fwd.x + sk.up.x * 0.001, sk.fwd.z);
    } else if (sk.mode === 'grind') heading = Math.atan2(sk.grind.heading.x, sk.grind.heading.z);
    else if (sk.mode === 'air' && !vert && Math.hypot(sk.vel.x, sk.vel.z) > 1.5) heading = Math.atan2(sk.vel.x, sk.vel.z);
    if (heading !== null) {
      // In a bend, look where it is going: a tall screen sees so little either side.
      if (sk.mode === 'ground') heading -= sk.steer * (camera.aspect < 0.8 ? 0.26 : 0.16);
      const turn = wrap(heading - this.yaw);
      if (Math.abs(turn) > 1.9) rate = 3;
      this.yaw += turn * (1 - Math.exp(-rate * dt));
    }

    const lift = vert ? 0.4 : 0.55;
    target.x = damp(target.x, sk.pos.x, 18, dt);
    target.z = damp(target.z, sk.pos.z, 18, dt);
    target.y = damp(target.y, sk.pos.y, sk.mode === 'air' ? 7 : 11, dt);
    const speed = Math.min(1, sk.speed / 15);
    const back = (vert ? 6.4 : 4.5) + speed * 0.7 + (camera.aspect < 0.8 ? 0.7 : 0);
    const up = (vert ? 1.4 : 1.75) + speed * 0.2;
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);

    // Walk out along the boom and stop short of anything solid.
    let reach = back;
    for (let d = 0.8; d <= back; d += 0.4) {
      const y = target.y + lift + ((up - lift) * d) / back + 0.15;
      if (this.blocked(target.x - sin * d, y, target.z - cos * d)) {
        reach = Math.max(1.2, d - 0.5);
        break;
      }
    }
    this.boom = damp(this.boom, reach, reach < this.boom ? 14 : 3, dt);
    const k = this.boom / back;
    this.shake = damp(this.shake, 0, 7, dt);
    const jitter = this.calm ? 0 : this.shake * 0.07;
    camera.position.set(
      target.x - sin * this.boom + (Math.random() - 0.5) * jitter,
      target.y + up + (1 - k) * 0.7 + (Math.random() - 0.5) * jitter,
      target.z - cos * this.boom + (Math.random() - 0.5) * jitter,
    );
    // Coming down a slope, look over the ground behind rather than along it.
    const floor = this.world.sample(camera.position.x, camera.position.z, this.hit);
    if (floor.h < target.y + 3) camera.position.y = Math.max(camera.position.y, floor.h + 0.95);
    // Stay under the ceiling that the gator is under.
    this.room = this.world.roomAt(target.x, target.z);
    if (this.room && !this.room.open) camera.position.y = Math.min(camera.position.y, this.room.ceil - 0.3);
    this.want.set(target.x + sin * 1.1, target.y + lift + (1 - k) * 0.15, target.z + cos * 1.1);
    camera.lookAt(this.want);
    // Lean into the bends with the gator.
    const lean = sk.mode === 'ground' && !this.calm ? sk.steer * speed * 0.06 : 0;
    this.roll = damp(this.roll, lean, 5, dt);
    camera.rotateZ(-this.roll);
    this.fov = damp(this.fov, this.calm ? 60 : 58 + speed * 13, 4, dt);
    this.applyFov(this.fov);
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
