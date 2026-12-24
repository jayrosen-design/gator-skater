// The bodies of everybody else on a skateboard: light alligators and small animals.
import {
  Frustum, Group, Matrix4, Sphere, Vector3,
} from '../vendor/three.module.min.js';
import { Critter } from './critter.js';
import { Gator } from './gator.js';
import { LOCALS } from './parts.js';
import { mix } from './sculpt.js';

export { Critter };

const FAR = 75;

// Hides from around the swamp. Red bits are mouths, and stay red.
const hide = (low, high, k = 1.6) => ([r, g, b]) => (r > g * 1.9 ? [r, g, b] : mix(low, high, (r + g + b) * k));
export const LOOKS = {
  mud: { tone: hide([0.05, 0.03, 0.018], [0.5, 0.36, 0.2]), paint: '#c79b43' },
  moss: { tone: hide([0.03, 0.055, 0.015], [0.42, 0.5, 0.18]), paint: '#a8553a' },
  croc: { tone: hide([0.12, 0.09, 0.03], [0.72, 0.6, 0.32]), paint: '#4d6674' },
  dark: { tone: hide([0.012, 0.014, 0.016], [0.26, 0.27, 0.25]), paint: '#8d8f86' },
  rival: { tone: hide([0.09, 0.025, 0.012], [0.62, 0.34, 0.17]), paint: '#1f2a33' },
};

const eyeSight = new Frustum();
const m1 = new Matrix4();
const ball = new Sphere(new Vector3(), 2);

export class Rides {
  constructor(list, tex, high) {
    this.group = new Group();
    this.list = list.map((rider) => ({ rider }));
    this.build = ({
      kind, look, name, size = 1,
    }) => {
      if (kind !== 'gator') return new Critter(kind, size, high, true);
      const model = new Gator(tex, {
        ...LOOKS[look], ...LOCALS[name], size, lite: high ? 0.6 : 0.4,
      });
      model.root.scale.multiplyScalar(size);
      return model;
    };
    this.dress();
  }

  // A body for everybody who is new here, or not who they were.
  dress() {
    this.list.forEach((one) => {
      const { rider, model, name } = one;
      if (name === rider.name) return;
      if (model) {
        model.root.removeFromParent();
        model.dispose();
      }
      one.name = rider.name; // eslint-disable-line no-param-reassign
      one.model = this.build(rider); // eslint-disable-line no-param-reassign
      this.group.add(one.model.root);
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
      root.position.copy(sk.view.pos);
      root.quaternion.copy(sk.view.quat);
      model.update(sk, dt);
    });
  }
}
