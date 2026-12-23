// Draws the crowd and the officer: everybody in one or two draw calls, posed on
// the graphics card from a small texture with one row of bones per person.
import {
  CircleGeometry, Color, DataTexture, DynamicDrawUsage, FloatType, Frustum, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, MeshStandardMaterial, NearestFilter, RGBAFormat, Sphere, Vector3,
} from '../vendor/three.module.min.js';
import {
  BONES, PIECE, TINT, humanGeometry,
} from './human.js';
import { DOWN_TIME } from './officer.js';
import { mulberry } from './textures.js';

const TINTS = 8;
const HEAD_ROOM = TINTS + 1; // tints, then the piece mask, then three texels a bone
const WIDTH = HEAD_ROOM + BONES.length * 3;
const SHADED = 5; // metres from the gator that the sharp little shadow map covers
const NEAR = 14; // metres within which faces and fingers matter

const SKIN = [0xf3cfb3, 0xe8b894, 0xd9a37c, 0xc68a62, 0xb57c55, 0x9c6844, 0x835337, 0x6b432d];
const HAIR = [0x17110d, 0x17110d, 0x2b1a10, 0x4a2c17, 0x7a4a22, 0xb98a4a, 0x7a3f24];
const GREY = [0x9a9792, 0x6d6a66, 0x3b332d];
const TOPS = [0x22201f, 0x22201f, 0xb5643f, 0x4a6272, 0xe6dcc6, 0x7d7f80, 0x5f6e3f, 0x8c2f39, 0xc79b43, 0x7b98a3, 0x64486a, 0xb4566a, 0xcf9f98];
const BOTTOMS = [0x2c3e5c, 0x2c3e5c, 0x3f5676, 0x1b1c20, 0x8a7a5c, 0x5a5f55, 0xb8a987];
const SHOES = [0xe6dfd0, 0x1a1a1c, 0x1a1a1c, 0x8a8d92, 0xa8455a, 0x3c5060];
const PACKS = [0x20242c, 0x3f5564, 0x5a6b4a, 0x94482f, 0x6b6f78, 0x7a2f4a];
const SHIRTS = [0xe8ecf2, 0xcfd8e6, 0xf3efe2, 0xb8c6d9];
const BLAZERS = [0x2b2f3a, 0x4a3b2c, 0x3a4636, 0x5c5148, 0x26334f];

// Who somebody is: colours, clothes, hair, build. Always the same for one id.
function dress(p) {
  const random = mulberry(p.id * 7919 + 17);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const c = new Color();
  const tints = new Float32Array(TINTS * 4);
  const set = (name, hex) => {
    c.setHex(hex);
    tints.set([c.r, c.g, c.b, 1], TINT[name] * 4);
  };
  const skin = pick(SKIN);
  let mask = 0;
  const wear = (...names) => names.forEach((n) => {
    mask += PIECE[n];
  });
  set('skin', skin);
  set('hair', pick(p.teacher ? GREY : HAIR));
  set('shoes', p.teacher ? pick([0x2a1c14, 0x18181a, 0x5c3a22]) : pick(SHOES));
  set('gear', pick(PACKS));
  if (p.officer) {
    set('shirt', 0x1a2338);
    set('pants', 0x161b28);
    set('sleeve', 0x1a2338);
    set('shin', 0x161b28);
    set('shoes', 0x0e0e10);
    wear('uniform', 'pole', 'shortHair', 'beard');
    return {
      tints, mask, tall: 1.05, wide: 1.13,
    };
  }
  const top = p.teacher ? pick(SHIRTS) : pick(TOPS);
  const bottom = pick(BOTTOMS);
  const style = random();
  let hair = 'shortHair';
  if (style > 0.4) hair = 'longHair';
  if (style > 0.64) hair = 'bun';
  if (style > 0.8) hair = 'curls';
  const long = p.teacher || random() < 0.3;
  const skirted = hair !== 'shortHair' && random() < 0.28;
  set('shirt', top);
  set('pants', bottom);
  set('sleeve', long ? top : skin);
  set('shin', skirted || (!p.teacher && random() < 0.5) ? skin : bottom);
  if (hair === 'longHair' && random() < 0.22) wear('scarf');
  else if (!p.teacher && hair === 'shortHair' && random() < 0.4) wear('cap', 'shortHair');
  else wear(hair);
  if (hair === 'shortHair' && random() < 0.4) wear('beard');
  if (random() < (p.teacher ? 0.6 : 0.22)) wear('glasses');
  if (skirted) wear('skirt');
  if (p.teacher) {
    wear('jacket');
    set('gear', pick(BLAZERS));
    set('sleeve', 0x000000);
    tints.copyWithin(TINT.sleeve * 4, TINT.gear * 4, TINT.gear * 4 + 4);
    if (hair === 'shortHair') wear('tie');
  } else if (p.filmer) wear('board');
  else if (!(mask % (PIECE.scarf * 2) >= PIECE.scarf) && random() < 0.6) wear('backpack');
  return {
    tints, mask, tall: 0.93 + random() * 0.13, wide: 0.92 + random() * 0.2,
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
const stride = (a, ph, reach, bend) => {
  a[LEG_L] = -sin(ph) * reach;
  a[LEG_R] = sin(ph) * reach;
  a[SHIN_L] = 0.1 + max(0, cos(ph)) * bend;
  a[SHIN_R] = 0.1 + max(0, -cos(ph)) * bend;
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

const POSES = {
  walk(a, p) {
    stride(a, p.phase, 0.46, 0.75);
    a[ARM_L] = sin(p.phase) * 0.4;
    a[ARM_R] = -sin(p.phase) * 0.4;
    a[CHEST + 1] = sin(p.phase) * 0.07;
  },
  run(a, p, t) {
    stride(a, p.phase, 0.95, 1.5);
    a[CHEST] = 0.22;
    a[ROOT] = abs(sin(p.phase)) * 0.09 - 0.04;
    if (p.officer) arms(a, [sin(p.phase) * 0.8, 0.12, -1.3], [-0.35, -0.12, -0.95]);
    else arms(a, [-2.55 + sin(t * 19) * 0.35, 0.4, -0.45], [-2.55 - sin(t * 19) * 0.35, -0.4, -0.45]); // hands in the air
  },
  idle(a, p, t) {
    a[ROOT + 2] = 0;
    a[CHEST] = sin(t * 1.3 + p.id) * 0.015;
    a[LEG_L + 2] = 0.05;
    a[LEG_R + 2] = -0.05;
    if (p.act === 'talk') {
      const mine = sin(t * 0.55 + p.id * 2.1) > 0.1;
      const g = mine ? 1 : 0;
      arms(a, [-0.3 - g * 0.35, 0.16, -0.9 - g * sin(t * 4.3 + p.id) * 0.35], [-0.25 - g * 0.4, -0.16, -0.8 - g * sin(t * 3.7) * 0.4]);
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
  phone: 'phone', photo: 'phone', read: 'book', coffee: 'cup',
};
// Pieces that come and go with the moment: faces, and whatever is in hand.
const extras = (p) => {
  let mask = 0;
  if (p.act === 'tumble') return PIECE.gape;
  if (p.state === 'film') mask += PIECE.phone;
  else if ((p.state === 'idle' || p.state === 'sit') && CARRY[p.act]) mask += PIECE[CARRY[p.act]];
  if (p.state === 'cheer' || p.state === 'film' || (p.state === 'idle' && p.act === 'talk') || p.state === 'hold') mask += PIECE.smile;
  else if (['flee', 'dodge', 'gawk', 'down', 'puff', 'lunge', 'dazed', 'chase', 'spot'].includes(p.state)) mask += PIECE.gape;
  else mask += PIECE.calm;
  return mask;
};

const world = new Matrix4();
const turn = new Matrix4();
const shift = new Matrix4();

class Poser {
  constructor(p) {
    this.person = p;
    Object.assign(this, dress(p));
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
      goal[b] = max(-0.5, Math.min(0.6, -(goal[[LEG_L, LEG_R][i]] + goal[[SHIN_L, SHIN_R][i]]) * (riding ? 1 : 0.6)));
    });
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
    data.set(this.tints, at);
    // Nobody carries a board under one arm while riding.
    const worn = RIDING.has(p.act) && Math.floor(this.mask / PIECE.board) % 2 ? this.mask - PIECE.board : this.mask;
    data[at + TINTS * 4] = worn + extras(p);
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
// Folds and a weave on anything worn, and a soft edge of light on everybody.
const weave = (shader) => {
  const s = shader;
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vPlace;
      varying float vCloth;
      float folds(vec3 p) {
        float a = sin(p.y * 31.0 + sin(p.x * 17.0 + p.z * 9.0) * 1.9);
        float b = sin(p.y * 13.0 - p.x * 22.0 + sin(p.z * 21.0) * 1.4);
        return a * 0.55 + b * 0.45;
      }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float fold = folds(vPlace);
      diffuseColor.rgb *= 1.0 + vCloth * (fold * 0.1 + sin(vPlace.x * 900.0) * sin(vPlace.y * 900.0) * 0.05);`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec2 e = vec2(0.004, 0.0);
        vec3 slope = vec3(folds(vPlace + e.xyy), folds(vPlace + e.yxy), folds(vPlace + e.yyx)) - fold;
        normal = normalize(normal - (viewMatrix * vec4(slope, 0.0)).xyz * vCloth * 1.5);
      }`)
    .replace('#include <opaque_fragment>', `
      float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
      outgoingLight += (diffuseColor.rgb + 0.02) * rim * (0.35 + vCloth * 0.45);
      #include <opaque_fragment>`);
};

const patch = (material, uniforms) => {
  const m = material;
  m.onBeforeCompile = (shader) => {
    const s = shader;
    Object.assign(s.uniforms, uniforms);
    if (m.isMeshStandardMaterial) weave(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        uniform highp sampler2D troupe;
        uniform int firstRow;
        attribute vec4 rig;
        attribute float piece;
        int troupeRow() { return firstRow + gl_InstanceID; }
        vec4 bodyTexel(int x) { return texelFetch(troupe, ivec2(x, troupeRow()), 0); }
        mat4 boneRows() {
          int a = ${HEAD_ROOM} + int(rig.x) * 3, b = ${HEAD_ROOM} + int(rig.y) * 3;
          return mat4(mix(bodyTexel(a), bodyTexel(b), rig.z), mix(bodyTexel(a + 1), bodyTexel(b + 1), rig.z), mix(bodyTexel(a + 2), bodyTexel(b + 2), rig.z), vec4(0.0));
        }
        bool worn() {
          if (piece < 0.5) return true;
          return ((int(bodyTexel(${TINTS}).x) >> (int(piece) - 1)) & 1) == 1;
        }`)
      .replace('#include <beginnormal_vertex>', `mat4 rowsN = boneRows();
        vec3 objectNormal = normalize(vec3(dot(rowsN[0].xyz, normal), dot(rowsN[1].xyz, normal), dot(rowsN[2].xyz, normal)));`)
      .replace('#include <begin_vertex>', `mat4 rows = boneRows();
        vec4 at = vec4(position, 1.0);
        vec3 transformed = worn() ? vec3(dot(rows[0], at), dot(rows[1], at), dot(rows[2], at)) : vec3(0.0, -90.0, 0.0);`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        if (rig.w < ${TINTS}.0 - 0.5) vColor.rgb *= bodyTexel(int(rig.w)).rgb;
        ${m.isMeshStandardMaterial ? `vPlace = position;
        vCloth = abs(rig.w - 1.5) < 0.6 || (rig.w > 5.5 && rig.w < 7.5) ? 1.0 : 0.0;` : ''}`)
      .replace('#include <common>', m.isMeshStandardMaterial ? '#include <common>\nvarying vec3 vPlace;\nvarying float vCloth;' : '#include <common>');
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
    this.meshes = [true, false].map((fine) => {
      const uniforms = { troupe: { value: this.texture }, firstRow: { value: 0 } };
      const mesh = new Mesh(humanGeometry(fine), patch(new MeshStandardMaterial({ vertexColors: true, roughness: 0.82, envMapIntensity: 0.8 }), uniforms));
      mesh.frustumCulled = false;
      mesh.castShadow = fine;
      mesh.receiveShadow = true;
      mesh.customDepthMaterial = patch(new MeshDepthMaterial(), uniforms);
      mesh.userData.first = uniforms.firstRow;
      this.group.add(mesh);
      return mesh;
    });
    // Only those by the gator go into its shadow map.
    const [close] = this.meshes;
    let drawn = 0;
    close.onBeforeShadow = () => {
      drawn = close.geometry.instanceCount;
      close.geometry.instanceCount = this.shaded;
    };
    close.onAfterShadow = () => {
      close.geometry.instanceCount = drawn;
    };
    // Everybody gets a soft patch of shade to stand on.
    const disc = new CircleGeometry(0.42, 14).rotateX(-Math.PI / 2);
    this.shade = new InstancedMesh(disc, new MeshBasicMaterial({
      color: 0x0a0d16, transparent: true, opacity: 0.3, depthWrite: false,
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
      if (p.away) return;
      q.update(time, dt, gator);
      this.sphere.center.set(p.x, p.y + 0.9 + p.lift, p.z);
      const far = this.eye.distanceTo(this.sphere.center);
      if (far < 95 && (this.frustum.intersectsSphere(this.sphere) || Math.hypot(p.x - gator.x, p.z - gator.z) < 4)) {
        q.far = far;
        seen.push(q);
      }
    });
    seen.sort((a, b) => a.far - b.far);
    const close = seen.filter((q, i) => i < this.closeUps && q.far < NEAR).length;
    const shown = [seen.slice(0, close), seen.slice(close)];
    const reach = ({ person }) => Math.hypot(person.x - gator.x, person.z - gator.z);
    shown[0].sort((a, b) => reach(a) - reach(b));
    this.shaded = shown[0].filter((q) => reach(q) < SHADED).length;
    let row = 0;
    shown.forEach((list, i) => {
      const mesh = this.meshes[i];
      mesh.userData.first.value = row;
      mesh.geometry.instanceCount = list.length;
      mesh.visible = list.length > 0;
      list.forEach((q) => {
        q.write(this.data, row);
        const { person: p } = q;
        const size = max(0.35, 1 - p.lift * 0.5);
        this.shade.setMatrixAt(row, shift.makeScale(size, 1, size).setPosition(p.x, p.y + 0.025, p.z));
        row += 1;
      });
    });
    this.shade.count = row;
    this.shade.instanceMatrix.needsUpdate = true;
    this.texture.needsUpdate = true;
  }

  // Whatever clearing the scene would miss.
  dispose() {
    this.meshes.forEach((m) => m.customDepthMaterial.dispose());
    this.texture.dispose();
  }
}
