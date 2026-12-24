// Rounded, organic shapes: lofted limbs and bodies with colours per vertex.
import { BufferAttribute, BufferGeometry } from '../vendor/three.module.min.js';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((c) => c / l);
};

export const BLACK = [0.012, 0.012, 0.015];
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));

// Fills in rings between the given ones, along a smooth curve through them.
export const between = (rings, steps) => {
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

// An eye on the side `k`, looking along `ahead`. It is only a dome: pelt.js draws
// the iris, the pupil and the lids on it. `over` is -1 for a head upside down.
export const eye = (s, k, x, y, z, r, iris, ahead = [0.6, 0.1, 0.8], over = 1) => {
  s.trim.push([k * x, y, z, r]);
  const front = unit([k * ahead[0], ahead[1], ahead[2]]);
  const across = unit(cross([0, over, 0], front));
  const up = cross(front, across);
  const [rows, sides] = [6, 14];
  const ids = [];
  s.pile = k > 0 ? -2 : -1;
  for (let i = 0; i <= rows; i += 1) {
    const t = (i / rows) * 2.1;
    for (let j = 0; j < (i ? sides : 1); j += 1) {
      const a = (j / sides) * Math.PI * 2;
      s.orb = [Math.cos(a) * Math.sin(t), Math.sin(a) * Math.sin(t), Math.cos(t)];
      ids.push(s.vertex([k * x, y, z].map((v, n) => v + r * (across[n] * s.orb[0] + up[n] * s.orb[1] + front[n] * s.orb[2])), iris));
    }
  }
  s.pile = 0;
  s.orb = [0, 0, 0];
  for (let j = 0; j < sides; j += 1) {
    const next = (j + 1) % sides;
    s.index.push(ids[0], ids[1 + j], ids[1 + next]);
    for (let i = 0; i < rows - 1; i += 1) {
      const [a, b] = [1 + i * sides, 1 + (i + 1) * sides];
      s.index.push(ids[a + j], ids[b + j], ids[b + next], ids[a + j], ids[b + next], ids[a + next]);
    }
  }
};

export class Sculpt {
  constructor() {
    this.position = [];
    this.color = [];
    this.index = [];
    this.tag = []; // whatever the current `mark` is, once per vertex
    this.mark = null;
    this.fuzz = []; // how long the fur is, per vertex; below zero is an eye
    this.pile = 0;
    this.orbs = []; // where on its eyeball a vertex is
    this.orb = [0, 0, 0];
    this.trim = []; // eyes the fur is kept clear of
    this.limbs = []; // what may move on its own: see `limb`
  }

  vertex(p, c, mark = this.mark) {
    this.position.push(...p);
    this.color.push(...c);
    this.tag.push(mark);
    this.fuzz.push(this.pile);
    this.orbs.push(...this.orb);
    return this.position.length / 3 - 1;
  }

  // Remembers that all `build` adds is one leg, tail or ear along `path`, so that
  // limbs.js can bend it. The shape itself is no different for it.
  limb(name, path, build) {
    const from = this.position.length / 3;
    build();
    this.limbs.push({
      name, path, from, to: this.position.length / 3,
    });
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
      const back = fine && !flat && up[1] < -0.3 ? -1 : 1; // rings that run towards the tail
      const [w, h] = [r[3], r[4] === undefined ? r[3] : r[4]];
      this.pile = bald ? 0 : Math.min(0.034, Math.max(0, Math.min(w, h) - 0.012) * 0.55);
      for (let k = 0; k < sides; k += 1) {
        const t = (k / sides) * Math.PI * 2;
        const [c, s] = [Math.cos(t), Math.sin(t)];
        this.vertex(
          [0, 1, 2].map((j) => r[j] + side[j] * c * w + up[j] * s * h),
          paint(s * back, c, i / (n - 1)),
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

  // One feather lying on a body: from `a` to `b`, `w` wide, its face towards `n`.
  // `color` is an rgb or (along) => rgb. `both` shows its underside too.
  quill(a, b, w, n, color, { rows = 4, both = false } = {}) {
    const along = unit(b.map((v, i) => v - a[i]));
    const right = unit(cross(along, n));
    const face = cross(right, along);
    const paint = typeof color === 'function' ? color : () => color;
    (both ? [1, -1] : [1]).forEach((way) => {
      const start = this.position.length / 3;
      for (let r = 0; r <= rows; r += 1) {
        const u = 1 - (1 - r / rows) ** 1.35; // closer together towards the round tip
        const half = w * 0.5 * Math.min(0.55 + u * 1.1, 1, Math.sqrt(Math.max(0, 1 - u) * 6) * 0.72 + 0.34);
        [-1, 0, 1].forEach((x) => {
          const sink = Math.abs(x) * w * 0.14 + (way < 0 ? 0.002 : 0);
          this.vertex(a.map((v, i) => v + (b[i] - v) * u + right[i] * x * half - face[i] * sink), paint(u).map((c) => c * (x ? 0.86 : 1.12)));
        });
      }
      for (let r = 0; r < rows; r += 1) {
        for (let x = 0; x < 2; x += 1) {
          const p = start + r * 3 + x;
          if (way > 0) this.index.push(p, p + 1, p + 4, p, p + 4, p + 3);
          else this.index.push(p, p + 4, p + 1, p, p + 3, p + 4);
        }
      }
    });
    return this;
  }

  // Rows of feathers down the outside of a folded wing on the side `k`, shaped by
  // the same rings as `loft`. A row is [from, to, how many, width, colour, lift],
  // laid from the tail forward so that each one covers the next.
  plumage(k, rings, list) {
    const at = (t, v, lift) => {
      const f = Math.min(0.999, Math.max(0, t)) * (rings.length - 1);
      const i = Math.floor(f);
      const [p, q] = [rings[i], rings[i + 1]];
      const r = p.map((c, n) => c + (q[n] - c) * (f - i));
      const d = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
      const out = unit([1 - d[0] * d[0], -d[0] * d[1], -d[0] * d[2]]);
      let up = cross(d, out);
      if (up[1] - up[2] * 0.5 < 0) up = up.map((c) => -c);
      const bulge = r[3] * Math.sqrt(Math.max(0, 1 - v * v)) + lift;
      const point = [0, 1, 2].map((n) => r[n] + up[n] * r[4] * v + out[n] * bulge);
      const n = unit(out.map((c, j) => c + up[j] * v * 0.5));
      return [[point[0] * k, point[1], point[2]], [n[0] * k, n[1], n[2]]];
    };
    list.forEach(([from, to, count, w, color, lift, low = -0.9, high = 0.9]) => {
      for (let i = 0; i < count; i += 1) {
        const v = low + ((high - low) * (i + 0.5)) / count;
        const [a, n] = at(from, v, lift);
        this.quill(a, at(to, v * 0.86, lift + 0.004)[0], w, n, (u) => color(u, v));
      }
    });
    return this;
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
    if (DETAIL.fine) {
      const fuzz = this.fuzz.map((f, i) => (f > 0 ? this.trim.reduce((l, [x, y, z, r]) => {
        const far = Math.hypot(this.position[i * 3] - x, this.position[i * 3 + 1] - y, this.position[i * 3 + 2] - z) / r;
        return l * Math.min(1, Math.max(0.05, (far - 1.25) / 2));
      }, f) : f));
      g.setAttribute('fuzz', new BufferAttribute(new Float32Array(fuzz), 1));
      g.setAttribute('orb', new BufferAttribute(new Float32Array(this.orbs), 3));
    }
    g.setIndex(this.index);
    g.computeVertexNormals();
    return g;
  }
}
