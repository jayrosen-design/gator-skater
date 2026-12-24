// Merges many simple shapes into one mesh per material, so the whole campus
// costs only a handful of draw calls.
import { BufferGeometry, BufferAttribute, Mesh } from '../vendor/three.module.min.js';
import { ON_END } from './masonry.js';

export class Batch {
  // `round` is the stretch of texture that goes round a tube, whatever its girth,
  // or null for brick and the like, which must keep its size there too.
  constructor(metresPerTile = 1, round = [0, 1]) {
    this.uvScale = 1 / metresPerTile;
    this.round = round;
    this.position = [];
    this.normal = [];
    this.uv = [];
    this.color = [];
    this.index = [];
    this.at(0, 0, 0, 0);
  }

  // Origin and heading for everything added next. Matches World's convention.
  at(x, y, z, yaw = 0) {
    this.ox = x;
    this.oy = y;
    this.oz = z;
    this.sin = Math.sin(yaw);
    this.cos = Math.cos(yaw);
    // Slides the pattern along by an amount of its own in every place, so that
    // no two walls begin with the same bricks.
    const spot = Math.sin(x * 12.9898 + z * 78.233 + yaw * 37.719) * 43758.5453;
    this.slide = (spot - Math.floor(spot)) * 60 * this.uvScale;
    return this;
  }

  // Convex polygon, counter-clockwise from the front. `tint` is a grey level,
  // an [r, g, b], or one grey level per point.
  poly(points, tint = 1, uvs = null) {
    // Newell's method, so quads with a collapsed edge still get a normal.
    let nx = 0;
    let ny = 0;
    let nz = 0;
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length];
      nx += (p[1] - q[1]) * (p[2] + q[2]);
      ny += (p[2] - q[2]) * (p[0] + q[0]);
      nz += (p[0] - q[0]) * (p[1] + q[1]);
    });
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    const base = this.position.length / 3;
    const k = this.uvScale;
    const perPoint = Array.isArray(tint) && tint.length === points.length && points.length !== 3;
    points.forEach((p, i) => {
      this.position.push(
        this.ox + p[0] * this.cos + p[2] * this.sin,
        this.oy + p[1],
        this.oz - p[0] * this.sin + p[2] * this.cos,
      );
      this.normal.push(nx * this.cos + nz * this.sin, ny, -nx * this.sin + nz * this.cos);
      if (uvs) this.uv.push(uvs[i][0], uvs[i][1]);
      else if (Math.abs(ny) > 0.7) this.uv.push(p[0] * k + this.slide, p[2] * k);
      else if (Math.abs(nx) > Math.abs(nz)) this.uv.push(p[2] * k + this.slide + Math.sign(nx) * k * 9, p[1] * k);
      else this.uv.push(p[0] * k + this.slide + (nz < 0 ? k * 5 : 0), p[1] * k);
      if (perPoint) this.color.push(tint[i], tint[i], tint[i]);
      else if (Array.isArray(tint)) this.color.push(tint[0], tint[1], tint[2]);
      else this.color.push(tint, tint, tint);
    });
    for (let i = 2; i < points.length; i += 1) this.index.push(base, base + i - 1, base + i);
  }

  // Axis-aligned box in local space. Low boxes get a darker foot.
  box(x0, y0, z0, x1, y1, z1, tint = 1, { bottom = false, top = true, foot = 1 } = {}) {
    const side = Array.isArray(tint) ? tint : [tint * foot, tint * foot, tint, tint];
    this.poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], side);
    this.poly([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], side);
    this.poly([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], side);
    this.poly([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], side);
    if (top) this.poly([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], tint);
    if (bottom) this.poly([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], tint);
  }

  // Square-section bar between two points in local space.
  bar(a, b, w, h, tint = 1) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const flat = Math.hypot(dx, dz) || 1e-6;
    const len = Math.hypot(flat, dy);
    // One that stands straight up is taken to lean along z.
    const sx = flat > 1e-4 ? dz / flat : 1;
    const sz = flat > 1e-4 ? -dx / flat : 0;
    const px = sz * (dy / len);
    const py = flat / len;
    const pz = -sx * (dy / len);
    const corner = (p, i, j) => [
      p[0] + sx * i * w + px * j * h,
      p[1] + py * j * h,
      p[2] + sz * i * w + pz * j * h,
    ];
    const ring = [[0.5, 0.5], [0.5, -0.5], [-0.5, -0.5], [-0.5, 0.5]];
    ring.forEach((r, i) => {
      const n = ring[(i + 1) % 4];
      this.poly([corner(a, ...r), corner(b, ...r), corner(b, ...n), corner(a, ...n)], tint);
    });
    this.poly(ring.map((r) => corner(a, ...r)), tint);
    this.poly(ring.map((r) => corner(b, ...r)).reverse(), tint);
  }

  // Smooth tube through a list of [x, y, z, radius].
  tube(path, sides = 8, tint = 1, { cap = true } = {}) {
    const base = this.position.length / 3;
    const [u0, u1] = this.round || [0, Math.max(...path.map((p) => p[3])) * 2 * Math.PI * this.uvScale];
    let run = 0;
    path.forEach((p, i) => {
      const q = path[Math.max(0, i - 1)];
      const r = path[Math.min(path.length - 1, i + 1)];
      const d = [r[0] - q[0], r[1] - q[1], r[2] - q[2]];
      const dl = Math.hypot(...d);
      d.forEach((v, j) => {
        d[j] = v / dl;
      });
      const ref = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const s = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
      const sl = Math.hypot(...s);
      s.forEach((v, j) => {
        s[j] = v / sl;
      });
      const t = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
      if (i > 0) run += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      for (let k = 0; k <= sides; k += 1) {
        const a = (k / sides) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const n = [s[0] * ca + t[0] * sa, s[1] * ca + t[1] * sa, s[2] * ca + t[2] * sa];
        const x = p[0] + n[0] * p[3];
        const z = p[2] + n[2] * p[3];
        this.position.push(
          this.ox + x * this.cos + z * this.sin,
          this.oy + p[1] + n[1] * p[3],
          this.oz - x * this.sin + z * this.cos,
        );
        this.normal.push(n[0] * this.cos + n[2] * this.sin, n[1], -n[0] * this.sin + n[2] * this.cos);
        this.uv.push(u0 + (k / sides) * (u1 - u0), run * this.uvScale);
        const c = Array.isArray(tint) ? tint : [tint, tint, tint];
        this.color.push(...c);
      }
    });
    const w = sides + 1;
    for (let i = 0; i < path.length - 1; i += 1) {
      for (let k = 0; k < sides; k += 1) {
        const a = base + i * w + k;
        this.index.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
      }
    }
    if (cap) {
      [0, path.length - 1].forEach((row) => {
        for (let k = 1; k < sides - 1; k += 1) {
          const o = base + row * w;
          if (row === 0) this.index.push(o, o + k + 1, o + k);
          else this.index.push(o, o + k, o + k + 1);
        }
      });
    }
  }

  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.normal), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.color), 3));
    g.setIndex(this.index);
    return g;
  }

  mesh(material) {
    const mesh = new Mesh(this.geometry(), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// Moves every material batch to the same origin.
export const place = (m, x, y, z, yaw) => {
  Object.values(m).forEach((b) => b.at(x, y, z, yaw));
};

// An upright rectangle facing +z.
export const flat = (b, x0, y0, x1, y1, z = 0, tint = 1) => {
  b.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], tint);
};

// Whatever `draw` adds to a batch of brick stands on end: a course over an
// opening, under a coping or along the foot of a wall.
export const onEnd = (b, draw) => {
  const by = (ON_END + 200) * b.uvScale; // well past, for a wall also runs to the left of its origin
  b.slide += by;
  draw(b);
  b.slide -= by;
};
