// One pooled particle system for dust, sparks, pages and confetti.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, NormalBlending, Points, ShaderMaterial,
} from '../vendor/three.module.min.js';

const MAX = 360;

export class Effects {
  constructor() {
    const g = new BufferGeometry();
    this.position = new Float32Array(MAX * 3);
    this.velocity = new Float32Array(MAX * 3);
    this.color = new Float32Array(MAX * 4);
    this.size = new Float32Array(MAX);
    this.life = new Float32Array(MAX);
    this.span = new Float32Array(MAX).fill(1);
    this.fall = new Float32Array(MAX);
    this.start = new Float32Array(MAX);
    g.setAttribute('position', new BufferAttribute(this.position, 3));
    g.setAttribute('color', new BufferAttribute(this.color, 4));
    g.setAttribute('size', new BufferAttribute(this.size, 1));
    this.material = new ShaderMaterial({
      uniforms: { scale: { value: 600 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute vec4 color;
        attribute float size;
        uniform float scale;
        varying vec4 vColor;
        void main() {
          vColor = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = min(size * scale / -mv.z, 90.0);
        }`,
      fragmentShader: `
        varying vec4 vColor;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vColor.rgb, vColor.a * smoothstep(1.0, 0.45, d));
        }`,
    });
    this.points = new Points(g, this.material);
    this.points.frustumCulled = false;
    this.next = 0;
  }

  emit(count, p, {
    color, spread = 1, up = 1, size = 0.1, life = 0.5, gravity = 6, along = null, alpha = 1,
  }) {
    for (let n = 0; n < count; n += 1) {
      const i = this.next;
      this.next = (this.next + 1) % MAX;
      const c = Array.isArray(color[0]) ? color[n % color.length] : color;
      this.position.set([p.x + (Math.random() - 0.5) * 0.3, p.y + Math.random() * 0.12, p.z + (Math.random() - 0.5) * 0.3], i * 3);
      this.velocity.set([
        (Math.random() - 0.5) * spread + (along ? along.x : 0),
        Math.random() * up + (along ? along.y : 0),
        (Math.random() - 0.5) * spread + (along ? along.z : 0),
      ], i * 3);
      this.color.set([c[0], c[1], c[2], alpha], i * 4);
      this.start[i] = alpha;
      this.size[i] = size * (0.6 + Math.random() * 0.8);
      this.life[i] = life * (0.6 + Math.random() * 0.6);
      this.span[i] = this.life[i];
      this.fall[i] = gravity;
    }
  }

  update(dt) {
    for (let i = 0; i < MAX; i += 1) {
      if (this.life[i] > 0) {
        this.life[i] -= dt;
        this.velocity[i * 3 + 1] -= this.fall[i] * dt;
        for (let k = 0; k < 3; k += 1) this.position[i * 3 + k] += this.velocity[i * 3 + k] * dt;
        this.color[i * 4 + 3] = Math.max(0, this.life[i] / this.span[i]) * this.start[i];
      } else this.size[i] = 0;
    }
    const a = this.points.geometry.attributes;
    a.position.needsUpdate = true;
    a.color.needsUpdate = true;
    a.size.needsUpdate = true;
  }
}

// What hangs in the air: [colour, size, opacity, fall, glows].
const AIR = {
  dust: [[1, 0.92, 0.74], 0.028, 0.5, 0.02, true],
  leaf: [[0.42, 0.33, 0.14], 0.075, 0.9, 0.35, false],
  firefly: [[1.5, 1.7, 0.5], 0.06, 1, 0, true],
  mist: [[0.86, 0.92, 0.88], 0.05, 0.4, 0.05, true],
};
const ROOM = 18; // metres of air around the camera that hold any

// Specks that drift past the camera. They live in a box that wraps round it,
// so there is always the same handful, and only the graphics card moves them.
export class Motes {
  constructor(count) {
    const g = new BufferGeometry();
    const at = Float32Array.from({ length: count * 3 }, () => Math.random());
    g.setAttribute('position', new BufferAttribute(at, 3));
    this.uniforms = {
      time: { value: 0 }, tint: { value: AIR.dust[0] }, look: { value: [0.03, 0.5, 0.02, 0] }, tall: { value: 600 },
    };
    this.material = new ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float time, tall;
        uniform vec4 look; // size, opacity, fall, blink
        varying float lit;
        void main() {
          vec3 seed = position;
          vec3 p = position * ${ROOM}.0;
          p += vec3(sin(time * 0.31 + seed.y * 40.0) * 0.8 + time * 0.12, sin(time * 0.43 + seed.x * 40.0) * 0.3 - time * look.z, cos(time * 0.27 + seed.z * 40.0) * 0.8);
          p = mod(p - cameraPosition, ${ROOM}.0) - ${(ROOM / 2).toFixed(1)} + cameraPosition;
          vec4 eye = viewMatrix * vec4(p, 1.0);
          float d = length(eye.xyz);
          lit = look.y * smoothstep(${(ROOM / 2).toFixed(1)}, ${(ROOM / 4).toFixed(1)}, d) * smoothstep(0.4, 1.4, d);
          lit *= mix(0.55 + 0.45 * sin(time * 1.3 + seed.x * 60.0), smoothstep(0.2, 0.9, sin(time * 1.6 + seed.x * 60.0)), look.w);
          gl_PointSize = look.x * tall / max(0.3, -eye.z);
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: `
        uniform vec3 tint;
        varying float lit;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(tint, lit * smoothstep(1.0, 0.1, d));
        }`,
    });
    this.points = new Points(g, this.material);
    this.points.frustumCulled = false;
  }

  suit(kind) {
    const [tint, size, opacity, fall, glows] = AIR[kind];
    this.uniforms.tint.value = tint;
    this.uniforms.look.value = [size, opacity, fall, kind === 'firefly' ? 1 : 0];
    this.material.blending = glows ? AdditiveBlending : NormalBlending;
  }

  update(time, tall) {
    this.uniforms.time.value = time;
    this.uniforms.tall.value = tall;
  }
}
