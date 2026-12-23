// One adult body with every hairstyle, garment and prop anybody might need.
// Each vertex knows its bones, its tint and its piece; `people.js` decides per
// person which pieces show.
import { BufferAttribute, InstancedBufferGeometry } from '../vendor/three.module.min.js';
import { Sculpt } from './sculpt.js';

// Bones: [parent, pivot]. Facing +z, so a person's left is +x.
export const BONES = [
  [-1, [0, 0.93, 0]], [0, [0, 1.03, 0]], [1, [0, 1.5, 0]],
  [1, [0.168, 1.395, 0]], [3, [0.2, 1.12, 0]], [1, [-0.168, 1.395, 0]], [5, [-0.2, 1.12, 0]],
  [0, [0.092, 0.9, 0]], [7, [0.097, 0.49, 0]], [0, [-0.092, 0.9, 0]], [9, [-0.097, 0.49, 0]],
  [8, [0.097, 0.09, 0]], [10, [-0.097, 0.09, 0]],
];
const [HIPS, CHEST, HEAD, ARM_L, FORE_L, ARM_R, FORE_R, LEG_L, SHIN_L, LEG_R, SHIN_R, FOOT_L, FOOT_R] = BONES.map((b, i) => i);

// Tints a person chooses; 8 means the vertex colour as it is.
export const TINT = {
  skin: 0, shirt: 1, pants: 2, hair: 3, shoes: 4, gear: 5, sleeve: 6, shin: 7, fixed: 8,
};
export const PIECES = [
  'shortHair', 'longHair', 'bun', 'curls', 'beard', 'glasses', 'backpack', 'cap', 'scarf', 'skirt', 'phone', 'book', 'cup', 'board',
  'calm', 'smile', 'gape', 'uniform', 'pole', 'jacket', 'tie',
];
export const PIECE = Object.fromEntries(PIECES.map((p, i) => [p, 2 ** i]));

const ONE = [1, 1, 1];
const DARK = [0.025, 0.02, 0.02];
const mark = (a, b = a, k = 0, tint = 'fixed', piece = '') => [a, b, k, TINT[tint], piece ? PIECES.indexOf(piece) + 1 : 0];

export function humanGeometry(fine) {
  const s = new Sculpt();
  const sides = fine ? 12 : 5;
  const loft = (rings, marks, color = ONE, opts = {}) => s.loft(rings, color, { sides, marks: Array.isArray(marks[0]) ? marks : rings.map(() => marks), ...opts });
  const ball = (x, y, z, r, m, color = ONE, squash = 1) => {
    s.mark = m;
    s.ball(x, y, z, r, color, squash, fine ? 8 : 4);
  };
  const box = (dims, m, color = ONE) => {
    s.mark = m;
    s.box(...dims, color);
  };
  const shade = (b, side, u) => { // soft creases under the arms and at the back
    const v = 1 - Math.max(0, -b) * 0.05 - Math.abs(Math.sin(u * 9)) * 0.05;
    return [v, v, v];
  };

  // --- Trunk
  const pants = (a, b, k) => mark(a, b, k, 'pants');
  const shirt = (a, b, k) => mark(a, b, k, 'shirt');
  loft(
    [[0, 0.82, 0, 0.09, 0.07], [0, 0.87, 0, 0.155, 0.105], [0, 0.94, -0.004, 0.163, 0.115], [0, 1.0, 0, 0.15, 0.106]],
    [pants(HIPS), pants(HIPS), pants(HIPS), pants(HIPS)],
  );
  loft(
    [[0, 0.93, 0, 0.169, 0.12], [0, 0.98, 0, 0.162, 0.115], [0, 1.06, 0.002, 0.15, 0.107], [0, 1.16, 0.004, 0.157, 0.11], [0, 1.28, 0.004, 0.176, 0.12], [0, 1.37, -0.002, 0.178, 0.108], [0, 1.43, -0.008, 0.135, 0.083], [0, 1.465, -0.01, 0.07, 0.062]],
    [shirt(HIPS), shirt(HIPS, CHEST, 0.3), shirt(HIPS, CHEST, 0.7), shirt(CHEST), shirt(CHEST), shirt(CHEST), shirt(CHEST), shirt(CHEST)],
    shade,
    { sides: fine ? 16 : 6 },
  );
  const skin = (a, b, k) => mark(a, b, k, 'skin');
  loft([[0, 1.43, -0.01, 0.056, 0.054], [0, 1.49, -0.004, 0.05, 0.052], [0, 1.545, 0.004, 0.05, 0.054]], [skin(CHEST), skin(CHEST, HEAD, 0.5), skin(HEAD)], [0.92, 0.9, 0.9]);

  // --- Arms and hands
  [[1, ARM_L, FORE_L], [-1, ARM_R, FORE_R]].forEach(([k, up, low]) => {
    loft(
      [[k * 0.125, 1.412, -0.006, 0.03, 0.05], [k * 0.165, 1.4, -0.003, 0.046, 0.056], [k * 0.187, 1.34, 0, 0.05, 0.056], [k * 0.198, 1.25, 0, 0.047, 0.05], [k * 0.202, 1.18, 0, 0.049, 0.05]],
      [shirt(CHEST), shirt(CHEST, up, 0.6), shirt(up), shirt(up), shirt(up)],
      shade,
    );
    const sleeve = (a, b, t) => mark(a, b, t, 'sleeve');
    loft(
      [[k * 0.199, 1.23, 0, 0.041], [k * 0.201, 1.15, 0, 0.04], [k * 0.203, 1.11, 0.002, 0.039], [k * 0.208, 1.04, 0.004, 0.041], [k * 0.216, 0.94, 0.008, 0.033], [k * 0.222, 0.87, 0.012, 0.028]],
      [sleeve(up), sleeve(up, low, 0.25), sleeve(up, low, 0.75), sleeve(low), sleeve(low), sleeve(low)],
    );
    const hand = skin(low);
    loft([[k * 0.225, 0.885, 0.012, 0.024], [k * 0.226, 0.84, 0.014, 0.02, 0.036], [k * 0.225, 0.78, 0.018, 0.019, 0.041], [k * 0.22, 0.73, 0.022, 0.015, 0.037], [k * 0.212, 0.685, 0.026, 0.008, 0.024]], hand, (b, side, u) => (fine && u > 0.6 && Math.abs(Math.sin(b * 6)) < 0.25 ? [0.7, 0.62, 0.6] : ONE));
    loft([[k * 0.218, 0.835, 0.04, 0.013], [k * 0.21, 0.8, 0.064, 0.012], [k * 0.203, 0.765, 0.07, 0.007]], hand, ONE, { sides: fine ? 7 : 4 });
  });

  // --- Legs and shoes
  [[1, LEG_L, SHIN_L, FOOT_L], [-1, LEG_R, SHIN_R, FOOT_R]].forEach(([k, up, low, foot]) => {
    loft(
      [[k * 0.08, 0.93, -0.004, 0.082, 0.1], [k * 0.09, 0.84, 0, 0.085, 0.095], [k * 0.095, 0.7, 0.002, 0.073, 0.08], [k * 0.097, 0.57, 0.004, 0.06, 0.066], [k * 0.097, 0.5, 0.004, 0.058, 0.062]],
      [pants(HIPS, up, 0.45), pants(up), pants(up), pants(up), pants(up, low, 0.3)],
      shade,
    );
    const shin = (a, b, t) => mark(a, b, t, 'shin');
    loft(
      [[k * 0.097, 0.55, 0.004, 0.054, 0.058], [k * 0.097, 0.47, 0.004, 0.0535, 0.057], [k * 0.098, 0.36, -0.01, 0.052, 0.059], [k * 0.098, 0.2, -0.006, 0.039, 0.044], [k * 0.098, 0.095, -0.002, 0.041, 0.047]],
      [shin(up, low, 0.3), shin(low), shin(low), shin(low), shin(low, foot, 0.4)],
    );
    const shoe = mark(foot, foot, 0, 'shoes');
    loft([[k * 0.098, 0.075, -0.085, 0.02, 0.03], [k * 0.098, 0.068, -0.06, 0.036, 0.05], [k * 0.099, 0.075, 0, 0.041, 0.055], [k * 0.101, 0.057, 0.08, 0.045, 0.043], [k * 0.102, 0.045, 0.15, 0.043, 0.032], [k * 0.1, 0.038, 0.19, 0.022, 0.018]], shoe, ONE, { flat: true, sides: fine ? 12 : 5 });
    loft([[k * 0.098, 0.014, -0.09, 0.034, 0.014], [k * 0.1, 0.014, 0.06, 0.049, 0.014], [k * 0.102, 0.014, 0.16, 0.046, 0.014], [k * 0.1, 0.014, 0.198, 0.024, 0.012]], mark(foot), [0.82, 0.8, 0.76], { flat: true, sides: fine ? 10 : 5 });
  });

  // --- Head and face
  const face = skin(HEAD);
  const tone = (b, side, u) => { // rosier cheeks, a shaded jaw
    const cheek = b < -0.3 && Math.abs(side) > 0.4 && u > 0.25 && u < 0.55 ? 0.08 : 0;
    return [1, 1 - cheek, 1 - cheek * 1.2].map((v) => v * (u < 0.12 ? 0.86 : 1));
  };
  loft([[0, 1.522, 0.03, 0.026, 0.03], [0, 1.538, 0.028, 0.044, 0.054], [0, 1.565, 0.016, 0.058, 0.074], [0, 1.6, 0.008, 0.067, 0.087], [0, 1.645, 0.002, 0.073, 0.095], [0, 1.69, -0.002, 0.075, 0.098], [0, 1.735, -0.004, 0.068, 0.088], [0, 1.765, -0.006, 0.047, 0.062], [0, 1.778, -0.006, 0.012, 0.016]], face, tone, { sides: fine ? 18 : 6 });
  [-1, 1].forEach((k) => {
    ball(k * 0.075, 1.645, -0.002, 0.021, face, [0.95, 0.86, 0.84], 1.35);
    if (!fine) {
      ball(k * 0.029, 1.662, 0.085, 0.011, mark(HEAD), DARK);
      return;
    }
    ball(k * 0.029, 1.661, 0.0795, 0.0142, mark(HEAD), [0.8, 0.78, 0.76], 0.86);
    ball(k * 0.029, 1.661, 0.0868, 0.0088, mark(HEAD), [0.05, 0.028, 0.015]);
    loft([[k * 0.013, 1.684, 0.096, 0.003], [k * 0.03, 1.69, 0.093, 0.0052], [k * 0.049, 1.684, 0.08, 0.003]], mark(HEAD, HEAD, 0, 'hair'), [0.7, 0.7, 0.7], { flat: true, sides: 6 });
    loft([[k * 0.014, 1.673, 0.092, 0.002], [k * 0.029, 1.676, 0.0945, 0.003], [k * 0.045, 1.671, 0.084, 0.002]], face, [0.72, 0.66, 0.66], { flat: true, sides: 5 }); // lids
  });
  loft([[0, 1.668, 0.09, 0.008, 0.006], [0, 1.638, 0.102, 0.012, 0.011], [0, 1.622, 0.105, 0.015, 0.012], [0, 1.612, 0.094, 0.011, 0.008]], face, [0.97, 0.91, 0.9], { sides: fine ? 9 : 5 });
  const LIP = [0.72, 0.4, 0.38];
  if (fine) {
    loft([[-0.022, 1.584, 0.086, 0.002], [0, 1.584, 0.0945, 0.0055, 0.004], [0.022, 1.584, 0.086, 0.002]], mark(HEAD, HEAD, 0, 'skin', 'calm'), LIP, { flat: true, sides: 6 });
  }
  loft([[-0.031, 1.593, 0.078, 0.003], [-0.016, 1.581, 0.092, 0.008, 0.005], [0, 1.577, 0.0955, 0.0095, 0.005], [0.016, 1.581, 0.092, 0.008, 0.005], [0.031, 1.593, 0.078, 0.003]], mark(HEAD, HEAD, 0, 'fixed', 'smile'), (b) => (b > 0.1 ? [0.95, 0.94, 0.92] : [0.45, 0.12, 0.11]), { flat: true, sides: 8 });
  loft([[0, 1.553, 0.08, 0.008, 0.005], [0, 1.563, 0.0885, 0.017, 0.007], [0, 1.578, 0.0935, 0.019, 0.006], [0, 1.592, 0.0905, 0.011, 0.005]], mark(HEAD, HEAD, 0, 'fixed', 'gape'), [0.16, 0.03, 0.03], { sides: 10 });

  // --- Hair, beards and headgear
  const lock = (b, side, u) => {
    const v = 0.86 + Math.sin(side * 23 + u * 4) * 0.1;
    return [v, v, v];
  };
  const hair = (piece) => mark(HEAD, HEAD, 0, 'hair', piece);
  const crown = (piece) => loft([[0, 1.585, -0.052, 0.058, 0.044], [0, 1.63, -0.036, 0.077, 0.068], [0, 1.69, -0.017, 0.083, 0.09], [0, 1.735, -0.007, 0.078, 0.098], [0, 1.775, -0.008, 0.058, 0.076], [0, 1.795, -0.01, 0.014, 0.02]], hair(piece), lock, { sides: fine ? 20 : 7 });
  crown('shortHair');
  crown('longHair');
  loft([[0, 1.33, -0.105, 0.05, 0.012], [0, 1.4, -0.1, 0.086, 0.028], [0, 1.5, -0.072, 0.094, 0.05], [0, 1.6, -0.045, 0.09, 0.068], [0, 1.68, -0.03, 0.084, 0.076]], hair('longHair'), lock, { sides: fine ? 16 : 6 });
  crown('bun');
  ball(0, 1.79, -0.062, 0.048, hair('bun'), [0.9, 0.9, 0.9], 0.85);
  loft([[0, 1.57, -0.07, 0.06, 0.05], [0, 1.63, -0.05, 0.106, 0.09], [0, 1.7, -0.024, 0.123, 0.115], [0, 1.77, -0.012, 0.118, 0.12], [0, 1.835, -0.014, 0.085, 0.088], [0, 1.865, -0.016, 0.03, 0.03]], hair('curls'), (b, side, u) => {
    const v = 0.8 + Math.sin(side * 40) * Math.sin(u * 40) * 0.2;
    return [v, v, v];
  }, { sides: fine ? 18 : 6 });
  loft([[0, 1.512, 0.034, 0.03, 0.032], [0, 1.535, 0.03, 0.05, 0.059], [0, 1.568, 0.014, 0.0625, 0.0775], [0, 1.6, -0.006, 0.0695, 0.082]], hair('beard'), lock);
  const scarf = (a, b, k) => mark(a, b, k, 'gear', 'scarf');
  loft([[0, 1.34, 0.004, 0.13, 0.115], [0, 1.42, 0, 0.115, 0.095], [0, 1.49, -0.006, 0.076, 0.076], [0, 1.545, -0.012, 0.078, 0.085], [0, 1.62, -0.024, 0.089, 0.094], [0, 1.7, -0.018, 0.09, 0.1], [0, 1.755, -0.006, 0.078, 0.095], [0, 1.795, -0.008, 0.04, 0.05], [0, 1.803, -0.008, 0.01]], [scarf(CHEST), scarf(CHEST), scarf(CHEST, HEAD, 0.6), scarf(HEAD), scarf(HEAD), scarf(HEAD), scarf(HEAD), scarf(HEAD), scarf(HEAD)], shade, { sides: fine ? 18 : 6 });
  const cap = mark(HEAD, HEAD, 0, 'gear', 'cap');
  loft([[0, 1.708, -0.006, 0.085, 0.103], [0, 1.75, -0.008, 0.08, 0.097], [0, 1.79, -0.01, 0.055, 0.066], [0, 1.806, -0.01, 0.012]], cap, ONE, { sides: fine ? 16 : 6 });
  loft([[0, 1.712, 0.07, 0.068, 0.006], [0, 1.708, 0.13, 0.06, 0.006], [0, 1.7, 0.168, 0.03, 0.004]], cap, [0.85, 0.85, 0.85], { flat: true });
  if (fine) {
    const wire = mark(HEAD, HEAD, 0, 'fixed', 'glasses');
    [-1, 1].forEach((k) => {
      const rim = [];
      for (let i = 0; i <= 10; i += 1) rim.push([k * 0.031 + Math.cos((i / 10) * 6.283) * 0.022, 1.66 + Math.sin((i / 10) * 6.283) * 0.018, 0.101, 0.0022]);
      loft(rim, wire, DARK, { sides: 4 });
      loft([[k * 0.053, 1.664, 0.1, 0.0022], [k * 0.078, 1.664, 0.0, 0.0022]], wire, DARK, { sides: 4 });
    });
    loft([[-0.01, 1.664, 0.102, 0.0022], [0.01, 1.664, 0.102, 0.0022]], wire, DARK, { sides: 4, flat: true });
  }

  // --- Clothes over clothes
  const skirt = (a, b, k) => mark(a, b, k, 'pants', 'skirt');
  loft([[0, 0.48, 0.012, 0.212, 0.19], [0, 0.7, 0.006, 0.198, 0.172], [0, 0.86, 0, 0.186, 0.146], [0, 0.96, 0, 0.175, 0.127], [0, 1.0, 0, 0.168, 0.121]], skirt(HIPS), (b, side) => {
    const v = 0.9 + Math.sin(Math.atan2(b, side) * 9) * 0.1;
    return [v, v, v];
  }, { sides: fine ? 20 : 7 });
  const jacket = (a, b, k) => mark(a, b, k, 'gear', 'jacket');
  loft([[0, 0.85, -0.004, 0.2, 0.158], [0, 1.0, -0.004, 0.176, 0.129], [0, 1.16, 0, 0.165, 0.117], [0, 1.3, 0, 0.183, 0.126], [0, 1.385, -0.004, 0.178, 0.11], [0, 1.44, -0.014, 0.128, 0.08]], [jacket(HIPS), jacket(HIPS, CHEST, 0.4), jacket(CHEST), jacket(CHEST), jacket(CHEST), jacket(CHEST)], (b, side) => (b < -0.86 && Math.abs(side) < 0.32 ? [2.2, 2.2, 2.1] : ONE), { sides: fine ? 22 : 7 });
  [[1, ARM_L], [-1, ARM_R]].forEach(([k, up]) => loft([[k * 0.125, 1.416, -0.006, 0.035, 0.056], [k * 0.168, 1.404, -0.003, 0.053, 0.063], [k * 0.19, 1.34, 0, 0.056, 0.062], [k * 0.202, 1.1, 0, 0.05, 0.052]], [jacket(CHEST), jacket(CHEST, up, 0.6), jacket(up), jacket(up)]));
  loft([[0, 1.43, 0.074, 0.014, 0.01], [0, 1.4, 0.112, 0.012, 0.008], [0, 1.25, 0.132, 0.022, 0.006], [0, 1.1, 0.12, 0.028, 0.006], [0, 1.06, 0.118, 0.004]], mark(CHEST, CHEST, 0, 'fixed', 'tie'), [0.75, 0.16, 0.03], { sides: 6 });

  // --- Things to carry
  const pack = mark(CHEST, CHEST, 0, 'gear', 'backpack');
  loft([[0, 1.02, -0.17, 0.11, 0.05], [0, 1.06, -0.185, 0.135, 0.078], [0, 1.22, -0.185, 0.137, 0.078], [0, 1.36, -0.17, 0.12, 0.062], [0, 1.41, -0.15, 0.07, 0.035]], pack, (b, side, u) => (u > 0.42 && u < 0.5 ? [0.55, 0.55, 0.55] : ONE));
  loft([[0, 1.07, -0.262, 0.085, 0.02], [0, 1.17, -0.268, 0.09, 0.026], [0, 1.22, -0.26, 0.08, 0.02]], pack, [0.8, 0.8, 0.8]);
  [-1, 1].forEach((k) => loft([[k * 0.09, 1.38, -0.12, 0.02, 0.008], [k * 0.105, 1.435, -0.03, 0.021, 0.009], [k * 0.11, 1.37, 0.108, 0.02, 0.008], [k * 0.125, 1.2, 0.108, 0.018, 0.007], [k * 0.15, 1.08, 0, 0.016, 0.007]], pack, [0.7, 0.7, 0.7], { sides: fine ? 7 : 4 }));
  // Held out along the forearm, so it stands upright once the arm is raised.
  const phone = mark(FORE_R, FORE_R, 0, 'fixed', 'phone');
  box([-0.305, 0.692, 0.03, -0.145, 0.702, 0.112], phone, [0.02, 0.02, 0.025]);
  box([-0.299, 0.7022, 0.036, -0.151, 0.704, 0.106], phone, [0.5, 0.75, 1.1]);
  if (fine) ball(-0.285, 0.69, 0.095, 0.009, phone, [0.12, 0.14, 0.18]);
  const book = mark(FORE_L, FORE_L, 0, 'fixed', 'book');
  box([-0.02, 0.74, 0.03, 0.2, 0.755, 0.2], book, [0.9, 0.24, 0.04]);
  box([-0.012, 0.756, 0.036, 0.192, 0.772, 0.194], book, [0.94, 0.91, 0.82]);
  loft([[-0.215, 0.76, 0.0, 0.026], [-0.215, 0.76, 0.12, 0.036]], mark(FORE_R, FORE_R, 0, 'fixed', 'cup'), [0.46, 0.28, 0.14], { sides: fine ? 10 : 5, flat: true });
  loft([[-0.215, 0.76, 0.12, 0.039], [-0.215, 0.76, 0.135, 0.036]], mark(FORE_R, FORE_R, 0, 'fixed', 'cup'), [0.05, 0.04, 0.04], { sides: fine ? 10 : 5, flat: true });
  // A skateboard under the left arm, grip side in.
  const board = mark(ARM_L, ARM_L, 0, 'gear', 'board');
  loft([[0.285, 1.16, -0.4, 0.008, 0.05], [0.28, 1.13, -0.33, 0.008, 0.095], [0.28, 1.12, 0, 0.008, 0.1], [0.28, 1.13, 0.33, 0.008, 0.095], [0.285, 1.16, 0.4, 0.008, 0.05]], board, ONE, { flat: false, sides: 8 });
  [-0.22, 0.22].forEach((z) => [-0.06, 0.06].forEach((y) => ball(0.315, 1.12 + y, z, 0.026, mark(ARM_L, ARM_L, 0, 'fixed', 'board'), [0.9, 0.86, 0.75])));

  // --- The gator catcher
  const kit = mark(CHEST, CHEST, 0, 'fixed', 'uniform');
  const hat = mark(HEAD, HEAD, 0, 'fixed', 'uniform');
  const FELT = [0.42, 0.29, 0.15];
  loft([[0, 1.722, -0.004, 0.17, 0.185], [0, 1.73, -0.004, 0.174, 0.19], [0, 1.738, -0.004, 0.165, 0.18]], hat, FELT, { sides: fine ? 24 : 7 });
  loft([[0, 1.735, -0.004, 0.09, 0.105], [0, 1.8, -0.004, 0.08, 0.094], [0, 1.85, -0.004, 0.05, 0.062], [0, 1.862, -0.004, 0.012]], hat, FELT, { sides: fine ? 16 : 6 });
  loft([[0, 1.738, -0.004, 0.093, 0.108], [0, 1.76, -0.004, 0.0905, 0.1055]], hat, [0.05, 0.03, 0.02], { sides: fine ? 16 : 6 });
  ball(0, 1.768, 0.1, 0.014, hat, [1, 0.72, 0.2]);
  const VEST = [0.95, 0.2, 0.012];
  const vest = [[0, 1.05, 0.002, 0.163, 0.118], [0, 1.15, 0.004, 0.169, 0.12], [0, 1.28, 0.004, 0.187, 0.13], [0, 1.37, -0.002, 0.184, 0.115], [0, 1.425, -0.008, 0.132, 0.084]];
  loft(vest, kit, VEST, { sides: fine ? 22 : 7 });
  loft([[0, 1.12, 0.003, 0.17, 0.122], [0, 1.165, 0.004, 0.1735, 0.1235]], kit, [0.75, 0.85, 0.12], { sides: fine ? 22 : 7 });
  loft([[0, 1.235, 0.004, 0.182, 0.1275], [0, 1.28, 0.004, 0.189, 0.132]], kit, [0.75, 0.85, 0.12], { sides: fine ? 22 : 7 });
  box([-0.007, 1.05, 0.05, 0.007, 1.4, 0.137], kit, [0.03, 0.03, 0.04]);
  loft([[0, 0.965, 0, 0.169, 0.121], [0, 1.005, 0, 0.162, 0.115]], mark(HIPS, HIPS, 0, 'fixed', 'uniform'), [0.02, 0.018, 0.018], { sides: fine ? 16 : 6 });
  [-0.13, 0.12, 0.16].forEach((x) => box([x - 0.025, 0.9, 0.07, x + 0.025, 0.99, 0.125], mark(HIPS, HIPS, 0, 'fixed', 'uniform'), [0.03, 0.028, 0.03]));
  ball(0.085, 1.31, 0.122, 0.022, kit, [1, 0.75, 0.22], 1.2);
  // The snare: a pole out of the right fist with a loop of rope on the end.
  const pole = mark(FORE_R, FORE_R, 0, 'fixed', 'pole');
  loft([[-0.222, 1.15, 0.03, 0.015], [-0.222, -0.55, 0.03, 0.013]], pole, [0.75, 0.77, 0.8], { sides: 7 });
  loft([[-0.222, 1.17, 0.03, 0.021], [-0.222, 0.92, 0.03, 0.021]], pole, [0.9, 0.3, 0.02], { sides: 7 });
  const loop = [];
  for (let i = 0; i <= 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    loop.push([-0.222 + Math.sin(a) * 0.17, -0.55 - 0.2 + Math.cos(a) * 0.2, 0.03, 0.009]);
  }
  loft(loop, pole, [0.72, 0.5, 0.2], { sides: 5 });

  const flat = s.geometry();
  const g = new InstancedBufferGeometry();
  g.setIndex(flat.index);
  ['position', 'normal', 'color'].forEach((k) => g.setAttribute(k, flat.attributes[k]));
  const rig = new Float32Array(s.tag.length * 4);
  const piece = new Float32Array(s.tag.length);
  s.tag.forEach(([a, b, k, tint, which], i) => {
    rig.set([a, b, k, tint], i * 4);
    piece[i] = which;
  });
  g.setAttribute('rig', new BufferAttribute(rig, 4));
  g.setAttribute('piece', new BufferAttribute(piece, 1));
  return g;
}
