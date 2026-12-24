// Things a gator can wear: hats, faces, necks and backs. All of it is one skinned
// mesh on the gator's own bones, plus a few extra bones for whatever hangs loose.
import {
  Matrix4, MeshStandardMaterial, DoubleSide, SkinnedMesh, Vector3,
} from '../vendor/three.module.min.js';
import {
  EYE, Skin, bodySurface, clamp, ease, headSurface, lerp, stitch,
} from './hide.js';

const TAU = Math.PI * 2;
const UP = Math.PI / 2;
const V = (x, y, z) => new Vector3(x, y, z);
const Z = V(0, 0, 1);
const Y = V(0, 1, 0);
const shade = (c, k) => c.map((v) => v * k);
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t, 0, 1)));
const pow = (v, e) => Math.sign(v) * Math.abs(v) ** e;

// Everything has been in a locker for years.
const INK = [0.018, 0.017, 0.019];
const BONE = [0.72, 0.65, 0.5];
const RED = [0.42, 0.055, 0.05];
const PINK = [0.6, 0.13, 0.2];
const MUSTARD = [0.58, 0.32, 0.045];
const TEAL = [0.05, 0.24, 0.24];
const DENIM = [0.075, 0.13, 0.22];
const MOSS = [0.12, 0.17, 0.05];
const ORANGE = [0.75, 0.17, 0.02];
const STRAW = [0.62, 0.42, 0.16];
const LEATHER = [0.13, 0.055, 0.025];
const GOLD = [0.9, 0.5, 0.07];
const STEEL = [0.45, 0.45, 0.46];

// How shiny a thing is, and how much of a metal.
const CLOTH = [0.95, 0];
const HARD = [0.45, 0];
const GLOSS = [0.1, 0];
const METAL = [0.34, 0.6];

// Makes shapes in the space of `matrix`, held by `bones`: a list as in hide.js, or
// a function of the point that gives one.
class Kit {
  constructor(detail) {
    this.skin = new Skin(detail);
    this.on(new Matrix4(), [0]);
    this.finish = CLOTH;
  }

  on(matrix, bones = this.bones) {
    this.matrix = matrix;
    this.bones = bones;
    return this;
  }

  sheet(rows, cols, surface, color) {
    const { matrix, bones, finish } = this;
    this.skin.sheet(rows, cols, (u, v) => surface(u, v).applyMatrix4(matrix), (u, v, p) => ({
      color: typeof color === 'function' ? color(u, v, p) : color, bones: typeof bones === 'function' ? bones(p) : bones, region: [...finish, 0, 0],
    }));
  }

  // A box, a ball or anything between: `square` is how round its plan and its
  // outline are, from 0.15 for a box to 1 for a ball.
  lump([x, y, z], [rx, ry, rz], color, [plan, side] = [1, 1], [rows, cols] = [8, 12]) {
    this.sheet(rows, cols, (u, v) => {
      const a = (clamp(u, 0.004, 0.996) - 0.5) * Math.PI;
      const flat = Math.cos(a) ** side;
      return V(x + rx * flat * pow(Math.cos(v * TAU), plan), y + ry * pow(Math.sin(a), side), z + rz * flat * pow(Math.sin(v * TAU), plan));
    }, color);
  }

  // Turned on a lathe about y: [radius, height] pairs.
  turn(profile, color, cols = 16, rows = profile.length * 2 - 2) {
    this.sheet(rows, cols, (u, v) => {
      const i = Math.min(profile.length - 2, Math.floor(u * (profile.length - 1)));
      const t = u * (profile.length - 1) - i;
      const r = lerp(profile[i][0], profile[i + 1][0], t);
      return V(Math.sin(v * TAU) * r, lerp(profile[i][1], profile[i + 1][1], t), Math.cos(v * TAU) * r);
    }, color);
  }

  // A rope, strap or bar along `path`. `flat` is how thick it is one way for its
  // width the other; `ref` is any direction it never runs in.
  tube(path, radius, color, {
    rows = 12, cols = 6, flat = 1, ref = Z,
  } = {}) {
    const r = typeof radius === 'function' ? radius : () => radius;
    this.sheet(rows, cols, (u, v) => {
      const way = path(Math.min(1, u + 0.01)).sub(path(Math.max(0, u - 0.01))).normalize();
      const out = ref.clone().cross(way).normalize();
      const over = way.clone().cross(out);
      return path(u).addScaledVector(out, Math.cos(v * TAU) * r(u) * flat).addScaledVector(over, Math.sin(v * TAU) * r(u));
    }, color);
  }
}

// Where things go on this particular head and body.
class Fit {
  constructor(gator) {
    const { head, body } = gator.shape;
    this.gator = gator;
    this.head = head;
    this.body = body;
    const { eye } = head;
    this.eye = { at: V(...eye.at), size: eye.size };
    const at = (b) => [b.userData.index];
    this.bones = { head: at(gator.head), neck: at(gator.neck), body: at(gator.body) };
    this.along = (p) => gator.weightAt(p.z, 1);
    // A hat sits behind the eyes, whatever their size, and is as wide as the skull.
    const z = eye.at[2] - eye.size * 1.3 - 0.1;
    this.wide = (headSurface(head, 0.6, 0).x / 0.162) * 1.1;
    this.seat = new Matrix4().makeRotationX(-0.1).scale(V(this.wide, this.wide, this.wide)).setPosition(0, headSurface(head, z, UP).y - 0.012, z);
    this.tip = headSurface(head, 1.085, UP);
    // A big head reaches back over its own neck.
    this.nape = Math.max(0, head.scale - 1.07) * 0.13;
  }

  skull(z, a, lift) {
    const p = headSurface(this.head, z, a);
    return p.add(V(Math.cos(a) * lift, Math.sin(a) * lift, 0));
  }

  trunk(z, a, lift) {
    return bodySurface(this.body, z, a).add(V(Math.cos(a) * lift, Math.sin(a) * lift, 0));
  }

  // Round the neck: from the nape down and forward to the throat, clear of the deck.
  loop(a, lift) {
    return this.trunk(0.485 - 0.075 * Math.sin(a), a, lift + this.nape);
  }

  top(z) {
    return bodySurface(this.body, z, UP).y;
  }

  // The highest the back gets between two points, for things that do not bend.
  crest(from, to) {
    let y = 0;
    for (let i = 0; i <= 8; i += 1) y = Math.max(y, this.top(lerp(from, to, i / 8)));
    return y;
  }
}

const place = (x, y, z, rx = 0, ry = 0, rz = 0) => new Matrix4().makeRotationY(ry).multiply(new Matrix4().makeRotationX(rx)).multiply(new Matrix4().makeRotationZ(rz)).setPosition(x, y, z);
// Facing the way an eye looks, `far` in front of it.
const before = ({ eye }, side, far, spread = 0.62) => {
  const way = EYE.clone().multiply(V(side * spread, 0.6, 1)).normalize();
  const across = Y.clone().cross(way).normalize();
  return new Matrix4().makeBasis(across, way.clone().cross(across), way)
    .setPosition(eye.at.clone().multiply(V(side, 1, 1)).addScaledVector(way, eye.size * far));
};

const strap = (kit, fit, z, color, width = 0.014) => {
  kit.on(new Matrix4(), fit.along);
  kit.tube((t) => fit.trunk(z, UP + t * TAU, 0.012), width, color, { rows: 30, cols: 4, flat: 0.35 });
};

// Each piece is `make(kit, fit, joints)`. Loose ones first add `joints(bone, fit)`
// and then swing them in `move(joints, now)`.
const HATS = {
  cap: {
    make(kit) {
      const cloth = (u, v) => (Math.abs(((v * 6) % 1) - 0.5) > 0.47 ? shade(RED, 0.5) : shade(RED, 0.8 + 0.3 * u));
      kit.turn([[0.112, 0], [0.114, 0.03], [0.1, 0.066], [0.066, 0.092], [0.001, 0.102]], cloth, 24, 9);
      kit.lump([0, 0.103, 0], [0.012, 0.007, 0.012], BONE, [1, 1], [4, 6]);
      // The gap over the strap is at the front, because the peak is not.
      kit.tube((t) => V(Math.cos(t * Math.PI) * 0.045, 0.012 + Math.sin(t * Math.PI) * 0.045, Math.sqrt(0.0128 - (Math.cos(t * Math.PI) * 0.045) ** 2) - Math.sin(t * Math.PI) * 0.006), 0.0035, shade(RED, 0.45), { ref: Y });
      kit.tube((t) => V((t - 0.5) * 0.09, 0.012, Math.sqrt(0.0135 - ((t - 0.5) * 0.09) ** 2)), 0.008, INK, { rows: 6, cols: 4, flat: 0.4, ref: Y });
      kit.sheet(8, 12, (u, v) => {
        const x = (v * 2 - 1);
        const out = 0.105 + u * 0.125 * Math.sqrt(1 - x * x * 0.86);
        return V(x * 0.096, 0.03 - 0.03 * x * x + u * 0.026, -Math.sqrt(Math.max(0, 1 - (x * 0.8) ** 2)) * out);
      }, (u) => (u > 0.86 ? shade(BONE, 0.7) : shade(DENIM, 0.7 + u * 0.4)));
    },
  },
  beanie: {
    make(kit) {
      const knit = (v) => 1 + 0.022 * Math.cos(v * TAU * 22);
      kit.sheet(12, 44, (u, v) => {
        const r = 0.114 * Math.cos(u * UP) ** 0.62 * knit(v);
        return V(Math.sin(v * TAU) * r, 0.02 + u * 0.135, Math.cos(v * TAU) * r - 0.07 * u * u);
      }, (u) => (u > 0.3 && u < 0.5 ? shade(BONE, 0.8) : shade(MUSTARD, 0.75 + u * 0.35)));
      kit.sheet(6, 44, (u, v) => {
        const a = u * TAU;
        const r = (0.114 + Math.cos(a) * 0.011) * knit(v + 0.02);
        return V(Math.sin(v * TAU) * r, 0.024 + Math.sin(a) * 0.026, Math.cos(v * TAU) * r);
      }, (u) => shade(MUSTARD, 0.62 + 0.2 * Math.sin(u * TAU)));
    },
  },
  helmet: {
    make(kit, fit) {
      kit.finish = HARD;
      const shell = shade(TEAL, 1.5);
      kit.sheet(14, 32, (u, v) => {
        const r = 0.128 * Math.cos(u * UP) ** 0.55;
        return V(Math.sin(v * TAU) * r, u * 0.112 + 0.008, Math.cos(v * TAU) * r * 1.14 - 0.012);
      }, (u, v) => {
        const scuff = Math.sin(v * 61 + u * 9) * Math.sin(v * 23 - u * 31); // what the kerbs have taken off
        return mix(shell, BONE, scuff * 3 - 2.2);
      });
      [[0, 0.1], [0.04, 0.086], [-0.04, 0.086], [0.078, 0.04], [-0.078, 0.04]].forEach(([x, y]) => [0.045, -0.06].forEach((z) => {
        kit.lump([x * 1.08, y + 0.014 - Math.abs(z) * 0.12, z], [0.011, 0.012, 0.03], INK, [0.7, 0.8], [4, 8]);
      }));
      kit.turn([[0.128, 0.018], [0.135, 0.01], [0.128, 0.001]], INK, 24, 4);
      kit.on(new Matrix4(), fit.bones.head);
      kit.finish = CLOTH;
      kit.tube((t) => {
        const a = lerp(0.95, -Math.PI - 0.95, t);
        const p = fit.trunk(0.52, a, 0.018 + fit.nape * 0.3);
        return V(p.x, p.y, 0.52 + 0.06 * Math.max(0, Math.sin(a)));
      }, 0.009, INK, { rows: 26, cols: 4, flat: 0.4 });
    },
  },
  cone: {
    make(kit, fit) {
      kit.on(fit.seat.clone().multiply(place(0, 0.01, -0.005, -0.1, 0.3, 0.12)));
      kit.finish = HARD;
      kit.lump([0, 0.004, 0], [0.118, 0.012, 0.118], shade(ORANGE, 0.8), [0.25, 0.4], [5, 16]);
      kit.turn([[0.084, 0.012], [0.02, 0.27], [0.012, 0.275], [0.008, 0.25]], (u, v, p) => {
        const h = (u * 3 < 1 ? u * 3 : 1);
        const band = (h > 0.34 && h < 0.52) || (h > 0.66 && h < 0.8);
        return shade(band ? BONE : ORANGE, 0.82 + 0.18 * Math.sin(v * 31 + p.y * 60));
      }, 18, 33);
    },
  },
  mohawk: {
    make(kit, fit) {
      kit.on(new Matrix4(), fit.bones.head);
      const from = fit.eye.at.z - fit.eye.size * 0.4;
      for (let i = 0; i < 11; i += 1) {
        const k = i / 10;
        const z = lerp(from, 0.44, k);
        const root = z > 0.5 ? headSurface(fit.head, z, UP) : V(0, Math.max(fit.top(z), headSurface(fit.head, 0.5, UP).y - 0.01), z);
        const tall = 0.19 * Math.sin(lerp(0.75, 2.5, k)) ** 0.7;
        const lean = lerp(0.35, -0.75, k);
        const side = (i % 2 ? 1 : -1) * 0.02;
        kit.sheet(6, 8, (u, v) => {
          const r = (1 - u ** 1.6) * (1 + 0.5 * Math.sin(u * 3));
          return root.clone().add(V(Math.sin(v * TAU) * 0.012 * r + side * u * u, u * tall - 0.012, Math.cos(v * TAU) * 0.026 * r + lean * tall * u));
        }, (u) => mix(INK, mix(PINK, [0.85, 0.3, 0.36], u), u * 2.6 - 0.25));
      }
    },
  },
  straw: {
    make(kit, fit) {
      kit.on(fit.seat.clone().multiply(place(0, 0.012, 0, -0.09)));
      const weave = (u, v) => shade(STRAW, 0.72 + 0.2 * Math.sin(u * 60) + 0.16 * Math.sin(v * 190));
      kit.sheet(12, 48, (u, v) => {
        const a = v * TAU;
        const front = Math.cos(a);
        // Somebody has had a bite out of the brim, and now it clears the eyes.
        const bite = ease(clamp((front - 0.55) / 0.2, 0, 1));
        const far = lerp(0.235 + 0.008 * Math.sin(a * 17) + 0.006 * Math.sin(a * 41), 0.122 + 0.012 * Math.abs(Math.sin(a * 7)), bite);
        const r = lerp(0.1, far, u);
        return V(Math.sin(a) * r, 0.012 - u * 0.03 * (1 - bite) + 0.022 * u * Math.cos(a * 2 + 0.6) - u * u * 0.02, front * r);
      }, weave);
      kit.turn([[0.108, 0.008], [0.106, 0.05], [0.094, 0.1], [0.06, 0.122], [0.001, 0.112]], (u, v) => (u < 0.3 ? shade(RED, 0.8 + 0.2 * Math.sin(v * 40)) : weave(u, v)), 24, 14);
    },
  },
  crown: {
    make(kit, fit) {
      kit.on(fit.seat.clone().multiply(place(0.018, 0.012, 0, -0.08, 0.2, -0.16)));
      kit.finish = METAL;
      const N = 7;
      kit.sheet(9, 56, (u, v) => {
        const a = v * TAU;
        const tooth = 1 - Math.abs(((v * N) % 1) * 2 - 1);
        const which = Math.floor(v * N);
        const tall = 0.045 + 0.09 * tooth;
        const over = which === 3 ? Math.max(0, u - 0.45) * 0.13 * tooth : 0; // one point has been sat on
        const r = 0.1 + u * 0.016 + over;
        return V(Math.sin(a) * r, u * tall - over * 0.75, Math.cos(a) * r);
      }, (u, v) => shade(GOLD, 0.7 + 0.25 * Math.sin(v * 50) * Math.sin(u * 9) + 0.15 * u));
      kit.finish = CLOTH;
      kit.turn([[0.104, 0.006], [0.098, 0.05], [0.06, 0.072], [0.001, 0.078]], (u, v) => shade(RED, 0.8 + 0.25 * Math.cos(v * TAU * 7)), 28, 8);
      kit.finish = METAL;
      kit.turn([[0.1, 0.0], [0.109, 0.006], [0.109, 0.016], [0.101, 0.022]], shade(GOLD, 0.6), 28, 5);
      kit.finish = GLOSS;
      for (let i = 0; i < N; i += 1) {
        const a = ((i + 0.5) / N) * TAU;
        kit.lump([Math.sin(a) * 0.106, 0.035, Math.cos(a) * 0.106], [0.011, 0.011, 0.011], [RED, TEAL, PINK][i % 3], [1, 1], [4, 6]);
      }
    },
  },
  propeller: {
    joints: (bone, fit) => {
      const [x, y, z] = [0, 0.135, 0].map((v) => v * fit.wide);
      const hub = V(x, y, z).applyMatrix4(new Matrix4().makeRotationX(-0.1)).add(V(0, fit.seat.elements[13], fit.seat.elements[14]));
      return [bone('propeller', fit.gator.head, hub.x, hub.y, hub.z)];
    },
    make(kit, fit, [spinner]) {
      const PANELS = [RED, MUSTARD, shade(TEAL, 1.5), MUSTARD, RED, shade(TEAL, 1.5)];
      kit.turn([[0.112, 0], [0.114, 0.03], [0.1, 0.066], [0.066, 0.092], [0.001, 0.102]], (u, v) => shade(PANELS[Math.floor(v * 5.999)], 0.8 + 0.3 * u), 36, 9);
      kit.sheet(5, 10, (u, v) => {
        const x = (v * 2 - 1);
        return V(x * 0.08, 0.014 - 0.02 * x * x + u * 0.012, Math.sqrt(1 - (x * 0.72) ** 2) * (0.108 + u * 0.035));
      }, shade(RED, 0.7));
      kit.finish = METAL;
      kit.turn([[0.004, 0.09], [0.004, 0.142], [0.001, 0.146]], STEEL, 6, 4);
      kit.finish = HARD;
      kit.on(kit.matrix, [spinner.userData.index]);
      [1, -1].forEach((k) => kit.sheet(6, 8, (u, v) => {
        const a = v * TAU;
        const w = 0.03 * Math.sin(Math.min(1, u * 1.1 + 0.12) * Math.PI) ** 0.5;
        return V(k * u * 0.135, 0.136 + Math.cos(a) * 0.004 + k * Math.sin(a) * w * 0.35, Math.sin(a) * w);
      }, (u) => (u > 0.72 ? BONE : shade(MUSTARD, 1.1))));
    },
    move([spinner], { dt, flow, air }) {
      spinner.rotation.y += dt * (1.5 + flow * 22 + (air ? 9 : 0));
    },
  },
};

HATS.egg = {
  make(kit, fit) {
    // Never quite got out of it.
    kit.on(fit.seat.clone().multiply(place(0, 0, -0.012, -0.12, 0, 0.1)));
    kit.finish = HARD;
    const crack = (v) => 0.055 * Math.abs(((v * 9) % 1) * 2 - 1) + 0.02 * Math.sin(v * TAU * 4) - 0.035;
    [1, 0.955].forEach((k) => kit.sheet(10, 54, (u, v) => {
      const a = lerp(UP, 0, u);
      const y = Math.sin(a) * 0.15 * k - u ** 3 * crack(v);
      return V(Math.sin(v * TAU) * Math.cos(a) * 0.122 * k, y + 0.012, Math.cos(v * TAU) * Math.cos(a) * 0.132 * k);
    }, (u, v) => shade([0.78, 0.7, 0.55], (k < 1 ? 0.6 : 0.9) + 0.12 * Math.sin(v * 60 + u * 47) * Math.sin(v * 23 - u * 70))));
  },
};

// Two of whatever covers an eye, a bridge between them, and arms over the skull.
const frames = (kit, fit, [w, h, far], color, bar) => {
  const { eye } = fit;
  const { size: s } = eye;
  const inner = V(-w * s, 0.1 * s, 0).applyMatrix4(before(fit, 1, far));
  const outer = V(w * s, 0.3 * s, 0).applyMatrix4(before(fit, 1, far));
  kit.on(new Matrix4(), fit.bones.head);
  kit.tube((t) => V(lerp(inner.x, -inner.x, t), inner.y + 0.014 * Math.sin(t * Math.PI), inner.z + 0.008 * Math.sin(t * Math.PI)), bar, color, { rows: 6, cols: 5, ref: Y });
  const rest = fit.skull(0.545, 0.5, 0.006);
  [1, -1].forEach((k) => kit.tube((t) => {
    const x = Math.max(lerp(outer.x, rest.x, t), t < 0.7 ? eye.at.x + s * 1.35 * Math.sin(Math.min(1, t * 1.6 + 0.4) * Math.PI) ** 0.3 : 0);
    return V(k * x, lerp(outer.y, rest.y, t) + 0.008 * Math.sin(t * Math.PI), lerp(outer.z, rest.z, t));
  }, bar, color, { rows: 9, cols: 5, ref: Y, flat: 0.5 }));
};

const FACES = {
  shades: {
    make(kit, fit) {
      const { size: s } = fit.eye;
      [1, -1].forEach((k) => {
        kit.on(before(fit, k, 1.42), fit.bones.head);
        kit.finish = HARD;
        kit.lump([0, 0.06 * s, 0], [1.6 * s, 1.16 * s, 0.006], INK, [0.62, 0.5], [6, 20]);
        kit.finish = GLOSS;
        kit.lump([0, 0, 0.004], [1.34 * s, 0.94 * s, 0.0055], (u, v, p) => mix([0.012, 0.012, 0.016], [0.1, 0.06, 0.05], (p.y - fit.eye.at.y) * 14 + 0.3), [0.7, 0.5], [6, 20]);
      });
      kit.finish = HARD;
      frames(kit, fit, [1.52, 1, 1.42], INK, 0.0075);
    },
  },
  specs: {
    make(kit, fit) {
      const { size: s } = fit.eye;
      const card = shade(BONE, 1.15);
      [1, -1].forEach((k) => {
        kit.on(before(fit, k, 1.4), fit.bones.head);
        kit.finish = CLOTH;
        kit.lump([0, 0, 0], [1.6 * s, 1.2 * s, 0.004], card, [0.2, 0.3], [5, 20]);
        kit.finish = GLOSS;
        kit.lump([0, 0, 0.003], [1.2 * s, 0.82 * s, 0.004], k > 0 ? [0.55, 0.02, 0.025] : [0.01, 0.2, 0.42], [0.25, 0.3], [5, 20]);
      });
      kit.finish = CLOTH;
      frames(kit, fit, [1.5, 1, 1.4], card, 0.008);
    },
  },
  patch: {
    make(kit, fit) {
      const { eye } = fit;
      kit.on(before(fit, 1, 0, 1), fit.bones.head);
      kit.finish = HARD;
      kit.sheet(6, 16, (u, v) => {
        const a = u * 1.15;
        const r = eye.size * 1.42;
        return V(Math.sin(v * TAU) * Math.sin(a) * r * 1.05, Math.cos(v * TAU) * Math.sin(a) * r * (Math.cos(v * TAU) < 0 ? 1.2 : 1), Math.cos(a) * r);
      }, (u) => (u > 0.8 && u < 0.92 ? shade(BONE, 0.5) : INK));
      // One string over the top to the far side, one down behind the near eye.
      kit.on(new Matrix4(), fit.bones.head);
      const [far, near] = [eye.at.z - eye.size * 0.6, eye.at.z - eye.size * 1.5];
      kit.tube((t) => fit.skull(lerp(near, 0.56, t), lerp(1.0, Math.PI - 0.06, t), 0.008 + 0.01 * Math.sin(t * Math.PI)), 0.006, INK, { rows: 18, cols: 5, flat: 0.6 });
      kit.tube((t) => fit.skull(lerp(far, 0.6, t), lerp(0.5, 0.04, t), 0.008), 0.006, INK, { rows: 6, cols: 5, flat: 0.6, ref: Y });
    },
  },
  goggles: {
    make(kit, fit) {
      const { size: s, at } = fit.eye;
      const rubber = shade(ORANGE, 0.9);
      [1, -1].forEach((k) => {
        const turned = before(fit, k, 0, 1).multiply(new Matrix4().makeRotationX(UP)).scale(V(s, s, s));
        kit.on(turned, fit.bones.head);
        kit.finish = HARD;
        kit.turn([[1.42, 0.5], [1.52, 0.72], [1.46, 1.18], [1.3, 1.46], [1.12, 1.5]], rubber, 18, 8);
        kit.finish = GLOSS;
        kit.turn([[1.16, 1.47], [0.6, 1.53], [0.01, 1.55]], (u, v) => mix([0.02, 0.17, 0.26], [0.2, 0.42, 0.46], u * 0.6 + 0.5 * Math.max(0, Math.sin(v * TAU + 1))), 18, 4);
      });
      kit.on(new Matrix4(), fit.bones.head);
      kit.finish = CLOTH;
      const bridge = V(-1.2 * s, 0, 0).applyMatrix4(before(fit, 1, 1, 1));
      kit.tube((t) => V(lerp(bridge.x, -bridge.x, t), bridge.y + 0.01 * Math.sin(t * Math.PI), bridge.z), 0.008, rubber, { rows: 5, cols: 5, ref: Y });
      // The elastic goes right round the back of the skull.
      const start = headSurface(fit.head, at.z, 0.45);
      kit.tube((t) => {
        const a = lerp(0.42, Math.PI - 0.42, t);
        const back = Math.sin(t * Math.PI) ** 0.35;
        return fit.skull(lerp(start.z, 0.55, back), a, 0.009 + 0.008 * (1 - back));
      }, 0.013, (u) => (Math.sin(u * 90) > 0 ? shade(INK, 2) : rubber), { rows: 30, cols: 5, flat: 0.35 });
    },
  },
  peg: {
    make(kit, fit) {
      const { tip } = fit;
      const wood = (u, v) => shade([0.56, 0.36, 0.17], 0.82 + 0.18 * Math.sin(u * 30 + v * 5));
      kit.on(place(0, tip.y + 0.004, tip.z - 0.015, 0.75).scale(V(0.85, 0.85, 0.85)), fit.bones.head);
      kit.finish = CLOTH;
      // Pinched at the nose, open at the other end.
      [1, -1].forEach((k) => kit.sheet(10, 8, (u, v) => {
        const a = v * TAU;
        const x = 0.03 - 0.02 * Math.sin(u * 2.6) + Math.max(0, u - 0.5) * 0.075;
        return V(k * (x + pow(Math.cos(a), 0.4) * 0.009), -0.04 + u * 0.19, pow(Math.sin(a), 0.4) * 0.017 * (u < 0.02 || u > 0.98 ? 0.4 : 1));
      }, wood));
      kit.finish = METAL;
      kit.tube((t) => V(Math.cos(t * TAU * 3) * 0.018, 0.052 + Math.sin(t * TAU * 3) * 0.018, (t - 0.5) * 0.045), 0.0035, STEEL, { rows: 30, cols: 4 });
    },
  },
  tache: {
    make(kit, fit) {
      const { head, tip } = fit;
      const lip = headSurface(head, 1.1, 0.02);
      const hair = (u, v) => shade([0.1, 0.045, 0.02], 0.7 + 0.6 * Math.max(0, Math.sin(v * TAU * 4 + u * 5)));
      kit.on(place(0, lerp(lip.y, tip.y, 0.42), Math.max(lip.z, tip.z) + 0.022), fit.bones.head);
      kit.finish = CLOTH;
      const wide = 0.085 + lip.x * 0.9;
      const curl = (k) => (t) => V(k * (0.004 + wide * Math.sin(t * 2.1)), -0.03 * Math.sin(t * 2.8) + 0.075 * Math.max(0, t - 0.45) ** 1.1 * 2, 0.012 * Math.sin(t * 3) - 0.09 * t * t);
      const thick = (t) => 0.004 + 0.022 * Math.sin(Math.min(1, t * 1.25 + 0.22) * Math.PI) ** 0.9 * (1 - t * 0.3);
      [1, -1].forEach((k) => kit.tube(curl(k), thick, hair, { rows: 14, cols: 10 }));
    },
  },
  ring: {
    make(kit, fit) {
      const nose = headSurface(fit.head, 1.112, UP);
      kit.on(place(0, nose.y - 0.026, nose.z + 0.002, 0.3), fit.bones.head);
      kit.finish = METAL;
      kit.tube((t) => V(Math.sin(t * TAU) * 0.036, Math.cos(t * TAU) * 0.036, 0), 0.007, GOLD, { rows: 20, cols: 7 });
    },
  },
};

// Cloth in the wind: a run of joints that lift with speed, ripple, trail behind
// a turn and never fall into the back they lie on.
const stream = (joints, {
  time, flow, swing, heave,
}, lift, ripple) => joints.forEach((b, i) => {
  const wave = Math.sin(time * (5 + flow * 8) - i * 1.15);
  const up = flow * lift * (i < 2 ? 1 : 0.55) + wave * ripple * (0.12 + flow * 0.88) * (0.3 + i * 0.16) - heave[i][0] * 1.3;
  b.rotation.set(Math.max(i < 2 ? 0 : -0.2, up), swing[i][0] * 0.9 + Math.sin(time * 3.1 - i * 0.8) * 0.05 * flow, 0);
});

const NECKS = {
  chain: {
    joints: (bone, fit) => {
      const p = fit.loop(UP - 1.0, 0.03);
      return [bone('lock', fit.gator.neck, p.x, p.y, p.z)];
    },
    make(kit, fit, [lock]) {
      kit.finish = METAL;
      const N = 20;
      for (let i = 0; i < N; i += 1) {
        const a = UP + (i / N) * TAU;
        const p = fit.loop(a, 0.02);
        const next = fit.loop(a + 0.1, 0.02).sub(p).normalize();
        const out = V(Math.cos(a), Math.sin(a), 0);
        const side = next.clone().cross(out).normalize();
        kit.on(new Matrix4().makeBasis(next, i % 2 ? out : side, i % 2 ? side.clone().negate() : out).setPosition(p), fit.along(p));
        kit.tube((t) => V(Math.cos(t * TAU) * 0.037, Math.sin(t * TAU) * 0.022, 0), 0.0085, shade(STEEL, 0.8), { rows: 9, cols: 4 });
      }
      const { x, y, z } = lock.userData.origin;
      kit.on(place(x, y, z, 0, 0.9, -0.5), [lock.userData.index]);
      kit.tube((t) => V(Math.cos(t * Math.PI) * 0.019, Math.sin(t * Math.PI) * 0.026 - 0.014, 0), 0.0055, STEEL, { rows: 8, cols: 5 });
      kit.lump([0, -0.045, 0], [0.042, 0.04, 0.019], shade(GOLD, 0.62), [0.3, 0.3], [6, 12]);
      kit.finish = HARD;
      kit.lump([0, -0.046, 0.019], [0.007, 0.012, 0.002], INK, [1, 0.6], [4, 6]);
    },
    move([lock], { swing, heave }) {
      lock.rotation.set(clamp(heave[2][0] * 2.2, -0.9, 0.9), 0, clamp(swing[2][0] * 3, -0.9, 0.9));
    },
  },
  bandana: {
    make(kit, fit) {
      kit.on(new Matrix4(), fit.along);
      const print = (x, z) => (Math.sin(x * 105) * Math.sin(z * 105) > 0.52 ? BONE : RED);
      kit.tube((t) => fit.loop(UP + t * TAU, 0.014), 0.021, (u, v) => shade(RED, 0.65 + 0.35 * Math.sin(v * TAU + u * 40)), { rows: 32, cols: 6, flat: 0.6 });
      // The point hangs down the back, as on any outlaw riding away.
      kit.sheet(12, 14, (u, v) => {
        const a = UP - (v * 2 - 1) * lerp(1.15, 0.04, u);
        const flap = 0.02 + 0.03 * Math.sin(u * 4) * (0.6 + 0.4 * Math.sin(v * 9));
        const z = lerp(0.42, 0.02, u);
        return fit.trunk(z, a, flap + 0.03);
      }, (u, v, p) => ((v < 0.05 || v > 0.95) ? shade(BONE, 0.8) : print(p.x, p.z)));
      const p = fit.loop(-UP, 0.02);
      kit.lump([0, p.y, p.z], [0.03, 0.02, 0.025], shade(RED, 0.8), [1, 1], [5, 8]);
    },
  },
  bow: {
    make(kit, fit) {
      kit.on(new Matrix4(), fit.along);
      kit.tube((t) => fit.loop(UP + t * TAU, 0.009), 0.012, INK, { rows: 30, cols: 4, flat: 0.35 });
      // Done up behind, where people can see it.
      const p = fit.loop(UP, 0.03);
      const dots = (u, v) => (Math.sin(u * 19) * Math.sin(v * TAU * 4) > 0.55 ? BONE : shade(PINK, 0.75 + 0.35 * Math.cos(v * TAU)));
      kit.on(place(0, p.y + 0.012, p.z, -0.5), fit.along(p));
      [1, -1].forEach((k) => kit.sheet(9, 14, (u, v) => {
        const a = v * TAU;
        const open = 0.018 + 0.05 * Math.sin(Math.min(1, u * 1.15) * 1.75) ** 1.2;
        return V(k * (0.008 + u * 0.125), Math.sin(a) * open, Math.cos(a) * 0.022 * (1 - 0.45 * u) + 0.004 * Math.sin(v * 40));
      }, dots));
      kit.lump([0, 0, 0], [0.021, 0.026, 0.028], shade(PINK, 0.6), [0.7, 0.7], [6, 8]);
    },
  },
  cans: {
    make(kit, fit) {
      const cup = fit.loop(0.12, 0.035);
      kit.on(new Matrix4(), fit.bones.neck);
      kit.finish = HARD;
      const top = fit.loop(UP, 0.02);
      kit.tube((t) => {
        const a = t * Math.PI;
        return V(Math.cos(a) * cup.x, cup.y + Math.sin(a) ** 0.8 * (top.y - cup.y + 0.012), lerp(cup.z, top.z - 0.02, Math.sin(a)));
      }, (t) => 0.013 + 0.012 * Math.sin(t * Math.PI), INK, { rows: 24, cols: 6, flat: 0.45 });
      [1, -1].forEach((k) => {
        kit.on(place(k * cup.x, cup.y, cup.z, 0, 0, -k * UP), fit.bones.neck);
        kit.finish = CLOTH;
        kit.turn([[0.03, -0.024], [0.066, -0.024], [0.072, -0.01], [0.066, 0.002]], INK, 18, 6);
        kit.finish = HARD;
        kit.turn([[0.064, 0], [0.066, 0.02], [0.054, 0.034], [0.03, 0.036], [0.026, 0.03], [0.001, 0.03]], (u) => (u > 0.62 ? MUSTARD : shade(TEAL, 1.5)), 18, 12);
      });
    },
  },
  studs: {
    make(kit, fit) {
      kit.on(new Matrix4(), fit.along);
      kit.finish = HARD;
      kit.tube((t) => fit.loop(UP + t * TAU, 0.01), 0.03, shade(LEATHER, 0.4), { rows: 34, cols: 6, flat: 0.3 });
      kit.finish = METAL;
      for (let i = 0; i < 17; i += 1) {
        const a = UP + ((i - 8) / 17) * TAU * 0.86;
        const p = fit.loop(a, 0.014);
        const out = V(Math.cos(a), Math.sin(a), 0);
        kit.on(new Matrix4().makeBasis(Z, out, Z.clone().cross(out)).setPosition(p), fit.along(p));
        kit.turn([[0.021, 0], [0.018, 0.01], [0.001, 0.08]], STEEL, 7, 4);
      }
    },
  },
  scarf: {
    joints(bone, fit) {
      const at = [0.36, 0.2, 0.04, -0.12, -0.28].map((z) => fit.trunk(z, 1.12, 0.055));
      return at.reduce((chain, p, i) => [...chain, bone(`scarf${i}`, chain[i - 1] || fit.gator.neck, p.x, p.y, p.z)], []);
    },
    make(kit, fit, joints) {
      const wool = (k) => (Math.floor(k * 13) % 2 ? shade(BONE, 0.85) : shade(MOSS, 1.3));
      kit.on(new Matrix4(), fit.along);
      kit.tube((t) => fit.loop(UP + t * TAU, 0.026), (t) => 0.036 + 0.004 * Math.sin(t * 60), (u, v) => shade(wool(u * 1.5), 0.75 + 0.25 * Math.sin(v * TAU * 3)), { rows: 40, cols: 8, flat: 0.8 });
      // Knotted at the side, with one long end for the wind.
      const at = joints.map((j) => j.userData.origin);
      const spots = [...at, at[4].clone().add(V(0, 0.01, -0.17))];
      kit.on(new Matrix4(), (p) => {
        const k = clamp((at[0].z - p.z) / 0.16, 0, 4.999);
        const i = Math.floor(k);
        return [joints[Math.max(0, i - 1)].userData.index, joints[i].userData.index, clamp((k - i) * 2.5, 0, 1)];
      });
      kit.lump(at[0].toArray(), [0.046, 0.042, 0.048], shade(MOSS, 1.1), [1, 1], [6, 9]);
      kit.sheet(34, 10, (u, v) => {
        const k = Math.min(4.999, u * 5);
        const i = Math.floor(k);
        const p = spots[i].clone().lerp(spots[i + 1], k - i);
        const a = v * TAU;
        const fringe = u > 0.93 ? 0.72 + 0.28 * Math.cos(v * TAU * 4) : 1;
        return p.add(V(Math.cos(a) * 0.078 * fringe, Math.sin(a) * 0.011 + 0.008 * Math.sin(u * 21) - Math.cos(a) * 0.022, 0));
      }, (u, v) => shade(wool(u), 0.8 + 0.2 * Math.sin(v * TAU * 5)));
    },
    move(joints, now) {
      stream(joints, now, 0.11, 0.17);
    },
  },
  lei: {
    make(kit, fit) {
      kit.finish = CLOTH;
      const N = 15;
      const BLOOM = [PINK, [0.8, 0.68, 0.5], MUSTARD, [0.75, 0.24, 0.12]];
      for (let i = 0; i < N; i += 1) {
        const a = UP + (i / N) * TAU;
        const p = fit.loop(a, 0.026);
        const out = V(Math.cos(a), Math.sin(a), 0);
        kit.on(new Matrix4().makeBasis(Z, out, Z.clone().cross(out)).multiply(new Matrix4().makeRotationY(i * 1.3)).setPosition(p), fit.along(p));
        kit.sheet(4, 15, (u, v) => {
          const r = u * 0.068 * (0.62 + 0.38 * Math.abs(Math.cos(v * TAU * 2.5)));
          return V(Math.sin(v * TAU) * r, 0.014 + 0.03 * u * u - 0.02 * u, Math.cos(v * TAU) * r);
        }, (u) => mix(MUSTARD, BLOOM[i % 4], u * 3 - 0.4));
      }
      kit.on(new Matrix4(), fit.along);
      kit.tube((t) => fit.loop(UP + t * TAU, 0.014), 0.012, shade(MOSS, 1.4), { rows: 30, cols: 5 });
    },
  },
};

// `covers` is the stretch of back a thing lies on: nothing grows up through it.
const BACKS = {
  pack: {
    covers: [0.34, -0.16],
    make(kit, fit) {
      const CANVAS = shade(DENIM, 0.9);
      const y = fit.crest(0.22, -0.08) - 0.025;
      const bag = (color) => (u, v, p) => shade(color, 0.78 + 0.22 * Math.sin(p.z * 37 + p.x * 21) * Math.sin(p.y * 43));
      kit.on(place(0, y, 0.08), fit.along);
      kit.lump([0, 0.078, 0], [0.15, 0.092, 0.2], bag(CANVAS), [0.5, 0.45], [12, 20]);
      kit.lump([0, 0.1, -0.15], [0.112, 0.056, 0.085], bag(MUSTARD), [0.5, 0.5], [8, 16]);
      kit.lump([0, 0.135, 0.13], [0.142, 0.05, 0.085], bag(shade(CANVAS, 0.65)), [0.5, 0.5], [8, 16]);
      kit.finish = METAL;
      kit.lump([0, 0.128, -0.232], [0.009, 0.02, 0.004], STEEL, [0.4, 0.4], [4, 6]);
      kit.lump([0, 0.172, 0.03], [0.02, 0.004, 0.028], STEEL, [0.4, 0.4], [4, 8]);
      kit.finish = CLOTH;
      kit.lump([0.07, 0.17, -0.02], [0.03, 0.004, 0.03], BONE, [1, 0.3], [4, 12]); // a badge, long since illegible
      strap(kit, fit, 0.27, LEATHER, 0.018);
      strap(kit, fit, -0.08, LEATHER, 0.012);
    },
  },
  cape: {
    covers: [0.5, -0.58],
    joints(bone, fit) {
      return [0.4, 0.2, 0, -0.2, -0.4].map((z) => V(0, fit.top(z) + 0.05, z)).reduce((chain, p, i) => [...chain, bone(`cape${i}`, chain[i - 1] || fit.gator.neck, p.x, p.y, p.z)], []);
    },
    make(kit, fit, joints) {
      kit.on(new Matrix4(), fit.along);
      kit.tube((t) => fit.loop(UP + t * TAU, 0.012), 0.018, shade(MUSTARD, 0.8), { rows: 30, cols: 5, flat: 0.5 });
      kit.on(new Matrix4(), (p) => {
        const k = clamp((0.4 - p.z) / 0.2, 0, 4.999);
        const i = Math.floor(k);
        return [joints[Math.max(0, i - 1)].userData.index, joints[i].userData.index, clamp((k - i) * 2, 0, 1)];
      });
      kit.sheet(26, 18, (u, v) => {
        const x = v * 2 - 1;
        const z = lerp(0.42, -0.64, u);
        // Torn along the bottom, and hanging in folds.
        const hem = u > 0.94 ? 0.045 * Math.sin(v * 47) * Math.sin(v * 19) : 0;
        const fold = 0.014 * Math.cos(x * 11) * u;
        const p = fit.trunk(Math.max(-0.5, z), UP - x * lerp(1.0, 1.12, u), 0.045 + fold);
        return V(x * lerp(0.13, 0.31, u ** 0.7), p.y - 0.025 * u * x * x, z + hem);
      }, (u, v) => {
        const moth = Math.sin(u * 27 + 2) * Math.sin(v * 23) > 0.93;
        return (moth && INK) || (Math.abs(v - 0.5) > 0.47 && shade(MUSTARD, 0.8)) || shade(RED, 0.72 + 0.3 * Math.cos((v * 2 - 1) * 11) + 0.1 * u);
      });
    },
    move(joints, now) {
      stream(joints, now, 0.13, 0.15);
    },
  },
  fin: {
    covers: [0.2, -0.24],
    make(kit, fit) {
      const y = fit.crest(0.1, -0.12);
      const grey = [0.16, 0.2, 0.23];
      kit.on(place(0, y - 0.015, 0), fit.bones.body);
      kit.finish = HARD;
      [1, -1].forEach((k) => kit.sheet(12, 9, (u, v) => {
        const back = u ** 1.7 * 0.2;
        const front = 0.17 * (1 - u) ** 0.75;
        const rear = -0.15 * (1 - u) ** 1.7;
        const z = lerp(rear, front, v) - back;
        const thick = 0.034 * (1 - u * 0.8) * Math.sin(clamp(v, 0.001, 0.999) * Math.PI) ** 0.6;
        const nick = u > 0.4 && u < 0.52 && v < 0.2 ? 0.02 : 0;
        return V(k * thick, u * 0.3, z + nick);
      }, (u, v) => mix(shade(grey, 0.7 + v * 0.45), [0.4, 0.43, 0.42], u * 0.5)));
      kit.lump([0, 0.012, 0.0], [0.085, 0.016, 0.19], INK, [0.7, 0.5], [6, 16]);
      kit.finish = CLOTH;
      strap(kit, fit, 0.09, INK, 0.02);
      strap(kit, fit, -0.1, INK, 0.02);
    },
  },
  boombox: {
    covers: [0.2, -0.2],
    joints: (bone, fit) => {
      const y = fit.crest(0.1, -0.1);
      return [1, -1].map((k) => bone(`woofer${k}`, fit.gator.body, k * 0.108, y + 0.092, -0.07));
    },
    make(kit, fit, joints) {
      const y = fit.crest(0.1, -0.1);
      kit.on(place(0, y, 0), fit.bones.body);
      kit.finish = HARD;
      kit.lump([0, 0.1, 0], [0.205, 0.1, 0.066], (u, v, p) => shade([0.3, 0.29, 0.27], 0.8 + 0.2 * Math.sin(p.x * 40)), [0.18, 0.2], [10, 24]);
      kit.lump([0, 0.128, -0.062], [0.044, 0.03, 0.008], INK, [0.25, 0.3], [5, 12]);
      kit.lump([0, 0.066, -0.062], [0.048, 0.012, 0.007], MUSTARD, [0.25, 0.3], [4, 12]);
      [-0.03, -0.01, 0.01, 0.03].forEach((x) => kit.lump([x, 0.2, -0.02], [0.007, 0.008, 0.012], x < 0 ? RED : BONE, [0.4, 0.4], [4, 6]));
      kit.finish = METAL;
      kit.tube((t) => V((t - 0.5) * 0.36, 0.19 + 0.075 * Math.sin(t * Math.PI) ** 0.3, 0.012), 0.009, STEEL, { rows: 16, cols: 5 });
      kit.tube((t) => V(0.17 - t * 0.02, 0.2 + t * 0.2, 0.03), 0.0035, STEEL, { rows: 4, cols: 4 });
      [1, -1].forEach((k, i) => {
        kit.on(place(k * 0.108, y + 0.092, -0.07, -UP), [joints[i].userData.index]);
        kit.finish = METAL;
        kit.turn([[0.07, -0.006], [0.07, 0.008], [0.06, 0.009]], STEEL, 20, 4);
        kit.finish = CLOTH;
        kit.turn([[0.061, 0.008], [0.03, -0.004], [0.024, 0.008], [0.001, 0.013]], (u) => (u > 0.55 ? MUSTARD : INK), 20, 7);
      });
      strap(kit, fit, 0.03, shade(STEEL, 0.6), 0.03);
    },
    // It has been playing the same song since 1999.
    move(joints, { time }) {
      const beat = Math.exp(-((time * 2.4) % 1) * 5);
      joints.forEach((b) => b.scale.set(1 + beat * 0.09, 1 + beat * 0.09, 1 + beat * 0.6));
    },
  },
  wings: {
    covers: [0.24, 0],
    joints: (bone, fit) => [1, -1].map((k) => bone(`wing${k}`, fit.gator.chest, k * 0.05, fit.top(0.16) + 0.01, 0.16)),
    make(kit, fit, joints) {
      const y = fit.top(0.16) + 0.01;
      const skin = [0.075, 0.03, 0.06];
      const TIPS = [[0.5, 0.06], [0.52, -0.2], [0.36, -0.38], [0.14, -0.42], [0, -0.3]]; // where each finger ends: out, along
      [1, -1].forEach((k, i) => {
        kit.on(place(k * 0.05, y, 0.16), [joints[i].userData.index]);
        const tipAt = (v) => {
          const j = Math.min(3, Math.floor(v * 4));
          const t = v * 4 - j;
          const [a, b] = [TIPS[j], TIPS[j + 1]];
          const sag = 1 - 0.2 * Math.sin(t * Math.PI);
          return [lerp(a[0], b[0], t) * sag, lerp(a[1], b[1], t) * sag, Math.abs(Math.sin(t * Math.PI))];
        };
        kit.finish = HARD;
        kit.sheet(10, 28, (u, v) => {
          const [x, z, slack] = tipAt(v);
          return V(k * x * u, 0.1 * Math.sin(u * 2.4) * (1 - v * 0.5) - 0.03 * slack * u, z * u + 0.05 * Math.sin(u * Math.PI) * (1 - v));
        }, (u, v) => mix(skin, [0.25, 0.07, 0.11], u * 0.8 + 0.25 * tipAt(v)[2]));
        TIPS.slice(0, 4).forEach(([x, z], j) => kit.tube((t) => V(k * x * t, 0.1 * Math.sin(t * 2.4) * (1 - j * 0.125) + 0.004, z * t + 0.05 * Math.sin(t * Math.PI) * (1 - j * 0.25)), (t) => 0.015 * (1 - t * 0.75), INK, { rows: 9, cols: 5, ref: Y }));
      });
      kit.finish = CLOTH;
      strap(kit, fit, 0.16, INK, 0.018);
    },
    // Half folded on the ground; flapping for all they are worth in the air.
    move(joints, { time, air, dt, flow }) {
      const beat = air ? 0.35 + Math.sin(time * 19) * 0.5 : 0.62 + Math.sin(time * 2.3) * 0.05 - flow * 0.12;
      joints.forEach((b, i) => {
        const k = i ? -1 : 1;
        b.rotation.z += (k * beat - b.rotation.z) * (1 - Math.exp(-22 * dt));
        b.rotation.y += (k * (air ? 0 : 0.45) - b.rotation.y) * (1 - Math.exp(-9 * dt));
      });
    },
  },
  surf: {
    covers: [0.5, -0.62],
    make(kit, fit) {
      const y = fit.crest(0.34, -0.5) + 0.05;
      kit.on(place(0, y, -0.09, -0.02, 0.05, 0.05), fit.bones.body);
      kit.finish = GLOSS;
      const half = (t) => 0.16 * Math.sin(clamp(t * 0.93 + 0.05, 0, 1) * Math.PI) ** 0.62; // 0 at the tail, 1 at the nose
      [1, -1].forEach((k) => kit.sheet(30, 14, (u, v) => {
        const x = v * 2 - 1;
        const z = lerp(-0.56, 0.56, u);
        // Something has been at the edge of it. No names.
        const bite = x > 0 ? 0.075 * Math.sqrt(Math.max(0, 1 - ((u - 0.3) / 0.085) ** 2)) * (0.85 + 0.15 * Math.abs(Math.sin(u * 160))) : 0;
        const w = half(u) - bite * x;
        return V(x * w, k * 0.017 * Math.sqrt(1 - x * x * 0.97) * Math.sin(clamp(u, 0.02, 0.98) * Math.PI) ** 0.3 + 0.05 * (u - 0.4) ** 2, z);
      }, (u, v) => {
        const x = Math.abs(v - 0.5);
        const stripe = (u > 0.62 && u < 0.67) || (u > 0.7 && u < 0.79);
        return (x < 0.022 && LEATHER) || (stripe && (u > 0.69 ? RED : shade(TEAL, 1.5))) || shade(BONE, 0.95 + 0.08 * Math.sin(u * 40));
      }));
      [1, -1].forEach((k) => kit.sheet(5, 5, (u, v) => V(k * 0.006 * Math.sin(v * Math.PI) * (1 - u), 0.01 + u * 0.1, -0.42 - u * 0.06 + (v - 0.5) * 0.1 * (1 - u * 0.75)), INK));
      kit.on(new Matrix4(), fit.along);
      kit.finish = CLOTH;
      [0.22, -0.3].forEach((z) => kit.tube((t) => {
        const a = UP + t * TAU;
        const p = fit.trunk(z, a, 0.014);
        return V(p.x, Math.sin(a) > 0 ? lerp(p.y, y + 0.022, Math.sin(a) ** 0.6) : p.y, z);
      }, 0.014, INK, { rows: 34, cols: 4, flat: 0.35 }));
    },
  },
  shell: {
    covers: [0.42, -0.44],
    make(kit, fit) {
      const wide = Math.max(...[0.2, 0, -0.2].map((z) => fit.trunk(z, 0, 0).x)) * 1.22;
      const y = 0.15;
      const tall = fit.crest(0.3, -0.3) - y + 0.1;
      kit.on(place(0, y, -0.02), fit.along);
      kit.finish = HARD;
      const [HORN, SEAM, YOLK] = [[0.15, 0.075, 0.025], [0.035, 0.024, 0.012], [0.5, 0.31, 0.07]];
      const dome = (x, z) => {
        const r = Math.min(0.99, Math.hypot(x, z));
        return V(x * wide, tall * (1 - r ** 2.5) ** 0.72 - 0.012, z * 0.41);
      };
      kit.sheet(12, 28, (u, v) => dome(Math.sin(v * TAU) * u, Math.cos(v * TAU) * u), SEAM);
      // Five plates down the middle and four either side, each rayed like the sun.
      const scute = (x, z, rx, rz) => kit.sheet(6, 14, (u, v) => {
        const a = v * TAU;
        const p = dome(x + pow(Math.sin(a), 0.55) * rx * u, z + pow(Math.cos(a), 0.55) * rz * u);
        return p.add(V(x * 0.03, 0.026 * (1 - u ** 4), z * 0.02));
      }, (u, v) => mix(HORN, YOLK, u * (0.35 + 0.75 * Math.max(0, Math.cos(v * TAU * 7)))));
      [-0.72, -0.37, 0, 0.37, 0.72].forEach((z) => scute(0, z, 0.27, 0.17));
      [[0.44, -0.62, 0.15, 0.13], [0.55, -0.23, 0.25, 0.18], [0.55, 0.19, 0.25, 0.19], [0.44, 0.6, 0.15, 0.14]].forEach(([x, z, rx, rz]) => [1, -1].forEach((k) => scute(k * x, z, rx, rz)));
      kit.sheet(4, 88, (u, v) => {
        const a = v * TAU;
        const r = 1 + 0.06 * Math.sin(u * Math.PI);
        return V(Math.sin(a) * wide * r, 0.014 - u * 0.05, Math.cos(a) * 0.41 * r);
      }, (u, v) => (Math.floor(v * 88 + 0.5) % 4 ? mix(HORN, YOLK, 0.75) : SEAM));
    },
  },
};

export const GEAR = {
  hat: HATS, face: FACES, neck: NECKS, back: BACKS,
};

// One material for everything anybody wears. It outlives every gator.
let stuff = null;
const material = () => {
  if (stuff) return stuff;
  stuff = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide });
  stuff.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader // eslint-disable-line no-param-reassign
      .replace('#include <common>', '#include <common>\nattribute vec4 region;\nvarying vec2 vFinish;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = region.xy;');
    shader.fragmentShader = shader.fragmentShader // eslint-disable-line no-param-reassign
      .replace('#include <common>', '#include <common>\nvarying vec2 vFinish;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.y;')
      // After dark it is picked out by the lamps, as the hide is.
      .replace('#include <opaque_fragment>', `
        float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.2);
        float upward = saturate((vec4(normal, 0.0) * viewMatrix).y * 0.7 + 0.45);
        outgoingLight += diffuseColor.rgb * rim * upward * (ambientLightColor + 0.6) * 0.6;
        #ifdef USE_FOG
          outgoingLight += diffuseColor.rgb * vec3(0.6, 0.53, 0.42) * (1.0 - smoothstep(0.05, 0.2, dot(fogColor, vec3(0.21, 0.72, 0.07))));
        #endif
        #include <opaque_fragment>`);
  };
  return stuff;
};

export class Gear {
  // Adds its bones to the gator's before the skeleton is put together.
  constructor(gator, chosen) {
    this.gator = gator;
    this.items = Object.entries(chosen).filter(([slot, id]) => GEAR[slot][id]).map(([slot, id]) => GEAR[slot][id]);
    if (!this.items.length) return;
    this.fit = new Fit(gator);
    this.joints = this.items.map((item) => (item.joints ? item.joints((...spec) => gator.bone(...spec), this.fit) : []));
    this.now = {};
  }

  // The mesh, for the gator to hang on its own skeleton.
  sew(detail, skeleton) {
    const { fit, items, joints } = this;
    if (!items.length) return null;
    const kit = new Kit(detail);
    items.forEach((item, i) => {
      kit.on(fit.seat, fit.bones.head);
      kit.finish = CLOTH;
      item.make(kit, fit, joints[i]);
    });
    this.mesh = new SkinnedMesh(stitch([kit.skin.pack()]), material());
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.bind(skeleton);
    return this.mesh;
  }

  update(sk, dt) {
    const { gator, items, now } = this;
    if (!items.length) return;
    Object.assign(now, {
      dt, time: gator.time, swing: gator.swing, heave: gator.heave, flow: Math.min(1, sk.speed / 14), air: sk.mode === 'air',
    });
    items.forEach((item, i) => item.move && item.move(this.joints[i], now));
  }

  dispose() {
    if (this.mesh) this.mesh.geometry.dispose();
  }
}

// The stretch of back that is under something.
export const covered = ({ back } = {}) => (BACKS[back] ? BACKS[back].covers : null);
