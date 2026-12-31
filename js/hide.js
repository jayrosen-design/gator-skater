// The alligator's body: one skinned mesh lofted along the spine, with plates,
// teeth, toes, lids and eyes. Scales and irises are drawn on in the shader. The
// measurements are in shapes.js.
import {
  BufferAttribute, BufferGeometry, Color, DataArrayTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping, RGBAFormat, Vector3,
} from '../vendor/three.module.min.js';
import { PATTERNS } from './shapes.js';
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

const MOUTH = 0.142;
const TIP = 1.12; // of the snout, before it is drawn out or pushed in
const KNEE = 0.8; // where that begins
export const EYE = new Vector3(0.66, 0.2, 0.72).normalize(); // the way the left one looks

const DARK = [0.036, 0.048, 0.024];
const MID = [0.115, 0.135, 0.055];
const SIDE = [0.29, 0.29, 0.125];
const PALE = [0.88, 0.78, 0.5];
const BONE = [0.42, 0.41, 0.24];
const PINK = [0.72, 0.27, 0.23];
const IVORY = [0.98, 0.9, 0.68];
const CLAW = [0.03, 0.027, 0.022];
const INK = [0.012, 0.012, 0.01];
const mixColor = (a, b, t) => {
  const k = clamp(t, 0, 1);
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
};

// Which scales a patch of skin wears: how much of pebbles, scutes, wrinkles, lozenges.
// Below zero in the second place is a thing with a colour of its own, whatever
// the hide: wet, scaly or, at -2, dull.
const WRINKLE = [0, 0, 1, 0];
const LOZENGE = [0, 0, 0, 1];
const EYEBALL = [-1, 0, 0, 0];
const WET = [0, -1, 0, 0];
const SCALY = [0, -1, 0, 1];
const DULL = [0, -2, 0, 0];

const bump = (x, w) => Math.exp(-(x * x) / (w * w));
const sway = (z, a) => Math.sin(z * 13.1 + Math.sin(a * 2.3) * 1.7) * Math.sin(z * 5.3 + a * 1.9) * 0.5 + 0.5; // slow blotches

export const bodySurface = (body, z, a) => {
  const s = Math.sin(a);
  const c = Math.cos(a);
  const w = lookup(body.table, z, 2);
  const h = s > 0 ? lookup(body.table, z, 3) : lookup(body.table, z, 4);
  // A soft fold where flank meets belly, and muscle over the hips.
  const fold = 1 - 0.035 * bump(s + 0.32, 0.12) * step(-0.75, -0.3, z) + 0.05 * bump(z + 0.4, 0.13) * Math.max(0, c * c - 0.3);
  const x = w * fold * Math.sign(c) * Math.abs(c) ** 0.85;
  return new Vector3(
    x,
    lookup(body.table, z, 1) + h * Math.sign(s) * Math.abs(s) ** (s > 0 ? 0.95 : 0.62) - body.sag * step(0.15, 0.3, Math.abs(x)) * (1 - step(-0.2, 0.7, s)),
    z,
  );
};

// The wavy lip line of a real gator, turning up at the back into a smile.
const lip = (z) => 0.0085 * Math.sin((z - 0.6) * 24) * step(0.6, 0.7, z) + 0.034 * (1 - step(0.56, 0.76, z));
const mouth = ({ lift: [much, from, to] }, z) => MOUTH + much * step(from, to, z);
// Everything on a head is placed as if the snout were of ordinary length.
const drawn = ({ long }, z) => z + Math.max(0, z - KNEE) * long;

export const headSurface = (head, z, a) => {
  const { at: [ex, , ez], size } = head.eye;
  const big = size / 0.034;
  const w = lookup(head.table, z, 1);
  const h = lookup(head.table, z, 2);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const x = w * Math.sign(c) * Math.abs(c) ** 0.72;
  const side = Math.abs(x);
  let y = mouth(head, z) + h * s ** 0.66;
  // Raised eye sockets, the dish between them, nostrils on their own mound, the
  // ridges down the snout and the flat table of the skull.
  y += 0.056 * big * bump(z - ez + 0.02, 0.058 * big) * bump(side - ex + 0.014, 0.038 * big) * s;
  y -= 0.014 * bump(x, 0.03) * bump(z - 0.75, 0.055);
  y += 0.02 * bump(z - 1.062, 0.03) * bump(side - 0.016, 0.03) * s;
  y -= 0.009 * bump(z - 1.0, 0.03) * bump(x, 0.05);
  y += 0.01 * bump(side - 0.056, 0.014) * s * bump(z - 0.88, 0.1);
  y += 0.011 * bump(side - 0.1, 0.02) * bump(z - 0.6, 0.075) * s;
  y += (1 - s) * (lip(z) - 0.014 * step(1.03, 1.1, z));
  return new Vector3(x, y, drawn(head, z));
};

const jawSurface = (head, z, a) => {
  const { table, chin } = head;
  const back = z + (TIP - chin) * step(0.9, chin, z);
  const w = lookup(table, back, 1) * 0.95;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const y = mouth(head, z) - 0.004 - lookup(table, back, 3) * s ** 0.6 + (1 - s) * lip(z);
  return new Vector3(w * Math.sign(c) * Math.abs(c) ** 0.72, y, drawn(head, z));
};

// What is kept of every vertex: how many numbers, and what three.js calls them.
const LISTS = [
  ['position', 3, Float32Array], ['normal', 3, Float32Array], ['uv', 2, Float32Array], ['color', 3, Float32Array],
  ['joints', 4, Uint16Array, 'skinIndex'], ['weights', 4, Float32Array, 'skinWeight'], ['region', 4, Float32Array],
];

// Collects skinned vertices.
export class Skin {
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

  pack() {
    return {
      ...Object.fromEntries(LISTS.map(([name, , Type]) => [name, new Type(this[name])])), index: this.index,
    };
  }
}

// One geometry out of several packed skins.
export const stitch = (pieces) => {
  const g = new BufferGeometry();
  LISTS.forEach(([name, n, Type, attribute = name]) => {
    const all = new Type(pieces.reduce((sum, p) => sum + p[name].length, 0));
    let at = 0;
    pieces.forEach((p) => {
      all.set(p[name], at);
      at += p[name].length;
    });
    g.setAttribute(attribute, new BufferAttribute(all, n));
  });
  const index = [];
  let first = 0;
  pieces.forEach((p) => {
    for (let i = 0; i < p.index.length; i += 1) index.push(p.index[i] + first);
    first += p.position.length / 3;
  });
  g.setIndex(index);
  return g;
};

const trunk = (skin, body, weightAt) => {
  const TILES = 3.8; // of scales a metre
  const { table, bands, rough } = body;
  const end = table[table.length - 1][0];
  // It stops at the hinge of the jaw, further on only under the chin: any longer
  // and it would show in an open mouth.
  const start = (a) => lerp(0.53, 0.61, step(0.35, 0.9, -Math.sin(a)));
  skin.sheet(66, 24, (u, v) => {
    const a = v * TAU - Math.PI / 2;
    return bodySurface(body, lerp(start(a), end, u), a);
  }, (u, v, p) => {
    const a = v * TAU - Math.PI / 2;
    const s = Math.sin(a);
    const tail = step(-0.45, -0.95, p.z);
    const blotch = sway(p.z, a);
    let color = mixColor(SIDE, MID, (s + 0.2) * 2.2 + (blotch - 0.5) * 0.5);
    color = mixColor(color, DARK, (s - 0.12 + (blotch - 0.5) * 0.25) * 2.2);
    // Broken straw-coloured bands, left over from when it was small.
    const band = Math.max(0, Math.sin(p.z * 27 + Math.sin(a * 2) * 0.5) - 0.35) / 0.65;
    color = mixColor(color, [0.5, 0.45, 0.19], band * (0.3 + tail * 0.45) * (1 - Math.max(0, s) * 0.8) * (0.6 + blotch * 0.5) * bands);
    color = mixColor(color, PALE, (-s - 0.24 + (blotch - 0.5) * 0.08 + step(0.36, 0.52, p.z) * 0.38) * 4 * (1 - tail * 0.45));
    const belly = Math.max(step(-0.2, -0.5, s), tail * step(0.85, 0.5, s));
    const r = (lookup(table, p.z, 2) + lookup(table, p.z, 3)) / 2;
    return {
      uv: [(a - Math.PI / 2) * Math.max(0.035, r) * TILES, p.z * TILES], color, bones: weightAt(p.z, s), region: [(1 - belly) * rough, belly * rough, 0, 0],
    };
  });
};

// A horn or a spike of any size, curving towards `bend`.
const spike = (skin, base, dir, bend, radius, length, bones, tones = [BONE, IVORY]) => {
  const u = new Vector3(dir.y, dir.z, dir.x).cross(dir).normalize();
  const v = dir.clone().cross(u);
  skin.sheet(7, 8, (t, w) => {
    const r = radius * (1 - t ** 1.5) * (1 + 0.05 * Math.sin(t * 40) * (1 - t));
    return base.clone().addScaledVector(dir, length * t).addScaledVector(bend, length * t * t)
      .addScaledVector(u, Math.cos(w * TAU) * r).addScaledVector(v, Math.sin(w * TAU) * r);
  }, (t) => ({ color: mixColor(tones[0], tones[1], t * 1.2 - 0.1), bones, region: WET }));
};
// From a line of a table: [z, angle, out, up, back, curl, length, radius].
const grow = (skin, at, bones, [z, a, x, y, back, curl, length, radius]) => {
  const dir = new Vector3(x, y, back).normalize();
  spike(skin, at(z, a).addScaledVector(dir, -radius * 0.6), dir, new Vector3(-Math.sign(x) * curl, Math.abs(curl), 0), radius, length, bones);
};

// A pleated ruff of skin round the neck, on ribs. It opens and shuts by its bone.
const collar = (skin, head, ruff) => {
  const pleat = (a) => Math.cos(a * 15);
  skin.sheet(8, 60, (u, v) => {
    const a = lerp(-0.62, Math.PI + 0.62, v);
    const edge = 1 + 0.07 * pleat(a) * u;
    const r = lerp(0.11, 0.33, u) * edge * (1 - 0.18 * Math.max(0, -Math.sin(a)) * u);
    return new Vector3(Math.cos(a) * r, 0.155 + Math.sin(a) * r * 0.95, 0.53 - 0.13 * u ** 1.4 + 0.016 * pleat(a) * u);
  }, (u, v) => {
    const rib = 0.5 + 0.5 * pleat(lerp(-0.62, Math.PI + 0.62, v));
    const skinned = mixColor([0.62, 0.2, 0.08], [0.92, 0.6, 0.2], rib);
    return {
      uv: [v * 5, u], color: mixColor(skinned, [0.22, 0.07, 0.07], (u - 0.82) * 5), bones: [head, ruff, 1], region: DULL,
    };
  });
};

const skull = (skin, shape, {
  head, jaw, throat, ruff,
}) => {
  const TILES = 4.4;
  const {
    table, eye, chin, teeth, horns, blunt,
  } = shape;
  const headAt = (z, a) => headSurface(shape, z, a);
  const jawAt = (z, a) => jawSurface(shape, z, a);
  const big = eye.size / 0.034;
  skin.sheet(42, 28, (u, v) => headAt(lerp(0.46, TIP, u ** 0.9), v * Math.PI), (u, v, p) => {
    const s = Math.sin(v * Math.PI);
    const x = Math.abs(p.x);
    let color = mixColor(SIDE, MID, (s - 0.12) * 3);
    color = mixColor(color, DARK, (s - 0.35) * 1.5 + (sway(p.z * 2.4, v * 5) - 0.5) * 0.35);
    // Cream lips, with the freckles along them.
    const spot = Math.sin(p.z * 61) * Math.sin(p.z * 37 + 1) > 0.42 ? 0.55 : 0;
    color = mixColor(color, PALE, ((0.44 - s) * 3.4 - spot) * step(0.47, 0.57, p.z));
    color = mixColor(color, INK, bump(x - 0.113, 0.012) * bump(p.z - 0.635, 0.035) * step(0.3, 0.6, s) * 0.85); // ear flaps
    color = mixColor(color, INK, bump(x - eye.at[0] - 0.012 * big, 0.03 * big) * bump(p.z - eye.at[2] - 0.004, 0.036 * big) * step(eye.at[1] - 0.01, eye.at[1] + 0.02, p.y) * 0.8);
    return {
      uv: [(v - 0.5) * 1.35, (p.z - blunt * step(1.05, TIP, u ** 0.9 * (TIP - 0.46) + 0.46) * p.y * 0.8) * TILES], color, bones: [head], region: WRINKLE,
    };
  });
  skin.sheet(24, 14, (u, v) => jawAt(lerp(0.46, chin, u), v * Math.PI), (u, v, p) => {
    const s = Math.sin(v * Math.PI);
    const spot = Math.sin(p.z * 53 + 2) * Math.sin(p.z * 31) > 0.45 ? 0.4 : 0;
    return {
      uv: [(v - 0.5) * 1.2, p.z * TILES], color: mixColor(mixColor(SIDE, PALE, 0.62 - spot), PALE, s * 1.8), bones: [jaw, 0, 0, throat, bump(p.z - 0.47, 0.08) * s * 0.8], region: [0, s, 1 - s, 0],
    };
  }, true);
  // Skin that stretches at the corner of the mouth, slack in the middle.
  [0, Math.PI].forEach((side) => {
    skin.sheet(6, 10, (u, v) => {
      const z = lerp(0.52, 0.7 - 0.12 * Math.sin(v * Math.PI), u);
      return headAt(z, side).lerp(jawAt(z, side), v).multiply(new Vector3(0.96 - u * 0.05, 1, 1));
    }, (u, v) => ({ color: mixColor([0.4, 0.13, 0.11], PINK, u * 1.4), bones: [head, jaw, v] }));
  });
  // Palate, floor of the mouth and tongue.
  const inside = (k, y, far, dip = 0) => (u, v) => {
    const z = lerp(0.52, far, u);
    const x = v * 2 - 1;
    return new Vector3(x * lookup(table, z, 1) * k, mouth(shape, z) + y - dip * step(1.03, 1.1, z) + lip(z) * Math.abs(x) + 0.003 * Math.sin(z * 150) * (1 - Math.abs(x)), drawn(shape, z));
  };
  const flesh = (bones) => (u) => ({ color: mixColor([0.16, 0.04, 0.04], PINK, Math.min(u * 2.4, (1.05 - u) * 5)), bones });
  skin.sheet(20, 8, inside(0.97, 0.005, 1.106, 0.014), flesh([head]), true);
  skin.sheet(14, 6, inside(0.88, -0.012, 1.045), flesh([jaw]));
  // The gullet, from the one to the other: dark, and it goes back a way.
  skin.sheet(10, 10, (u, v) => {
    const x = v * 2 - 1;
    const z = 0.575 - 0.05 * Math.sin(u * Math.PI) * (1 - x * x);
    return new Vector3(x * lookup(table, z, 1) * 0.93, mouth(shape, z) + lerp(0.008, -0.014, u) + lip(z) * Math.abs(x), z);
  }, (u) => ({ color: mixColor([0.16, 0.04, 0.04], [0.05, 0.012, 0.014], Math.sin(u * Math.PI) * 1.6), bones: [head, jaw, u] }));
  skin.sheet(12, 10, (u, v) => {
    const z = lerp(0.58, 1.0, u);
    const x = v * 2 - 1;
    const w = Math.min(0.062, lookup(table, z, 1) * 0.6) * Math.sqrt(Math.max(0, 1 - Math.max(0, u * 1.9 - 0.9) ** 3));
    const y = 0.02 * Math.sqrt(Math.max(0, 1 - x * x)) * Math.min(1, u * 4, (1 - u) * 5 + 0.1) - 0.005 * bump(x, 0.16);
    return new Vector3(x * w, mouth(shape, z) - 0.006 + y, drawn(shape, z));
  }, (u) => ({ color: mixColor([0.6, 0.2, 0.17], [0.86, 0.4, 0.34], u * 1.5), bones: [jaw] }));

  // Nostrils: two dark commas on the mound at the tip.
  [1, -1].forEach((k) => {
    skin.sheet(5, 8, (u, v) => {
      const a = v * TAU;
      const at = headAt(1.068 + Math.sin(a) * 0.012 * u, Math.acos(clamp((k * (0.024 + Math.cos(a) * 0.0065 * u + Math.sin(a) * 0.004)) / 0.094, -1, 1)));
      at.y += 0.0022 - 0.004 * (1 - u);
      return at;
    }, () => ({ color: INK, bones: [head] }), k < 0);
  });

  // Teeth: the uppers show outside the lower lip, the lowers fit inside.
  const SIZES = [0.7, 0.85, 1, 1.3, 1, 0.8, 0.7, 0.9, 1.25, 1, 0.8, 0.7, 0.62, 0.55];
  const back = new Vector3(0, 0, -0.18);
  const tooth = (surface, way, bone, inset, z, size, lean) => [0.03, Math.PI - 0.03].forEach((a) => {
    const p = surface(z, a);
    p.x *= inset;
    p.y -= way * 0.005;
    skin.horn(p, new Vector3(Math.sign(p.x) * lean, way, 0.06).normalize(), back, 0.0088 * size ** 0.6, 0.0265 * size, IVORY, [bone], 6);
  });
  [[headAt, -1, head, 1.005, 1.112, 0.7, teeth.up], [jawAt, 1, jaw, 0.85, 1.066 + (chin - 1.09), 0.74, teeth.low]].forEach(([surface, way, bone, inset, from, to, n]) => {
    for (let i = 0; i < n; i += 1) {
      tooth(surface, way, bone, inset, lerp(from, to, (i / (n - 1)) ** (way > 0 ? 1 : 1.3)), SIZES[(way > 0 ? i + 3 : i + 13) % 14] * teeth.big, teeth.out);
    }
  });
  teeth.tusks.forEach(([z, size]) => tooth(jawAt, 1, jaw, 1.02, z, size, 0.25));

  horns.forEach((line) => grow(skin, headAt, [head], line));
  if (ruff !== undefined) collar(skin, head, ruff);
};

// Eyeballs, and lids above and below that turn about them.
const sockets = (skin, { eye }, head, lids) => {
  [1, -1].forEach((k, n) => {
    const c = new Vector3(k * eye.at[0], eye.at[1], eye.at[2]);
    const ahead = EYE.clone().multiply(new Vector3(k, 1, 1));
    const axle = new Vector3(0, 1, 0).cross(ahead).normalize();
    const up = ahead.clone().cross(axle);
    // `t` runs from one corner of the eye to the other, `f` from straight ahead up and over.
    const at = (t, f, r) => c.clone().addScaledVector(axle, Math.cos(t) * r).addScaledVector(ahead, Math.sin(t) * Math.cos(f) * r)
      .addScaledVector(up, Math.sin(t) * Math.sin(f) * r);
    skin.sheet(9, 14, (u, v) => at(0.02 + u * (Math.PI - 0.04), v * TAU, eye.size), () => ({ color: [1, 1, 1], bones: [head], region: EYEBALL }), k > 0);
    // Rolled at the edge, thicker over the brow.
    const lid = (bone, from, to, brow) => skin.sheet(11, 13, (u, v) => {
      const t = 0.06 + u * (Math.PI - 0.12);
      const f = lerp(from, to, v);
      const edge = Math.sqrt(Math.min(1, v * 5));
      const over = brow * bump(v - 0.42, 0.3) * Math.sin(t) ** 0.6;
      return at(t, f, eye.size * (1.0 + 0.11 * edge + over));
    }, (u, v, p) => ({
      uv: [p.z * 6, p.y * 6], color: v < 0.09 ? INK : mixColor(brow > 0.1 ? SIDE : MID, brow > 0.1 ? MID : SIDE, 0.2 + v), bones: [bone], region: v < 0.09 ? WET : WRINKLE,
    }), (from < to) === (k > 0));
    lid(lids[n * 2], 0.74, 2.9, 0.16);
    lid(lids[n * 2 + 1], -0.62, -2.6, 0.05);
  });
};

// Osteoderms: keeled plates down the back, and the fins of the tail.
const armour = (skin, body, weightAt, bare) => {
  const rand = mulberry(8);
  const {
    table, plates, fins, sail, blades, apart, spikes,
  } = body;
  const at = (z, a) => bodySurface(body, z, a);
  const frame = (z, a) => {
    const e = 0.01;
    const p = at(z, a);
    const around = at(z, a + e).sub(at(z, a - e)).normalize();
    const along = at(z + e, a).sub(at(z - e, a)).normalize();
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
  if (plates.rows) [[0.395, 0.3, 0.075, 0.07], [0.335, 0.32, 0.075, 0.075], [0.362, 0.82, 0.055, 0.05]].forEach(([z, k, len, width]) => [k, -k].forEach((o) => plate(z, Math.PI / 2 + o, len, width, 0.022 * plates.tall)));
  for (let r = 0; r < plates.rows; r += 1) {
    const z = 0.255 - r * 0.053;
    const w = lookup(table, z, 2);
    const cols = Math.round(clamp(w * 40 - 1.4, 4, plates.most) / 2) * 2;
    const span = clamp(w * 6.2, 0.8, 1.3);
    for (let c = 0; c < cols; c += 1) {
      const k = (c - (cols - 1) / 2) / (cols / 2);
      plate(z, Math.PI / 2 - k * span, 0.056, (w * span * 2.05) / cols, (0.02 + 0.006 * (1 - Math.abs(k)) + (Math.abs(k) > 0.4 && r > 12 ? 0.01 : 0)) * plates.tall);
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
  // Tails end where they please, and the fins are spread along all of it.
  const spread = (z) => z + (z + 0.6) * ((table[table.length - 1][0] + 0.6) / (-1.87 + 0.6) - 1);
  if (fins) {
    for (let r = 0; r < 14; r += 1) {
      const k = 0.62 - r * 0.036;
      [k, -k].forEach((o) => fin(spread(-0.645 - r * 0.048), Math.PI / 2 + o, 0.056, (0.03 + r * 0.0014) * fins));
    }
    for (let r = 0; r < 12; r += 1) fin(spread(-1.318 - r * 0.044), Math.PI / 2, 0.056, (0.056 - r * 0.0026) * fins);
  }

  // Tall plates standing on edge, like kites with their tails cut off.
  blades.forEach(([z, len, height], i) => {
    if (bare && z < bare[0] && z > bare[1]) return;
    const { p, along } = frame(z, Math.PI / 2);
    const lean = (i % 2 ? 1 : -1) * apart;
    const up = new Vector3(lean * 6, 1, -0.22).normalize();
    p.x += lean;
    p.y -= 0.012;
    const bones = weightAt(z, 1);
    [1, -1].forEach((k) => skin.sheet(8, 5, (u, v) => {
      const half = len * 0.5 * (v < 0.38 ? lerp(0.62, 1, v / 0.38) : ((1 - v) / 0.62) ** 0.8);
      const j = u * 2 - 1;
      return p.clone().addScaledVector(along, j * half - v * height * 0.12).addScaledVector(up, v * height)
        .add(new Vector3(k * 0.012 * Math.sqrt(1 - j * j * 0.96) * (1 - v * 0.7), 0, 0));
    }, (u, v) => {
      const rim = Math.max(Math.abs(u * 2 - 1), v ** 2);
      return {
        uv: [u * len * 4, v * height * 4], color: mixColor(mixColor(DARK, MID, 0.4 + v), [0.62, 0.42, 0.2], (rim - 0.45) * 1.7), bones, region: [0, 0, 0.5, 0],
      };
    }, k > 0));
  });
  spikes.forEach((line) => grow(skin, at, weightAt(line[0], 1), line));

  // A fin of bare skin over and under the tail, for swimming with.
  if (sail) {
    const end = table[table.length - 1][0];
    [[Math.PI / 2, 1, bare ? bare[1] : 0.12], [-Math.PI / 2, 0.75, -0.55]].forEach(([a, k, from]) => skin.sheet(48, 4, (u, v) => {
      const z = lerp(from, end, u);
      const p = at(z, a);
      const tall = sail * k * Math.sin(Math.PI * clamp(u, 0, 1) ** 0.8) ** 0.7 * (1 + 0.09 * Math.sin(z * 38));
      p.y += Math.sign(a) * (v * tall - 0.012);
      p.z -= v * 0.05 * u;
      return p;
    }, (u, v, p) => ({
      uv: [v * 0.3, p.z * 3.8], color: mixColor(mixColor(DARK, MID, 0.5), PALE, v * 0.75), bones: weightAt(p.z, 1), region: [0.25, 0, 0, 0],
    })));
  }
};

// A coil of steel between the knee and the ankle, with a cup at either end.
const spring = (skin, leg, { turns, radius, wire }, [bright, dim]) => {
  const m = leg.lower.matrixWorld;
  const length = leg.lengths[1];
  const [a, b] = [leg.lower.userData.index, leg.foot.userData.index];
  const spin = (t) => new Vector3(Math.cos(t * turns * TAU) * radius, Math.sin(t * turns * TAU) * radius, t * length * 0.94);
  skin.sheet(78, 5, (u, v) => {
    const p = spin(u);
    const out = new Vector3(p.x, p.y, 0).normalize();
    return p.addScaledVector(out, Math.cos(v * TAU) * wire).add(new Vector3(0, 0, Math.sin(v * TAU) * wire)).applyMatrix4(m);
  }, (u, v) => ({ color: mixColor(dim, bright, 0.55 + 0.45 * Math.cos(v * TAU)), bones: [a, b, u ** 3 * 0.7] }));
};

// A sock: skin above the top of it, a rolled edge, then stripes.
const tube = ([top, knit, stripes], t, s) => {
  if (t < top) return null;
  const stripe = stripes.find(([a, b]) => t > a && t < b);
  return { color: (stripe ? stripe[2] : knit).map((c) => c * (0.86 + 0.14 * s)), region: DULL };
};

const limb = (skin, leg, shape) => {
  const { front } = leg;
  const {
    upper, lower, size, toes, arch, dye = {}, sock, coil, foot,
  } = shape;
  const tone = (s, k) => mixColor(mixColor(mixColor(SIDE, MID, 0.25 + k), DARK, (s - 0.05) * 1.3), PALE, (-s - 0.45) * 1.6);
  const coat = (part) => (dye[part] ? { of: (s, k) => mixColor(dye[part][0], dye[part][1], 0.35 - s * 0.6 + k), region: SCALY } : { of: tone, region: LOZENGE });
  // Radii along the bone, across it and through it.
  const segment = (boneA, boneB, length, radii, paint, worn) => {
    const m = boneA.matrixWorld;
    const [from, to] = [radii[0][0], radii[radii.length - 1][0]];
    const table = radii.map(([t, ...r]) => [-t, ...r]); // `lookup` wants falling keys
    skin.sheet(sock ? 24 : 9, 11, (u, v) => {
      const a = v * TAU;
      const t = lerp(from, to, u);
      const round = Math.min(1, Math.sqrt(Math.max(0.01, u * 6)), Math.sqrt(Math.max(0.01, (1.01 - u) * 7)));
      return new Vector3(Math.cos(a) * lookup(table, -t, 1) * round, Math.sin(a) * lookup(table, -t, 2) * round + arch * Math.sin(clamp(t, 0, 1) * Math.PI), t * length).applyMatrix4(m);
    }, (u, v) => {
      const s = Math.sin(v * TAU);
      const t = lerp(from, to, u);
      const w = ease(clamp((t - 0.7) / 0.36, 0, 1)) * 0.62;
      const bar = Math.max(0, Math.sin(t * 13 + 1)) * 0.3;
      return {
        uv: [v * 0.9, t * length * 4.2], color: paint.of(s, bar), bones: [boneA.userData.index, boneB.userData.index, w], region: paint.region, ...(worn && worn(t, s)),
      };
    });
  };
  segment(leg.upper, leg.lower, leg.lengths[0], upper, coat('upper'));
  if (coil) spring(skin, leg, coil, dye.lower);
  else segment(leg.lower, leg.foot, leg.lengths[1], lower, coat('lower'), sock && ((t, s) => tube(sock, t, s)));

  const m = leg.foot.matrixWorld;
  const bones = [leg.foot.userData.index];
  const put = (rows, cols, at, color, region = DULL, flip = false) => skin.sheet(rows, cols, (u, v) => at(u, v).applyMatrix4(m), (u, v) => ({
    uv: [v * 0.5, u * 0.4], color: color(u, v), bones, region,
  }), flip);
  const own = coat('foot');
  if (FEET[foot]) {
    FEET[foot]({
      skin, put, m, bones, tone, size, side: leg.side,
    });
    return;
  }
  put(6, 10, (u, v) => {
    const a = v * TAU;
    const w = (0.027 + 0.024 * Math.sin(u * 2)) * size;
    const h = 0.024 * (1 - u * 0.5);
    const round = Math.min(1, Math.sqrt(u / 0.15 + 0.02), Math.sqrt((1.02 - u) * 5));
    return new Vector3(Math.cos(a) * w * round, Math.sin(a) * h * round, lerp(-0.026, 0.082, u) * size);
  }, (u, v) => own.of(Math.sin(v * TAU), 0.2), own.region);
  // Five toes in front, four behind with more web; the inner three have claws.
  const {
    many, long, fat, web, dip = 0.45, claws, claw, pad, spur, wide = 1,
  } = toes;
  const ray = (t) => {
    const k = (t / (many - 1)) * 2 - 1;
    const len = (0.066 - Math.abs(k) * 0.016) * long;
    const from = new Vector3(k * 0.038 * size, 0.002, (0.062 - Math.abs(k) * 0.016) * size);
    const dir = new Vector3(Math.sin(k * 0.66 * wide), -0.1, Math.cos(k * 0.66 * wide)).normalize();
    return { from, dir, len };
  };
  const along = ({ from, dir, len }, u) => from.clone().addScaledVector(dir, u * len).add(new Vector3(0, 0.01 * Math.sin(u * Math.PI), 0));
  for (let t = 0; t < many; t += 1) {
    const toe = ray(t);
    skin.sheet(6, 7, (u, v) => {
      const a = v * TAU;
      const r = 0.0135 * size * fat * (1 - u * 0.42 + pad * bump(u - 0.86, 0.14)) * (1 + 0.13 * Math.cos(u * 12)) * Math.min(1, Math.sqrt((1 - u) * 7));
      return along(toe, u).add(new Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.9, 0)).applyMatrix4(m);
    }, (u, v) => ({
      uv: [v * 0.3, u * 0.35], color: own.of(Math.sin(v * TAU), 0.3 - u * 0.4), bones, region: own.region,
    }));
    if (web && t < many - 1) {
      const next = ray(t + 1);
      skin.sheet(4, 4, (u, v) => {
        const reach = u * web * (1 - dip * Math.sin(v * Math.PI));
        return along(toe, reach).lerp(along(next, reach), v).add(new Vector3(0, -0.004, 0)).applyMatrix4(m);
      }, () => ({
        uv: [0, 0], color: dye.foot ? mixColor(dye.foot[0], dye.foot[1], 0.25) : mixColor(MID, SIDE, 0.5), bones, region: dye.foot ? DULL : [0, 0, 0, 0.4],
      }));
    }
    const inner = leg.side > 0 ? many - 1 - t : t; // counted from the thumb
    if (inner < claws) {
      const tip = along(toe, 0.93).applyMatrix4(m);
      const out = toe.dir.clone().transformDirection(m);
      if (claw < 0.05) skin.horn(tip, out, new Vector3(0, -0.45, 0), 0.0084 * size, claw * size, CLAW, bones, 5);
      else spike(skin, tip.addScaledVector(out, -0.012), out.setY(out.y + 0.3).normalize(), new Vector3(0, -0.42, 0), 0.0125 * size * fat, claw, bones, [BONE, IVORY]);
    }
  }
  if (spur) skin.horn(new Vector3(0, 0.004, -0.02).applyMatrix4(m), new Vector3(0, -0.05, -1).transformDirection(m), new Vector3(0, -0.2, 0), 0.011, 0.07, dye.foot[0], bones, 6);
};

// The ends of legs that are not feet. Each is made in the foot's own space: z the
// way it points, y up, and the ground 1.8 cm below nought.
const SOLE = -0.018;
const FEET = {
  // One blade, swept back like a sea turtle's.
  flipper({ put, tone, side }) {
    [1, -1].forEach((k) => put(12, 6, (u, v) => {
      const j = v * 2 - 1;
      const half = 0.066 * (1 - u ** 2.6) ** 0.7 * (1 + 0.6 * Math.sin(u * 2.6));
      return new Vector3(j * half + side * 0.13 * u * u, k * 0.013 * Math.sqrt(1 - j * j * 0.98) * (1 - u * 0.75) + 0.13 * u * u, lerp(-0.03, 0.36, u));
    }, (u, v) => mixColor(tone(k, 0.3 + 0.2 * Math.sin(u * 23 + v * 9)), SIDE, Math.abs(v * 2 - 1) ** 3 * 0.8), LOZENGE, k > 0));
  },
  // Two fingers of a stone crab, the tips dipped in black.
  pincer({ skin, m, bones, side }) {
    const tones = [[0.66, 0.2, 0.07], [0.012, 0.01, 0.01]];
    const ball = (at, r) => skin.sheet(8, 10, (u, v) => {
      const t = u * Math.PI;
      return new Vector3(Math.sin(t) * Math.cos(v * TAU) * r[0] + at[0], Math.cos(t) * r[1] + at[1], Math.sin(t) * Math.sin(v * TAU) * r[2] + at[2]).applyMatrix4(m);
    }, (u, v) => ({ color: mixColor([0.62, 0.33, 0.13], [0.5, 0.11, 0.025], 1.4 - u * 1.3 + 0.25 * Math.sin(v * 40) * Math.sin(u * 23)), bones, region: DULL }));
    ball([0, 0.04, 0.07], [0.082, 0.058, 0.1]);
    const finger = (x, way, long, r) => spike(skin, new Vector3(x, 0.04, 0.12).applyMatrix4(m), new Vector3(way * 0.42, 0, 1).transformDirection(m), new Vector3(-way, 0, 0.1).transformDirection(m).multiplyScalar(0.55), r, long, bones, tones);
    finger(side * 0.036, side, 0.22, 0.05);
    finger(side * -0.046, -side, 0.17, 0.034);
  },
  // A pillar's end, with nails on it.
  stump({ skin, put, m, bones, tone }) {
    put(7, 14, (u, v) => {
      const r = u < 0.6 ? lerp(0.074, 0.086, u / 0.6) : 0.086 * Math.sqrt(Math.max(0, 1 - ((u - 0.6) / 0.4) ** 4));
      return new Vector3(Math.cos(v * TAU) * r, lerp(0.06, SOLE, Math.min(1, u * 1.25)), Math.sin(v * TAU) * r + 0.02);
    }, (u, v) => tone(0.4 - u, 0.2 * Math.sin(v * 40)), LOZENGE);
    [-0.95, -0.32, 0.32, 0.95].forEach((a) => skin.sheet(4, 6, (u, v) => {
      const t = u * Math.PI * 0.5;
      const [x, y] = [Math.sin(t) * Math.cos(v * TAU) * 0.019, Math.sin(t) * Math.sin(v * TAU) * 0.017];
      const r = 0.084 + Math.cos(t) * 0.012;
      return new Vector3(Math.sin(a + x / 0.086) * r, 0.002 + y, Math.cos(a + x / 0.086) * r + 0.02).applyMatrix4(m);
    }, () => ({ color: [0.82, 0.74, 0.55], bones })));
  },
  // The plate and rubber foot under a spring.
  pad({ put }) {
    const turned = (rows, rings, color, region) => put(rows, 14, (u, v) => {
      const i = Math.min(rings.length - 2, Math.floor(u * (rings.length - 1)));
      const f = u * (rings.length - 1) - i;
      const r = lerp(rings[i][0], rings[i + 1][0], f);
      return new Vector3(Math.cos(v * TAU) * r, lerp(rings[i][1], rings[i + 1][1], f), Math.sin(v * TAU) * r + 0.02);
    }, color, region);
    turned(9, [[0.001, 0.03], [0.05, 0.03], [0.062, 0.022], [0.062, 0.012]], () => STEELY, WET);
    turned(9, [[0.066, 0.013], [0.078, 0.004], [0.08, SOLE], [0.001, SOLE]], (u) => [0.5 - u * 0.2, 0.1, 0.1]);
  },
  // A canvas boot that has done some skating: rubber toe, laces, a hole or two.
  shoe({ put, side }) {
    const RUBBER = [0.8, 0.75, 0.62];
    const CANVAS = [0.03, 0.03, 0.036];
    const long = [[-0.066, 0.02], [-0.06, 0.036], [-0.02, 0.041], [0.03, 0.04], [0.08, 0.047], [0.125, 0.045], [0.155, 0.032], [0.168, 0.012]].map(([z, w]) => [-z, w]);
    const half = (z) => lookup(long, -z, 1);
    const loaf = (rows, cols, top, bottom, fat, color) => put(rows, cols, (u, v) => {
      const z = lerp(-0.066, 0.168, u);
      const a = v * TAU;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const [hi, lo] = [top(z), bottom];
      return new Vector3(Math.sign(c) * Math.abs(c) ** 0.6 * (half(z) + fat) + side * 0.012 * step(0.02, 0.14, z), lerp(lo, hi, 0.5 + 0.5 * Math.sign(s) * Math.abs(s) ** 0.6), z);
    }, color);
    loaf(9, 12, () => 0.004, SOLE, 0.005, (u, v) => (Math.sin(v * TAU) > -0.35 && Math.sin(v * TAU) < 0.1 && Math.abs(Math.cos(v * TAU)) > 0.8 ? [0.5, 0.12, 0.13] : RUBBER));
    loaf(16, 16, (z) => lerp(0.105, 0.036, step(-0.005, 0.085, z)) * (1 - 0.6 * step(0.135, 0.17, z)), 0, 0, (u, v) => {
      const [z, s] = [lerp(-0.066, 0.168, u), Math.sin(v * TAU)];
      if (z > 0.115) return RUBBER;
      if (s > 0.75 && z > 0.01) return Math.sin(z * 260) > 0 ? RUBBER : [0.05, 0.05, 0.055];
      return CANVAS;
    });
  },
};
const STEELY = [0.4, 0.4, 0.41];

// The pieces a hide is stitched from, in order. Growing one is slow, so those that
// have been worn lately are kept: trying on a hat should not mean a new gator.
// Forty is every size of one gator and a slot or two besides, some 13 MB.
const grown = new Map();
const piece = (key, detail, make) => {
  const kept = grown.get(key);
  grown.delete(key);
  if (!kept && grown.size >= 40) grown.delete(grown.keys().next().value);
  const skin = kept || new Skin(detail);
  if (!kept) make(skin);
  grown.set(key, kept || skin.pack());
  return grown.get(key);
};

// `bones` says which bone holds what, and `weightAt(z, s)` which of them hold the
// spine; everything is modelled in the pose the bones are in now. `key` names
// what each part was made from, so that the same is only made once. Nothing tall
// grows on the `bare` stretch of back, because something is lying on it.
export function buildHide(detail, shape, key, {
  weightAt, lids, legs, bare, ...bones
}) {
  const of = (name, by, make) => piece(`${name} ${by} ${detail}`, detail, make);
  return stitch([
    of('trunk', key.body, (skin) => trunk(skin, shape.body, weightAt)),
    of('skull', key.head, (skin) => {
      skull(skin, shape.head, bones);
      sockets(skin, shape.head, bones.head, lids);
    }),
    of('plates', `${key.body} ${bare}`, (skin) => armour(skin, shape.body, weightAt, bare)),
    of('arms', key.arms, (skin) => legs.slice(0, 2).forEach((leg) => limb(skin, leg, shape.arms))),
    of('legs', key.legs, (skin) => legs.slice(2).forEach((leg) => limb(skin, leg, shape.legs))),
  ]);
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
// How much of the ink shows at a point of the hide, laid out flat: `q` runs round
// the body from the spine and along it, in metres, or round and along a limb.
const MARKS = `
        float marked(vec3 at, vec2 tile, bool limb) {
          float a = limb ? (tile.x - 0.225) * 3.5 : atan(at.x, at.y - 0.13);
          vec2 q = limb ? vec2(tile.x * 0.36, tile.y * 0.24) : vec2(a * 0.17, at.z);
          float top = limb ? 1.0 : smoothstep(2.5, 1.5, abs(a));
          vec2 n = q * marks.y;
          if (marks.x < 1.5) { // tiger: wavering rings that thin out down the sides
            float wave = sin(n.y * (limb ? 1.5 : 1.0) + sin(abs(q.x) * 21.0 + q.y * 5.0) * 0.9);
            return smoothstep(0.0, 0.18, wave - 0.1 - 0.75 * smoothstep(0.6, 2.3, abs(a))) * top;
          }
          if (marks.x < 2.5) { // dots, every other row shifted
            n.x += mod(floor(n.y), 2.0) * 0.5;
            return smoothstep(0.34, 0.29, length(fract(n) - 0.5));
          }
          if (marks.x < 3.5) { // blotches
            float w = sin(n.x * 1.3 + sin(n.y * 0.9) * 1.7) + sin(n.y * 1.1 + sin(n.x * 1.7 + 2.0) * 1.3) + 0.35 * sin(n.x * 3.1 + n.y * 2.3);
            return smoothstep(0.25, 0.34, w - marks.z);
          }
          if (marks.x < 4.5) { // checks
            vec2 c = fract(n * 0.5) - 0.5;
            return smoothstep(-0.003, 0.003, c.x * c.y);
          }
          if (marks.x < 5.5) { // a skeleton, as on a cheap costume
            if (limb) return smoothstep(0.62, 0.5, abs(a - 1.0)) * smoothstep(0.1, 0.2, abs(fract(tile.y * 1.2) - 0.5));
            if (at.z > 0.5) return smoothstep(0.42, 0.46, at.z) * smoothstep(-0.1, 0.5, at.y - 0.05);
            float bead = abs(sin(n.y * 1.6));
            float spine = smoothstep(0.02, 0.014, abs(q.x) * (at.z < -0.45 ? 0.6 : 1.0) - 0.022 * bead);
            float rib = at.z < 0.3 && at.z > -0.3 ? smoothstep(0.25, 0.42, sin((q.y + abs(q.x) * 0.35) * 82.0)) * smoothstep(0.4, 0.34, abs(q.x)) : 0.0;
            return max(spine, rib) * top;
          }
          return smoothstep(0.35, 0.6, sin(n.y + sin(a * 2.0) * 0.4)) * marks.z * (limb ? 0.6 : 1.0); // the bands of a hatchling
        }`;
const xyz = (v) => `vec3(${[v.x, v.y, v.z].map((n) => n.toFixed(4)).join(', ')})`;

// `gaze` is where the eyes are looking (across, up) and how wide the pupils are.
// `marks` is the pattern on the hide: which, its scale, its ink and an amount of it.
export function hideMaterial(eye, { iris = [[0.66, 0.42, 0.05], [0.24, 0.25, 0.035]], glow, marks: [pattern, scale, ink, much] = ['none', 1, [0, 0, 0], 0] } = {}) {
  const gaze = { value: new Vector3(0, 0, 0.13) };
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: DoubleSide });
  if (glow) material.emissive.setRGB(...glow);
  const own = {
    tHide: { value: scales() }, gaze, irisIn: { value: new Color(...iris[0]) }, irisOut: { value: new Color(...iris[1]) },
    eyeAt: { value: new Vector3(...eye.at) }, marks: { value: new Vector3(PATTERNS.indexOf(pattern), scale, much) }, ink: { value: new Color(...ink) },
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
        uniform vec3 eyeAt;
        uniform vec3 marks;
        uniform vec3 ink;
        const vec3 eyeWay = ${xyz(EYE)};
        ${MARKS}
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
        if (marks.x > 0.5 && !eyeball && vRegion.y > -0.5) diffuseColor.rgb = mix(diffuseColor.rgb, ink, marked(vBind, vTile, vRegion.w > 0.2));
        if (eyeball) diffuseColor.rgb = irisAt(vBind);
        else diffuseColor.rgb *= mix(1.0, (0.3 + 0.92 * hide.b) * (0.8 + 0.42 * hide.a), min(1.0, worn1)) / max(1.0, worn1);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(0.24, mix(0.72, 0.4, hide.b), min(1.0, worn1));
        if (eyeball) roughnessFactor = 0.05;
        else if (vRegion.y < -1.5) roughnessFactor = 0.8;`)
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
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        if (!eyeball) reflectedLight.directDiffuse += seep(normal, geometryViewDir, vec3(0.2, 0.22, 0.07), slight(normalize(vNormal), vViewPosition)) * diffuseColor.rgb * RECIPROCAL_PI;`)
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
