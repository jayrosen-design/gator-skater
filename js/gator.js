// The alligator and its board. The body is one skinned mesh lofted along the
// spine; the legs are solved with inverse kinematics so the feet really kick.
import {
  Bone, BufferAttribute, BufferGeometry, CanvasTexture, Color, Euler, Group, Mesh, MeshStandardMaterial, Quaternion,
  Matrix4, Skeleton, SkinnedMesh, SRGBColorSpace, Vector3, DoubleSide,
} from '../vendor/three.module.min.js';
import { Batch } from './batch.js';
import { mulberry } from './textures.js';

const DECK = 0.135; // deck height above the wheels' contact point
const SCALE = 1.2;
const FLOOR = -DECK + 0.018;
const TAU = Math.PI * 2;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);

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
  [0.68, 0.17, 0.085, 0.06, 0.07], [0.58, 0.16, 0.118, 0.085, 0.095], [0.46, 0.15, 0.142, 0.1, 0.118],
  [0.32, 0.146, 0.176, 0.118, 0.138], [0.14, 0.146, 0.2, 0.132, 0.145], [-0.06, 0.146, 0.206, 0.134, 0.146],
  [-0.26, 0.144, 0.19, 0.126, 0.142], [-0.42, 0.14, 0.158, 0.114, 0.128], [-0.56, 0.136, 0.124, 0.106, 0.11],
  [-0.76, 0.132, 0.1, 0.098, 0.094], [-0.98, 0.128, 0.078, 0.086, 0.08], [-1.2, 0.124, 0.056, 0.072, 0.066],
  [-1.42, 0.12, 0.037, 0.056, 0.05], [-1.62, 0.117, 0.021, 0.037, 0.034], [-1.78, 0.115, 0.009, 0.018, 0.018],
  [-1.86, 0.114, 0.002, 0.004, 0.004],
];
// z, half width, height above the mouth line, depth of the lower jaw.
const HEAD = [
  [1.115, 0.012, 0.01, 0.006], [1.1, 0.054, 0.026, 0.02], [1.06, 0.08, 0.039, 0.03], [1, 0.09, 0.044, 0.034],
  [0.92, 0.093, 0.05, 0.037], [0.84, 0.098, 0.056, 0.042], [0.76, 0.114, 0.078, 0.048], [0.69, 0.13, 0.098, 0.054],
  [0.6, 0.14, 0.108, 0.06], [0.52, 0.128, 0.104, 0.062], [0.46, 0.1, 0.09, 0.05],
];
const MOUTH = 0.142;

const DARK = [0.075, 0.088, 0.05];
const MID = [0.19, 0.2, 0.095];
const SIDE = [0.34, 0.33, 0.16];
const PALE = [0.86, 0.76, 0.5];
const PINK = [0.75, 0.27, 0.22];
const IVORY = [1.05, 0.95, 0.72];
const CLAW = [0.05, 0.045, 0.035];
const mixColor = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t, 0, 1)));

const bump = (x, w) => Math.exp(-(x * x) / (w * w));

const bodySurface = (z, a) => {
  const s = Math.sin(a);
  const c = Math.cos(a);
  const w = lookup(BODY, z, 2);
  const h = s > 0 ? lookup(BODY, z, 3) : lookup(BODY, z, 4);
  return new Vector3(
    w * Math.sign(c) * Math.abs(c) ** 0.85,
    lookup(BODY, z, 1) + h * Math.sign(s) * Math.abs(s) ** (s > 0 ? 0.95 : 0.62),
    z,
  );
};

const headSurface = (z, a) => {
  const w = lookup(HEAD, z, 1);
  const h = lookup(HEAD, z, 2);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const x = w * Math.sign(c) * Math.abs(c) ** 0.8;
  let y = MOUTH + h * s ** 0.72;
  // Raised eye sockets, nostrils and the ridges running down the snout.
  y += 0.044 * bump(z - 0.735, 0.05) * bump(Math.abs(x) - 0.064, 0.03) * s;
  y += 0.014 * bump(z - 1.055, 0.024) * bump(Math.abs(x) - 0.024, 0.02) * s;
  y += 0.008 * bump(Math.abs(x) - 0.05, 0.014) * s * bump(z - 0.88, 0.11);
  y -= 0.012 * bump(x, 0.03) * bump(z - 0.74, 0.05);
  // The wavy lip line of a real gator.
  y += (1 - s) * 0.009 * Math.sin((z - 0.6) * 24);
  return new Vector3(x, y, z);
};

const jawSurface = (z, a) => {
  const w = lookup(HEAD, z, 1) * 0.955;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const y = MOUTH - 0.004 - lookup(HEAD, z, 3) * s ** 0.6 + (1 - s) * 0.009 * Math.sin((z - 0.6) * 24);
  return new Vector3(w * Math.sign(c) * Math.abs(c) ** 0.8, y, z);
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
    this.index = [];
  }

  vertex(p, n, uv, color, [i, j = 0, w = 0]) {
    this.position.push(p.x, p.y, p.z);
    this.normal.push(n.x, n.y, n.z);
    this.uv.push(uv[0], uv[1]);
    this.color.push(...color);
    this.joints.push(i, j, 0, 0);
    this.weights.push(1 - w, w, 0, 0);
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
        const { uv, color, bones } = attributes(u, v, p);
        this.vertex(p, n, uv, color, bones);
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

  // Flat-shaded convex polygon, both windings accepted: faces away from `from`.
  facet(points, from, color, bones) {
    const n = points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).normalize();
    const mid = points.reduce((s, p) => s.add(p), new Vector3()).divideScalar(points.length);
    const list = n.dot(mid.sub(from)) < 0 ? points.slice().reverse() : points;
    if (list !== points) n.negate();
    const ids = list.map((p) => this.vertex(p, n, [0.02, 0.02], color, bones));
    for (let i = 2; i < ids.length; i += 1) this.index.push(ids[0], ids[i - 1], ids[i]);
  }

  cone(base, dir, radius, length, color, bones, sides = 5) {
    const u = new Vector3(dir.y, dir.z, dir.x).cross(dir).normalize();
    const v = dir.clone().cross(u);
    const tip = base.clone().addScaledVector(dir, length);
    const ring = Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * TAU;
      return base.clone().addScaledVector(u, Math.cos(a) * radius).addScaledVector(v, Math.sin(a) * radius);
    });
    ring.forEach((p, i) => this.facet([p, ring[(i + 1) % sides], tip], base, color, bones));
  }

  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.normal), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.color), 3));
    g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(this.joints), 4));
    g.setAttribute('skinWeight', new BufferAttribute(new Float32Array(this.weights), 4));
    g.setIndex(this.index);
    return g;
  }
}

const basisX = new Vector3();
const basisY = new Vector3();
const basisM = new Matrix4();
// Rotation whose +z is `dir` and whose +y leans towards `up`.
const aim = (dir, up, out) => {
  basisX.crossVectors(up, dir);
  if (basisX.lengthSq() < 1e-8) basisX.set(1, 0, 0);
  basisX.normalize();
  basisY.crossVectors(dir, basisX);
  basisM.makeBasis(basisX, basisY, dir);
  return out.setFromRotationMatrix(basisM);
};

const LEGS = [
  {
    name: 'fl', side: 1, front: true, pair: 0,
  },
  {
    name: 'fr', side: -1, front: true, pair: 0.5,
  },
  {
    name: 'bl', side: 1, front: false, pair: 0.5,
  },
  {
    name: 'br', side: -1, front: false, pair: 0,
  },
];

// A board for the crowd: one mesh, no graphic.
export function plainBoard(paint = '#b14a5f') {
  const b = new Batch();
  const tone = new Color(paint);
  const at = (i, k, y) => {
    const z = -0.5 + i / 10;
    const w = 0.14 * Math.sqrt(Math.max(0.02, 1 - Math.max(0, (Math.abs(z) - 0.33) / 0.17) ** 2.4));
    return [k * w, DECK - 0.102 + Math.max(0, (Math.abs(z) - 0.34) / 0.16) ** 1.5 * 0.055 + y, z];
  };
  for (let i = 0; i < 10; i += 1) {
    b.poly([at(i, -1, 0.013), at(i + 1, -1, 0.013), at(i + 1, 1, 0.013), at(i, 1, 0.013)], [0.045, 0.045, 0.05]);
    b.poly([at(i, 1, 0), at(i + 1, 1, 0), at(i + 1, -1, 0), at(i, -1, 0)], [tone.r, tone.g, tone.b]);
    [1, -1].forEach((k) => {
      const q = [at(i, k, 0), at(i + 1, k, 0), at(i + 1, k, 0.013), at(i, k, 0.013)];
      b.poly(k > 0 ? q.reverse() : q, [0.6, 0.4, 0.22]);
    });
  }
  [0.31, -0.31].forEach((z) => {
    b.box(-0.075, -0.04, z - 0.03, 0.075, 0.034, z + 0.03, [0.2, 0.21, 0.23], { bottom: true });
    [1, -1].forEach((k) => b.tube([[k * 0.09, -0.052, z, 0.038], [k * 0.137, -0.052, z, 0.038]], 9, [0.62, 0.55, 0.42]));
  });
  const mesh = b.mesh(new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
  mesh.frustumCulled = false;
  return mesh;
}

// `look` makes a relative: `tone` recolours the hide, `glow` lifts it out of the
// dark, `paint` and `word` do the deck, and `lite` is a model with a third of
// the triangles in two draw calls, for when there are a dozen of them.
const HIDES = {}; // the geometry is slow to build and the same for everyone
export class Gator {
  constructor(tex, look = {}) {
    this.look = look;
    this.root = new Group();
    this.root.scale.setScalar(SCALE);
    this.tilt = new Group();
    this.root.add(this.tilt);
    this.buildBones();
    this.buildSkin(tex);
    this.buildBoard(tex);
    this.time = 0;
    this.pose = {
      lift: 0,
      push: 0,
      tuck: 0,
      plant: 0,
      wide: 0,
      pitch: 0,
      roll: 0,
      jaw: 0,
      chest: 0,
      head: 0,
      headPitch: 0,
      tailLift: 0,
      tailCurl: 0,
      sway: 0,
      boardPitch: 0,
      boardRoll: 0,
      arch: 0,
      grabL: 0,
      grabR: 0,
      brake: 0,
    };
    this.feet = LEGS.map(() => new Vector3());
  }

  bone(name, parent, x, y, z) {
    const b = new Bone();
    b.name = name;
    b.userData.index = this.bones.length;
    b.userData.origin = new Vector3(x, y, z);
    b.position.set(x, y, z);
    if (parent) {
      b.position.sub(parent.userData.origin);
      parent.add(b);
    }
    this.bones.push(b);
    this[name] = b;
    return b;
  }

  buildBones() {
    this.bones = [];
    const body = this.bone('body', null, 0, 0.13, -0.08);
    const chest = this.bone('chest', body, 0, 0.135, 0.18);
    const neck = this.bone('neck', chest, 0, 0.15, 0.44);
    const head = this.bone('head', neck, 0, 0.16, 0.58);
    this.bone('jaw', head, 0, 0.135, 0.56);
    const hips = this.bone('hips', body, 0, 0.13, -0.3);
    this.tail = [];
    let parent = hips;
    [-0.52, -0.74, -0.96, -1.18, -1.4, -1.6].forEach((z, i) => {
      parent = this.bone(`tail${i}`, parent, 0, 0.128, z);
      this.tail.push(parent);
    });
    // Stops along the spine used to weight the loft.
    this.stops = [
      [0.58, this.head], [0.44, neck], [0.18, chest], [-0.08, body], [-0.3, hips],
      ...this.tail.map((b, i) => [[-0.52, -0.74, -0.96, -1.18, -1.4, -1.6][i], b]),
    ];
    this.legs = LEGS.map((spec) => {
      const { side, front, name } = spec;
      const lengths = front ? [0.19, 0.19] : [0.21, 0.2];
      const at = front ? new Vector3(side * 0.13, 0.13, 0.33) : new Vector3(side * 0.115, 0.125, -0.37);
      const upper = this.bone(`${name}Upper`, front ? chest : hips, at.x, at.y, at.z);
      const lower = this.bone(`${name}Lower`, upper, at.x, at.y, at.z + lengths[0]);
      const foot = this.bone(`${name}Foot`, lower, at.x, at.y, at.z + lengths[0] + lengths[1]);
      return {
        ...spec, upper, lower, foot, lengths, home: new Vector3(side * 0.37, FLOOR, at.z),
      };
    });
  }

  weightAt(z) {
    const { stops } = this;
    for (let i = 0; i < stops.length; i += 1) {
      const [edge, b] = stops[i];
      const blend = 0.085;
      if (z > edge + blend) return [b.userData.index];
      if (z > edge - blend && i + 1 < stops.length) {
        const next = stops[i + 1][1];
        return [b.userData.index, next.userData.index, ease((edge + blend - z) / (blend * 2))];
      }
    }
    return [stops[stops.length - 1][1].userData.index];
  }

  // Two-bone IK in rig space. `toe` is the way the foot points.
  solveLeg(leg, target, toe, toeUp) {
    const {
      upper, lower, foot, lengths: [a, b], side,
    } = leg;
    const { parent } = upper;
    const rigInv = Gator.m1.copy(this.rig.matrixWorld).invert();
    const hipM = Gator.m2.multiplyMatrices(rigInv, parent.matrixWorld);
    const hipQ = Gator.q1.setFromRotationMatrix(Gator.m3.extractRotation(hipM));
    const hip = Gator.v1.copy(upper.position).applyMatrix4(hipM);
    const dir = Gator.v2.copy(target).sub(hip);
    const dist = clamp(dir.length(), Math.abs(a - b) + 0.03, a + b - 0.004);
    dir.normalize();
    // Elbows and knees bend up and out, as a sprawling reptile's do.
    const pole = Gator.v3.set(side * 0.55, 1, leg.front ? -0.25 : 0.25);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const cos = clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1);
    const sin = Math.sqrt(1 - cos * cos);
    const d1 = Gator.v4.copy(dir).multiplyScalar(cos).addScaledVector(pole, sin);
    const elbow = Gator.v5.copy(hip).addScaledVector(d1, a);
    const d2 = Gator.v6.copy(hip).addScaledVector(dir, dist).sub(elbow).normalize();
    const w1 = aim(d1, pole, Gator.q2);
    const w2 = aim(d2, pole, Gator.q3);
    const w3 = aim(toe, toeUp, Gator.q4);
    upper.quaternion.copy(hipQ.invert()).multiply(w1);
    lower.quaternion.copy(w1).invert().multiply(w2);
    foot.quaternion.copy(w2).invert().multiply(w3);
  }

  buildSkin(tex) {
    const { lite, tone, glow } = this.look;
    const key = lite ? 'lite' : 'full';
    if (!HIDES[key]) HIDES[key] = this.buildHide(lite ? 0.5 : 1);
    this.rig = new Group();
    this.rig.add(this.body);
    this.strike();
    const material = new MeshStandardMaterial({
      vertexColors: true, map: tex.scales.map, normalMap: tex.scales.normalMap, roughness: 0.46, side: DoubleSide,
    });
    if (glow) material.emissive.setRGB(...glow);
    material.normalScale.set(0.85, 0.85);
    // Wet back: the sky catches every edge of it, so the gator always stands out.
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.2);
        float upward = saturate((vec4(normal, 0.0) * viewMatrix).y * 0.7 + 0.45);
        outgoingLight += (diffuseColor.rgb * 1.3 + vec3(0.05, 0.045, 0.03)) * rim * upward * (ambientLightColor + 1.1);
        #include <opaque_fragment>`);
    };
    let geometry = HIDES[key];
    if (tone) {
      geometry = geometry.clone();
      const { array } = geometry.attributes.color;
      for (let i = 0; i < array.length; i += 3) array.set(tone(array.subarray(i, i + 3)), i);
    }
    const mesh = new SkinnedMesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.add(this.body);
    mesh.bind(new Skeleton(this.bones));
    this.rig = mesh;
    this.tilt.add(mesh);
    if (!lite) this.buildEyes();
  }

  // The pose the skin is modelled in.
  strike() {
    this.rig.updateMatrixWorld(true);
    this.legs.forEach((leg) => {
      this.solveLeg(leg, leg.home, new Vector3(leg.side * 0.55, 0, 0.83), new Vector3(0, 1, 0));
    });
    this.rig.updateMatrixWorld(true);
  }

  buildHide(detail) {
    const skin = new Skin(detail);
    const uvOf = (p, a) => [a * 0.9, p.z * 2.6];

    // Trunk and tail.
    skin.sheet(84, 28, (u, v) => bodySurface(lerp(0.68, -1.86, u), v * TAU - Math.PI / 2), (u, v, p) => {
      const a = v * TAU - Math.PI / 2;
      const s = Math.sin(a);
      const band = Math.sin(p.z * 19 + Math.sin(a * 3) * 0.7) * 0.5 + 0.5;
      const tail = clamp((-p.z - 0.35) * 1.6, 0, 1);
      let color = mixColor(SIDE, MID, (s + 0.15) * 2.4);
      color = mixColor(color, DARK, (s - 0.25) * 1.9);
      color = mixColor(color, SIDE, band ** 3 * (0.22 + tail * 0.5) * (1 - Math.max(0, s) * 0.5));
      color = mixColor(color, PALE, (-s - 0.28) * 4 * (1 - tail * 0.35));
      return { uv: uvOf(p, a / 1.57), color, bones: this.weightAt(p.z) };
    });

    const head = [this.head.userData.index];
    const jaw = [this.jaw.userData.index];
    skin.sheet(40, 26, (u, v) => headSurface(lerp(0.46, 1.115, u), v * Math.PI), (u, v, p) => {
      const s = Math.sin(v * Math.PI);
      let color = mixColor(SIDE, DARK, (s - 0.1) * 1.7);
      color = mixColor(color, PALE, (0.3 - s) * 2);
      return { uv: [v * 1.5, p.z * 3.4], color, bones: head };
    });
    skin.sheet(26, 16, (u, v) => jawSurface(lerp(0.46, 1.112, u), v * Math.PI), (u, v, p) => {
      const s = Math.sin(v * Math.PI);
      return { uv: [v * 1.4, p.z * 3], color: mixColor(SIDE, PALE, s * 2.4), bones: jaw };
    }, true);
    // Palate, floor of the mouth and tongue.
    const inside = (table, k, y) => (u, v) => {
      const z = lerp(0.52, 1.1, u);
      return new Vector3((v * 2 - 1) * lookup(HEAD, z, 1) * k, y + 0.009 * Math.sin((z - 0.6) * 24) * Math.abs(v * 2 - 1), z);
    };
    const flesh = (bones) => () => ({ uv: [0.02, 0.02], color: PINK, bones });
    skin.sheet(14, 6, inside(HEAD, 0.93, MOUTH + 0.004), flesh(head), true);
    skin.sheet(14, 6, inside(HEAD, 0.9, MOUTH - 0.008), flesh(jaw));
    skin.sheet(10, 6, (u, v) => {
      const z = lerp(0.6, 0.98, u);
      const w = 0.045 * Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 4));
      const x = (v * 2 - 1);
      return new Vector3(x * w, MOUTH - 0.004 + 0.016 * (1 - x * x) * Math.sin(u * Math.PI) ** 0.4, z);
    }, () => ({ uv: [0.02, 0.02], color: [0.85, 0.36, 0.3], bones: jaw }));

    // Teeth: uppers overlap the lower lip, lowers sit just inside.
    const rand = mulberry(8);
    [[headSurface, 17, -1, head, 0.99], [jawSurface, 15, 1, jaw, 0.86]].forEach(([surface, n, way, bones, inset]) => {
      for (let i = 0; i < n; i += 1) {
        const z = lerp(0.68, 1.088, i / (n - 1));
        const size = 0.55 + 0.45 * Math.abs(Math.sin(i * 1.9)) + rand() * 0.12;
        [0.02, Math.PI - 0.02].forEach((a) => {
          const p = surface(z, a);
          p.x *= inset;
          p.y -= way * 0.004;
          const lean = new Vector3(Math.sign(p.x) * 0.16, way, 0.05).normalize();
          skin.cone(p, lean, 0.0075 * size, 0.03 * size, IVORY, bones, 5);
        });
      }
    });

    // Osteoderms: keeled plates down the back, merging into the tail crest.
    const plate = (z, a, len, width, height) => {
      const e = 0.01;
      const p = bodySurface(z, a);
      const around = bodySurface(z, a + e).sub(bodySurface(z, a - e)).normalize();
      const along = bodySurface(z + e, a).sub(bodySurface(z - e, a)).normalize();
      const n = along.clone().cross(around).normalize();
      if (n.y < 0) n.negate();
      const at = (i, j, k) => p.clone().addScaledVector(along, i * len * 0.5)
        .addScaledVector(around, j * width * 0.5).addScaledVector(n, k);
      const deep = p.clone().addScaledVector(n, -0.03);
      const base = [at(1, -1, -0.004), at(1, 1, -0.004), at(-1, 1, -0.004), at(-1, -1, -0.004)];
      const front = at(0.35, 0, height * 0.75);
      const back = at(-0.75, 0, height);
      const bones = this.weightAt(z);
      const tone = mixColor(DARK, MID, 0.25 + rand() * 0.45);
      const lit = mixColor(tone, SIDE, 0.45);
      skin.facet([base[0], base[3], back, front], deep, tone, bones);
      skin.facet([base[1], base[2], back, front], deep, tone, bones);
      skin.facet([base[0], base[1], front], deep, lit, bones);
      skin.facet([base[2], base[3], back], deep, lit, bones);
    };
    for (let r = 0; r < 19; r += 1) {
      const z = 0.44 - r * 0.056;
      const cols = r < 3 ? 4 : 6;
      const w = lookup(BODY, z, 2);
      for (let c = 0; c < cols; c += 1) {
        const k = (c - (cols - 1) / 2) / (cols / 2);
        plate(z, Math.PI / 2 - k * 0.98, 0.05, w * 0.36, 0.015 + 0.007 * (1 - Math.abs(k)));
      }
    }
    for (let r = 0; r < 13; r += 1) {
      const z = -0.64 - r * 0.052;
      const k = 0.5 - r * 0.03;
      [k, -k].forEach((o) => plate(z, Math.PI / 2 + o, 0.052, 0.022, 0.034 + r * 0.0012));
    }
    for (let r = 0; r < 10; r += 1) plate(-1.31 - r * 0.05, Math.PI / 2, 0.052, 0.016, 0.05 - r * 0.0028);

    // Legs are modelled in place, from the bone frames.
    this.rig = new Group();
    this.rig.add(this.body);
    this.strike();
    this.legs.forEach((leg) => this.buildLeg(skin, leg));
    if (detail < 1) {
      [1, -1].forEach((k) => {
        const orb = (x, y, z, r, color) => skin.sheet(12, 14, (u, v) => {
          const a = u * Math.PI;
          const b = v * TAU;
          return new Vector3(x + Math.sin(a) * Math.cos(b) * r, y + Math.cos(a) * r, z + Math.sin(a) * Math.sin(b) * r);
        }, () => ({ uv: [0.02, 0.02], color, bones: head }), true);
        orb(k * 0.081, 0.24, 0.742, 0.0225, [0.75, 0.45, 0.05]);
        orb(k * 0.094, 0.241, 0.746, 0.0135, [0.005, 0.005, 0.005]);
      });
    }
    return skin.geometry();
  }

  buildLeg(skin, leg) {
    const thick = leg.front ? 0.86 : 1.12;
    const tone = (s, k) => mixColor(mixColor(MID, DARK, (s - 0.1) * 1.4), SIDE, k - s * 0.4);
    const limb = (boneA, boneB, length, r0, r1, bulge, blendEnd) => {
      const m = boneA.matrixWorld;
      skin.sheet(14, 12, (u, v) => {
        const a = v * TAU;
        const z = lerp(-r0 * 0.7, length + r1 * 0.75, u);
        // Rounded at both ends, so bent elbows and knees stay closed.
        const round = Math.min(1, Math.sqrt(Math.max(0.02, u * 5)), Math.sqrt(Math.max(0.04, (1.02 - u) * 6)));
        const r = (lerp(r0, r1, u) + bulge * Math.sin(u * Math.PI)) * round;
        return new Vector3(Math.cos(a) * r * 1.08, Math.sin(a) * r, z).applyMatrix4(m);
      }, (u, v) => {
        const s = Math.sin(v * TAU);
        const w = blendEnd ? ease(clamp((u - 0.72) / 0.28, 0, 1)) * 0.6 : 0;
        return { uv: [v * 1.6, u * 0.75], color: tone(s, 0.35), bones: [boneA.userData.index, boneB.userData.index, w] };
      });
    };
    limb(leg.upper, leg.lower, leg.lengths[0], 0.062 * thick, 0.04 * thick, 0.012, true);
    limb(leg.lower, leg.foot, leg.lengths[1], 0.043 * thick, 0.026 * thick, 0.008, true);

    const m = leg.foot.matrixWorld;
    const bones = [leg.foot.userData.index];
    skin.sheet(7, 10, (u, v) => {
      const a = v * TAU;
      const w = 0.026 + 0.026 * Math.sin(u * 2.1);
      const h = 0.022 * (1 - u * 0.45);
      const z = lerp(-0.026, 0.074, u);
      const round = u < 0.15 ? Math.sqrt(u / 0.15 + 0.02) : 1;
      return new Vector3(Math.cos(a) * w * round * thick, Math.sin(a) * h * round, z).applyMatrix4(m);
    }, (u, v) => ({ uv: [v, u * 0.4], color: tone(Math.sin(v * TAU), 0.2), bones }));
    const toes = leg.front ? 5 : 4;
    for (let t = 0; t < toes; t += 1) {
      const k = (t / (toes - 1)) * 2 - 1;
      const spread = k * 0.62;
      const len = (0.058 - Math.abs(k) * 0.012) * thick;
      const from = new Vector3(k * 0.038 * thick, 0.002, 0.056 - Math.abs(k) * 0.012);
      const dir = new Vector3(Math.sin(spread), -0.12, Math.cos(spread)).normalize();
      skin.sheet(4, 6, (u, v) => {
        const a = v * TAU;
        const r = 0.0125 * thick * (1 - u * 0.4);
        return from.clone().addScaledVector(dir, u * len)
          .add(new Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.9, 0)).applyMatrix4(m);
      }, (u, v) => ({ uv: [v * 0.3, u * 0.3], color: tone(Math.sin(v * TAU), 0.25), bones }));
      const tip = from.clone().addScaledVector(dir, len * 0.94).applyMatrix4(m);
      const out = dir.clone().add(new Vector3(0, -0.35, 0)).normalize().transformDirection(m);
      skin.cone(tip, out, 0.0088 * thick, 0.026 * thick, CLAW, bones, 5);
    }
  }

  buildEyes() {
    const eyes = new Batch();
    const pupils = new Batch();
    const lids = new Batch();
    const ball = (batch, c, r, sx, sy, sz, color, from = 0, to = 1) => {
      const at = (i, j) => {
        const th = lerp(from, to, i / 8) * Math.PI;
        const ph = (j / 10) * TAU;
        return [c[0] + Math.sin(th) * Math.cos(ph) * r * sx, c[1] + Math.cos(th) * r * sy, c[2] + Math.sin(th) * Math.sin(ph) * r * sz];
      };
      for (let i = 0; i < 8; i += 1) {
        for (let j = 0; j < 10; j += 1) batch.poly([at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], color);
      }
      // Round normals instead of flat ones.
      for (let i = batch.normal.length - 960; i < batch.normal.length; i += 3) {
        const n = [sx, sy, sz].map((k, a) => (batch.position[i + a] - c[a]) / (k * k));
        const len = Math.hypot(...n);
        n.forEach((v, a) => {
          batch.normal[i + a] = v / len;
        });
      }
    };
    const o = this.head.userData.origin;
    [1, -1].forEach((k) => {
      const c = [k * 0.081 - o.x, 0.24 - o.y, 0.742 - o.z];
      ball(eyes, c, 0.0205, 1, 1, 1, [0.5, 0.27, 0.025]);
      ball(pupils, [c[0] + k * 0.0165, c[1] + 0.002, c[2] + 0.005], 0.0125, 0.42, 1.05, 0.36, [0.005, 0.005, 0.005]);
      ball(lids, [c[0] - k * 0.002, c[1] + 0.003, c[2]], 0.0245, 1, 1, 1.2, DARK.map((v) => v * 0.8), 0, 0.42);
    });
    const gloss = new MeshStandardMaterial({
      vertexColors: true, roughness: 0.08, envMapIntensity: 1.6, side: DoubleSide,
    });
    const matte = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: DoubleSide });
    [[eyes, gloss], [pupils, gloss], [lids, matte]].forEach(([batch, material]) => {
      const mesh = new Mesh(batch.geometry(), material);
      mesh.frustumCulled = false;
      this.head.add(mesh);
    });
  }

  buildBoard(tex) {
    this.boardPivot = new Group();
    this.boardPivot.position.y = 0.09;
    this.tilt.add(this.boardPivot);
    if (this.look.lite) {
      this.boardPivot.add(plainBoard(this.look.paint));
      return;
    }
    const half = 0.5;
    const width = (z) => 0.14 * Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(z) - 0.33) / (half - 0.33)) ** 2.4));
    const height = (x, z) => DECK - 0.09 - 0.012 + Math.max(0, (Math.abs(z) - 0.34) / 0.16) ** 1.5 * 0.055 + 0.35 * x * x;
    const deck = (batch, y, up) => {
      const rows = 30;
      const at = (i, j) => {
        const z = lerp(-half, half, i / rows);
        const x = (j / 6 - 0.5) * 2 * width(z);
        return [x, height(x, z) + y, z];
      };
      const uv = (i, j) => {
        const p = at(i, j);
        return [p[0] / 0.28 + 0.5, p[2] + 0.5];
      };
      for (let i = 0; i < rows; i += 1) {
        for (let j = 0; j < 6; j += 1) {
          const ids = up ? [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] : [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
          batch.poly(ids.map((c) => at(...c)), 1, ids.map((c) => uv(...c)));
        }
      }
      return at;
    };
    const top = new Batch();
    deck(top, 0.012, true);
    const under = new Batch();
    deck(under, 0, false);
    const edge = new Batch();
    for (let i = 0; i < 30; i += 1) {
      [1, -1].forEach((k) => {
        const z0 = lerp(-half, half, i / 30);
        const z1 = lerp(-half, half, (i + 1) / 30);
        const x0 = k * width(z0);
        const x1 = k * width(z1);
        const pts = [
          [x0, height(x0, z0), z0], [x1, height(x1, z1), z1],
          [x1, height(x1, z1) + 0.012, z1], [x0, height(x0, z0) + 0.012, z0],
        ];
        edge.poly(k > 0 ? pts.reverse() : pts, [0.72, 0.46, 0.24]);
      });
    }
    const metal = [0.2, 0.21, 0.23];
    [0.31, -0.31].forEach((z) => {
      edge.box(-0.042, 0.004, z - 0.06, 0.042, 0.036, z + 0.06, [0.05, 0.05, 0.06], { bottom: true });
      edge.box(-0.075, -0.04, z - 0.022, 0.075, 0.006, z + 0.022, metal, { bottom: true });
      edge.tube([[-0.13, -0.052, z, 0.012], [0.13, -0.052, z, 0.012]], 8, metal);
      edge.box(-0.02, -0.05, z - 0.02, 0.02, -0.005, z + 0.02, metal, { bottom: true });
      [1, -1].forEach((k) => {
        edge.tube([[k * 0.095, -0.052, z, 0.038], [k * 0.137, -0.052, z, 0.038]], 14, [0.62, 0.55, 0.42]);
        edge.tube([[k * 0.137, -0.052, z, 0.014], [k * 0.14, -0.052, z, 0.014]], 8, [0.1, 0.1, 0.1]);
      });
    });
    const art = document.createElement('canvas');
    art.width = 128;
    art.height = 512;
    const g = art.getContext('2d');
    // Old pink paint over checks, with the middle ground away by rails.
    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 4; x += 1) {
        g.fillStyle = (x + y) % 2 ? '#211d1c' : '#d9ccb0';
        g.fillRect(x * 32, y * 32, 32, 32);
      }
    }
    const { paint = '#b14a5f', word = 'CHOMP' } = this.look;
    g.fillStyle = paint;
    g.fillRect(0, 96, 128, 320);
    g.save();
    g.translate(64, 256);
    g.rotate(-Math.PI / 2);
    g.scale(1, -1); // the deck is seen from below
    g.font = '84px "Rubik Distressed", Impact, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 14;
    g.lineJoin = 'round';
    g.strokeStyle = '#211d1c';
    g.strokeText(word, 0, 4, 300);
    g.fillStyle = '#e6dac0';
    g.fillText(word, 0, 4, 300);
    g.restore();
    g.fillStyle = 'rgba(150, 112, 74, .8)';
    for (let i = 0; i < 70; i += 1) g.fillRect(20 + ((i * 37) % 88), 180 + ((i * 53) % 150), 10 + ((i * 17) % 34), 1.6);
    const graphic = new CanvasTexture(art);
    graphic.colorSpace = SRGBColorSpace;
    graphic.anisotropy = 4;
    [
      [top, new MeshStandardMaterial({ map: tex.grip, roughness: 0.95 })],
      [under, new MeshStandardMaterial({ map: graphic, roughness: 0.35 })],
      [edge, new MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.15 })],
    ].forEach(([batch, material]) => {
      const mesh = batch.mesh(material);
      mesh.frustumCulled = false;
      this.boardPivot.add(mesh);
    });
  }

  // Where each foot wants to be, in rig space.
  footTarget(leg, i, sk, out) {
    const { pose } = this;
    const { side, front } = leg;
    const z0 = leg.home.z;
    // Coasting: legs draped over the deck, toes just off the ground.
    out.set(side * 0.31, -0.045 + Math.sin(this.time * 3 + i) * 0.006, z0 + (front ? 0.02 : -0.1));

    if (pose.push > 0.01) {
      const phase = (sk.pushPhase + leg.pair) % 1;
      let z;
      let y = FLOOR;
      let x = 0.36;
      if (phase < 0.5) z = lerp(0.17, -0.19, phase * 2);
      else {
        const u = (phase - 0.5) * 2;
        z = lerp(-0.19, 0.17, ease(u));
        y += Math.sin(u * Math.PI) * 0.115;
        x -= Math.sin(u * Math.PI) * 0.05;
      }
      Gator.v7.set(side * x, y, z0 + z);
      out.lerp(Gator.v7, pose.push);
    }
    if (pose.plant > 0.01) {
      Gator.v7.set(side * 0.35, FLOOR, z0 + (front ? 0.06 : -0.02));
      out.lerp(Gator.v7, pose.plant);
    }
    if (pose.brake > 0.01) {
      Gator.v7.set(side * 0.33, FLOOR, z0 + (front ? 0.21 : 0.12));
      out.lerp(Gator.v7, pose.brake);
    }
    if (pose.tuck > 0.01) {
      Gator.v7.set(side * 0.33, 0.06, z0 + (front ? 0.12 : -0.17));
      out.lerp(Gator.v7, pose.tuck);
    }
    if (pose.wide > 0.01) {
      const tip = side * (sk.balance || 0) * 0.12;
      Gator.v7.set(side * 0.42, 0.13 + tip + Math.sin(this.time * 11 + i * 2) * 0.012, z0 + (front ? 0.1 : -0.1));
      out.lerp(Gator.v7, pose.wide);
    }
    const grab = side > 0 ? pose.grabL : pose.grabR;
    if (front && grab > 0.01) {
      Gator.v7.set(side * 0.15, -0.012, 0.12);
      out.lerp(Gator.v7, grab);
    }
  }

  update(sk, dt) {
    this.time += dt;
    const { pose, time } = this;
    const { trick, mode } = sk;
    const air = mode === 'air';
    const bail = mode === 'bail';
    const grabbing = trick && trick.type === 'grab' ? trick.def.pose : null;
    const flipping = trick && trick.type === 'flip';
    const rolling = trick && trick.type === 'special';
    const crouch = sk.input.jump && !air && !bail ? 1 : 0;
    const style = sk.grind ? sk.grind.style : '';
    const nose = style === 'nose';
    const tail = style === 'tail' || sk.manual;

    const set = (key, value, rate = 14) => {
      pose[key] = damp(pose[key], value, rate, dt);
    };
    set('push', sk.pushing && !crouch ? 1 : 0, 10);
    set('plant', crouch, 16);
    set('brake', sk.braking && mode === 'ground' ? 1 : 0, 12);
    set('tuck', air && !flipping ? 1 : 0, 14);
    set('wide', flipping || rolling || mode === 'grind' || sk.manual || bail ? 1 : 0, 14);
    set('lift', flipping ? 0.24 * Math.sin(Math.min(1, trick.t / trick.duration) * Math.PI) : 0, 30);
    set('grabL', grabbing === 'melon' || grabbing === 'method' ? 1 : 0, 18);
    set('grabR', grabbing === 'indy' || grabbing === 'method' ? 1 : 0, 18);
    set('arch', { method: -0.55, chomp: 0.5, tail: -0.2 }[grabbing] || (crouch ? 0.12 : 0) + (air ? -0.08 : 0), 12);
    set('roll', { indy: 0.62, melon: -0.62, method: -0.25 }[grabbing] || 0, 10);
    set('pitch', { chomp: -0.75, tail: 0.5, method: -0.3 }[grabbing] || 0, 10);
    set('jaw', (grabbing === 'chomp' && trick.t < 0.16) || rolling || bail ? 0.72
      : Math.max(0, Math.sin(time * 0.9) - 0.93) * 3 + (sk.speed > 12 ? 0.16 : 0.015), 16);
    set('head', -sk.steer * 0.34, 9);
    set('headPitch', grabbing === 'chomp' ? 0.75 : (crouch ? 0.05 : -0.2) + (air ? 0.12 : 0), 12);
    set('chest', -sk.steer * 0.2 + Math.sin(sk.pushPhase * TAU) * 0.13 * pose.push, 12);
    set('tailCurl', grabbing === 'tail' ? 1 : 0, 12);
    set('tailLift', air ? 0.16 : (tail && -0.1) || (crouch ? 0.14 : 0.035), 8);
    set('sway', mode === 'grind' || sk.manual ? sk.balance * 0.5 : -sk.steer * 0.17, 9);
    set('boardRoll', mode === 'ground' && !sk.manual ? sk.steer * 0.15 : (mode === 'grind' && sk.balance * 0.34) || 0, 12);
    set('boardPitch', (tail && -0.27 + sk.balance * 0.1) || (nose && 0.24) || (air && sk.airTime < 0.16 && sk.jumped ? -0.42 : 0), tail || nose ? 16 : 12);

    // Whole-body attitude, pivoting on whichever truck is down.
    const pitch = pose.boardPitch + pose.pitch;
    const pivot = pitch < 0 ? -0.31 : 0.31;
    const { tilt, rig } = this;
    tilt.rotation.set(pitch, sk.switchYaw, pose.boardRoll + pose.roll, 'YXZ');
    tilt.position.set(0, 0, 0);
    if (!air) {
      Gator.v7.set(0, 0, pivot).applyEuler(Gator.e1.set(pitch, 0, 0));
      tilt.position.set(0, -Gator.v7.y, 0);
    }
    if (rolling) {
      const spin = ease(Math.min(1, trick.t / trick.duration)) * TAU * 2;
      tilt.rotation.z += spin;
      tilt.position.x = Math.sin(spin) * 0.24;
      tilt.position.y = 0.24 - Math.cos(spin) * 0.24;
    }

    // The board spins under the gator during flips.
    const board = this.boardPivot;
    if (flipping) {
      const k = ease(Math.min(1, trick.t / trick.duration));
      const [x, y, z] = trick.def.turns;
      board.rotation.set(-x * TAU * k, y * TAU * k, z * TAU * k);
      board.position.y = 0.09 - Math.sin(k * Math.PI) * 0.05;
    } else {
      board.rotation.set(0, 0, 0);
      board.position.set(0, 0.09, 0);
    }
    rig.position.set(0, DECK + pose.lift, 0);
    rig.rotation.set(0, 0, 0);
    if (bail) this.tumble(sk.bailTime, board, rig);

    // Spine, head and tail.
    const wave = (k, speed) => Math.sin(time * speed - k * 0.75);
    const wag = pose.push * 0.13 + (bail ? 0.4 : 0) + 0.03 + (air ? 0.09 : 0);
    this.body.rotation.set(-pose.arch * 0.2, 0, 0);
    this.chest.rotation.set(pose.arch * 0.55, pose.chest, 0);
    this.hips.rotation.set(-pose.arch * 0.45, -pose.chest * 0.8, 0);
    this.neck.rotation.set(pose.headPitch * 0.5, pose.head * 0.5, 0);
    this.head.rotation.set(pose.headPitch * 0.5 - pose.jaw * 0.32, pose.head * 0.5 + wave(3, 2.1) * 0.03, pose.head * -0.2);
    this.jaw.rotation.x = pose.jaw * 0.75;
    this.tail.forEach((b, i) => {
      const curl = pose.tailCurl * (i < 1 ? -0.2 : 0.52);
      const side = pose.sway * (0.6 + i * 0.12) + wave(i, pose.push > 0.3 ? 9 : 4) * wag * (0.6 + i * 0.12);
      b.rotation.set(pose.tailLift * (i < 3 ? 1 : -0.45) + curl, side * (1 - pose.tailCurl), 0);
    });

    this.root.updateMatrixWorld(true);
    this.legs.forEach((leg, i) => {
      const target = Gator.v8;
      this.footTarget(leg, i, sk, target);
      if (this.primed) this.feet[i].lerp(target, 1 - Math.exp(-28 * dt));
      else this.feet[i].copy(target);
      const planted = Math.max(pose.push, pose.plant, pose.brake);
      const toe = Gator.v9.set(leg.side * lerp(0.75, 0.42, planted), lerp(-0.28, 0, planted), leg.front ? 0.8 : 0.62).normalize();
      this.solveLeg(leg, Gator.v10.copy(this.feet[i]).sub(Gator.v11.set(0, pose.lift * 0.5, 0)), toe, Gator.v12.set(leg.side * 0.1, 1, 0.15).normalize());
    });
    this.primed = true;
  }

  // Bail: the board shoots out, the gator rolls onto its back and rights itself.
  tumble(t, board, rig) {
    const over = ease(clamp(t * 2.6, 0, 1)) * Math.PI;
    const back = ease(clamp((t - 0.95) / 0.32, 0, 1)) * Math.PI;
    const roll = over + back;
    const home = ease(clamp((t - 1.12) / 0.22, 0, 1));
    rig.rotation.set(Math.sin(t * 7) * 0.12 * (1 - home), Math.sin(t * 5) * 0.35 * (1 - home), roll);
    rig.position.set(
      Math.sin(roll) * 0.2,
      lerp(0.01, DECK, home) + 0.15 * (1 - Math.cos(roll)) + Math.abs(Math.sin(t * 6)) * 0.16 * Math.exp(-t * 3),
      0,
    );
    const slide = (1 - Math.exp(-t * 3)) * (1 - home);
    board.position.set(slide * 0.7, 0.09 + Math.abs(Math.sin(t * 9)) * 0.22 * Math.exp(-t * 4), slide * 1.5);
    board.rotation.set(0, t * 7 * (1 - home) * Math.exp(-t * 1.2), Math.sin(t * 8) * Math.exp(-t * 3) * 2);
  }
}

// Scratch objects for the solver, so posing never allocates.
['m1', 'm2', 'm3'].forEach((k) => {
  Gator[k] = new Matrix4();
});
['q1', 'q2', 'q3', 'q4'].forEach((k) => {
  Gator[k] = new Quaternion();
});
for (let i = 1; i <= 12; i += 1) Gator[`v${i}`] = new Vector3();
Gator.e1 = new Euler();
