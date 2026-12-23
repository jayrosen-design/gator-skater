// One pooled particle system for dust, sparks, pages and confetti.
import {
  BufferAttribute, BufferGeometry, Points, ShaderMaterial,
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
