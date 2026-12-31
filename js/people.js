// Draws the crowd and the officer: everybody in one or two draw calls, posed on
// the graphics card from a small texture with one row of bones per person. Faces
// are painted on in the shader, so that they can blink, look and talk.
import {
  BatchedMesh, BufferAttribute, CircleGeometry, Color, DataTexture, DynamicDrawUsage, FloatType, Frustum, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshDepthMaterial, MeshStandardMaterial, NearestFilter, RGBAFormat, Sphere, Vector3,
} from '../vendor/three.module.min.js';
import {
  BONES, HELD, TINT, humanGeometry, tailor,
} from './human.js';
import { DOWN_TIME } from './officer.js';
import { mulberry } from './textures.js';

// A row holds the tints, then what is in hand, the face, the eyes, the build and
// the features, then three texels a bone.
const TINTS = 8;
const [HAND, FACE, EYES, BUILD, LOOKS] = [8, 9, 10, 11, 12];
const HEAD_ROOM = 13;
const WIDTH = HEAD_ROOM + BONES.length * 3;
const SHADED = 5; // metres from the gator that the sharp little shadow map covers
const VEST = 4; // the kind of print, after stripes, bands and flowers
const NEAR = 14; // metres within which faces and fingers matter

const SKIN = [0xd2a382, 0xca9672, 0xbf8860, 0xb27853, 0xb07850, 0x986443, 0x7f5138, 0x6b4630, 0x583927];
const HAIR = [0x17110d, 0x17110d, 0x1f1510, 0x2b1a10, 0x4a2c17, 0x6d4524, 0xa98048, 0x74381f];
const GREY = [0x9a9792, 0x6d6a66, 0x3b332d];
const EYE = [0x3a2213, 0x3a2213, 0x4d2f18, 0x6a4a22, 0x5a6a3e, 0x4d6c80];
const TOPS = [0x262423, 0xb5643f, 0x4a6272, 0xbfb49d, 0xc6beae, 0x7d7f80, 0x5f6e3f, 0x8c2f39, 0xc79b43, 0x7b98a3, 0x64486a, 0xb4566a, 0xcf9f98, 0x3f6d68];
const HOODIES = [0x6f7276, 0x8d8b86, 0x2c3344, 0x2a2827, 0x5b6a4b, 0x7a3438, 0x4d5f78, 0xb79a72, 0x6b4f68, 0xa99e8a];
const DRESSES = [0xc88a78, 0x7b98a3, 0xc79b43, 0x8a9a74, 0x9c5a62, 0xddd0b6, 0x4f6684];
const BOTTOMS = [0x35496a, 0x2b3a55, 0x4c6688, 0x7590ad, 0x1c1d21, 0x8a7a5c, 0x5a5f4c, 0xb8a987];
const SHOES = [0xb5ad9d, 0xb5ad9d, 0x1c1c1e, 0x8a8d92, 0xa8455a, 0x3c5a70, 0xb9803f];
const PACKS = [0x20242c, 0x3f5564, 0x5a6b4a, 0x94482f, 0x6b6f78, 0x7a2f4a, 0xb08a3e];
const WRAPS = [0x5d7080, 0x9a6a64, 0xcbb898, 0x3b4252, 0x74866c, 0x7d5f7c];
const SHIRTS = [0xe8ecf2, 0xcfd8e6, 0xf3efe2, 0xb8c6d9];
const BLAZERS = [0x2b2f3a, 0x5a4632, 0x3a4636, 0x6a5d50, 0x2e3d59];

// Who somebody is: colours, clothes, hair, build. Always the same for one id.
function dress(p) {
  const random = mulberry(p.id * 7919 + 17);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const chance = (k) => random() < k;
  const c = new Color();
  const texels = new Float32Array(HEAD_ROOM * 4);
  const set = (name, hex) => {
    c.setHex(hex);
    texels.set([c.r, c.g, c.b, 1], TINT[name] * 4);
  };
  const worn = new Set();
  const wear = (...names) => names.forEach((n) => worn.add(n));
  const tone = Math.floor(random() * SKIN.length);
  const she = !p.officer && chance(0.52); // two builds, with plenty of overlap
  set('skin', SKIN[tone]);
  set('hair', pick(p.teacher ? GREY : HAIR.slice(0, tone > 4 ? 4 : 8)));
  set('shirt', pick(TOPS));
  set('pants', pick(BOTTOMS));
  set('shoes', pick(SHOES));
  set('gear', pick(PACKS));
  set('coat', pick(HOODIES));
  set('wrap', pick(WRAPS));
  let pattern = 0;
  let snug = 0;
  let tall = (she ? 0.92 : 0.965) + random() * 0.1;
  let wide = 0.93 + random() * 0.15;

  if (p.officer) {
    set('shirt', 0x3c4a5c);
    set('pants', 0x232838);
    set('shoes', 0x17130f);
    set('hair', 0x3a2a1e);
    set('coat', 0xd0661c);
    pattern = VEST;
    wear('top', 'long', 'jeans', 'uniform', 'pole', 'ears', 'shortHair', 'beard');
    [tall, wide, snug] = [1.05, 1.12, 1];
  } else {
    const hair = she
      ? pick(['longHair', 'longHair', 'bun', 'pony', 'pony', 'bob', 'curls', 'locs', 'scarf'])
      : pick(['shortHair', 'shortHair', 'shortHair', 'shortHair', 'curls', 'curls', 'locs', 'bun']);
    wear(hair);
    if (hair !== 'scarf') wear('ears');
    if (!she && chance(0.38)) wear('beard');
    if (chance(p.teacher ? 0.6 : 0.24)) wear('glasses');
    if (p.teacher) {
      wear('jacket', she && chance(0.45) ? 'skirt' : 'jeans');
      set('shirt', pick(SHIRTS));
      set('coat', pick(BLAZERS));
      set('pants', pick([0x2b2d33, 0x6e6250, 0x3a4152]));
      set('shoes', pick([0x2a1c14, 0x18181a, 0x5c3a22]));
      set('gear', pick([0x7a2f34, 0x2f4a66, 0x55603c]));
      if (!she) wear('tie');
    } else {
      if (she && hair !== 'scarf' && chance(0.24)) {
        wear('dress');
        set('shirt', pick(DRESSES));
        pattern = chance(0.65) ? 3 : 0;
      } else {
        const long = hair === 'scarf' || chance(0.2);
        if (chance(0.3)) wear('hoodie');
        else wear('top', long ? 'long' : 'tee');
        const legs = random();
        if (hair === 'scarf' || legs < 0.52) wear('jeans');
        else wear(she && legs > 0.8 ? 'skirt' : 'shorts');
        pattern = Math.max(0, Math.floor(random() * 6) - 2);
      }
      if (chance(0.3) && ['shortHair', 'pony', 'longHair'].includes(hair)) wear('cap');
      else if (chance(0.2) && hair !== 'scarf' && hair !== 'bun') wear('headphones');
      snug = worn.has('cap') || worn.has('headphones') ? 1 : 0;
      if (!p.filmer && chance(0.6)) wear('backpack');
    }
  }
  // Only as much of the body as shows.
  wear(worn.has('dress') ? 'chest' : 'neck');
  if (worn.has('dress') || worn.has('tee')) wear('arms');
  if (!worn.has('jeans')) wear('legs');
  if (worn.has('curls') || worn.has('locs')) texels[TINT.hair * 4 + 3] = 2;
  const spread = () => random() * 2 - 1;
  texels.set([0, pattern, random(), snug], HAND * 4);
  texels.set([...c.setHex(tone < 4 ? pick(EYE) : EYE[tone % 3]).toArray(), 0], EYES * 4);
  texels.set([(she ? -0.6 : 0.5) + spread() * 0.5, (she ? 0.6 : -0.4) + spread() * 0.5, Math.max(0, spread()) ** 1.5 + (p.officer ? 0.7 : 0), she ? 0.55 + random() * 0.45 : 0], BUILD * 4);
  texels.set([(she ? -0.55 : 0.4) + spread() * 0.5, spread(), (she || p.officer ? 0.5 : -0.2) + spread() * 0.5, (worn.has('beard') && 1) || (!she && chance(0.35) ? 0.5 : 0)], LOOKS * 4);
  return {
    texels, worn, tall, wide,
  };
}

// ------------------------------------------------------------------- posing
// What the riding poses reach for: metres from the ground under the middle of
// the vehicle, +z ahead. Draw the vehicle to these and hands and feet meet it.
export const RIDE = {
  bike: {
    saddle: [0, 0.88, -0.24], grip: [0.25, 1.05, 0.36], crank: [0.115, 0.3, 0.02], arm: 0.165,
  },
  scooter: { deck: 0.16, grip: [0.22, 1.08, 0.36], feet: [0.1, -0.2] },
  board: { deck: 0.115, feet: [0.24, -0.23] },
};

// A pose is three angles a bone, then the hips: height, pitch, roll, how far
// ahead of the spot they stand on, and turn.
const [, CHEST, HEAD, ARM_L, FORE_L, ARM_R, FORE_R, LEG_L, SHIN_L, LEG_R, SHIN_R, FOOT_L, FOOT_R] = BONES.map((b, i) => i * 3);
const ROOT = BONES.length * 3;
const {
  sin, cos, max, abs,
} = Math;

const smooth = (v) => {
  const k = max(0, Math.min(1, v));
  return k * k * (3 - 2 * k);
};
const stand = (a) => {
  a.fill(0);
  a[ARM_L + 2] = 0.1;
  a[ARM_R + 2] = -0.1;
  a[FORE_L] = -0.18;
  a[FORE_R] = -0.18;
};
const arms = (a, l, r) => {
  [a[ARM_L], a[ARM_L + 2], a[FORE_L]] = l;
  [a[ARM_R], a[ARM_R + 2], a[FORE_R]] = r;
};
// A leg swings through bent, lands on its heel, gives a little, and leaves from
// the ball of the foot. One turn of `ph` is two steps.
const pace = (a, leg, shin, foot, ph, reach, bend) => {
  const land = max(0, sin(ph)) ** 3;
  a[leg] = -sin(ph) * reach - max(0, cos(ph)) * bend * 0.12;
  a[shin] = 0.06 + max(0, cos(ph + 0.35)) ** 1.5 * bend + land * reach * 0.3;
  a[foot] = max(0, sin(ph + 3.5)) ** 3 * 0.55 - land * 0.18;
};
const stride = (a, ph, reach, bend) => {
  pace(a, LEG_L, SHIN_L, FOOT_L, ph, reach, bend);
  pace(a, LEG_R, SHIN_R, FOOT_R, ph + Math.PI, reach, bend);
  a[ROOT] = abs(cos(ph)) * 0.03 - 0.03;
};
// Bends a limb so that its end reaches a point, given like those in RIDE.
const LIMBS = [
  [LEG_L, SHIN_L, [0.097, 0.09, 0], 1], [LEG_R, SHIN_R, [-0.097, 0.09, 0], 1],
  [ARM_L, FORE_L, [0.222, 0.79, 0.02], -1], [ARM_R, FORE_R, [-0.222, 0.79, 0.02], -1],
];
const [X, Y, Z] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
const aim = new Vector3();
const undo = (x, y, z) => aim.applyAxisAngle(Y, -y).applyAxisAngle(X, -x).applyAxisAngle(Z, -z);
const clip = (v) => max(-1, Math.min(1, v));
const stretch = (a, who, which, x, y, z) => {
  const [up, low, tip, bend] = LIMBS[which];
  const [hip, chest, from, joint] = [BONES[0][1], BONES[1][1], BONES[up / 3][1], BONES[low / 3][1]];
  const wide = who.tall * who.wide;
  aim.set(x, y - (hip[1] + a[ROOT]) * who.tall, z - a[ROOT + 3]);
  undo(a[ROOT + 1], a[ROOT + 4], a[ROOT + 2]);
  aim.set(aim.x / wide, aim.y / who.tall + hip[1], aim.z / wide);
  if (which > 1) {
    aim.y -= chest[1];
    undo(a[CHEST], a[CHEST + 1], a[CHEST + 2]);
    aim.y += chest[1];
  }
  aim.set(aim.x - from[0], aim.y - from[1], aim.z - from[2]);
  const [ux, uy, uz] = [joint[0] - from[0], joint[1] - from[1], joint[2] - from[2]];
  const [vx, vy, vz] = [tip[0] - joint[0], tip[1] - joint[1], tip[2] - joint[2]];
  const far = Math.min(aim.length(), Math.hypot(ux, uy, uz) + Math.hypot(vx, vy, vz) - 0.004);
  aim.setLength(far);
  const [m, n] = [uy * vy + uz * vz, uz * vy - uy * vz];
  const want = (far * far - ux * ux - uy * uy - uz * uz - vx * vx - vy * vy - vz * vz) / 2 - ux * vx;
  const fold = Math.atan2(n, m) + bend * Math.acos(clip(want / Math.hypot(m, n)));
  const [wx, wy, wz] = [ux + vx, uy + vy * cos(fold) - vz * sin(fold), uz + vy * sin(fold) + vz * cos(fold)];
  const side = -Math.acos(clip(aim.x / Math.hypot(wx, wy))) - Math.atan2(wy, wx);
  const swing = Math.atan2(aim.z, aim.y) - Math.atan2(wz, wx * sin(side) + wy * cos(side));
  a[low] = fold;
  a[up] = Math.atan2(sin(swing), cos(swing));
  a[up + 2] = Math.atan2(sin(side), cos(side));
};
const HOLDING = {
  phone: [-0.75, 0.08, -1.05], read: [-0.62, -0.22, -1.1], coffee: [-0.55, 0.1, -1.55],
};

const talking = (p, t) => sin(t * 0.55 + p.id * 2.1) > 0.1;
const POSES = {
  walk(a, p, t, who) {
    const beat = sin(p.phase);
    stride(a, p.phase, 0.44, 0.95);
    a[ARM_L] = beat * 0.36 + 0.04;
    a[ARM_R] = -beat * 0.36 + 0.04;
    a[FORE_L] = -0.24 - max(0, -beat) * 0.3;
    a[FORE_R] = -0.24 - max(0, beat) * 0.3;
    if (who.worn.has('backpack') && p.id % 3 === 0) { // holding on to the straps
      arms(a, [0.22 + beat * 0.05, 0.12, -2.5], [0.22 - beat * 0.05, -0.12, -2.5]);
      [a[FORE_L + 2], a[FORE_R + 2]] = [-0.3, 0.3];
    }
    // Hips and shoulders turn against each other, the head stays put.
    a[ROOT + 2] = cos(p.phase) * 0.025;
    a[ROOT + 4] = -beat * 0.07;
    a[CHEST] = 0.03;
    a[CHEST + 1] = beat * 0.15;
    a[CHEST + 2] = -cos(p.phase) * 0.03;
    a[HEAD + 1] = -beat * 0.08;
    a[LEG_L + 2] = -a[ROOT + 2];
    a[LEG_R + 2] = -a[ROOT + 2];
  },
  run(a, p, t) {
    stride(a, p.phase, 0.95, 1.5);
    a[CHEST] = 0.22;
    a[ROOT] = abs(sin(p.phase)) * 0.09 - 0.04;
    if (p.officer) arms(a, [sin(p.phase) * 0.8, 0.12, -1.3], [-0.35, -0.12, -0.95]);
    else arms(a, [-2.55 + sin(t * 19) * 0.35, 0.4, -0.45], [-2.55 - sin(t * 19) * 0.35, -0.4, -0.45]); // hands in the air
  },
  idle(a, p, t) {
    // Weight on one leg, then after a while on the other.
    const lean = smooth(sin(t * 0.22 + p.id * 1.7) * 2.5 + 0.5) * 2 - 1;
    a[ROOT + 2] = lean * 0.045;
    a[ROOT] = -0.006;
    a[CHEST] = sin(t * 1.3 + p.id) * 0.015;
    a[CHEST + 2] = -lean * 0.06;
    a[LEG_L + 2] = 0.05 - lean * 0.045;
    a[LEG_R + 2] = -0.05 - lean * 0.045;
    const rest = lean > 0 ? LEG_L : LEG_R;
    a[rest] = -abs(lean) * 0.12;
    a[rest + 3] = abs(lean) * 0.22;
    if (p.act === 'talk') {
      const mine = talking(p, t);
      const g = mine ? 1 : 0;
      arms(a, [-0.1 - g * 0.22, 0.16, -1.2 - g * sin(t * 4.3 + p.id) * 0.35], [-0.08 - g * 0.25, -0.16, -1.1 - g * sin(t * 3.7) * 0.4]);
      a[HEAD] = mine ? sin(t * 3.1) * 0.05 : max(0, sin(t * 1.9 + p.id)) * 0.14;
    } else this.busy(a, p, t);
  },
  busy(a, p, t) {
    if (p.act === 'photo') {
      arms(a, [-1.25, -0.28, -0.75], [-1.42, 0.12, -0.2]);
      return;
    }
    const hold = HOLDING[p.act] || HOLDING.phone;
    if (p.act === 'read') arms(a, [hold[0], hold[1], hold[2]], [hold[0], -hold[1], hold[2]]);
    else {
      const sip = p.act === 'coffee' ? max(0, sin(t * 0.7 + p.id)) ** 6 : 0;
      a[ARM_R] = hold[0] - sip * 0.55;
      a[ARM_R + 2] = -hold[1];
      a[FORE_R] = hold[2] - sip * 0.55;
    }
    a[HEAD] = p.act === 'coffee' ? 0 : 0.34;
    a[HEAD + 1] = p.act === 'coffee' ? sin(t * 0.5 + p.id) * 0.5 : sin(t * 0.6 + p.id) * 0.06;
  },
  seat(a) {
    [a[LEG_L], a[LEG_R], a[SHIN_L], a[SHIN_R]] = [-1.5, -1.5, 1.45, 1.45];
    [a[LEG_L + 2], a[LEG_R + 2]] = [0.08, -0.08];
    a[ROOT] = -0.39;
  },
  sit(a, p, t) {
    this.busy(a, p, t);
    this.seat(a);
    a[CHEST] = 0.12;
  },
  gawk(a, p, t) {
    a[CHEST] = -0.08;
    if (p.id % 3 === 0) arms(a, [-2.45, 0.55, -1.75], [-2.45, -0.55, -1.75]); // hands on head
    else if (p.id % 3 === 1) arms(a, [-0.5, 0.1, -1.9], [-1.45 + sin(t * 9) * 0.05, -0.05, -0.08]); // look at that
    else arms(a, [-0.5, -0.1, -2.05], [-0.5, 0.1, -2.05]); // hands to mouth
  },
  cheer(a, p, t) {
    const beat = t * (7 + (p.id % 3)) + p.id;
    a[ROOT] = max(0, sin(beat)) * 0.2 - 0.02;
    if (p.id % 4 === 3) arms(a, [-1.15, -0.22 + sin(beat * 2) * 0.2, -0.95], [-1.15, 0.22 - sin(beat * 2) * 0.2, -0.95]); // clapping
    else arms(a, [-2.8 + sin(beat) * 0.2, 0.32, -0.2], [-2.8 - sin(beat) * 0.2, -0.32, -0.2]);
    a[LEG_L] = -max(0, -sin(beat)) * 0.3;
    a[LEG_R] = a[LEG_L];
    a[SHIN_L] = -a[LEG_L] * 2;
    a[SHIN_R] = a[SHIN_L];
  },
  film(a, p, t) {
    a[ARM_R] = -1.5 + sin(t * 2 + p.id) * 0.02;
    a[ARM_R + 2] = 0.14;
    a[FORE_R] = -0.16;
    if (p.speed > 0.2) stride(a, p.phase, 0.3, 0.5);
  },
  dodge(a, p) {
    const k = Math.min(1, p.t / p.span);
    if (p.dive) {
      a[ROOT + 2] = -p.side * 1.25 * Math.min(1, k * 1.6);
      a[ROOT] = -0.45 * k;
    } else a[ROOT + 2] = -p.side * 0.4 * sin(k * Math.PI);
    arms(a, [-2.2, 1, -0.4], [-2.2, -1, -0.4]);
    [a[LEG_L], a[SHIN_L], a[LEG_R], a[SHIN_R]] = [-1.1, 1.5, -0.35, 1.2];
  },
  down(a, p, t) {
    // Flat on their front, then up again.
    const rise = max(0, (p.t - (p.officer ? DOWN_TIME : p.hold) + 0.45) / 0.45);
    a[ROOT + 1] = 1.42 * (1 - rise);
    a[ROOT] = -0.8 * (1 - rise);
    a[HEAD] = -0.6 * (1 - rise);
    arms(a, [-2.7, 0.35, -0.5], [-2.7, -0.35, -0.5]);
    a[SHIN_L] = 0.5 + sin(t * 9) * 0.4;
    a[SHIN_R] = 0.5 - sin(t * 9) * 0.4;
  },
  puff(a, p, t) {
    a[CHEST] = 0.75 + sin(t * 7) * 0.05;
    a[HEAD] = -0.35;
    arms(a, [-1.05, 0.2, -0.15], [-0.9, -0.2, -0.25]);
    [a[LEG_L], a[LEG_R], a[SHIN_L], a[SHIN_R]] = [-0.35, -0.35, 0.5, 0.5];
    a[ROOT] = -0.06;
  },
  spot(a) {
    arms(a, [-2.75, 0.25, -0.1], [-0.35, -0.12, -0.95]);
  },
  lunge(a, p) {
    const k = p.t < 0.34 ? 0 : 1;
    a[CHEST] = k ? 0.75 : -0.12;
    arms(a, k ? [-1.7, 0.1, -0.2] : [-0.4, 0.2, -1.6], k ? [-1.15, -0.05, 0] : [0.5, -0.15, -1.4]);
    [a[LEG_L], a[SHIN_L], a[LEG_R], a[SHIN_R]] = k ? [-1.0, 0.7, 0.6, 0.3] : [-0.4, 0.5, 0.3, 0.3];
    a[ROOT] = k ? -0.18 : -0.06;
  },
  hold(a, p, t) {
    a[CHEST] = -0.3 + sin(t * 17) * 0.1;
    arms(a, [-0.95 + sin(t * 17) * 0.12, -0.2, -0.5], [-0.8 + sin(t * 17) * 0.12, 0, -0.25]);
    [a[LEG_L], a[SHIN_L], a[LEG_R], a[SHIN_R]] = [-0.75, 0.5, 0.35 + sin(t * 17) * 0.05, 0.3];
    a[ROOT] = -0.12;
  },
  dazed(a, p, t) {
    this.seat(a);
    a[ROOT] = -0.8;
    [a[LEG_L], a[LEG_R], a[SHIN_L], a[SHIN_R]] = [-1.45, -1.45, 0.1, 0.1];
    [a[LEG_L + 2], a[LEG_R + 2]] = [0.35, -0.35];
    a[CHEST] = 0.1;
    a[HEAD] = 0.15 + sin(t * 3) * 0.15;
    a[HEAD + 2] = cos(t * 3) * 0.3;
    arms(a, [0.4, 0.3, 0], [0.4, -0.3, 0]);
  },
  // On a saddle, hands on the bars; the left pedal is `phase` past the top.
  bike(a, p, t, who) {
    const {
      saddle, grip, crank, arm,
    } = RIDE.bike;
    a[ROOT] = saddle[1] / who.tall - 0.82;
    a[ROOT + 1] = 0.1;
    a[ROOT + 2] = sin(p.phase) * 0.035;
    [, , a[ROOT + 3]] = saddle;
    a[CHEST] = 0.5;
    a[CHEST + 1] = sin(p.phase) * 0.04;
    a[HEAD] = -0.45;
    [1, -1].forEach((k, i) => {
      const [y, z] = [cos(p.phase) * arm * k, sin(p.phase) * arm * k];
      stretch(a, who, i, k * crank[0], crank[1] + y + 0.1, crank[2] + z - 0.08);
      stretch(a, who, 2 + i, k * grip[0], grip[1], grip[2]);
    });
  },
  // One foot behind the other, half turned, both hands on the bars.
  scooter(a, p, t, who) {
    const { deck, grip, feet } = RIDE.scooter;
    const k = p.id % 2 ? 1 : -1; // which foot is in front
    a[ROOT] = deck / who.tall - 0.035 + sin(t * 9 + p.id) * 0.003;
    a[ROOT + 3] = -0.05;
    a[ROOT + 4] = -k * 0.5;
    a[CHEST] = 0.1;
    a[CHEST + 1] = k * 0.35;
    a[HEAD + 1] = k * 0.15;
    stretch(a, who, 0, 0.03, deck + 0.09, feet[k > 0 ? 0 : 1]);
    stretch(a, who, 1, -0.03, deck + 0.09, feet[k > 0 ? 1 : 0]);
    [1, -1].forEach((s, i) => stretch(a, who, 2 + i, s * grip[0], grip[1], grip[2]));
  },
  // Sideways on a skateboard. Each turn of `phase` is one push, then a glide.
  board(a, p, t, who) {
    const { deck, feet } = RIDE.board;
    const k = p.id % 2 ? 1 : -1; // which foot is in front
    const u = (((p.phase / 6.2832) % 1) + 1) % 1;
    const push = smooth(u / 0.08) * smooth((0.5 - u) / 0.1);
    const kick = clip((u - 0.08) / 0.16 - 1); // the back foot, from ahead to behind
    a[ROOT] = deck / who.tall - 0.13 - push * 0.03 + sin(t * 2.3 + p.id) * 0.008;
    a[ROOT + 3] = push * 0.1;
    a[ROOT + 4] = -k * (1.3 - push * 0.75);
    a[CHEST] = 0.16 + push * 0.2;
    a[CHEST + 1] = k * (0.45 - push * 0.2);
    a[HEAD + 1] = k * (0.75 - push * 0.4);
    a[HEAD] = -push * 0.15;
    const swing = sin(t * 1.7 + p.id) * 0.06;
    arms(a, [-0.25 - push * k * kick * 0.5, 0.55 - push * 0.3 + swing, -0.5], [-0.25 + push * k * kick * 0.5, -0.55 + push * 0.3 + swing, -0.5]);
    const lift = u > 0.36 ? sin(clip((u - 0.36) / 0.14) * 3.1416) * 0.12 : 0;
    stretch(a, who, k > 0 ? 0 : 1, 0, deck + 0.09, feet[0]);
    stretch(a, who, k > 0 ? 1 : 0, -k * push * 0.2, 0.09 + deck * (1 - push) + lift * push, feet[1] + push * (0.2 - kick * 0.3));
  },
  // Down on their seat, dazed, then up: `t` seconds in, `hold` seconds long.
  tumble(a, p, t) {
    const left = (p.hold || 2.6) - p.t;
    if (left < 0.45) { // hands on knees, getting up
      [a[LEG_L], a[LEG_R], a[SHIN_L], a[SHIN_R]] = [-1.2, -1.2, 1.7, 1.7];
      a[CHEST] = 0.7;
      a[ROOT] = left > 0 ? -0.34 : 0;
      if (left > 0) return;
      stand(a);
    } else if (p.t < 0.22) { // whoops
      arms(a, [-2.5, 0.7, -0.3], [-2.5, -0.7, -0.3]);
      [a[LEG_L], a[LEG_R], a[SHIN_L], a[SHIN_R]] = [-1.1, -0.7, 0.4, 0.7];
      a[CHEST] = -0.2;
      a[ROOT] = -0.25;
      a[ROOT + 1] = -0.15;
    } else {
      this.dazed(a, p, t);
      const rub = smooth((p.t - 1.1) / 0.3); // one hand to the head
      a[ARM_R] = 0.4 - rub * 2.55;
      a[ARM_R + 2] = -0.3 - rub * 0.35;
      a[FORE_R] = -rub * 2.1;
    }
  },
};
const RIDING = new Set(['bike', 'scooter', 'board', 'tumble']);
const RUNNING = new Set(['flee', 'chase']);
const poseName = (p) => {
  if (RIDING.has(p.act)) return p.act;
  if (RUNNING.has(p.state) || (p.state === 'patrol' && p.speed > 2.6)) return p.speed > 0.5 ? 'run' : 'idle';
  if (p.state === 'patrol') return p.speed > 0.2 ? 'walk' : 'idle';
  return p.state;
};

const CARRY = {
  phone: HELD.phone, photo: HELD.phone, read: HELD.book, coffee: HELD.cup,
};
const holds = (p) => {
  if (p.act === 'tumble') return 0;
  if (p.state === 'film') return HELD.phone;
  return p.state === 'idle' || p.state === 'sit' ? CARRY[p.act] || 0 : 0;
};

// How far the mouth is open, how much of a smile, and how high the brows are.
const CALM = [0, 0.6, 0];
const FRIGHT = [0.85, -0.35, 1];
const FACES = {
  cheer: [0.75, 1, 0.6],
  film: [0, 0.8, 0.4],
  gawk: [0.6, 0.25, 1],
  hold: [0.15, 0.7, -0.6],
  chase: [0.25, -0.5, -0.8],
  lunge: [0.6, -0.2, -0.8],
  spot: [0.4, 0, -0.3],
  puff: [0.6, -0.1, 0.5],
  flee: FRIGHT,
  dodge: FRIGHT,
  down: FRIGHT,
  dazed: [0.3, -0.1, 0.7],
};

const world = new Matrix4();
const turn = new Matrix4();
const shift = new Matrix4();

class Poser {
  constructor(p) {
    this.person = p;
    Object.assign(this, dress(p));
    this.face = new Float32Array(3);
    this.now = new Float32Array(ROOT + 5);
    this.goal = new Float32Array(ROOT + 5);
    this.bones = BONES.map(() => new Matrix4());
    this.look = 0;
  }

  update(time, dt, gator) {
    const p = this.person;
    const { now, goal } = this;
    stand(goal);
    const riding = RIDING.has(p.act);
    POSES[poseName(p)](goal, p, time, this);
    // Eyes on the gator, whatever the feet are doing.
    const d = Math.hypot(gator.x - p.x, gator.z - p.z);
    let look = 0;
    if (d < 14 && !['read', 'phone'].includes(p.state === 'idle' ? p.act : '') && p.state !== 'down') {
      look = Math.atan2(gator.x - p.x, gator.z - p.z) - p.yaw;
      look = max(-1.2, Math.min(1.2, Math.atan2(sin(look), cos(look))));
      if (p.state === 'gawk' || p.state === 'film' || p.state === 'cheer') goal[HEAD] += Math.min(0.5, 0.9 / max(1, d));
    }
    goal[HEAD + 1] = riding ? max(-1.4, Math.min(1.4, goal[HEAD + 1] + look * 0.5)) : look * 0.8 + goal[HEAD + 1];
    // Under something flying over: get down.
    if (p.duck > 0.02) {
      goal[CHEST] += p.duck * 0.9;
      [LEG_L, LEG_R].forEach((b) => {
        goal[b] -= p.duck * 1.1;
      });
      [SHIN_L, SHIN_R].forEach((b) => {
        goal[b] += p.duck * 1.9;
      });
      goal[ROOT] -= p.duck * 0.36;
      goal[ARM_L] = goal[ARM_L] * (1 - p.duck) - 2.6 * p.duck;
      goal[ARM_R] = goal[ARM_L];
    }
    [FOOT_L, FOOT_R].forEach((b, i) => { // soles stay level
      goal[b] += max(-0.5, Math.min(0.6, -(goal[[LEG_L, LEG_R][i]] + goal[[SHIN_L, SHIN_R][i]]) * (riding ? 1 : 0.6)));
    });
    const face = p.act === 'tumble' ? FRIGHT : FACES[p.state] || CALM;
    const chat = p.state === 'idle' && p.act === 'talk' && talking(p, time);
    for (let i = 0; i < 3; i += 1) this.face[i] += (face[i] - this.face[i]) * (1 - Math.exp(-9 * dt));
    this.say = chat ? max(0, sin(time * 13 + p.id) * sin(time * 5.3)) * 0.55 : 0;
    this.blink = (time * 0.27 + p.id * 0.37) % 1 < 0.035 ? 1 : 0;
    this.gaze = max(-1, Math.min(1, (d < 14 ? look : sin(time * 0.4 + p.id * 2) * 0.4) * 0.9));
    let rate = p.state === 'dodge' || p.state === 'lunge' ? 24 : 15;
    if (riding && p.act !== 'tumble') rate = 60; // feet stay with the pedals
    const k = 1 - Math.exp(-rate * dt);
    for (let i = 0; i < now.length; i += 1) now[i] += (goal[i] - now[i]) * k;
  }

  // Writes this person into row `row` of the texture.
  write(data, row) {
    const p = this.person;
    const {
      now, bones, tall, wide,
    } = this;
    const at = row * WIDTH * 4;
    data.set(this.texels, at);
    // Nobody carries a board under one arm while riding.
    data[at + HAND * 4] = holds(p) + (p.filmer && !RIDING.has(p.act) ? HELD.board : 0);
    const { face } = this;
    const f = at + FACE * 4;
    data[f] = Math.min(1, face[0] + this.say);
    data[f + 1] = face[1] + (this.say ? 0.3 : 0);
    data[f + 2] = this.blink;
    data[f + 3] = this.gaze;
    [, , data[at + EYES * 4 + 3]] = face;
    const hip = BONES[0][1][1];
    const up = (hip + now[ROOT]) * tall;
    const lean = p.lean || 0; // into a bend, from the ground up
    const [out, on] = [-sin(lean) * up, now[ROOT + 3]];
    world.makeTranslation(p.x + sin(p.yaw) * on + cos(p.yaw) * out, p.y + p.lift + cos(lean) * up, p.z + cos(p.yaw) * on - sin(p.yaw) * out);
    world.multiply(turn.makeRotationY(p.yaw));
    if (lean) world.multiply(turn.makeRotationZ(lean));
    world.multiply(turn.makeRotationY(now[ROOT + 4]));
    world.multiply(turn.makeRotationX(now[ROOT + 1]));
    world.multiply(turn.makeRotationZ(now[ROOT + 2]));
    world.multiply(shift.makeScale(tall * wide, tall, tall * wide));
    world.multiply(shift.makeTranslation(0, -hip, 0));
    for (let b = 0; b < BONES.length; b += 1) {
      const [parent, pivot] = BONES[b];
      const m = bones[b];
      m.copy(parent < 0 ? world : bones[parent]);
      const i = b * 3;
      if (now[i] || now[i + 1] || now[i + 2]) {
        m.multiply(shift.makeTranslation(...pivot));
        if (now[i + 1]) m.multiply(turn.makeRotationY(now[i + 1]));
        if (now[i]) m.multiply(turn.makeRotationX(now[i]));
        if (now[i + 2]) m.multiply(turn.makeRotationZ(now[i + 2]));
        m.multiply(shift.makeTranslation(-pivot[0], -pivot[1], -pivot[2]));
      }
      const e = m.elements;
      const o = at + (HEAD_ROOM + b * 3) * 4;
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 4; c += 1) data[o + r * 4 + c] = e[c * 4 + r];
      }
    }
  }
}

// ------------------------------------------------------------------ shaders
// All in the metres of the standing body: eyes, brows and mouth sit where
// human.js put the sockets and the lips.
const PAINT = `
  varying vec3 vPlace;
  varying float vTint;
  varying vec4 vFace;
  varying vec4 vEyes;
  varying vec4 vLooks;
  varying vec4 vBrow;
  varying vec3 vPrint;
  float gloss;
  float folds(vec3 p) {
    float a = sin(p.y * 31.0 + sin(p.x * 17.0 + p.z * 9.0) * 1.9);
    float b = sin(p.y * 13.0 - p.x * 22.0 + sin(p.z * 21.0) * 1.4);
    return a * 0.55 + b * 0.45;
  }
  // Tight curls, or strands down from the crown.
  float tress(vec3 p) {
    if (vBrow.a > 1.5) return sin(p.x * 330.0 + sin(p.z * 210.0) * 2.0) * sin(p.y * 350.0 + sin(p.x * 190.0) * 2.0) * 0.6 + sin(p.z * 370.0 + p.y * 150.0) * 0.4;
    float a = atan(p.x, p.z + 0.02);
    return sin(a * 64.0 + sin(p.y * 34.0) * 1.4) * 0.6 + sin(a * 141.0 + p.y * 30.0) * 0.4;
  }
  float dab(vec2 p, vec2 c, vec2 r) { vec2 d = (p - c) / r; return exp(-dot(d, d)); }
  void paintFace(inout vec3 c) {
    vec2 p = vec2(abs(vPlace.x), vPlace.y);
    float side = sign(vPlace.x);
    float px = max(length(fwidth(vPlace.xy)) * 0.6, 0.0002);
    vec3 skin = c;
    vec3 ink = vBrow.rgb * 0.6;
    // Warmth in the cheeks and the nose, shade under the brows and the lip.
    float warm = dab(p, vec2(0.043, 1.631), vec2(0.017, 0.014)) * 0.75 + dab(p, vec2(0.0, 1.622), vec2(0.011, 0.012)) * 0.6;
    c *= mix(vec3(1.0), vec3(1.12, 0.84, 0.8), warm);
    c *= 1.0 - 0.22 * dab(p, vec2(0.028, 1.6745), vec2(0.019, 0.006)) - 0.16 * dab(p, vec2(0.0, 1.5725), vec2(0.014, 0.004));
    c *= 1.0 - 0.5 * smoothstep(0.0032, 0.0014, length((p - vec2(0.0062, 1.6135)) * vec2(0.8, 1.2)));
    float rough = fract(sin(dot(floor(vPlace.xy * 900.0), vec2(12.99, 78.23))) * 43758.5);
    float jaw = smoothstep(1.612, 1.594, p.y - p.x * p.x * 9.0) * (1.0 - dab(p, vec2(0.0, 1.5855), vec2(0.024, 0.006)));
    float tash = dab(p, vec2(0.012, 1.5975 - p.x * p.x * 9.0), vec2(0.0195, 0.0048)) * step(0.9, vLooks.w);
    c = mix(c, ink, max(vLooks.w * jaw * (vLooks.w > 0.9 ? 0.8 : 0.3 + 0.18 * rough), min(1.0, tash * 1.6)));

    // Brows.
    float t = (p.x - 0.0125) / 0.037;
    float arch = 1.6815 + 0.0058 * sin(clamp(t, 0.0, 1.0) * 2.5) + vEyes.w * (vEyes.w > 0.0 ? 0.0055 : 0.0055 * (1.0 - t));
    float thick = (vLooks.x > 0.0 ? 0.0036 : 0.0026) * (1.15 - 0.6 * t);
    float brow = smoothstep(thick + px, thick - 0.0006 - px, abs(p.y - arch)) * smoothstep(-0.03, 0.08, t) * smoothstep(1.03, 0.9, t);
    c = mix(c, ink, brow * (0.72 + 0.16 * sin(p.x * 3200.0 + p.y * 1500.0)));

    // Eyes: an almond with an iris, under a lid that casts a little shade.
    float size = 1.1 + vLooks.z * 0.1 + max(0.0, vEyes.w) * 0.12;
    vec2 e = (p - vec2(0.0312, 1.6612)) / size;
    e.y -= e.x * 0.07;
    float q = e.x / 0.0152;
    float bow = max(0.0, 1.0 - q * q);
    float open = 1.0 - vFace.z;
    float top = mix(-0.0036, 0.0074, open) * pow(bow, 0.62);
    float low = -0.005 * (1.0 - 0.32 * max(0.0, vFace.y)) * pow(bow, 0.8);
    float within = smoothstep(-px, px, top - e.y) * smoothstep(-px, px, e.y - low) * step(abs(q), 1.0) * step(0.5, open);
    if (within > 0.0) {
      vec2 at = e - vec2(side * vFace.w * 0.0052, 0.0011);
      float r = length(at);
      vec3 ball = mix(vec3(0.64, 0.61, 0.58), vec3(0.52, 0.36, 0.32), smoothstep(0.7, 1.05, abs(q)));
      vec3 iris = vEyes.rgb * (1.1 + smoothstep(0.002, -0.004, at.y) * 1.3) * (0.85 + 0.15 * sin(atan(at.y, at.x) * 24.0));
      iris *= smoothstep(0.0068, 0.0052, r) * 0.8 + 0.2;
      ball = mix(ball, iris, smoothstep(0.0063 + px, 0.0063 - px, r));
      ball *= smoothstep(0.0028 - px, 0.0028 + px, r);
      ball *= 0.55 + 0.45 * smoothstep(0.0, 0.0036, top - e.y);
      ball += min(1.0, 0.0012 / px) * smoothstep(0.0013 + px, 0.0013 - px * 0.5, length(at - vec2(side * 0.0021, 0.0024)));
      ball = mix(ball, skin * 0.5, smoothstep(0.0012, 0.006, px) * 0.75); // no glowing dots far away
      c = mix(c, ball, within);
      gloss = mix(gloss, 0.22, within);
    }
    float lash = (vLooks.x > 0.0 ? 0.0009 : 0.0015) * (0.75 + 0.6 * smoothstep(0.0, 1.0, q));
    float lid = smoothstep(lash + px, lash - px * 0.5, abs(e.y - top)) * step(abs(q), 1.04);
    c = mix(c, vec3(0.03, 0.018, 0.014), lid * 0.9);
    c *= 1.0 - 0.3 * smoothstep(0.0011 + px, 0.0, abs(e.y - top - 0.0034)) * smoothstep(1.1, 0.7, abs(q)) * open;
    c *= 1.0 - 0.22 * smoothstep(0.0012 + px, 0.0, abs(e.y - low)) * step(abs(q), 1.0);

    // The mouth.
    float grin = vFace.y;
    float wide = 0.0215 + 0.0042 * grin - 0.004 * vFace.x * (1.0 - max(0.0, grin));
    float m = p.x / wide;
    float lip = max(0.0, 1.0 - m * m);
    float line = 1.5848 + grin * 0.0052 * (m * m - 0.35);
    float gap = vFace.x * 0.0145 * pow(lip, 0.7);
    float high = line + 0.0053 * lip * (1.0 - 0.28 * exp(-p.x * p.x / 0.000016));
    float bottom = line - gap - 0.0066 * pow(lip, 0.8);
    float lips = smoothstep(-px, px, high - p.y) * smoothstep(-px, px, p.y - bottom) * step(m, 1.0);
    c = mix(c, skin * (vLooks.x > 0.0 ? vec3(0.84, 0.57, 0.54) : vec3(0.86, 0.45, 0.43)), lips * 0.9);
    gloss = mix(gloss, 0.42, lips);
    float hole = smoothstep(-px, px, line - p.y) * smoothstep(-px, px, p.y - line + gap) * step(m, 1.0) * step(0.04, vFace.x);
    vec3 inside = mix(vec3(0.1, 0.016, 0.014), vec3(0.42, 0.13, 0.12), smoothstep(line - gap * 0.45, line - gap, p.y));
    inside = mix(inside, vec3(0.74, 0.71, 0.64), smoothstep(-px, px, p.y - line + 0.0042 * lip) * smoothstep(1.0, 0.85, m));
    c = mix(c, inside, hole);
    c *= 1.0 - 0.62 * smoothstep(0.0008 + px, 0.0, abs(p.y - line)) * step(m, 1.03) * (1.0 - hole);
    c *= 1.0 - 0.22 * max(0.0, grin) * dab(p, vec2(wide + 0.003, line + 0.002), vec2(0.003, 0.006));
  }
  // Stripes, checks and little flowers, by the kind of print.
  vec3 print(vec3 c) {
    vec3 other = dot(c, vec3(0.33)) > 0.16 ? c * 0.36 : mix(c, vec3(0.62, 0.57, 0.47), 0.75);
    vec3 p = vPlace;
    float k = 0.0;
    if (vPrint.x < 1.5) k = step(0.62, fract(p.y * mix(13.0, 26.0, vPrint.y)));
    else if (vPrint.x < 2.5) k = step(1.29, p.y) * step(p.y, 1.36) * 0.9;
    else {
      vec2 g = vec2(atan(p.x - vPrint.z, p.z) * (vPrint.z == 0.0 ? 0.16 : 0.055), p.y) * mix(26.0, 40.0, vPrint.y);
      g.x += step(1.0, mod(g.y, 2.0)) * 0.5;
      vec2 d = fract(g) - 0.5;
      float a = atan(d.y, d.x);
      k = smoothstep(0.03, -0.03, length(d) - 0.12 - 0.13 * abs(sin(a * 2.5 + floor(g.x)))) * smoothstep(1.4, 1.36, p.y);
    }
    return mix(c, other, k);
  }
  // The gator catcher's: open at the neck, a zip, and tapes with a bright middle.
  vec3 vest(vec3 c) {
    vec2 p = vec2(abs(vPlace.x), vPlace.y);
    float px = fwidth(p.y) + fwidth(p.x) + 0.0002;
    bool ahead = vPlace.z > 0.0;
    float neck = ahead ? p.y - 1.285 - p.x * 2.5 : p.y - 1.44;
    float tape = min(min(abs(p.y - 1.075), abs(p.y - 1.19)), p.y > 1.19 ? abs(p.x - 0.09) : 1.0);
    c = mix(c, vec3(0.4, 0.46, 0.08), smoothstep(0.0215 + px, 0.0215 - px, tape));
    float shine = smoothstep(0.0105 + px, 0.0105 - px, tape);
    c = mix(c, vec3(0.5, 0.51, 0.5), shine);
    gloss = mix(gloss, 0.36, shine);
    if (ahead) c *= 1.0 - 0.75 * smoothstep(0.0036 + px, 0.0036 - px, p.x);
    c *= 1.0 - 0.6 * smoothstep(1.0, 0.993, p.y);
    c *= 1.0 - 0.6 * smoothstep(-0.02 - px, -0.012, neck);
    vec3 shirt = ahead && p.y > 1.4 + p.x * 1.5 ? vec3(0.5, 0.48, 0.44) : vec3(0.045, 0.069, 0.107);
    return mix(c, shirt, smoothstep(-px, px, neck));
  }`;
const weave = (shader) => {
  const s = shader;
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>
      ${PAINT}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      bool skinned = vTint < 0.5;
      bool haired = abs(vTint - ${TINT.hair}.0) < 0.5;
      bool leather = abs(vTint - ${TINT.shoes}.0) < 0.5;
      float cloth = skinned || haired || leather || vTint > ${TINTS}.0 - 0.5 ? 0.0 : 1.0;
      float fold = folds(vPlace);
      float strand = 0.0;
      gloss = 0.88;
      if (skinned) {
        gloss = 0.56;
        if (vPlace.y > 1.54 && vPlace.z > 0.03) paintFace(diffuseColor.rgb);
      } else if (haired) {
        gloss = 0.66;
        strand = tress(vPlace);
        diffuseColor.rgb *= 1.0 + strand * 0.28;
      } else if (leather) gloss = 0.66;
      else if (vPrint.x > ${VEST}.0 - 0.5 && vPlace.y < 0.126 && abs(vPlace.x) < 0.16) diffuseColor.rgb *= 0.12; // boots, black all over
      else if (cloth > 0.5) {
        if (vPrint.x > ${VEST}.0 - 0.5) {
          if (abs(vTint - ${TINT.coat}.0) < 0.5) diffuseColor.rgb = vest(diffuseColor.rgb);
          else if (vPlace.z > 0.0 && vPlace.y > 1.4 + abs(vPlace.x) * 1.5) diffuseColor.rgb = vec3(0.5, 0.48, 0.44); // the undershirt
        } else if (vPrint.x > 0.5 && abs(vTint - ${TINT.shirt}.0) < 0.5) diffuseColor.rgb = print(diffuseColor.rgb);
        diffuseColor.rgb *= 1.0 + fold * 0.07 + sin(vPlace.x * 900.0) * sin(vPlace.y * 900.0) * 0.05;
        // Trousers are palest on the thighs and the knees.
        if (abs(vTint - ${TINT.pants}.0) < 0.5) diffuseColor.rgb *= 0.9 + 0.32 * smoothstep(0.0, 0.09, vPlace.z) * (smoothstep(0.44, 0.52, vPlace.y) * smoothstep(0.85, 0.7, vPlace.y));
      }`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = gloss;`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (cloth > 0.5) {
        vec2 e = vec2(0.004, 0.0);
        // Deepest at the elbows, the waist, the knees and the ankles.
        float reach = abs(vPlace.x) > 0.17 ? vPlace.y - 1.11 : vPlace.y - 1.0;
        float creased = 1.0 + 1.9 * (exp(-reach * reach * 220.0) + exp(-pow(vPlace.y - 0.48, 2.0) * 300.0) + exp(-pow(vPlace.y - 0.13, 2.0) * 260.0));
        vec3 slope = vec3(folds(vPlace + e.xyy), folds(vPlace + e.yxy), folds(vPlace + e.yyx)) - fold;
        normal = normalize(normal - (viewMatrix * vec4(slope, 0.0)).xyz * creased);
      } else if (haired) {
        vec2 e = vec2(0.0012, 0.0);
        vec3 slope = vec3(tress(vPlace + e.xyy), tress(vPlace + e.yxy), tress(vPlace + e.yyx)) - strand;
        normal = normalize(normal - (viewMatrix * vec4(slope, 0.0)).xyz * (vBrow.a > 1.5 ? 1.0 : 0.5));
      }`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      if (skinned) reflectedLight.directDiffuse += seep(normal, geometryViewDir, vec3(0.42, 0.15, 0.08), slight(normalize(vNormal), vViewPosition)) * diffuseColor.rgb * RECIPROCAL_PI;
      else if (haired) reflectedLight.directDiffuse += seep(normal, geometryViewDir, vec3(0.3, 0.2, 0.12), 0.6) * diffuseColor.rgb * RECIPROCAL_PI;`)
    .replace('#include <opaque_fragment>', `
      float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
      outgoingLight += (diffuseColor.rgb + 0.02) * rim * (0.35 + cloth * 0.4);
      #include <opaque_fragment>`);
};

// One body fits all, then everybody gets shoulders, hips, a waist and a jaw.
const BODY = `
  uniform highp sampler2D troupe;
  attribute vec4 rig;
  float tintOf() { return mod(rig.w, 16.0); }
  vec4 bodyTexel(int x) { return texelFetch(troupe, ivec2(x, int(getIndirectIndex(gl_DrawID))), 0); }
  mat4 boneRows() {
    int a = ${HEAD_ROOM} + int(rig.x) * 3, b = ${HEAD_ROOM} + int(rig.y) * 3;
    float k = rig.z / 255.0;
    return mat4(mix(bodyTexel(a), bodyTexel(b), k), mix(bodyTexel(a + 1), bodyTexel(b + 1), k), mix(bodyTexel(a + 2), bodyTexel(b + 2), k), vec4(0.0));
  }
  bool shown() {
    int held = int(rig.w) / 16;
    return held == 0 || ((int(bodyTexel(${HAND}).x) >> (held - 1)) & 1) == 1;
  }
  float hump(float x, float w) { return exp(-x * x / (w * w)); }
  // How far the front of the trunk comes out.
  float front(vec2 p, vec4 b) {
    return b.w * 0.026 * hump(p.y - 1.285, 0.062) * hump(abs(p.x) - 0.07, 0.062) + b.z * 0.05 * hump(p.y - 1.08, 0.13) * hump(p.x, 0.16);
  }
  vec3 build(vec3 p, inout vec3 n) {
    vec4 b = bodyTexel(${BUILD}), l = bodyTexel(${LOOKS});
    if (rig.x > 2.5 && rig.x < 6.5) {
      p.x += sign(p.x) * b.x * 0.011;
      p.xz += (p.xz - vec2(sign(p.x) * 0.2, 0.0)) * (b.x * 0.1 + b.z * 0.08);
      return p;
    }
    if (p.y > 1.5) {
      p.x *= 1.0 + l.x * 0.075 * smoothstep(1.625, 1.56, p.y) * smoothstep(1.52, 1.54, p.y);
      if (p.y < 1.56 && p.z > 0.05) p.y -= l.x * 0.003;
      if (tintOf() < 0.5) p.z += l.y * 0.0035 * hump(p.x, 0.009) * hump(p.y - 1.622, 0.018) * step(0.06, p.z);
      if (tintOf() < 0.5 && p.y < 1.584 && p.z > 0.03) p.y -= bodyTexel(${FACE}).x * 0.005;
      if (bodyTexel(${HAND}).w > 0.5 && abs(tintOf() - ${TINT.hair}.0) < 0.5 && p.y > 1.69) p -= n * 0.009 * smoothstep(1.7, 1.73, p.y);
      p = mix(p, vec3(0.0, 1.51, 0.0) + (p - vec3(0.0, 1.51, 0.0)) * vec3(1.12, 1.07, 1.09), smoothstep(1.5, 1.55, p.y));
      p.y -= 0.01 * smoothstep(1.5, 1.55, p.y);
    } else {
      p.x *= 1.0 + b.x * 0.065 * smoothstep(1.2, 1.4, p.y) + b.y * 0.075 * hump(p.y - 0.9, 0.13) + (b.z * 0.12 - max(0.0, -b.x) * 0.06) * hump(p.y - 1.1, 0.12);
      if (p.z > 0.0 && p.y > 0.8) {
        float k = smoothstep(0.0, 0.05, p.z), d = front(p.xy, b);
        n = normalize(n - vec3(front(p.xy + vec2(0.005, 0.0), b) - d, front(p.xy + vec2(0.0, 0.005), b) - d, 0.0) * 200.0 * k * max(0.0, n.z));
        p.z += d * k;
      }
    }
    return p;
  }`;
const SHARED = `
  varying vec3 vPlace;
  varying float vTint;
  varying vec4 vFace;
  varying vec4 vEyes;
  varying vec4 vLooks;
  varying vec4 vBrow;
  varying vec3 vPrint;`;
const patch = (material, uniforms) => {
  const m = material;
  m.onBeforeCompile = (shader) => {
    const s = shader;
    const lit = m.isMeshStandardMaterial;
    Object.assign(s.uniforms, uniforms);
    if (lit) weave(s);
    s.vertexShader = s.vertexShader
      .replace('#include <batching_pars_vertex>', `#include <batching_pars_vertex>
        ${BODY}
        ${lit ? SHARED : ''}`)
      .replace('#include <batching_vertex>', 'mat4 batchingMatrix = mat4(1.0);')
      .replace('#include <beginnormal_vertex>', `mat4 rowsN = boneRows();
        vec3 bent = normal;
        build(position, bent);
        vec3 objectNormal = normalize(vec3(dot(rowsN[0].xyz, bent), dot(rowsN[1].xyz, bent), dot(rowsN[2].xyz, bent)));`)
      .replace('#include <begin_vertex>', `mat4 rows = boneRows();
        vec3 up = normal;
        vec4 at = vec4(build(position, up), 1.0);
        vec3 transformed = shown() ? vec3(dot(rows[0], at), dot(rows[1], at), dot(rows[2], at)) : vec3(0.0, -90.0, 0.0);`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        ${lit ? `vTint = tintOf();
        if (vTint < ${TINTS}.0 - 0.5) vColor.rgb *= bodyTexel(int(vTint)).rgb;
        vPlace = position;
        vFace = bodyTexel(${FACE});
        vEyes = bodyTexel(${EYES});
        vLooks = bodyTexel(${LOOKS});
        vBrow = bodyTexel(${TINT.hair});
        vPrint = vec3(bodyTexel(${HAND}).yz, rig.x > 2.5 && rig.x < 6.5 ? sign(position.x) * 0.2 : 0.0);` : ''}`);
  };
  return m;
};

export class People {
  constructor(list, closeUps) {
    this.group = new Group();
    this.closeUps = closeUps; // how many get the detailed body at once
    this.posers = list.map((p) => new Poser(p));
    const n = list.length;
    this.data = new Float32Array(WIDTH * n * 4);
    this.texture = new DataTexture(this.data, WIDTH, n, RGBAFormat, FloatType);
    this.texture.minFilter = NearestFilter;
    this.texture.magFilter = NearestFilter;
    const uniforms = { troupe: { value: this.texture } };
    this.meshes = [true, false].map((fine) => {
      const whole = humanGeometry(fine);
      const cuts = this.posers.map((q) => tailor(whole, q.worn));
      const total = (count) => cuts.reduce((sum, g) => sum + count(g), 0);
      const mesh = new BatchedMesh(n, total((g) => g.attributes.position.count), total((g) => g.index.count), patch(new MeshStandardMaterial({ vertexColors: true, envMapIntensity: 0.8 }), uniforms));
      cuts.forEach((g) => mesh.addInstance(mesh.addGeometry(g)));
      mesh.perObjectFrustumCulled = false;
      mesh.sortObjects = false;
      mesh.frustumCulled = false;
      mesh.castShadow = fine;
      mesh.receiveShadow = true;
      mesh.customDepthMaterial = patch(new MeshDepthMaterial(), uniforms);
      this.group.add(mesh);
      return mesh;
    });
    // Only those by the gator go into its shadow map.
    const [close] = this.meshes;
    const { onBeforeShadow } = close;
    close.onBeforeShadow = (...args) => {
      this.posers.forEach((q, i) => close.setVisibleAt(i, q.close && q.reach < SHADED));
      onBeforeShadow.apply(close, args);
    };
    close.onAfterShadow = () => this.posers.forEach((q, i) => close.setVisibleAt(i, q.close));
    // Everybody gets a soft patch of shade to stand on.
    const disc = new CircleGeometry(0.55, 14).rotateX(-Math.PI / 2);
    const fade = new Float32Array(16 * 4).fill(1);
    for (let i = 1; i < 16; i += 1) fade[i * 4 + 3] = 0;
    disc.setAttribute('color', new BufferAttribute(fade, 4));
    this.shade = new InstancedMesh(disc, new MeshBasicMaterial({
      color: 0x0a0d16, vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false,
    }), n);
    this.shade.instanceMatrix.setUsage(DynamicDrawUsage);
    this.shade.frustumCulled = false;
    this.group.add(this.shade);
    this.frustum = new Frustum();
    this.view = new Matrix4();
    this.sphere = new Sphere(new Vector3(), 1.3);
    this.eye = new Vector3();
  }

  update(time, dt, gator, camera) {
    this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.view);
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    const seen = [];
    this.posers.forEach((q) => {
      const p = q.person;
      q.close = false;
      q.shown = false;
      q.reach = Math.hypot(p.x - gator.x, p.z - gator.z);
      if (p.away) return;
      q.update(time, dt, gator);
      this.sphere.center.set(p.x, p.y + 0.9 + p.lift, p.z);
      const far = this.eye.distanceTo(this.sphere.center);
      if (far < 95 && (this.frustum.intersectsSphere(this.sphere) || q.reach < 4)) {
        q.far = far;
        seen.push(q);
      }
    });
    seen.sort((a, b) => a.far - b.far);
    seen.forEach((q, i) => {
      q.close = i < this.closeUps && q.far < NEAR;
      q.shown = true;
    });
    let row = 0;
    this.posers.forEach((q, i) => {
      this.meshes[0].setVisibleAt(i, q.close);
      this.meshes[1].setVisibleAt(i, q.shown && !q.close);
      if (!q.shown) return;
      q.write(this.data, i);
      const { person: p } = q;
      const size = max(0.35, 1 - p.lift * 0.5);
      this.shade.setMatrixAt(row, shift.makeScale(size, 1, size).setPosition(p.x, p.y + 0.025, p.z));
      row += 1;
    });
    this.meshes[0].visible = this.posers.some((q) => q.close);
    this.meshes[1].visible = row > 0;
    this.shade.count = row;
    this.shade.instanceMatrix.needsUpdate = true;
    this.texture.needsUpdate = true;
  }

  // Whatever clearing the scene would miss.
  dispose() {
    this.meshes.forEach((m) => {
      m.customDepthMaterial.dispose();
      m.dispose();
    });
    this.texture.dispose();
  }
}
