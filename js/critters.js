// The second wave of animals: the sewers, Depot Park and the skatepark. Each
// model faces +z with its feet at y = 0; see animals.js for how they move.
import {
  BLACK, Sculpt, eye, mix,
} from './sculpt.js';

const WHISKER = [0.75, 0.72, 0.66];
export const whiskers = (s, k, x, y, z, reach) => [-0.3, 0.05, 0.4].forEach((a) => {
  s.loft([[k * x, y, z, 0.003], [k * (x + reach), y + a * reach * 0.6, z - reach * 0.25, 0.0012]], WHISKER, { sides: 4, bald: true });
});
// A mouth: a dark line under the muzzle, turned up at the ends.
export const smile = (s, y, z, wide, back, lift, color = [0.05, 0.03, 0.03]) => s.loft([-1, -0.6, 0, 0.6, 1].map((k) => [k * wide, y + k * k * lift, z - k * k * back, 0.0026 + (1 - k * k) * 0.002]), color, { sides: 5, flat: true, bald: true });

function rat() {
  const body = new Sculpt();
  const head = new Sculpt();
  const tail = new Sculpt();
  const FUR = [0.25, 0.145, 0.115];
  const PALE = [0.56, 0.4, 0.34];
  const PINK = [0.62, 0.36, 0.33];
  body.loft([[0, 0, -0.04, 0.16, 0.15], [0, 0.08, -0.04, 0.215, 0.2], [0, 0.22, -0.02, 0.2, 0.185], [0, 0.38, 0.02, 0.145, 0.135], [0, 0.5, 0.05, 0.1, 0.095], [0, 0.56, 0.06, 0.07]], (b, s, u) => mix(PALE, FUR, b * 1.4 + 0.8 + Math.sin(u * 70 + s * 9) * 0.06), { sides: 16 });
  [-1, 1].forEach((k) => {
    body.loft([[k * 0.13, 0.16, 0, 0.09, 0.11], [k * 0.16, 0.07, 0.07, 0.07, 0.07], [k * 0.14, 0.03, 0.12, 0.04, 0.03]], FUR, { sides: 9 });
    body.loft([[k * 0.14, 0.025, 0.08, 0.036, 0.022], [k * 0.15, 0.022, 0.2, 0.034, 0.017], [k * 0.15, 0.014, 0.27, 0.014, 0.008]], PINK, { sides: 7 });
    body.loft([[k * 0.1, 0.47, 0.07, 0.045], [k * 0.13, 0.36, 0.13, 0.034], [k * 0.07, 0.33, 0.2, 0.024], [k * 0.035, 0.36, 0.23, 0.02]], (b, s, u) => (u > 0.75 ? PINK : FUR), { sides: 8 });
    // Ears like two satellite dishes, one with a bite out of it.
    head.loft([[k * 0.1, 0.71, 0.005, 0.03, 0.012], [k * 0.135, 0.765, 0, k > 0 ? 0.075 : 0.068, 0.014], [k * 0.16, 0.83, -0.004, k > 0 ? 0.05 : 0.03, 0.01], [k * 0.165, 0.86, -0.004, 0.01]], (b, s) => (b < 0 && Math.abs(s) < 0.85 ? mix(PINK, [0.42, 0.2, 0.18], 0.6 - Math.abs(s)) : FUR), { sides: 11, bald: true });
    whiskers(head, k, 0.03, 0.6, 0.23, 0.16);
  });
  head.loft([[0, 0.61, -0.06, 0.055], [0, 0.65, -0.02, 0.1, 0.095], [0, 0.65, 0.06, 0.1, 0.09], [0, 0.63, 0.13, 0.072, 0.066], [0, 0.61, 0.2, 0.04, 0.04], [0, 0.602, 0.26, 0.02, 0.02], [0, 0.6, 0.275, 0.008]], (b) => mix(PALE, FUR, b * 1.6 + 0.8), { sides: 16 });
  [-1, 1].forEach((k) => eye(head, k, 0.055, 0.672, 0.108, 0.027, [0.09, 0.03, 0.022], [0.68, 0.1, 0.72]));
  head.ball(0, 0.608, 0.277, 0.0165, [0.66, 0.32, 0.3], 0.85);
  smile(head, 0.576, 0.236, 0.024, 0.03, 0.01);
  [-1, 1].forEach((k) => head.loft([[k * 0.0065, 0.584, 0.243, 0.0062, 0.004], [k * 0.006, 0.553, 0.242, 0.005, 0.003]], [0.86, 0.76, 0.48], { sides: 5, bald: true }));
  const path = [];
  for (let i = 0; i <= 16; i += 1) {
    const t = i / 16;
    path.push([Math.sin(t * 3.4) * 0.34, 0.03 + Math.sin(t * 2) * 0.02, -0.18 - t * 0.5 + Math.sin(t * 3.6) * 0.2, 0.026 * (1 - t) + 0.005]);
  }
  tail.loft(path, (b, s, u) => mix(PINK, [0.4, 0.22, 0.2], Math.round(u * 16) % 2 ? 0.7 : 0), { sides: 8, flat: true });
  return {
    body, head, tail, pivot: [0, 0.57, 0.04], tailPivot: [0, 0.05, -0.16],
  };
}

function otter() {
  const body = new Sculpt();
  const head = new Sculpt();
  const tail = new Sculpt();
  const FUR = [0.16, 0.095, 0.055];
  const PALE = [0.42, 0.31, 0.21];
  body.loft([[0, 0, -0.02, 0.13, 0.13], [0, 0.1, -0.03, 0.18, 0.175], [0, 0.3, -0.02, 0.165, 0.155], [0, 0.52, 0.01, 0.14, 0.13], [0, 0.68, 0.03, 0.115, 0.11], [0, 0.78, 0.04, 0.09, 0.09]], (b, s, u) => mix(PALE, FUR, b * 1.6 + 1 - u * 0.25), { sides: 16 });
  [-1, 1].forEach((k) => {
    body.loft([[k * 0.12, 0.13, 0.01, 0.075, 0.09], [k * 0.15, 0.06, 0.07, 0.06, 0.06], [k * 0.14, 0.025, 0.12, 0.04, 0.026]], FUR, { sides: 9 });
    body.loft([[k * 0.14, 0.02, 0.08, 0.045, 0.02], [k * 0.16, 0.016, 0.2, 0.07, 0.013], [k * 0.165, 0.01, 0.25, 0.05, 0.006]], [0.1, 0.07, 0.05], { sides: 9 }); // webbed
    body.loft([[k * 0.12, 0.62, 0.06, 0.046], [k * 0.15, 0.48, 0.13, 0.038], [k * 0.09, 0.44, 0.2, 0.03], [k * 0.04, 0.46, 0.23, 0.026]], FUR, { sides: 8 });
    head.loft([[k * 0.09, 0.94, 0.02, 0.026, 0.02], [k * 0.105, 0.965, 0.015, 0.024, 0.016], [k * 0.11, 0.982, 0.012, 0.008]], FUR, { sides: 8 });
    head.ball(k * 0.026, 0.858, 0.182, 0.032, PALE, 0.8, 9); // cheeks made for whiskers
    whiskers(head, k, 0.045, 0.858, 0.19, 0.12);
  });
  head.loft([[0, 0.8, -0.07, 0.07], [0, 0.88, -0.05, 0.112, 0.1], [0, 0.885, 0.03, 0.118, 0.098], [0, 0.875, 0.11, 0.095, 0.078], [0, 0.865, 0.17, 0.056, 0.05], [0, 0.862, 0.2, 0.02]], (b) => mix(PALE, FUR, b * 2 + 0.7), { sides: 18 });
  [-1, 1].forEach((k) => {
    eye(head, k, 0.055, 0.92, 0.119, 0.0265, [0.16, 0.075, 0.03], [0.5, 0.1, 0.86]);
    head.ball(k * 0.009, 0.884, 0.2235, 0.005, [0.002, 0.002, 0.002], 0.8, 5);
  });
  head.ball(0, 0.886, 0.204, 0.0225, BLACK, 0.8);
  smile(head, 0.838, 0.2, 0.04, 0.034, 0.014);
  // A clam, because there is always a clam.
  body.ball(0, 0.475, 0.262, 0.052, [0.5, 0.44, 0.38], 0.55, 12);
  body.loft([[-0.05, 0.475, 0.262, 0.002], [0, 0.475, 0.262, 0.056, 0.004], [0.05, 0.475, 0.262, 0.002]], [0.12, 0.1, 0.09], { sides: 8 });
  tail.loft([[0, 0.1, -0.14, 0.08], [0, 0.06, -0.3, 0.066, 0.05], [0, 0.04, -0.48, 0.045, 0.034], [0.04, 0.03, -0.66, 0.02, 0.016], [0.07, 0.03, -0.74, 0.006]], FUR, { sides: 10 });
  return {
    body, head, tail, pivot: [0, 0.79, 0.03], tailPivot: [0, 0.08, -0.14],
  };
}

// On all fours, which is also how it skates.
function possum() {
  const body = new Sculpt();
  const head = new Sculpt();
  const tail = new Sculpt();
  const GREY = [0.36, 0.34, 0.32];
  const WHITE = [0.82, 0.79, 0.73];
  const PINK = [0.72, 0.42, 0.4];
  const DARK = [0.03, 0.028, 0.028];
  // Shaggy: guard hairs stand out of the coat all over.
  const coat = [];
  for (let i = 0; i <= 14; i += 1) {
    const t = i / 14;
    const r = Math.sin(Math.min(1, 0.1 + t * 0.9) * Math.PI) ** 0.6;
    coat.push([0, 0.235 + r * 0.03, -0.34 + t * 0.58, 0.03 + r * 0.135, 0.03 + r * 0.14]);
  }
  body.loft(coat, (b, s, u) => mix(WHITE, GREY, b * 0.9 + 0.75 + Math.sin(u * 90 + s * 13) * 0.22), { sides: 18 });
  for (let i = 0; i < 70; i += 1) {
    const u = 0.1 + ((i * 0.618) % 1) * 0.78;
    const a = -0.2 + ((i * 0.377) % 1) * 3.5;
    const r = 0.13 * Math.sin(u * Math.PI) ** 0.5;
    const p = [Math.cos(a) * r, 0.255 + Math.sin(a) * r, -0.32 + u * 0.55];
    body.loft([[...p, 0.012], [p[0] * 1.24, 0.255 + (p[1] - 0.255) * 1.24, p[2] - 0.07, 0.001]], mix(WHITE, GREY, (i % 5) * 0.22), { sides: 4 });
  }
  [-1, 1].forEach((k) => {
    [-0.24, 0.16].forEach((z) => {
      const leg = [[k * 0.09, 0.24, z, 0.066], [k * 0.12, 0.13, z + 0.01, 0.042], [k * 0.12, 0.04, z + 0.03, 0.027]];
      body.limb('leg', leg, () => {
        body.loft(leg, DARK, { sides: 9 });
        [-0.5, 0, 0.5].forEach((a) => body.loft([[k * 0.12, 0.028, z + 0.03, 0.016], [k * 0.12 + a * 0.06, 0.01, z + 0.1, 0.007]], PINK, { sides: 6 }));
      });
    });
    // Paper-thin ears, black with pink tips.
    const ear = [[k * 0.065, 0.42, 0.25, 0.022, 0.01], [k * 0.095, 0.475, 0.24, 0.052, 0.011], [k * 0.11, 0.525, 0.235, 0.032, 0.009], [k * 0.112, 0.545, 0.235, 0.008]];
    head.limb('ear', ear, () => head.loft(ear, (b, s, u) => (u > 0.7 ? PINK : DARK), { sides: 10 }));
    whiskers(head, k, 0.022, 0.33, 0.49, 0.13);
  });
  // A long white face with a dark stripe up the middle and round each eye.
  head.loft([[0, 0.31, 0.17, 0.07], [0, 0.355, 0.23, 0.086, 0.085], [0, 0.365, 0.31, 0.078, 0.075], [0, 0.35, 0.39, 0.052, 0.05], [0, 0.335, 0.47, 0.028, 0.029], [0, 0.33, 0.53, 0.016, 0.017], [0, 0.33, 0.545, 0.006]], (b, s, u) => {
    if (u < 0.2) return GREY;
    if (u > 0.36 && u < 0.62 && Math.abs(Math.abs(s) - 0.72) < 0.24 && b > 0.1) return [0.14, 0.12, 0.12];
    return b > 0.86 && u < 0.55 ? [0.42, 0.38, 0.36] : WHITE;
  }, { sides: 22 });
  [-1, 1].forEach((k) => eye(head, k, 0.043, 0.384, 0.352, 0.0245, [0.07, 0.035, 0.025], [0.66, 0.16, 0.74]));
  head.ball(0, 0.336, 0.543, 0.0185, PINK, 0.9);
  smile(head, 0.312, 0.505, 0.03, 0.09, 0.014);
  for (let i = 0; i < 7; i += 1) [-1, 1].forEach((k) => head.loft([[k * (0.027 - i * 0.002), 0.313, 0.42 + i * 0.016, 0.0045], [k * (0.028 - i * 0.002), 0.298, 0.422 + i * 0.016, 0.001]], [0.92, 0.88, 0.75], { sides: 4 }));
  const curl = [];
  for (let i = 0; i <= 20; i += 1) {
    const t = i / 20;
    const a = Math.max(0, t - 0.45) * 8.4;
    curl.push([Math.sin(t * 4) * 0.03, 0.25 + t * 0.12 + (1 - Math.cos(a)) * 0.075, -0.33 - Math.min(t, 0.62) * 0.55 + Math.sin(a) * 0.085, 0.027 * (1 - t) + 0.006]);
  }
  tail.limb('tail', curl, () => tail.loft(curl, (b, s, u) => (u < 0.14 ? GREY : mix(PINK, [0.86, 0.66, 0.6], Math.round(u * 20) % 2 ? 0.7 : 0)), { sides: 9 }));
  return {
    body, head, tail, pivot: [0, 0.32, 0.2], tailPivot: [0, 0.25, -0.32],
  };
}

// A barred owl, holding up what it thinks of you.
function owl() {
  const body = new Sculpt();
  const head = new Sculpt();
  const BROWN = [0.2, 0.135, 0.09];
  const CREAM = [0.72, 0.64, 0.5];
  body.loft([[0, 0.06, -0.06, 0.05], [0, 0.12, -0.03, 0.13, 0.12], [0, 0.28, 0, 0.18, 0.16], [0, 0.45, 0.01, 0.18, 0.155], [0, 0.58, 0.01, 0.14, 0.125], [0, 0.64, 0.01, 0.1]], (b, s, u) => {
    if (b > 0.1) return mix(BROWN, CREAM, Math.sin(u * 62 + Math.sin(s * 9) * 1.4) > 0.72 ? 0.7 : 0);
    if (u > 0.72) return Math.sin(u * 95) > 0.1 ? CREAM : BROWN; // the bars that name it
    return Math.sin(s * 26) > 0.35 ? BROWN : CREAM;
  }, { sides: 30 });
  [-1, 1].forEach((k) => {
    const wing = [[0.135, 0.57, 0, 0.035, 0.05], [0.172, 0.44, -0.02, 0.04, 0.12], [0.165, 0.25, -0.075, 0.034, 0.11], [0.105, 0.06, -0.16, 0.016, 0.045]];
    body.loft(wing.map(([x, y, z, w, h]) => [(x - w * 0.5) * k, y, z, w * 0.6, h * 0.95]), BROWN, { sides: 9 });
    const barred = (n) => (u, v) => mix(BROWN, CREAM, Math.sin(u * n + v * 3) > 0.5 ? 0.55 : 0);
    body.plumage(k, wing, [[0.5, 1, 6, 0.056, barred(24), 0.001], [0.34, 0.8, 6, 0.06, barred(20), 0.004], [0.16, 0.56, 6, 0.058, barred(14), 0.007], [0.02, 0.34, 5, 0.054, barred(9), 0.01]]);
    body.loft([[k * 0.07, 0.14, 0.05, 0.045], [k * 0.075, 0.05, 0.07, 0.03]], CREAM, { sides: 8 });
    [-0.5, 0, 0.5].forEach((a) => body.loft([[k * 0.075, 0.03, 0.07, 0.016], [k * 0.075 + a * 0.05, 0.016, 0.13, 0.013], [k * 0.075 + a * 0.06, 0.004, 0.155, 0.003]], [0.62, 0.48, 0.16], { sides: 6 }));
    // Two round dishes of feathers, finely ringed, with an eye at the bottom of each.
    const start = head.position.length / 3;
    for (let i = 0; i <= 9; i += 1) {
      for (let j = 0; j < 22; j += 1) {
        const r = 1 - i / 9.5;
        const at = (j / 22) * Math.PI * 2;
        const [x, y] = [Math.cos(at) * r, Math.sin(at) * r];
        const ring = i === 0 ? [0.07, 0.045, 0.035] : mix([0.55, 0.46, 0.35], [0.25, 0.18, 0.12], i % 2 ? 0.7 : 0);
        head.vertex([k * 0.06 + x * 0.088, 0.758 + y * 0.096, 0.164 - r ** 6 * 0.05 - (1 - r) * 0.026 - Math.max(0, x * k) * r * 0.05], mix(ring, [0.72, 0.64, 0.5], (-x * k - 0.72) * 4));
      }
    }
    for (let i = 0; i < 9; i += 1) {
      for (let j = 0; j < 22; j += 1) {
        const [p, q] = [start + i * 22 + j, start + i * 22 + ((j + 1) % 22)];
        head.index.push(p, q, q + 22, p, q + 22, p + 22);
      }
    }
    eye(head, k, 0.058, 0.762, 0.136, 0.0345, [0.12, 0.055, 0.028], [0.2, 0.02, 1]);
  });
  head.loft([[0, 0.62, 0, 0.1], [0, 0.68, 0, 0.16, 0.145], [0, 0.78, 0, 0.172, 0.15], [0, 0.88, -0.01, 0.12, 0.11], [0, 0.915, -0.015, 0.04]], (b, s, u) => mix(BROWN, CREAM, Math.sin(u * 44) > 0.62 ? 0.65 : 0), { sides: 22 });
  head.loft([[0, 0.772, 0.14, 0.014], [0, 0.752, 0.178, 0.0165, 0.016], [0, 0.726, 0.194, 0.012, 0.012], [0, 0.7, 0.193, 0.002]], [0.68, 0.5, 0.13], { sides: 7, bald: true });
  // The scorecard, on a stick.
  body.loft([[0.27, 0, 0.18, 0.01], [0.27, 0.4, 0.2, 0.01]], [0.4, 0.27, 0.15], { sides: 6 });
  body.box(0.125, 0.23, 0.205, 0.415, 0.53, 0.218, [0.8, 0.74, 0.6]);
  const INK = [0.05, 0.04, 0.04];
  body.box(0.175, 0.29, 0.218, 0.203, 0.475, 0.223, INK);
  body.loft([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => [0.3 + Math.cos(i * 0.5236) * 0.05, 0.382 + Math.sin(i * 0.5236) * 0.08, 0.221, 0.013, 0.004]), INK, { sides: 6 });
  return { body, head, pivot: [0, 0.63, 0] };
}

// A corn snake laid out along the deck, front end up.
// Laid out straight along z, tail first: coil.js puts the bends in.
function snake() {
  const body = new Sculpt();
  const BASE = [0.62, 0.3, 0.12];
  const BLOTCH = [0.36, 0.05, 0.025];
  const BELLY = [0.8, 0.72, 0.56];
  const long = 1.75;
  const paint = (n) => (b, s, u) => {
    if (b < -0.45) return Math.sin(u * n * 14 + Math.sign(s)) > 0 ? BELLY : [0.05, 0.045, 0.04];
    return Math.sin(u * n * 6.283) > 0.1 && b > 0.25 ? BLOTCH : BASE;
  };
  const rings = [];
  for (let i = 0; i <= 90; i += 1) {
    const t = i / 90;
    rings.push([0, 0, t * long, 0.004 + 0.046 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.5) - 0.024 * Math.max(0, t - 0.6) * 2.5]);
  }
  body.loft(rings, paint(19), { sides: 12 });
  body.loft([[0, 0, long - 0.03, 0.026], [0, 0.004, long + 0.025, 0.039, 0.03], [0, 0.005, long + 0.07, 0.042, 0.029], [0, 0, long + 0.115, 0.027, 0.02], [0, -0.003, long + 0.137, 0.009]], paint(2), { sides: 14 });
  [-1, 1].forEach((k) => eye(body, k, 0.028, 0.015, long + 0.07, 0.0145, [0.62, 0.22, 0.05], [0.84, 0.16, 0.5]));
  smile(body, -0.009, long + 0.128, 0.026, 0.06, 0.008);
  const tongue = [[0, -0.004, long + 0.1], [0, -0.006, long + 0.2]];
  body.limb('tongue', tongue, () => [-1, 1].forEach((k) => body.loft([[0, -0.004, long + 0.1, 0.0035], [0, -0.005, long + 0.17, 0.0035], [k * 0.016, -0.007, long + 0.2, 0.0012]], [0.5, 0.03, 0.05], { sides: 4, bald: true })));
  return { body, long };
}
function iguana() {
  const body = new Sculpt();
  const head = new Sculpt();
  const tail = new Sculpt();
  const GREEN = [0.13, 0.27, 0.07];
  const PALE = [0.42, 0.5, 0.25];
  const RUST = [0.5, 0.22, 0.06];
  const skin = (b, s, u) => mix(mix(PALE, GREEN, b * 1.2 + 0.7), RUST, Math.sin(u * 40) > 0.55 && b < 0.75 ? 0.45 : 0);
  body.loft([[0, 0.075, -0.4, 0.035], [0, 0.08, -0.32, 0.072, 0.062], [0, 0.1, -0.12, 0.105, 0.088], [0, 0.105, 0.08, 0.1, 0.085], [0, 0.11, 0.22, 0.068, 0.066], [0, 0.125, 0.3, 0.05]], skin, { sides: 16 });
  const spine = (s, x, y, z, h) => s.loft([[x, y, z, 0.006, 0.012], [x, y + h, z - h * 0.5, 0.001]], RUST, { sides: 4 });
  for (let i = 0; i < 15; i += 1) spine(body, 0, 0.175 - Math.abs(i - 9) * 0.004, 0.27 - i * 0.043, 0.055 - i * 0.0018);
  [-1, 1].forEach((k) => [[0.17, 0.13], [-0.27, -0.12]].forEach(([z, way]) => {
    const leg = [[k * 0.07, 0.09, z, 0.034], [k * 0.18, 0.09, z + way * 0.25, 0.026], [k * 0.245, 0.02, z + way * 0.9, 0.018], [k * 0.27, -0.02, z + way * 1.1, 0.014]];
    body.limb('leg', leg, () => {
      body.loft(leg, skin, { sides: 8 });
      [-0.6, -0.2, 0.2, 0.6].forEach((a) => body.loft([[k * 0.27, -0.02, z + way * 1.1, 0.009], [k * (0.3 + Math.cos(a) * 0.045), -0.035, z + way * 1.1 + Math.sin(a) * 0.075, 0.003]], [0.2, 0.18, 0.1], { sides: 5 }));
    });
  }));
  head.loft([[0, 0.12, 0.27, 0.05], [0, 0.16, 0.34, 0.052, 0.056], [0, 0.18, 0.41, 0.054, 0.052], [0, 0.175, 0.48, 0.04, 0.038], [0, 0.168, 0.53, 0.022, 0.022], [0, 0.166, 0.545, 0.008]], (b, s, u) => mix(PALE, GREEN, b + 0.6 - u * 0.2), { sides: 14 });
  [-1, 1].forEach((k) => {
    eye(head, k, 0.037, 0.199, 0.43, 0.0175, [0.62, 0.36, 0.07], [0.88, 0.14, 0.44]);
    head.ball(k * 0.05, 0.148, 0.375, 0.017, [0.55, 0.62, 0.42], 1, 9); // the round cheek plate
    head.ball(k * 0.047, 0.176, 0.37, 0.01, [0.2, 0.17, 0.1], 1, 7);
  });
  head.sheet([[0, 0.14, 0.47], [0, 0.03, 0.42], [0, 0.035, 0.35], [0, 0.1, 0.3]], [0.62, 0.38, 0.12]);
  for (let i = 0; i < 5; i += 1) spine(head, 0, 0.205 - Math.abs(i - 1) * 0.008, 0.39 - i * 0.03, 0.045);
  const whip = [[0, 0.075, -0.38, 0.042], [0.02, 0.06, -0.55, 0.03], [-0.03, 0.04, -0.75, 0.021], [0.03, 0.02, -0.96, 0.013], [-0.01, 0.01, -1.16, 0.003]];
  tail.limb('tail', whip, () => tail.loft(whip, (b, s, u) => (Math.sin(u * 34) > 0 ? GREEN : [0.05, 0.08, 0.03]), { sides: 10, flat: true }));
  return {
    body, head, tail, pivot: [0, 0.12, 0.28], tailPivot: [0, 0.075, -0.38],
  };
}

export const MORE = {
  snake: [snake, 1], iguana: [iguana, 1],
  rat: [rat, 1.25], otter: [otter, 1.2], possum: [possum, 1.35], owl: [owl, 1.35],
};
