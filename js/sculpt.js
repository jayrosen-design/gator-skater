// Rounded, organic shapes: lofted limbs and bodies with colours per vertex.
import { BufferAttribute, BufferGeometry } from '../vendor/three.module.min.js';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((c) => c / l);
};

export const BLACK = [0.012, 0.012, 0.015];
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));

export const eye = (s, k, x, y, z, r, iris) => {
  s.ball(k * x, y, z, r, iris);
  s.ball(k * (x + r * 0.35), y, z + r * 0.35, r * 0.78, BLACK);
  s.ball(k * (x + r * 0.72), y + r * 0.45, z + r * 0.72, r * 0.26, [1, 1, 1]);
};

// Fills in rings between the given ones, along a smooth curve through them.
const between = (rings, steps) => {
  const full = rings.map((r) => [...r.slice(0, 4), r[4] === undefined ? r[3] : r[4]]);
  const out = [];
  full.forEach((b, i) => {
    out.push(b);
    if (i === full.length - 1) return;
    const [a, c, d] = [full[Math.max(0, i - 1)], full[i + 1], full[Math.min(full.length - 1, i + 2)]];
    for (let s = 1; s < steps; s += 1) {
      const t = s / steps;
      out.push(b.map((v, k) => {
        const [low, high] = [Math.min(v, c[k]), Math.max(v, c[k])];
        const slack = (high - low) * 0.16;
        const y = 0.5 * (2 * v + (c[k] - a[k]) * t + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * t * t + (3 * v - a[k] - 3 * c[k] + d[k]) * t ** 3);
        return Math.max(low - slack, Math.min(high + slack, y));
      }));
    }
  });
  return out;
};

// Turned on while an animal that will be seen close up is being made.
export const DETAIL = { fine: false };

export class Sculpt {
  constructor() {
    this.position = [];
    this.color = [];
    this.index = [];
    this.tag = []; // whatever the current `mark` is, once per vertex
    this.mark = null;
    this.fuzz = []; // how long the fur is, per vertex
    this.pile = 0;
  }

  vertex(p, c, mark = this.mark) {
    this.position.push(...p);
    this.color.push(...c);
    this.tag.push(mark);
    this.fuzz.push(this.pile);
    return this.position.length / 3 - 1;
  }

  // A closed skin through rings of [x, y, z, half-width, half-height].
  // `color` is an rgb or (back, side, along) => rgb, where `back` runs from
  // -1 on the belly to 1 on the spine. `marks` tags each ring.
  loft(given, color, {
    sides: asked = 10, flat = false, marks = null, bald = false,
  } = {}) {
    const fine = DETAIL.fine && !marks;
    const steps = fine && given.length > 2 && given.length < 14 ? 3 : 1;
    const rings = steps > 1 ? between(given, steps) : given;
    const sides = fine ? Math.round(asked * 1.7) : asked;
    const n = rings.length;
    const paint = typeof color === 'function' ? color : () => color;
    const ref = flat ? [0, 1, 0] : [1, 0, 0];
    const start = this.position.length / 3;
    rings.forEach((r, i) => {
      const a = rings[Math.max(0, i - 1)];
      const b = rings[Math.min(n - 1, i + 1)];
      const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      let side = flat ? cross(d, ref) : ref.map((v, k) => v - d[k] * d[0]);
      side = unit(side);
      const up = cross(d, side);
      const [w, h] = [r[3], r[4] === undefined ? r[3] : r[4]];
      this.pile = bald ? 0 : Math.min(0.034, Math.max(0, Math.min(w, h) - 0.012) * 0.55);
      for (let k = 0; k < sides; k += 1) {
        const t = (k / sides) * Math.PI * 2;
        const [c, s] = [Math.cos(t), Math.sin(t)];
        this.vertex(
          [0, 1, 2].map((j) => r[j] + side[j] * c * w + up[j] * s * h),
          paint(s, c, i / (n - 1)),
          marks ? marks[i] : this.mark,
        );
      }
    });
    for (let i = 0; i < n - 1; i += 1) {
      for (let k = 0; k < sides; k += 1) {
        const a = start + i * sides + k;
        const b = start + i * sides + ((k + 1) % sides);
        this.index.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
    this.pile = 0;
    [0, n - 1].forEach((i) => {
      const r = rings[i];
      const c = this.vertex(r.slice(0, 3), paint(0, 0, i / (n - 1)), marks ? marks[i] : this.mark);
      for (let k = 0; k < sides; k += 1) {
        const a = start + i * sides + k;
        const b = start + i * sides + ((k + 1) % sides);
        if (i === 0) this.index.push(c, b, a);
        else this.index.push(c, a, b);
      }
    });
    return this;
  }

  ball(x, y, z, r, color, squash = 1, sides = 8) {
    const rings = [-0.98, -0.7, -0.25, 0.25, 0.7, 0.98].map((t) => {
      const w = Math.sqrt(1 - t * t) * r;
      return [x, y + t * r * squash, z, w];
    });
    return this.loft(rings, color, { sides, bald: true });
  }

  // A thin sheet, visible from both sides.
  sheet(points, color) {
    [points, [...points].reverse()].forEach((list) => {
      const ids = list.map((p) => this.vertex(p, color));
      for (let i = 2; i < ids.length; i += 1) this.index.push(ids[0], ids[i - 1], ids[i]);
    });
    return this;
  }

  box(x0, y0, z0, x1, y1, z1, color) {
    const p = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0];
    [
      [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)], [p(1, 0, 0), p(0, 0, 0), p(0, 1, 0), p(1, 1, 0)],
      [p(1, 0, 1), p(1, 0, 0), p(1, 1, 0), p(1, 1, 1)], [p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0)],
      [p(0, 1, 1), p(1, 1, 1), p(1, 1, 0), p(0, 1, 0)], [p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)],
    ].forEach((q) => {
      const ids = q.map((v) => this.vertex(v, color));
      this.index.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
    });
    return this;
  }

  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.color), 3));
    if (DETAIL.fine) g.setAttribute('fuzz', new BufferAttribute(new Float32Array(this.fuzz), 1));
    g.setIndex(this.index);
    g.computeVertexNormals();
    return g;
  }
}
