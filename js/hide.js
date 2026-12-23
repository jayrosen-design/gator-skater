// The alligator's body: one skinned mesh lofted along the spine, with plates,
// teeth, toes, lids and eyes. Scales and irises are drawn on in the shader.
import {
  BufferAttribute, BufferGeometry, Color, DataArrayTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping, RGBAFormat, Vector3,
} from '../vendor/three.module.min.js';
import { mulberry } from './textures.js';

const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => t * t * (3 - 2 * t);
const step = (a, b, v) => ease(clamp((v - a) / (b - a), 0, 1));

// Smooth lookup in a table of [z, ...values], ordered by falling z.
const lookup = (table, z, column) => {
  let i = 0;
  while (i < table.length - 2 && z < table[i + 1][0]) i += 1;
  const a = table[i];
  const b = table[i + 1];
  const t = clamp((z - a[0]) / (b[0] - a[0]), 0, 1);
  const p = table[Math.max(0, i - 1)][column];
  const q = table[Math.min(table.length - 1, i + 2)][column];
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * a[column] + (b[column] - p) * t
    + (2 * p - 5 * a[column] + 4 * b[column] - q) * t2
    + (3 * a[column] - p - 3 * b[column] + q) * t3);
};

// z, centre height, half width, height above and depth below the centre.
const BODY = [
  [0.68, 0.172, 0.1, 0.066, 0.075], [0.58, 0.163, 0.13, 0.086, 0.1], [0.46, 0.15, 0.15, 0.1, 0.12],
  [0.32, 0.146, 0.18, 0.116, 0.138], [0.14, 0.146, 0.206, 0.13, 0.145], [-0.06, 0.146, 0.216, 0.134, 0.146],
  [-0.26, 0.144, 0.2, 0.128, 0.142], [-0.42, 0.14, 0.17, 0.118, 0.13], [-0.56, 0.137, 0.138, 0.11, 0.115],
  [-0.76, 0.133, 0.109, 0.102, 0.1], [-0.98, 0.129, 0.083, 0.094, 0.087], [-1.2, 0.126, 0.06, 0.085, 0.075],
  [-1.42, 0.123, 0.041, 0.072, 0.06], [-1.62, 0.12, 0.025, 0.054, 0.044], [-1.78, 0.118, 0.012, 0.03, 0.026],
  [-1.87, 0.117, 0.002, 0.005, 0.005],
];
// z, half width, height above the mouth line, depth of the lower jaw. The
// snout is a broad, blunt U: a narrow one would make it a crocodile.
const HEAD = [
  [1.12, 0.002, 0.004, 0.003], [1.117, 0.034, 0.02, 0.012], [1.104, 0.064, 0.036, 0.022], [1.075, 0.092, 0.05, 0.032], [1.02, 0.108, 0.053, 0.038],
  [0.95, 0.112, 0.053, 0.041], [0.87, 0.114, 0.057, 0.045], [0.8, 0.121, 0.069, 0.05], [0.73, 0.136, 0.088, 0.056],
  [0.66, 0.153, 0.103, 0.063], [0.59, 0.162, 0.108, 0.069], [0.52, 0.15, 0.104, 0.067], [0.46, 0.12, 0.09, 0.052],
];
const MOUTH = 0.142;
const CHIN = 1.09; // the lower jaw stops short of the upper one
export const EYE = {
  at: [0.08, 0.25, 0.735], size: 0.034, look: new Vector3(0.66, 0.2, 0.72).normalize(),
};

const DARK = [0.036, 0.048, 0.024];
const MID = [0.115, 0.135, 0.055];
const SIDE = [0.29, 0.29, 0.125];
const PALE = [0.88, 0.78, 0.5];
const BONE = [0.42, 0.41, 0.24];
const PINK = [0.72, 0.27, 0.23];
const IVORY = [0.98, 0.9, 0.68];
const CLAW = [0.03, 0.027, 0.022];
const INK = [0.012, 0.012, 0.01];
const mixColor = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t, 0, 1)));

// Which scales a patch of skin wears: how much of pebbles, scutes, wrinkles, lozenges.
const WRINKLE = [0, 0, 1, 0];
const LOZENGE = [0, 0, 0, 1];
const EYEBALL = [-1, 0, 0, 0];
const WET = [0, -1, 0, 0];

const bump = (x, w) => Math.exp(-(x * x) / (w * w));
const sway = (z, a) => Math.sin(z * 13.1 + Math.sin(a * 2.3) * 1.7) * Math.sin(z * 5.3 + a * 1.9) * 0.5 + 0.5; // slow blotches

const bodySurface = (z, a) => {
  const s = Math.sin(a);
  const c = Math.cos(a);
  const w = lookup(BODY, z, 2);
  const h = s > 0 ? lookup(BODY, z, 3) : lookup(BODY, z, 4);
  // A soft fold where flank meets belly, and muscle over the hips.
  const fold = 1 - 0.035 * bump(s + 0.32, 0.12) * step(-0.75, -0.3, z) + 0.05 * bump(z + 0.4, 0.13) * Math.max(0, c * c - 0.3);
  return new Vector3(
    w * fold * Math.sign(c) * Math.abs(c) ** 0.85,
    lookup(BODY, z, 1) + h * Math.sign(s) * Math.abs(s) ** (s > 0 ? 0.95 : 0.62),
    z,
  );
};

// The wavy lip line of a real gator, turning up at the back into a smile.
const lip = (z) => 0.0085 * Math.sin((z - 0.6) * 24) * step(0.6, 0.7, z) + 0.034 * (1 - step(0.56, 0.76, z));

const headSurface = (z, a) => {
  const w = lookup(HEAD, z, 1);
  const h = lookup(HEAD, z, 2);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const x = w * Math.sign(c) * Math.abs(c) ** 0.72;
  const side = Math.abs(x);
  let y = MOUTH + h * s ** 0.66;
  // Raised eye sockets, the dish between them, nostrils on their own mound, the
  // ridges down the snout and the flat table of the skull.
  y += 0.056 * bump(z - EYE.at[2] + 0.02, 0.058) * bump(side - EYE.at[0] + 0.014, 0.038) * s;
  y -= 0.014 * bump(x, 0.03) * bump(z - 0.75, 0.055);
  y += 0.02 * bump(z - 1.062, 0.03) * bump(side - 0.016, 0.03) * s;
  y -= 0.009 * bump(z - 1.0, 0.03) * bump(x, 0.05);
  y += 0.01 * bump(side - 0.056, 0.014) * s * bump(z - 0.88, 0.1);
  y += 0.011 * bump(side - 0.1, 0.02) * bump(z - 0.6, 0.075) * s;
  y += (1 - s) * (lip(z) - 0.014 * step(1.03, 1.1, z));
  return new Vector3(x, y, z);
};

const jawSurface = (z, a) => {
  const w = lookup(HEAD, z + (HEAD[0][0] - CHIN) * step(0.9, CHIN, z), 1) * 0.95;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const y = MOUTH - 0.004 - lookup(HEAD, z + (HEAD[0][0] - CHIN) * step(0.9, CHIN, z), 3) * s ** 0.6 + (1 - s) * lip(z);
  return new Vector3(w * Math.sign(c) * Math.abs(c) ** 0.72, y, z);
};

// Collects skinned vertices.
class Skin {
  constructor(detail = 1) {
    this.detail = detail;
    this.position = [];
    this.normal = [];
    this.uv = [];
    this.color = [];
    this.joints = [];
    this.weights = [];
    this.region = [];
    this.index = [];
  }

  // `bones` is up to three: a, b, how much of b, c, how much of c.
  vertex(p, n, uv, color, [i, j = 0, w = 0, k = 0, x = 0], region) {
    this.position.push(p.x, p.y, p.z);
    this.normal.push(n.x, n.y, n.z);
    this.uv.push(uv[0], uv[1]);
    this.color.push(...color);
    this.joints.push(i, j, k, 0);
    this.weights.push((1 - w) * (1 - x), w * (1 - x), x, 0);
    this.region.push(...region);
    return this.position.length / 3 - 1;
  }

  // Grid over surface(u, v); normals come from finite differences.
  sheet(fineRows, fineCols, surface, attributes, flip = false) {
    const rows = Math.max(3, Math.round(fineRows * this.detail));
    const cols = Math.max(4, Math.round(fineCols * this.detail));
    const base = this.position.length / 3;
    const e = 1e-3;
    for (let r = 0; r <= rows; r += 1) {
      for (let c = 0; c <= cols; c += 1) {
        const u = r / rows;
        const v = c / cols;
        const p = surface(u, v);
        const du = surface(Math.min(1, u + e), v).sub(surface(Math.max(0, u - e), v));
        const dv = surface(u, Math.min(1, v + e)).sub(surface(u, Math.max(0, v - e)));
        const n = du.cross(dv).normalize();
        if (n.lengthSq() < 0.5) n.set(0, 1, 0);
        if (flip) n.negate();
        const {
          uv = [0, 0], color, bones, region = WET,
        } = attributes(u, v, p);
        this.vertex(p, n, uv, color, bones, region);
      }
    }
    const w = cols + 1;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const a = base + r * w + c;
        if (flip) this.index.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
        else this.index.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
      }
    }
  }

  // A tooth or a claw: round, tapering, bent towards `bend`.
  horn(base, dir, bend, radius, length, color, bones, sides = 6) {
    const u = new Vector3(dir.y, dir.z, dir.x).cross(dir).normalize();
    const v = dir.clone().cross(u);
    const first = this.position.length / 3;
    const rings = [[0, 1], [0.45, 0.78], [0.8, 0.42]];
    const spine = (t) => base.clone().addScaledVector(dir, length * t).addScaledVector(bend, length * t * t);
    rings.forEach(([t, r]) => {
      for (let i = 0; i < sides; i += 1) {
        const a = (i / sides) * TAU;
        const n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
        this.vertex(spine(t).addScaledVector(n, radius * r), n, [0, 0], color.map((k) => k * (0.74 + t * 0.35)), bones, WET);
      }
    });
    const tip = this.vertex(spine(1), dir, [0, 0], color, bones, WET);
    for (let i = 0; i < sides; i += 1) {
      const j = (i + 1) % sides;
      for (let r = 0; r < 2; r += 1) {
        const [a, b] = [first + r * sides, first + (r + 1) * sides];
        this.index.push(a + i, a + j, b + i, a + j, b + j, b + i);
      }
      this.index.push(first + 2 * sides + i, first + 2 * sides + j, tip);
    }
  }

  geometry() {
    const g = new BufferGeometry();
    const set = (name, list, n, Type = Float32Array) => g.setAttribute(name, new BufferAttribute(new Type(list), n));
    set('position', this.position, 3);
    set('normal', this.normal, 3);
    set('uv', this.uv, 2);
    set('color', this.color, 3);
    set('skinIndex', this.joints, 4, Uint16Array);
    set('skinWeight', this.weights, 4);
    set('region', this.region, 4);
    g.setIndex(this.index);
    return g;
  }
}

const trunk = (skin, weightAt) => {
  const TILES = 3.8; // of scales a metre
  skin.sheet(66, 24, (u, v) => bodySurface(lerp(0.68, -1.87, u), v * TAU - Math.PI / 2), (u, v, p) => {
    const a = v * TAU - Math.PI / 2;
    const s = Math.sin(a);
    const tail = step(-0.45, -0.95, p.z);
    const blotch = sway(p.z, a);
    let color = mixColor(SIDE, MID, (s + 0.2) * 2.2 + (blotch - 0.5) * 0.5);
    color = mixColor(color, DARK, (s - 0.12 + (blotch - 0.5) * 0.25) * 2.2);
    // Broken straw-coloured bands, left over from when it was small.
    const band = Math.max(0, Math.sin(p.z * 27 + Math.sin(a * 2) * 0.5) - 0.35) / 0.65;
    color = mixColor(color, [0.5, 0.45, 0.19], band * (0.3 + tail * 0.45) * (1 - Math.max(0, s) * 0.8) * (0.6 + blotch * 0.5));
    color = mixColor(color, PALE, (-s - 0.24 + (blotch - 0.5) * 0.08 + step(0.36, 0.52, p.z) * 0.38) * 4 * (1 - tail * 0.45));
    const belly = Math.max(step(-0.2, -0.5, s), tail * step(0.85, 0.5, s));
    const r = (lookup(BODY, p.z, 2) + lookup(BODY, p.z, 3)) / 2;
    return {
      uv: [(a - Math.PI / 2) * Math.max(0.035, r) * TILES, p.z * TILES], color, bones: weightAt(p.z, s), region: [1 - belly, belly, 0, 0],
    };
  });
};

const skull = (skin, head, jaw, throat) => {
  const TILES = 4.4;
  skin.sheet(42, 28, (u, v) => headSurface(lerp(0.46, 1.12, u ** 0.9), v * Math.PI), (u, v, p) => {
    const s = Math.sin(v * Math.PI);
    const x = Math.abs(p.x);
    let color = mixColor(SIDE, MID, (s - 0.12) * 3);
    color = mixColor(color, DARK, (s - 0.35) * 1.5 + (sway(p.z * 2.4, v * 5) - 0.5) * 0.35);
    // Cream lips, with the freckles along them.
    const spot = Math.sin(p.z * 61) * Math.sin(p.z * 37 + 1) > 0.42 ? 0.55 : 0;
    color = mixColor(color, PALE, ((0.44 - s) * 3.4 - spot) * step(0.47, 0.57, p.z));
    color = mixColor(color, INK, bump(x - 0.113, 0.012) * bump(p.z - 0.635, 0.035) * step(0.3, 0.6, s) * 0.85); // ear flaps
    color = mixColor(color, INK, bump(x - EYE.at[0] - 0.012, 0.03) * bump(p.z - EYE.at[2] - 0.004, 0.036) * step(0.24, 0.27, p.y) * 0.8);
    return {
      uv: [(v - 0.5) * 1.35, p.z * TILES], color, bones: [head], region: WRINKLE,
    };
  });
  skin.sheet(24, 14, (u, v) => jawSurface(lerp(0.46, CHIN, u), v * Math.PI), (u, v, p) => {
    const s = Math.sin(v * Math.PI);
    const spot = Math.sin(p.z * 53 + 2) * Math.sin(p.z * 31) > 0.45 ? 0.4 : 0;
    return {
      uv: [(v - 0.5) * 1.2, p.z * TILES], color: mixColor(mixColor(SIDE, PALE, 0.62 - spot), PALE, s * 1.8), bones: [jaw, 0, 0, throat, bump(p.z - 0.47, 0.08) * s * 0.8], region: [0, s, 1 - s, 0],
    };
  }, true);
  // Skin that stretches at the corner of the mouth.
  [0, Math.PI].forEach((side) => {
    skin.sheet(6, 4, (u, v) => {
      const z = lerp(0.52, 0.7, u);
      return headSurface(z, side).lerp(jawSurface(z, side), v).multiply(new Vector3(0.96 - u * 0.05, 1, 1));
    }, (u, v) => ({ color: mixColor([0.4, 0.13, 0.11], PINK, u * 1.4), bones: [head, jaw, v] }));
  });
  // Palate, floor of the mouth and tongue.
  const inside = (k, y, far) => (u, v) => {
    const z = lerp(0.52, far, u);
    const x = v * 2 - 1;
    return new Vector3(x * lookup(HEAD, z, 1) * k, y + lip(z) * Math.abs(x) + 0.003 * Math.sin(z * 150) * (1 - Math.abs(x)), z);
  };
  const flesh = (bones) => (u) => ({ color: mixColor([0.16, 0.04, 0.04], PINK, Math.min(u * 2.4, (1.05 - u) * 5)), bones });
  skin.sheet(18, 6, inside(0.9, MOUTH + 0.006, 1.06), flesh([head]), true);
  skin.sheet(14, 6, inside(0.88, MOUTH - 0.012, 1.045), flesh([jaw]));
  skin.sheet(12, 10, (u, v) => {
    const z = lerp(0.58, 1.0, u);
    const x = v * 2 - 1;
    const w = 0.062 * Math.sqrt(Math.max(0, 1 - Math.max(0, u * 1.9 - 0.9) ** 3));
    const y = 0.02 * Math.sqrt(Math.max(0, 1 - x * x)) * Math.min(1, u * 4, (1 - u) * 5 + 0.1) - 0.005 * bump(x, 0.16);
    return new Vector3(x * w, MOUTH - 0.006 + y, z);
  }, (u) => ({ color: mixColor([0.6, 0.2, 0.17], [0.86, 0.4, 0.34], u * 1.5), bones: [jaw] }));

  // Nostrils: two dark commas on the mound at the tip.
  [1, -1].forEach((k) => {
    skin.sheet(5, 8, (u, v) => {
      const a = v * TAU;
      const at = headSurface(1.068 + Math.sin(a) * 0.012 * u, Math.acos(clamp((k * (0.024 + Math.cos(a) * 0.0065 * u + Math.sin(a) * 0.004)) / 0.094, -1, 1)));
      at.y += 0.0022 - 0.004 * (1 - u);
      return at;
    }, () => ({ color: INK, bones: [head] }), k < 0);
  });

  // Teeth: the uppers show outside the lower lip, the lowers fit inside.
  const SIZES = [0.7, 0.85, 1, 1.3, 1, 0.8, 0.7, 0.9, 1.25, 1, 0.8, 0.7, 0.62, 0.55];
  const back = new Vector3(0, 0, -0.18);
  [[headSurface, -1, head, 1.005, 1.112, 0.7, 15], [jawSurface, 1, jaw, 0.85, 1.066, 0.74, 11]].forEach(([surface, way, bone, inset, from, to, n]) => {
    for (let i = 0; i < n; i += 1) {
      const size = SIZES[(way > 0 ? i + 3 : i + 13) % 14];
      [0.03, Math.PI - 0.03].forEach((a) => {
        const p = surface(lerp(from, to, (i / (n - 1)) ** (way > 0 ? 1 : 1.3)), a);
        p.x *= inset;
        p.y -= way * 0.005;
        skin.horn(p, new Vector3(Math.sign(p.x) * 0.14, way, 0.06).normalize(), back, 0.0088 * size ** 0.6, 0.0265 * size, IVORY, [bone], 6);
      });
    }
  });
};

// Eyeballs, and lids above and below that turn about them.
const sockets = (skin, head, lids) => {
  [1, -1].forEach((k, n) => {
    const c = new Vector3(k * EYE.at[0], EYE.at[1], EYE.at[2]);
    const ahead = EYE.look.clone().multiply(new Vector3(k, 1, 1));
    const axle = new Vector3(0, 1, 0).cross(ahead).normalize();
    const up = ahead.clone().cross(axle);
    // `t` runs from one corner of the eye to the other, `f` from straight ahead up and over.
    const at = (t, f, r) => c.clone().addScaledVector(axle, Math.cos(t) * r).addScaledVector(ahead, Math.sin(t) * Math.cos(f) * r)
      .addScaledVector(up, Math.sin(t) * Math.sin(f) * r);
    skin.sheet(9, 14, (u, v) => at(0.02 + u * (Math.PI - 0.04), v * TAU, EYE.size), () => ({ color: [1, 1, 1], bones: [head], region: EYEBALL }), k > 0);
    // Rolled at the edge, thicker over the brow.
    const lid = (bone, from, to, brow) => skin.sheet(11, 13, (u, v) => {
      const t = 0.06 + u * (Math.PI - 0.12);
      const f = lerp(from, to, v);
      const edge = Math.sqrt(Math.min(1, v * 5));
      const over = brow * bump(v - 0.42, 0.3) * Math.sin(t) ** 0.6;
      return at(t, f, EYE.size * (1.0 + 0.11 * edge + over));
    }, (u, v, p) => ({
      uv: [p.z * 6, p.y * 6], color: v < 0.09 ? INK : mixColor(brow > 0.1 ? SIDE : MID, brow > 0.1 ? MID : SIDE, 0.2 + v), bones: [bone], region: v < 0.09 ? WET : WRINKLE,
    }), (from < to) === (k > 0));
    lid(lids[n * 2], 0.74, 2.9, 0.16);
    lid(lids[n * 2 + 1], -0.62, -2.6, 0.05);
  });
};

// Osteoderms: keeled plates down the back, and the fins of the tail.
const armour = (skin, weightAt) => {
  const rand = mulberry(8);
  const frame = (z, a) => {
    const e = 0.01;
    const p = bodySurface(z, a);
    const around = bodySurface(z, a + e).sub(bodySurface(z, a - e)).normalize();
    const along = bodySurface(z + e, a).sub(bodySurface(z - e, a)).normalize();
    const n = along.clone().cross(around).normalize();
    if (n.y < 0) n.negate();
    return {
      p, around, along, n,
    };
  };
  const plate = (z, a, len, width, height) => {
    const {
      p, around, along, n,
    } = frame(z, a);
    const age = rand();
    const lean = (rand() - 0.5) * 0.006;
    const bones = weightAt(z, 1);
    const base = mixColor(DARK, MID, 0.2 + age * 0.75);
    const worn = mixColor(base, BONE, 0.5 + age * 0.4);
    const rise = (i, j) => { // i from back to front, j across
      const rim = (1 - Math.abs(i) ** 5) * (1 - Math.abs(j) ** 4);
      return rim * (0.0055 + height * Math.max(0, 1 - Math.abs(j) * 1.35) ** 1.3 * (1 - step(-0.5, 1, i) * 0.7) * step(-1, -0.55, i));
    };
    skin.sheet(4, 6, (u, v) => {
      const [i, j] = [1 - u * 2, (v * 2 - 1) * Math.abs(v * 2 - 1) ** 0.35];
      const oval = Math.sqrt(1 - 0.32 * i * i);
      return p.clone().addScaledVector(along, i * len * 0.5 * (1 - 0.12 * j * j)).addScaledVector(around, j * oval * width * 0.5 + lean)
        .addScaledVector(n, rise(i, j) - 0.004);
    }, (u, v) => {
      const j = Math.abs(v * 2 - 1);
      return {
        uv: [u * 0.16 + age, v * 0.16], color: mixColor(mixColor(base, INK, (j - 0.75) * 3), worn, (1 - j * 2.4) * (0.35 + u)), bones, region: [0, 0, 0.7, 0],
      };
    });
  };
  // Shields on the neck, then a gap, then the rows of the back.
  [[0.395, 0.3, 0.075, 0.07], [0.335, 0.32, 0.075, 0.075], [0.362, 0.82, 0.055, 0.05]].forEach(([z, k, len, width]) => [k, -k].forEach((o) => plate(z, Math.PI / 2 + o, len, width, 0.022)));
  for (let r = 0; r < 17; r += 1) {
    const z = 0.255 - r * 0.053;
    const w = lookup(BODY, z, 2);
    const cols = Math.round(clamp(w * 40 - 1.4, 4, 7) / 2) * 2;
    const span = clamp(w * 6.2, 0.8, 1.3);
    for (let c = 0; c < cols; c += 1) {
      const k = (c - (cols - 1) / 2) / (cols / 2);
      plate(z, Math.PI / 2 - k * span, 0.056, (w * span * 2.05) / cols, 0.02 + 0.006 * (1 - Math.abs(k)) + (Math.abs(k) > 0.4 && r > 12 ? 0.01 : 0));
    }
  }
  // A blade, leaning back, with a little thickness.
  const fin = (z, a, len, height) => {
    const {
      p, around, along, n,
    } = frame(z, a);
    const bones = weightAt(z, 1);
    const age = rand() * 0.3;
    [1, -1].forEach((k) => skin.sheet(4, 2, (u, v) => {
      const i = 1 - u * 2;
      const tall = height * Math.min(1, ((1 - i) * 0.62) ** 0.8) * Math.min(1, (i + 1.02) * 4) ** 0.5;
      return p.clone().addScaledVector(along, i * len * 0.5 - v * height * 0.3).addScaledVector(around, k * 0.0075 * (1 - v) * Math.sqrt(1 - i * i * 0.8))
        .addScaledVector(n, tall * v - 0.006);
    }, (u, v) => ({
      uv: [u * 0.2, v * 0.2], color: mixColor(mixColor(DARK, MID, 0.3 + age), BONE, v * v * 0.55), bones, region: [0, 0, 0.6, 0],
    }), k < 0));
  };
  for (let r = 0; r < 14; r += 1) {
    const k = 0.62 - r * 0.036;
    [k, -k].forEach((o) => fin(-0.645 - r * 0.048, Math.PI / 2 + o, 0.056, 0.03 + r * 0.0014));
  }
  for (let r = 0; r < 12; r += 1) fin(-1.318 - r * 0.044, Math.PI / 2, 0.056, 0.056 - r * 0.0026);
};

const limb = (skin, leg) => {
  const { front } = leg;
  const tone = (s, k) => mixColor(mixColor(mixColor(SIDE, MID, 0.25 + k), DARK, (s - 0.05) * 1.3), PALE, (-s - 0.45) * 1.6);
  // Radii along the bone, across it and through it.
  const segment = (boneA, boneB, length, radii, from, to) => {
    const m = boneA.matrixWorld;
    const table = radii.map(([t, ...r]) => [-t, ...r]); // `lookup` wants falling keys
    skin.sheet(9, 11, (u, v) => {
      const a = v * TAU;
      const t = lerp(from, to, u);
      const round = Math.min(1, Math.sqrt(Math.max(0.01, u * 6)), Math.sqrt(Math.max(0.01, (1.01 - u) * 7)));
      return new Vector3(Math.cos(a) * lookup(table, -t, 1) * round, Math.sin(a) * lookup(table, -t, 2) * round, t * length).applyMatrix4(m);
    }, (u, v) => {
      const s = Math.sin(v * TAU);
      const t = lerp(from, to, u);
      const w = ease(clamp((t - 0.7) / 0.36, 0, 1)) * 0.62;
      const bar = Math.max(0, Math.sin(t * 13 + 1)) * 0.3;
      return {
        uv: [v * 0.9, t * length * 4.2], color: tone(s, bar), bones: [boneA.userData.index, boneB.userData.index, w], region: LOZENGE,
      };
    });
  };
  if (front) {
    segment(leg.upper, leg.lower, leg.lengths[0], [[-0.4, 0.074, 0.07], [0, 0.07, 0.068], [0.45, 0.055, 0.058], [0.85, 0.045, 0.045], [1.2, 0.041, 0.04]], -0.4, 1.2);
    segment(leg.lower, leg.foot, leg.lengths[1], [[-0.18, 0.042, 0.042], [0.2, 0.049, 0.046], [0.6, 0.037, 0.034], [1, 0.03, 0.025], [1.14, 0.029, 0.022]], -0.18, 1.14);
  } else {
    segment(leg.upper, leg.lower, leg.lengths[0], [[-0.4, 0.1, 0.09], [0, 0.096, 0.088], [0.45, 0.074, 0.076], [0.85, 0.054, 0.054], [1.2, 0.048, 0.046]], -0.4, 1.2);
    segment(leg.lower, leg.foot, leg.lengths[1], [[-0.2, 0.05, 0.048], [0.2, 0.06, 0.056], [0.6, 0.044, 0.04], [1, 0.034, 0.028], [1.14, 0.032, 0.024]], -0.2, 1.14);
  }

  const m = leg.foot.matrixWorld;
  const bones = [leg.foot.userData.index];
  const size = front ? 1 : 1.22;
  skin.sheet(6, 10, (u, v) => {
    const a = v * TAU;
    const w = (0.027 + 0.024 * Math.sin(u * 2)) * size;
    const h = 0.024 * (1 - u * 0.5);
    const round = Math.min(1, Math.sqrt(u / 0.15 + 0.02), Math.sqrt((1.02 - u) * 5));
    return new Vector3(Math.cos(a) * w * round, Math.sin(a) * h * round, lerp(-0.026, 0.082, u) * size).applyMatrix4(m);
  }, (u, v) => ({
    uv: [v * 0.5, u * 0.4], color: tone(Math.sin(v * TAU), 0.2), bones, region: LOZENGE,
  }));
  // Five toes in front, four behind with more web; the inner three have claws.
  const count = front ? 5 : 4;
  const ray = (t) => {
    const k = (t / (count - 1)) * 2 - 1;
    const len = (0.066 - Math.abs(k) * 0.016) * (front ? 1 : 1.35);
    const from = new Vector3(k * 0.038 * size, 0.002, (0.062 - Math.abs(k) * 0.016) * size);
    const dir = new Vector3(Math.sin(k * 0.66), -0.1, Math.cos(k * 0.66)).normalize();
    return { from, dir, len };
  };
  const along = ({ from, dir, len }, u) => from.clone().addScaledVector(dir, u * len).add(new Vector3(0, 0.01 * Math.sin(u * Math.PI), 0));
  for (let t = 0; t < count; t += 1) {
    const toe = ray(t);
    skin.sheet(6, 7, (u, v) => {
      const a = v * TAU;
      const r = 0.0135 * size * (1 - u * 0.42) * (1 + 0.13 * Math.cos(u * 12)) * Math.min(1, Math.sqrt((1 - u) * 7));
      return along(toe, u).add(new Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.9, 0)).applyMatrix4(m);
    }, (u, v) => ({
      uv: [v * 0.3, u * 0.35], color: tone(Math.sin(v * TAU), 0.3 - u * 0.4), bones, region: LOZENGE,
    }));
    if (t < count - 1) {
      const next = ray(t + 1);
      skin.sheet(4, 4, (u, v) => {
        const reach = u * (front ? 0.5 : 0.82) * (1 - 0.45 * Math.sin(v * Math.PI));
        return along(toe, reach).lerp(along(next, reach), v).add(new Vector3(0, -0.004, 0)).applyMatrix4(m);
      }, () => ({
        uv: [0, 0], color: mixColor(MID, SIDE, 0.5), bones, region: [0, 0, 0, 0.4],
      }));
    }
    const inner = leg.side > 0 ? count - 1 - t : t; // counted from the thumb
    if (inner < 3) {
      const tip = along(toe, 0.93).applyMatrix4(m);
      const out = toe.dir.clone().transformDirection(m);
      skin.horn(tip, out, new Vector3(0, -0.45, 0), 0.0084 * size, 0.034 * size, CLAW, bones, 5);
    }
  }
};

// `weightAt(z, s)` says which bones hold the spine; everything is modelled in
// the pose the bones are in now.
export function buildHide(detail, {
  weightAt, head, jaw, throat, lids, legs,
}) {
  const skin = new Skin(detail);
  trunk(skin, weightAt);
  skull(skin, head, jaw, throat);
  sockets(skin, head, lids);
  armour(skin, weightAt);
  legs.forEach((leg) => limb(skin, leg));
  return skin.geometry();
}

// ------------------------------------------------------------------ surface
const SIZE = 256;
// Height at a point of each kind of scale; the tile runs from 0 to `n` and wraps.
const PATTERN = [
  {
    n: 13, jitter: 0.62, stretch: [1, 0.9], cell: 'round',
  },
  {
    n: 8, jitter: 0.06, stretch: [1, 1], cell: 'square',
  },
  {
    n: 11, jitter: 0.8, stretch: [1, 0.8], cell: 'round',
  },
  {
    n: 11, jitter: 0.1, stretch: [1, 0.72], cell: 'round', shift: 0.5,
  },
];

let hideTexture = null;
// One layer a pattern: slope in red and green, height in blue, a tone in alpha.
function scales() {
  if (hideTexture) return hideTexture;
  const data = new Uint8Array(SIZE * SIZE * 4 * PATTERN.length);
  PATTERN.forEach(({
    n, jitter, stretch: [sx, sy], cell, shift = 0,
  }, layer) => {
    const rand = mulberry(31 + layer * 7);
    const pick = (spread) => Float32Array.from({ length: n * n }, () => 0.5 + (rand() - 0.5) * spread);
    const [px, py, tone] = [pick(jitter), pick(jitter), pick(1)];
    const height = new Float32Array(SIZE * SIZE);
    const shade = new Float32Array(SIZE * SIZE);
    for (let i = 0; i < SIZE * SIZE; i += 1) {
      const [u, v] = [((i % SIZE) / SIZE) * n, (Math.floor(i / SIZE) / SIZE) * n];
      const [cx, cy] = [Math.floor(u), Math.floor(v)];
      let [d1, d2, id] = [9, 9, 0];
      for (let oy = -1; oy <= 1; oy += 1) {
        for (let ox = -1; ox <= 1; ox += 1) {
          const row = (cy + oy + n) % n;
          const k = row * n + ((cx + ox + n) % n);
          const dx = Math.abs(cx + ox + px[k] + (row % 2 ? shift : 0) - shift / 2 - u) * sx;
          const dy = Math.abs(cy + oy + py[k] - v) * sy;
          const d = cell === 'square' ? (dx ** 6 + dy ** 6) ** (1 / 6) : Math.hypot(dx, dy);
          if (d < d1) [d2, d1, id] = [d1, d, k];
          else if (d < d2) d2 = d;
        }
      }
      const edge = clamp((d2 - d1) * (cell === 'square' ? 4.5 : 3), 0, 1);
      height[i] = edge ** 0.55 * (1 - d1 * 0.5) + rand() * 0.035;
      shade[i] = tone[id];
    }
    const at = (x, y) => height[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
    for (let i = 0; i < SIZE * SIZE; i += 1) {
      const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
      const o = (layer * SIZE * SIZE + i) * 4;
      data[o] = clamp(128 + (at(x - 1, y) - at(x + 1, y)) * 330, 0, 255);
      data[o + 1] = clamp(128 + (at(x, y - 1) - at(x, y + 1)) * 330, 0, 255);
      data[o + 2] = clamp(height[i] * 255, 0, 255);
      data[o + 3] = shade[i] * 255;
    }
  });
  hideTexture = new DataArrayTexture(data, SIZE, SIZE, PATTERN.length);
  Object.assign(hideTexture, {
    format: RGBAFormat, wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true,
  });
  return hideTexture;
}

const VARY = `varying vec4 vRegion;
varying vec2 vTile;
varying vec3 vBind;`;
const xyz = (v) => `vec3(${[v.x, v.y, v.z].map((n) => n.toFixed(4)).join(', ')})`;

// `gaze` is where the eyes are looking (across, up) and how wide the pupils are.
export function hideMaterial({ iris = [[0.66, 0.42, 0.05], [0.24, 0.25, 0.035]], glow } = {}) {
  const gaze = { value: new Vector3(0, 0, 0.13) };
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: DoubleSide });
  if (glow) material.emissive.setRGB(...glow);
  const own = {
    tHide: { value: scales() }, gaze, irisIn: { value: new Color(...iris[0]) }, irisOut: { value: new Color(...iris[1]) },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 region;\n${VARY}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRegion = region;
        vTile = uv;
        vBind = position;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        ${VARY}
        uniform mediump sampler2DArray tHide;
        uniform vec3 gaze;
        uniform vec3 irisIn;
        uniform vec3 irisOut;
        const vec3 eyeAt = ${xyz(new Vector3(...EYE.at))};
        const vec3 eyeWay = ${xyz(EYE.look)};
        vec3 irisAt(vec3 at) {
          float side = sign(at.x);
          vec3 d = normalize(at - eyeAt * vec3(side, 1.0, 1.0));
          vec3 g = normalize(eyeWay * vec3(side, 1.0, 1.0) + vec3(gaze.xy, 0.0));
          vec3 across = normalize(cross(vec3(0.0, 1.0, 0.0), g));
          vec2 p = vec2(dot(d, across), dot(d, cross(g, across)));
          float r = dot(d, g) < 0.0 ? 1.0 : length(p);
          float a = atan(p.y, p.x);
          float ray = 0.5 + 0.5 * sin(a * 31.0 + sin(a * 13.0) * 2.5);
          vec3 c = mix(irisIn, irisOut, smoothstep(0.16, 0.8, r + ray * 0.12)) * (0.72 + 0.5 * ray * smoothstep(0.1, 0.4, r));
          c *= 1.0 - 0.94 * smoothstep(0.7, 0.88, r);
          float slim = gaze.z * sqrt(max(0.0, 1.0 - p.y * p.y / 0.44));
          float soft = fwidth(p.x) + 0.012;
          c = mix(c, vec3(0.003), smoothstep(slim + soft, slim - soft * 0.5, abs(p.x)));
          return c * mix(0.4, 1.1, smoothstep(0.62, -0.35, p.y)); // under the shade of the lid
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        bool eyeball = vRegion.x < -0.5;
        vec4 worn4 = max(vRegion, 0.0);
        float worn1 = dot(worn4, vec4(1.0));
        vec4 hide = texture(tHide, vec3(vTile, 0.0)) * worn4.x + texture(tHide, vec3(vTile, 1.0)) * worn4.y
          + texture(tHide, vec3(vTile, 2.0)) * worn4.z + texture(tHide, vec3(vTile, 3.0)) * worn4.w;
        if (eyeball) diffuseColor.rgb = irisAt(vBind);
        else diffuseColor.rgb *= mix(1.0, (0.3 + 0.92 * hide.b) * (0.8 + 0.42 * hide.a), min(1.0, worn1)) / max(1.0, worn1);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(0.24, mix(0.72, 0.4, hide.b), min(1.0, worn1));
        if (eyeball) roughnessFactor = 0.05;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (worn1 > 0.01) {
          vec2 slope = (hide.rg - 0.502 * worn1) * 2.0;
          vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
          vec2 st0 = dFdx(vTile), st1 = dFdy(vTile);
          vec3 a1 = cross(q1, normal), a0 = cross(normal, q0);
          vec3 t1 = a1 * st0.x + a0 * st1.x, b1 = a1 * st0.y + a0 * st1.y;
          float big = max(dot(t1, t1), dot(b1, b1));
          normal = normalize(normal + (t1 * slope.x + b1 * slope.y) * (big == 0.0 ? 0.0 : inversesqrt(big)));
        }`)
      // Wet back: the sky catches every edge of it, so the gator always stands
      // out. And whatever the light, there is a spark in each eye.
      .replace('#include <opaque_fragment>', `
        vec3 toEye = normalize(vViewPosition);
        if (eyeball) {
          float glint = dot(reflect(-toEye, normal), normalize(vec3(-0.34, 0.72, 0.6)));
          outgoingLight += vec3(1.5) * smoothstep(0.9, 0.94, glint) + diffuseColor.rgb * 0.25;
          outgoingLight += vec3(0.28, 0.3, 0.3) * smoothstep(0.96, 0.99, dot(reflect(-toEye, normal), normalize(vec3(0.5, -0.1, 0.85))));
        } else {
          float rim = pow(1.0 - saturate(dot(normal, toEye)), 3.2);
          float upward = saturate((vec4(normal, 0.0) * viewMatrix).y * 0.7 + 0.45);
          outgoingLight += (diffuseColor.rgb * 1.3 + vec3(0.05, 0.045, 0.03)) * rim * upward * (ambientLightColor + 1.1);
          #ifdef USE_FOG
            // Where the air is dark, lamplight comes back up off the floor and
            // a cool edge runs all the way round. Less of it on what is pale
            // or already lit.
            float dark = 1.0 - smoothstep(0.05, 0.2, dot(fogColor, vec3(0.21, 0.72, 0.07)));
            float seen = dot(outgoingLight + diffuseColor.rgb * 0.6, vec3(0.21, 0.72, 0.07));
            outgoingLight += dark / (1.0 + 9.0 * seen) * (diffuseColor.rgb * vec3(0.8, 0.7, 0.54) * (1.25 - 0.5 * upward)
              + (diffuseColor.rgb + 0.07) * vec3(0.7, 0.95, 1.2) * pow(1.0 - saturate(dot(normal, toEye)), 2.4));
          #endif
        }
        #include <opaque_fragment>`);
  };
  return { material, gaze };
}
