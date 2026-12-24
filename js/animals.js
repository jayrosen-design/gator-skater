// The animals who hand out jobs. Each is a group facing +z with its feet at
// y = 0, and `parts` for whatever moves.
import { Group, Mesh, Vector3 } from '../vendor/three.module.min.js';
import { Gator } from './gator.js';
import { MORE, smile, whiskers } from './critters.js';
import { pelt } from './pelt.js';
import {
  BLACK, DETAIL, Sculpt, between, eye, mix,
} from './sculpt.js';
import { Skater } from './skater.js';

// Toes on the ground from an ankle at (x, z), each ending in a claw.
const toes = (s, x, z, reach, r, color) => [-0.55, 0, 0.55, Math.PI].forEach((a) => {
  const l = a === Math.PI ? reach * 0.55 : reach;
  const [dx, dz] = [Math.sin(a), Math.cos(a)];
  s.loft([[x, r * 1.4, z, r], [x + dx * l * 0.5, r * 1.5, z + dz * l * 0.5, r * 0.8], [x + dx * l, r * 0.8, z + dz * l, r * 0.62], [x + dx * (l + r * 2.4), 0, z + dz * (l + r * 2.4), r * 0.12]], (b, c, u) => (u > 0.72 ? BLACK : color), { sides: 5, flat: true });
});

// Heron, crane and spoonbill: long legs, long neck, and a bill for the job.
function wader(o) {
  const body = new Sculpt();
  const head = new Sculpt();
  const wing = [[0.085, 1.03, 0.22, 0.02, 0.04], [0.13, 1.02, 0.1, 0.036, 0.1], [0.142, 0.955, -0.1, 0.034, 0.13], [0.115, 0.875, -0.32, 0.028, 0.09], [0.05, 0.765, -0.56, 0.014, 0.034]];
  body.loft([[0, 0.79, -0.5, 0.03, 0.025], [0, 0.86, -0.3, 0.085, 0.09], [0, 0.925, -0.1, 0.128, 0.145], [0, 0.965, 0.08, 0.134, 0.152], [0, 0.985, 0.2, 0.1, 0.115], [0, 1, 0.28, 0.045, 0.055]], (b) => mix(o.belly, o.back, b * 1.3 + 0.5), { sides: 11 });
  [-1, 1].forEach((k) => {
    body.loft([[k * 0.065, 0.88, -0.05, 0.062], [k * 0.07, 0.76, -0.035, 0.036], [k * 0.07, 0.66, -0.045, 0.017]], o.thigh, { sides: 7 });
    body.loft([[k * 0.07, 0.68, -0.045, 0.014], [k * 0.07, 0.47, -0.062, 0.0125], [k * 0.07, 0.435, -0.066, 0.02], [k * 0.07, 0.4, -0.06, 0.013], [k * 0.07, 0.05, 0, 0.0115], [k * 0.07, 0.015, 0, 0.018]], (b, s, u) => o.leg.map((v) => v * (Math.sin(u * 90) > 0.5 ? 0.8 : 1.05)), { sides: 5, bald: true });
    toes(body, k * 0.07, 0, 0.15, 0.011, o.leg);
    // Folded wing: long dark flight feathers under shorter, paler rows.
    body.loft(wing.map(([x, y, z, w, h]) => [(x - w * 0.5) * k, y, z, w * 0.6, h * 0.95]), o.wing, { sides: 7 });
    const vane = (from, to) => (u, v) => mix(from, to, u * u * 0.7 - v * 0.12);
    body.plumage(k, wing, [
      [0.5, 1, 6, 0.06, vane(o.flight.map((c) => c * 0.8), o.flight), 0.001],
      [0.36, 0.86, 6, 0.066, vane(o.wing, o.flight), 0.004],
      [0.2, 0.62, 6, 0.064, vane(o.wing, o.trim), 0.007],
      [0.06, 0.38, 6, 0.056, (u, v) => mix(v < 0.2 ? o.shoulder : o.wing, o.trim, u * 1.1), 0.01],
    ]);
  });
  if (o.bustle) { // a crane's back feathers droop over its tail
    for (let i = 0; i < 16; i += 1) {
      const x = ((i * 5) % 16) / 15 - 0.5;
      const far = 0.5 + (i % 4) * 0.045;
      body.quill([x * 0.17, 0.99 - Math.abs(x) * 0.05, -0.2 - (i % 4) * 0.02], [x * 0.3, 0.74 - Math.abs(x) * 0.08 + (i % 4) * 0.02, -far - 0.06], 0.062, [x * 0.8, 0.8, -0.6], (u) => mix(o.wing, o.flight, u * 0.9 + (i % 3) * 0.12 - 0.1), { rows: 5, both: true });
    }
  } else {
    for (let i = 0; i < 5; i += 1) body.quill([(i - 2) * 0.016, 0.85, -0.36], [(i - 2) * 0.034, 0.725 + Math.abs(i - 2) * 0.012, -0.61], 0.05, [0, 1, -0.4], (u) => mix(o.wing, o.flight, 0.3 + u * 0.4), { both: true });
  }
  for (let i = 0; i < 17; i += 1) { // plumes hanging off the breast
    const x = ((i * 7) % 17) / 16 - 0.5;
    const z = 0.262 - x * x * 0.24;
    body.quill([x * 0.13, 1, z], [x * 0.17, 0.74 + (i % 4) * 0.035 + x * x * 0.3, z - 0.015], 0.02, [x, 0.1, 1], mix(o.plumes, o.flight, (i % 3) * o.streaks), { both: true });
  }
  // Head and neck turn as one, from the base of the neck.
  head.loft(between(o.neck, 5), (b, s, u) => (o.striped && b < -0.72 && u > 0.12 && u < 0.92 && Math.sin(u * 74) * Math.sign(s) > 0.1 ? [0.06, 0.06, 0.075] : mix(o.throat, o.neckTone, b * 0.9 + 0.55)), { sides: 9 });
  const [, hy, hz] = o.neck[o.neck.length - 1];
  head.loft([[0, hy - 0.004, hz - 0.095, 0.012], [0, hy + 0.006, hz - 0.06, 0.034, 0.036], [0, hy + 0.012, hz - 0.01, 0.044, 0.046], [0, hy + 0.01, hz + 0.04, 0.041, 0.041], [0, hy + 0.003, hz + 0.085, 0.029, 0.03], [0, hy - 0.002, hz + 0.115, 0.019, 0.021]], o.head, { sides: 11 });
  if (o.spoon) {
    head.loft([[0, hy, hz + 0.09, 0.023, 0.017], [0, hy - 0.01, hz + 0.17, 0.018, 0.01], [0, hy - 0.022, hz + 0.27, 0.021, 0.008], [0, hy - 0.03, hz + 0.33, 0.046, 0.008], [0, hy - 0.036, hz + 0.385, 0.052, 0.008], [0, hy - 0.04, hz + 0.42, 0.02, 0.005]], (b, s, u) => mix(o.billTone, [0.12, 0.13, 0.11], (Math.sin(u * 40) > 0.4 ? 0.45 : 0) + (Math.abs(s) > 0.8 ? 0.3 : 0)), { sides: 7 });
  } else { // two halves, and the line between them
    head.loft([[0, hy + 0.006, hz + 0.1, 0.018, 0.015], [0, hy + 0.003, hz + 0.1 + o.bill * 0.4, 0.0125, 0.011], [0, hy - 0.009, hz + 0.1 + o.bill, 0.0022]], (b) => mix(o.billTone, [0.09, 0.085, 0.07], b * 1.1 - 0.1), { sides: 6 });
    head.loft([[0, hy - 0.013, hz + 0.095, 0.016, 0.011], [0, hy - 0.012, hz + 0.1 + o.bill * 0.4, 0.011, 0.0075], [0, hy - 0.012, hz + 0.09 + o.bill, 0.0018]], o.billTone.map((c) => c * 0.9), { sides: 6 });
  }
  [-1, 1].forEach((k) => {
    eye(head, k, 0.027, hy + 0.019, hz + 0.046, 0.0215, o.iris, [0.8, 0.04, 0.6]);
    if (o.plume) [0, 1].forEach((n) => head.quill([k * (0.026 - n * 0.01), hy + 0.05, hz - 0.03], [k * (0.02 + n * 0.012), hy + 0.012 - n * 0.02, hz - 0.23 - n * 0.05], 0.02 - n * 0.006, [k * 0.7, 0.7, 0], [0.025, 0.027, 0.04], { both: true }));
  });
  return { body, head, pivot: o.neck[0].slice(0, 3) };
}

const heron = () => wader({
  leg: [0.17, 0.15, 0.1],
  thigh: [0.44, 0.2, 0.1],
  wing: [0.13, 0.18, 0.25],
  trim: [0.24, 0.3, 0.37],
  flight: [0.035, 0.045, 0.07],
  shoulder: [0.03, 0.035, 0.05],
  back: [0.15, 0.2, 0.27],
  belly: [0.3, 0.33, 0.37],
  throat: [0.74, 0.71, 0.66],
  neckTone: [0.27, 0.225, 0.235],
  // White face, and a black stripe from over the eye into the plumes.
  head: (b, s, u) => (b > 0.42 && Math.abs(s) > 0.42 && u < 0.78 ? [0.025, 0.027, 0.04] : [0.78, 0.76, 0.71]),
  billTone: [0.78, 0.46, 0.1],
  iris: [0.95, 0.68, 0.08],
  bill: 0.25,
  plume: true,
  striped: true,
  plumes: [0.5, 0.51, 0.52],
  streaks: 0.35,
  neck: [[0, 0.96, 0.17, 0.088], [0, 1.05, 0.28, 0.06], [0, 1.18, 0.315, 0.04], [0, 1.31, 0.225, 0.032], [0, 1.43, 0.165, 0.029], [0, 1.53, 0.2, 0.031], [0, 1.565, 0.25, 0.034]],
});

// Every pink thing about it comes from what it eats.
const spoonbill = () => wader({
  leg: [0.42, 0.07, 0.09],
  thigh: [0.6, 0.24, 0.27],
  wing: [0.62, 0.17, 0.24],
  trim: [0.74, 0.34, 0.38],
  flight: [0.56, 0.06, 0.13],
  shoulder: [0.6, 0.02, 0.08],
  back: [0.68, 0.28, 0.33],
  belly: [0.72, 0.38, 0.41],
  throat: [0.76, 0.66, 0.62],
  neckTone: [0.76, 0.6, 0.57],
  // Bald and greenish, with a dark band round the back of the skull.
  head: (b, s, u) => (u < 0.3 ? [0.09, 0.09, 0.08] : mix([0.3, 0.32, 0.21], [0.46, 0.43, 0.27], u)),
  billTone: [0.36, 0.36, 0.28],
  iris: [0.72, 0.05, 0.04],
  spoon: true,
  plumes: [0.86, 0.6, 0.61],
  streaks: 0,
  neck: [[0, 0.96, 0.17, 0.088], [0, 1.05, 0.28, 0.06], [0, 1.15, 0.33, 0.042], [0, 1.26, 0.275, 0.035], [0, 1.36, 0.23, 0.033], [0, 1.44, 0.26, 0.034], [0, 1.465, 0.3, 0.036]],
});

const crane = () => wader({
  leg: [0.05, 0.048, 0.046],
  thigh: [0.25, 0.235, 0.215],
  wing: [0.27, 0.245, 0.215],
  trim: [0.36, 0.3, 0.23],
  flight: [0.3, 0.17, 0.085],
  shoulder: [0.27, 0.245, 0.215],
  back: [0.28, 0.26, 0.235],
  belly: [0.35, 0.33, 0.3],
  throat: [0.42, 0.4, 0.37],
  neckTone: [0.28, 0.27, 0.255],
  // Bare red skin from the bill to over the eyes, and pale cheeks.
  head: (b, s, u) => {
    if (b > 0.3 && u > 0.42) return [0.5, 0.035, 0.025];
    return u > 0.4 && b < 0.1 ? [0.7, 0.68, 0.64] : [0.36, 0.345, 0.325];
  },
  billTone: [0.24, 0.225, 0.19],
  iris: [0.92, 0.42, 0.05],
  bill: 0.16,
  bustle: true,
  plumes: [0.36, 0.34, 0.31],
  streaks: 0.12,
  neck: [[0, 0.97, 0.18, 0.09], [0, 1.1, 0.27, 0.056], [0, 1.28, 0.285, 0.038], [0, 1.46, 0.255, 0.031], [0, 1.6, 0.235, 0.031], [0, 1.65, 0.27, 0.035]],
});

// Hawk and crow: upright on short legs, wings folded.
function perched(o) {
  const body = new Sculpt();
  const head = new Sculpt();
  const wing = [[0.085, 0.6, 0.07, 0.03, 0.045], [0.136, 0.52, 0.04, 0.038, 0.1], [0.15, 0.38, -0.08, 0.034, 0.112], [0.112, 0.24, -0.26, 0.022, 0.066], [0.05, 0.12, -0.45, 0.008, 0.02]];
  body.loft(between([[0, 0.17, -0.3, 0.05, 0.02], [0, 0.26, -0.15, 0.1, 0.09], [0, 0.38, -0.01, 0.146, 0.146], [0, 0.5, 0.055, 0.142, 0.138], [0, 0.6, 0.055, 0.11, 0.106], [0, 0.69, 0.045, 0.062, 0.062]], 7), (b, s, u) => o.body(b, s, u), { sides: 14 });
  for (let i = 0; i < 7; i += 1) { // the tail, middle feathers on top
    const x = [-3, 3, -2, 2, -1, 1, 0][i];
    body.quill([x * 0.012, 0.215 + i * 0.002, -0.24], [x * 0.03, 0.075 + i * 0.0025, -0.53 + Math.abs(x) * 0.008], 0.062, [0, 0.9, -0.45], o.tail, { rows: o.bands, both: true });
  }
  [-1, 1].forEach((k) => {
    body.loft(wing.map(([x, y, z, w, h]) => [(x - w * 0.5) * k, y, z, w * 0.6, h * 0.95]), (b, s, u) => o.wing(u, 0, 0), { sides: 7 });
    body.plumage(k, wing, [
      [0.52, 1, 6, 0.05, (u, v) => o.wing(u, v, 3), 0.001],
      [0.38, 0.84, 6, 0.056, (u, v) => o.wing(u, v, 2), 0.004],
      [0.22, 0.6, 6, 0.056, (u, v) => o.wing(u, v, 1), 0.007],
      [0.05, 0.36, 5, 0.054, (u, v) => o.wing(u, v, 0), 0.01],
    ]);
    body.loft([[k * 0.07, 0.33, 0.03, 0.064, 0.07], [k * 0.074, 0.2, 0.05, 0.042, 0.046], [k * 0.07, 0.11, 0.05, 0.02]], (b, s, u) => o.body(-0.8, s, 0.45 + u * 0.1), { sides: 7 });
    body.loft([[k * 0.07, 0.13, 0.05, 0.0145], [k * 0.07, 0.02, 0.05, 0.0145]], o.leg, { sides: 5, bald: true });
    toes(body, k * 0.07, 0.05, 0.085, 0.0125, o.leg);
    eye(head, k, 0.047, 0.77, 0.09, 0.0265, o.iris, [0.74, 0.04, 0.66]);
    // The brow that makes a hawk look like that.
    if (o.brow) head.loft([[k * 0.026, 0.782, 0.122, 0.006], [k * 0.054, 0.796, 0.103, 0.013, 0.006], [k * 0.073, 0.795, 0.062, 0.011, 0.006], [k * 0.076, 0.785, 0.02, 0.003]], o.head(0.9, 0, 0.4), { sides: 6, flat: true });
  });
  head.loft([[0, 0.61, 0.045, 0.09], [0, 0.69, 0.03, 0.084, 0.082], [0, 0.755, 0.025, 0.086, 0.088], [0, 0.812, 0.03, 0.066, 0.07], [0, 0.843, 0.03, 0.028]], (b, s, u) => o.head(b, s, u), { sides: 11 });
  head.loft([[0, 0.76, 0.03, 0.074, 0.07], [0, 0.758, 0.09, 0.058, 0.054], [0, 0.752, 0.135, 0.036, 0.036]], (b, s, u) => o.head(b * 0.4, s, 0.6 + u * 0.2), { sides: 9 });
  head.loft(o.beak, o.beakTone, { sides: 7, bald: true });
  head.loft(o.jaw, o.beakTone(0, 0, 1), { sides: 6, bald: true });
  return { body, head, pivot: [0, 0.62, 0.05] };
}

const RUFOUS = [0.46, 0.15, 0.05];
const BARK = [0.13, 0.08, 0.05];
const BUFF = [0.8, 0.64, 0.48];
const hawk = () => perched({
  // Barred below, dark above, a rusty shoulder and a banded tail.
  body(b, s, u) {
    if (b > 0.25) return BARK;
    if (u > 0.86) return [0.4, 0.17, 0.075];
    return (Math.round(u * 35) + (Math.abs(s) > 0.5 ? 1 : 0)) % 3 ? RUFOUS : BUFF;
  },
  bands: 11,
  tail: (u) => (Math.sin(u * 27) > 0.55 ? [0.74, 0.7, 0.62] : [0.05, 0.036, 0.03]),
  wing(u, v, row) {
    if (row === 0) return mix([0.44, 0.15, 0.05], BARK, u * 0.9 - v * 0.4);
    return mix(row === 3 ? [0.06, 0.042, 0.032] : BARK, [0.5, 0.4, 0.3], u > 0.9 ? 0.6 : (Math.sin(u * 16) > 0.7 && row > 1) * 0.5);
  },
  head: (b, s, u) => mix([0.5, 0.23, 0.1], [0.25, 0.12, 0.065], b * 0.6 + 0.2 + Math.sin(u * 50 + s * 6) * 0.2),
  leg: [0.8, 0.56, 0.08],
  beak: [[0, 0.752, 0.13, 0.031, 0.029], [0, 0.755, 0.158, 0.026, 0.027], [0, 0.747, 0.184, 0.019, 0.02], [0, 0.727, 0.203, 0.011, 0.012], [0, 0.7, 0.206, 0.002]],
  jaw: [[0, 0.728, 0.128, 0.024, 0.012], [0, 0.727, 0.178, 0.012, 0.007]],
  beakTone: (b, s, u) => (u < 0.34 ? [0.82, 0.6, 0.09] : [0.06, 0.06, 0.068]),
  iris: [0.36, 0.16, 0.05],
  brow: true,
});
const INK = [0.018, 0.02, 0.032];
const SHEEN = [0.045, 0.05, 0.1];
const crow = () => perched({
  body: (b, s, u) => mix(INK, SHEEN, Math.sin(u * 40 + s * 5) * 0.4),
  bands: 4,
  tail: (u) => mix(SHEEN, INK, u),
  wing: (u, v, row) => mix(SHEEN, INK, 1 - u * 0.8 + row * 0.1),
  head: (b) => mix(INK, SHEEN, b * 0.6),
  leg: [0.03, 0.03, 0.032],
  beak: [[0, 0.756, 0.13, 0.033, 0.03], [0, 0.758, 0.18, 0.025, 0.025], [0, 0.748, 0.235, 0.015, 0.016], [0, 0.727, 0.28, 0.002]],
  jaw: [[0, 0.728, 0.128, 0.026, 0.013], [0, 0.729, 0.2, 0.014, 0.008], [0, 0.728, 0.262, 0.002]],
  beakTone: () => [0.034, 0.034, 0.04],
  iris: [0.17, 0.09, 0.05],
});

function raccoon() {
  const body = new Sculpt();
  const head = new Sculpt();
  const tail = new Sculpt();
  const FUR = [0.2, 0.175, 0.155];
  const PALE = [0.5, 0.45, 0.38];
  const DARK = [0.03, 0.026, 0.026];
  const WHITE = [0.74, 0.7, 0.62];
  body.loft([[0, 0, -0.02, 0.17, 0.16], [0, 0.09, -0.02, 0.225, 0.21], [0, 0.24, -0.01, 0.21, 0.195], [0, 0.42, 0.02, 0.16, 0.145], [0, 0.54, 0.05, 0.12, 0.11], [0, 0.6, 0.06, 0.08]], (b, s, u) => mix(PALE, FUR, b * 1.3 + 0.75 + Math.sin(u * 60) * 0.05), { sides: 14 });
  [-1, 1].forEach((k) => {
    body.loft([[k * 0.14, 0.2, 0.02, 0.09, 0.11], [k * 0.17, 0.09, 0.09, 0.075, 0.08], [k * 0.15, 0.035, 0.17, 0.045, 0.035]], FUR, { sides: 8 });
    body.loft([[k * 0.15, 0.035, 0.12, 0.05, 0.034], [k * 0.155, 0.03, 0.22, 0.046, 0.026], [k * 0.155, 0.02, 0.27, 0.028, 0.014]], DARK, { sides: 7 });
    [-1, 0, 1].forEach((a) => body.loft([[k * 0.155 + a * 0.02, 0.022, 0.26, 0.012], [k * 0.155 + a * 0.028, 0.014, 0.31, 0.008]], DARK, { sides: 5 }));
    body.loft([[k * 0.12, 0.5, 0.07, 0.055], [k * 0.16, 0.38, 0.13, 0.045], [k * 0.11, 0.31, 0.21, 0.034], [k * 0.05, 0.33, 0.25, 0.026]], (b, s, u) => mix(FUR, DARK, (u - 0.5) * 3), { sides: 7 });
    // Long clever fingers, always at each other.
    [-0.75, -0.25, 0.25, 0.75].forEach((a) => body.loft([[k * 0.048, 0.335 + a * 0.016, 0.255, 0.01], [k * 0.026, 0.342 + a * 0.024, 0.287, 0.0085], [k * 0.002, 0.338 + a * 0.026, 0.296, 0.005]], DARK, { sides: 5, bald: true }));
    head.loft([[k * 0.092, 0.785, 0.005, 0.052, 0.024], [k * 0.112, 0.845, 0, 0.041, 0.018], [k * 0.12, 0.89, -0.004, 0.02, 0.011], [k * 0.122, 0.902, -0.005, 0.005]], (b, s) => (b < -0.2 && Math.abs(s) < 0.72 ? [0.12, 0.085, 0.08] : PALE), { sides: 9 });
    whiskers(head, k, 0.035, 0.672, 0.205, 0.12);
  });
  // The mask runs back over the cheeks, with white above it and a white muzzle.
  head.loft(between([[0, 0.68, -0.1, 0.06], [0, 0.71, -0.04, 0.135, 0.12], [0, 0.71, 0.05, 0.146, 0.12], [0, 0.7, 0.11, 0.118, 0.098], [0, 0.68, 0.16, 0.068, 0.06], [0, 0.666, 0.215, 0.038, 0.035], [0, 0.66, 0.25, 0.016]], 4), (b, s, u) => {
    const side = Math.abs(s);
    if (u > 0.3 && u < 0.74 && side > 0.22 + (u < 0.45 ? 0.3 : 0) && b > -0.42 + (0.7 - u) * 0.3 && b < 0.66) return DARK;
    if (u > 0.36 && u < 0.7 && b >= 0.5 && side > 0.2) return WHITE;
    if (u > 0.55) return side < 0.24 && b > 0 ? [0.12, 0.1, 0.09] : WHITE;
    return b < -0.3 ? PALE : FUR;
  }, { sides: 16 });
  [-1, 1].forEach((k) => eye(head, k, 0.056, 0.728, 0.147, 0.0305, [0.3, 0.14, 0.05], [0.42, 0.06, 0.9]));
  head.ball(0, 0.674, 0.25, 0.021, BLACK, 0.85);
  smile(head, 0.634, 0.226, 0.034, 0.034, 0.012);
  const ring = [];
  for (let i = 0; i <= 14; i += 1) {
    const t = i / 14;
    ring.push([Math.sin(t * 2.3) * 0.4, 0.08 + Math.sin(t * 3) * 0.05, -0.17 - Math.sin(t * 2.6) * 0.24, 0.05 + Math.sin(Math.min(1, t * 1.3) * 2.6) * 0.045]);
  }
  tail.loft(ring, (b, s, u) => (Math.floor(u * 7.99) % 2 ? DARK : PALE), { sides: 9, flat: true });
  return {
    body, head, tail, pivot: [0, 0.62, 0.04], tailPivot: [0, 0.08, -0.16],
  };
}

function squirrel() {
  const body = new Sculpt();
  const head = new Sculpt();
  const tail = new Sculpt();
  const FUR = [0.23, 0.185, 0.145];
  const WARM = [0.34, 0.2, 0.1];
  const WHITE = [0.8, 0.75, 0.67];
  body.loft([[0, 0, -0.03, 0.11, 0.11], [0, 0.07, -0.04, 0.15, 0.15], [0, 0.2, -0.02, 0.13, 0.128], [0, 0.33, 0.02, 0.092, 0.092], [0, 0.42, 0.04, 0.065]], (b) => mix(WHITE, FUR, b * 2.2 + 1.2), { sides: 13 });
  [-1, 1].forEach((k) => {
    body.loft([[k * 0.09, 0.16, -0.02, 0.064, 0.088], [k * 0.12, 0.075, 0.045, 0.055, 0.062], [k * 0.1, 0.022, 0.11, 0.03, 0.02], [k * 0.1, 0.014, 0.19, 0.019, 0.011]], (b, s, u) => mix(FUR, WARM, u), { sides: 8 });
    [-1, 0, 1].forEach((a) => body.loft([[k * 0.1 + a * 0.012, 0.012, 0.18, 0.0075], [k * 0.1 + a * 0.02, 0.006, 0.222, 0.003]], WARM, { sides: 5, bald: true }));
    body.loft([[k * 0.075, 0.35, 0.06, 0.032], [k * 0.1, 0.27, 0.12, 0.024], [k * 0.045, 0.265, 0.155, 0.015]], (b, s, u) => mix(FUR, WARM, u), { sides: 7 });
    [-1, 0, 1].forEach((a) => body.loft([[k * 0.045, 0.265 + a * 0.012, 0.155, 0.008], [k * 0.028, 0.268 + a * 0.02, 0.19, 0.0045]], [0.2, 0.12, 0.08], { sides: 5, bald: true }));
    head.loft([[k * 0.05, 0.57, 0.02, 0.028, 0.013], [k * 0.062, 0.625, 0.014, 0.024, 0.011], [k * 0.068, 0.667, 0.008, 0.011, 0.007], [k * 0.07, 0.682, 0.006, 0.003]], (b) => (b < -0.1 ? [0.46, 0.29, 0.23] : WARM), { sides: 8 });
    whiskers(head, k, 0.02, 0.47, 0.16, 0.085);
  });
  head.loft(between([[0, 0.45, -0.02, 0.05], [0, 0.5, 0.01, 0.08, 0.08], [0, 0.505, 0.07, 0.083, 0.078], [0, 0.484, 0.13, 0.057, 0.053], [0, 0.468, 0.17, 0.028, 0.026], [0, 0.464, 0.185, 0.01]], 3), (b, s, u) => {
    if (b < -0.3) return WHITE;
    return mix(FUR, WARM, u * 0.9 + (b > 0.5 ? 0.2 : 0));
  }, { sides: 13 });
  [-1, 1].forEach((k) => {
    head.ball(k * 0.0565, 0.514, 0.0925, 0.031, [0.62, 0.52, 0.41]); // the pale ring round each eye
    eye(head, k, 0.0605, 0.515, 0.0975, 0.027, [0.1, 0.045, 0.02], [0.8, 0.08, 0.6]);
  });
  head.ball(0, 0.476, 0.184, 0.0125, [0.16, 0.06, 0.055], 0.85);
  smile(head, 0.446, 0.168, 0.02, 0.02, 0.008);
  // An acorn, held close.
  body.ball(0, 0.262, 0.182, 0.034, [0.42, 0.2, 0.07], 1.25);
  body.loft([[0, 0.284, 0.182, 0.04], [0, 0.304, 0.182, 0.034], [0, 0.318, 0.182, 0.012], [0, 0.334, 0.184, 0.004]], (b, s, u) => (Math.sin(s * 20 + u * 9) > 0 ? [0.2, 0.12, 0.06] : [0.12, 0.07, 0.035]), { sides: 9, bald: true });
  const plume = [[0, 0.05, -0.14, 0.04], [0, 0.07, -0.25, 0.09, 0.06], [0, 0.2, -0.33, 0.13, 0.08], [0, 0.4, -0.32, 0.15, 0.09], [0, 0.58, -0.27, 0.15, 0.09], [0, 0.71, -0.29, 0.13, 0.08], [0, 0.75, -0.39, 0.09, 0.06], [0, 0.69, -0.45, 0.02]];
  tail.loft(plume, (b, s) => mix(WARM, [0.7, 0.66, 0.58], (Math.abs(s) - 0.5) * 2.4), { sides: 13 });
  return {
    body, head, tail, pivot: [0, 0.45, 0.03], tailPivot: [0, 0.05, -0.12],
  };
}

// Hanging by the toes from the arm of a little signpost.
function bat() {
  const body = new Sculpt();
  const head = new Sculpt();
  const FUR = [0.17, 0.1, 0.06];
  const SKIN = [0.055, 0.04, 0.038];
  const WOOD = [0.24, 0.15, 0.085];
  body.loft([[0.42, 0, 0, 0.055], [0.42, 1.95, 0, 0.05]], WOOD, { sides: 6, bald: true });
  body.loft([[0.5, 1.82, 0, 0.045], [-0.3, 1.82, 0, 0.04]], WOOD, { sides: 6, flat: true, bald: true });
  body.loft([[0.42, 1.5, 0, 0.03], [0.2, 1.8, 0, 0.03]], WOOD, { sides: 5, flat: true, bald: true });
  body.loft([[0, 1.62, 0, 0.03], [0, 1.52, 0, 0.085, 0.08], [0, 1.36, 0.02, 0.115, 0.105], [0, 1.2, 0.025, 0.105, 0.098], [0, 1.1, 0.025, 0.065]], (b) => mix([0.32, 0.22, 0.14], FUR, 0.4 - b), { sides: 12 });
  [-1, 1].forEach((k) => {
    body.loft([[k * 0.03, 1.6, 0, 0.018], [k * 0.035, 1.76, 0, 0.012], [k * 0.035, 1.855, 0.01, 0.013]], SKIN, { sides: 5, bald: true });
    [-1, 0, 1].forEach((a) => body.loft([[k * 0.035 + a * 0.012, 1.85, 0.03, 0.007], [k * 0.035 + a * 0.014, 1.88, 0.02, 0.006], [k * 0.035 + a * 0.014, 1.862, -0.035, 0.004]], SKIN, { sides: 4, bald: true }));
    // Wings folded down each side: skin, and the long fingers that hold it out.
    const wing = [[0.05, 1.68, -0.03, 0.014, 0.02], [0.115, 1.55, -0.01, 0.022, 0.105], [0.142, 1.36, 0.02, 0.026, 0.125], [0.128, 1.19, 0.04, 0.024, 0.09], [0.1, 1.07, 0.07, 0.012, 0.022]];
    body.loft(wing.map(([x, ...r]) => [k * x, ...r]), (b, s, u) => mix(SKIN, [0.13, 0.085, 0.07], 0.5 + Math.sin(u * 26) * 0.25), { sides: 11, bald: true });
    [-0.9, -0.35, 0.2, 0.75].forEach((v) => body.loft([[k * 0.103, 1.075, 0.075, 0.0095], [k * (0.158 - Math.abs(v) * 0.018), 1.2, 0.04 + v * 0.075, 0.0065], [k * (0.172 - Math.abs(v) * 0.022), 1.38, 0.02 + v * 0.115, 0.005], [k * (0.132 - Math.abs(v) * 0.02), 1.58, -0.01 + v * 0.085, 0.0035]], [0.18, 0.115, 0.09], { sides: 5, bald: true }));
    body.loft([[k * 0.1, 1.07, 0.075, 0.009], [k * 0.085, 1.045, 0.115, 0.004]], [0.2, 0.15, 0.12], { sides: 5, bald: true }); // thumb
    // The head hangs upside down, so its ears point at the ground.
    head.loft([[k * 0.045, 0.99, 0.03, 0.045, 0.02], [k * 0.08, 0.93, 0.035, 0.052, 0.017], [k * 0.1, 0.875, 0.035, 0.032, 0.011], [k * 0.106, 0.845, 0.034, 0.008]], (b, s, u) => (b > 0.05 ? mix([0.36, 0.2, 0.16], [0.2, 0.11, 0.09], Math.sin(u * 32) * 0.5 + 0.3) : SKIN), { sides: 10, bald: true });
    head.loft([[k * 0.046, 0.985, 0.052, 0.012, 0.005], [k * 0.056, 0.945, 0.058, 0.007, 0.004]], [0.28, 0.15, 0.12], { sides: 5, bald: true });
  });
  head.loft([[0, 1.05, -0.05, 0.045], [0, 1.045, -0.01, 0.085, 0.08], [0, 1.04, 0.05, 0.09, 0.083], [0, 1.045, 0.095, 0.068, 0.058], [0, 1.052, 0.13, 0.044, 0.036], [0, 1.055, 0.155, 0.02]], (b, s, u) => mix(FUR, [0.25, 0.15, 0.11], (u - 0.5) * 1.8), { sides: 13 });
  [-1, 1].forEach((k) => {
    eye(head, k, 0.05, 1.018, 0.096, 0.0275, [0.24, 0.11, 0.045], [0.46, -0.1, 0.88], -1);
    head.ball(k * 0.012, 1.05, 0.156, 0.0105, [0.22, 0.1, 0.09], 1, 7);
    head.ball(k * 0.0125, 1.049, 0.1655, 0.0045, BLACK, 1, 5);
    head.loft([[k * 0.014, 1.078, 0.138, 0.004], [k * 0.014, 1.066, 0.142, 0.0008]], [0.9, 0.86, 0.76], { sides: 4, bald: true });
  });
  smile(head, 1.079, 0.136, 0.034, 0.03, -0.012);
  return { body, head, pivot: [0, 1.1, 0.02] };
}

// Turtle and tortoise. The shell is laid out as real ones are: five plates down
// the spine, four on each flank, and a rim of small ones.
function shelled(o) {
  const body = new Sculpt();
  const head = new Sculpt();
  const dome = (a, t) => {
    const [x, z] = [a * Math.sqrt(1 - t * t * 0.5), t * Math.sqrt(1 - a * a * 0.5)];
    const r = Math.min(1, x * x + z * z);
    const flare = 1 + Math.max(0, r - 0.72) * 0.3;
    return [x * o.width * flare, o.lift - 0.055 + o.height * (1 - r ** 1.5) ** 0.62 + Math.max(0, r - 0.8) * 0.04, z * o.length * flare];
  };
  const scute = (a0, a1, t0, t1, kind, n = 5) => {
    const start = body.position.length / 3;
    for (let i = 0; i <= n; i += 1) {
      for (let j = 0; j <= n; j += 1) {
        const [p, q] = [(i / n) * 2 - 1, (j / n) * 2 - 1].map((v) => Math.sign(v) * Math.abs(v) ** 0.7);
        const edge = Math.max(Math.abs(p), Math.abs(q));
        const a = a0 + ((a1 - a0) * (p + 1)) / 2;
        const t = t0 + ((t1 - t0) * (q + 1)) / 2;
        const [x, y, z] = dome(a, t);
        const up = (1 - edge ** 6) * o.puff * (kind === 'rim' ? 0.5 : 1) * (1.15 - edge * 0.4);
        const out = Math.hypot(x / o.width, z / o.length);
        body.vertex([x * (1 + up * out), y + up * (1.3 - out), z * (1 + up * out)], edge > 0.97 ? o.seam : o.scute(p, q, kind, edge, Math.max(Math.abs(i / n - 0.5), Math.abs(j / n - 0.5)) * n));
      }
    }
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        const v = start + i * (n + 1) + j;
        body.index.push(v, v + 1, v + n + 2, v, v + n + 2, v + n + 1);
      }
    }
  };
  for (let i = 0; i < 5; i += 1) scute(-0.27, 0.27, -0.84 + i * 0.336, -0.504 + i * 0.336, 'spine', 10);
  [-1, 1].forEach((k) => {
    for (let i = 0; i < 4; i += 1) scute(Math.min(k * 0.27, k * 0.8), Math.max(k * 0.27, k * 0.8), -0.84 + i * 0.42, -0.42 + i * 0.42, 'flank', 10);
    for (let i = 0; i < 8; i += 1) scute(Math.min(k * 0.8, k), Math.max(k * 0.8, k), -0.84 + i * 0.21, -0.63 + i * 0.21, 'rim', 3);
    for (let i = 0; i < 4; i += 1) scute(-1 + i * 0.5, -0.5 + i * 0.5, Math.min(k * 0.84, k), Math.max(k * 0.84, k), 'rim', 3);
  });
  const [low, long] = [o.lift - 0.1, o.length];
  body.loft([[0, low + 0.03, -long * 0.96, 0.05, 0.02], [0, low, -long * 0.7, o.width * 0.76, 0.05], [0, low - 0.005, 0, o.width * 0.88, 0.055], [0, low, long * 0.7, o.width * 0.76, 0.05], [0, low + 0.03, long * 0.96, 0.05, 0.02]], (b, s, u) => mix(o.belly, o.seam, Math.sin(u * 30) > 0.93 ? 0.6 : 0), { sides: 10 });
  [-1, 1].forEach((k) => [-1, 1].forEach((f) => {
    const [x, z] = [k * o.width * 0.72, f * long * 0.6];
    const skin = (b, s) => mix(o.skin, o.stripe, o.lined ? Math.sin(s * 16) * 2.4 - 1 : Math.sin(s * 14) * 0.7);
    const leg = [[x * 0.8, o.lift - 0.06, z * 0.9, 0.072], [x * 1.2, o.lift - 0.11, z * 1.12, 0.068], [x * 1.34, 0.055, z * 1.22, o.foot], [x * 1.36, 0.02, z * 1.26, o.foot * 1.05], [x * 1.36, 0.003, z * 1.27, o.foot * 0.9]];
    body.limb('leg', leg, () => {
      body.loft(leg, skin, { sides: 9 });
      [-1.5, -0.5, 0.5, 1.5].forEach((c) => body.loft([[x * 1.34 + c * 0.022, 0.026, z * 1.22 + o.foot * 0.75, 0.0115], [x * 1.35 + c * 0.026, 0.018, z * 1.22 + o.foot * 1.1 + 0.022, 0.009], [x * 1.36 + c * 0.028, 0.002, z * 1.22 + o.foot + 0.055, 0.002]], [0.32, 0.27, 0.2], { sides: 5, bald: true }));
    });
  }));
  const stub = [[0, o.lift - 0.08, -long * 0.9, 0.035], [0, o.lift - 0.13, -long * 1.12, 0.018], [0, o.lift - 0.15, -long * 1.22, 0.004]];
  body.limb('tail', stub, () => body.loft(stub, o.skin, { sides: 6 }));
  const hz = long + 0.16;
  const hy = o.lift + 0.1;
  const lines = (b, s, u) => {
    if (o.lined) return b < -0.7 ? mix(o.skin, o.stripe, 0.75) : mix(o.skin, o.stripe, Math.sin(Math.atan2(b, Math.abs(s)) * 13 + 0.6) * 3 - 1.4);
    return mix(o.skin, o.stripe, Math.sin(b * 11 + 1) * 0.6 + (u > 0.6 ? 0.3 : 0));
  };
  head.loft(between([[0, o.lift - 0.05, long * 0.7, 0.07], [0, o.lift, long * 0.98, 0.056], [0, hy - 0.03, hz - 0.07, 0.054, 0.05], [0, hy - 0.002, hz - 0.01, 0.068, 0.058], [0, hy + 0.004, hz + 0.05, 0.066, 0.056], [0, hy - 0.004, hz + 0.105, 0.046, 0.042], [0, hy - 0.006, hz + 0.138, 0.025, 0.026], [0, hy - 0.008, hz + 0.148, 0.01]], 3), lines, { sides: 13 });
  // A horny beak with a mild expression.
  smile(head, hy - 0.022, hz + 0.14, 0.05, 0.075, 0.012, o.lined ? [0.02, 0.022, 0.015] : [0.05, 0.035, 0.025]);
  [-1, 1].forEach((k) => {
    eye(head, k, 0.046, hy + 0.018, hz + 0.062, 0.0215, o.iris, [0.74, 0.14, 0.62]);
    head.ball(k * 0.009, hy + 0.007, hz + 0.144, 0.0035, BLACK, 1, 5);
  });
  return { body, head, pivot: [0, o.lift - 0.04, long * 0.75] };
}

const turtle = () => shelled({
  width: 0.33,
  length: 0.42,
  height: 0.225,
  lift: 0.2,
  foot: 0.05,
  puff: 0.012,
  // Olive, with the yellow bars and swirls of a cooter.
  scute(p, q, kind, edge) {
    const olive = mix([0.11, 0.115, 0.04], [0.055, 0.065, 0.025], edge);
    const bar = kind === 'spine' ? Math.sin(q * 6 + 1.4 * p * p) : Math.sin(p * 7 + q * q * 2.2);
    return mix(olive, [0.5, 0.42, 0.1], bar > 0.72 ? 0.8 : 0);
  },
  seam: [0.03, 0.032, 0.015],
  belly: [0.68, 0.5, 0.15],
  skin: [0.045, 0.058, 0.03],
  stripe: [0.7, 0.6, 0.12],
  lined: true,
  iris: [0.62, 0.55, 0.12],
});
const tortoise = () => shelled({
  width: 0.33,
  length: 0.4,
  height: 0.29,
  lift: 0.22,
  foot: 0.072,
  puff: 0.022,
  // Growth rings, one for every good year.
  scute: (p, q, kind, edge, ring) => mix(mix([0.38, 0.27, 0.15], [0.2, 0.14, 0.08], edge), [0.07, 0.048, 0.03], ring > 1 && Math.round(ring) % 2 === 0 ? 0.6 : 0),
  seam: [0.05, 0.036, 0.024],
  belly: [0.42, 0.33, 0.18],
  skin: [0.17, 0.14, 0.105],
  stripe: [0.25, 0.21, 0.16],
  iris: [0.16, 0.09, 0.045],
});

function armadillo() {
  const body = new Sculpt();
  const head = new Sculpt();
  const PLATE = [0.34, 0.275, 0.22];
  const GAP = [0.14, 0.1, 0.08];
  const PINK = [0.5, 0.33, 0.28];
  const shell = [];
  for (let i = 0; i <= 36; i += 1) {
    const t = i / 36;
    const r = Math.sin(Math.min(1, 0.06 + t * 0.94) * Math.PI) ** 0.55;
    const ridge = t > 0.3 && t < 0.7 && i % 2 ? 0.955 : 1; // the nine bands
    shell.push([0, 0.17 + r * 0.05, -0.4 + t * 0.74, 0.02 + r * 0.17 * ridge, 0.02 + r * 0.19 * ridge]);
  }
  body.loft(shell, (b, s, u) => {
    if (b < -0.6) return PINK;
    const band = u > 0.3 && u < 0.7 && Math.round(u * 36) % 2;
    return band ? GAP : mix(PLATE, [0.22, 0.175, 0.14], Math.sin(s * 26) * 0.5 + Math.sin(u * 70) * 0.3 + (b < -0.3 ? 0.4 : 0));
  }, { sides: 18 });
  const tail = [];
  for (let i = 0; i <= 14; i += 1) tail.push([Math.sin(i * 0.3) * 0.02, 0.15 - i * 0.0095, -0.38 - i * 0.032, (0.05 - i * 0.0033) * (i % 2 ? 0.84 : 1)]);
  body.limb('tail', tail, () => body.loft(tail, (b, s, u) => (Math.round(u * 14) % 2 ? GAP : PLATE), { sides: 7 }));
  [-1, 1].forEach((k) => {
    [-0.22, 0.2].forEach((z) => {
      const leg = [[k * 0.06, 0.24, z, 0.04], [k * 0.095, 0.17, z, 0.058], [k * 0.12, 0.08, z + 0.02, 0.041], [k * 0.12, 0.03, z + 0.035, 0.036], [k * 0.12, 0.006, z + 0.04, 0.034]];
      body.limb('leg', leg, () => {
        body.loft(leg, (b, s, u) => mix(PLATE, PINK, u * 2 - 0.3), { sides: 7 });
        [-1, 0, 1].forEach((c) => body.loft([[k * 0.12 + c * 0.021, 0.022, z + 0.06, 0.0125], [k * 0.12 + c * 0.026, 0.024, z + 0.095, 0.01], [k * 0.12 + c * 0.028, 0.002, z + 0.145, 0.002]], [0.46, 0.38, 0.28], { sides: 5, bald: true }));
      });
    });
    // Tall ears, close together, pink where the light comes through.
    const ear = [[k * 0.03, 0.355, 0.375, 0.017, 0.012], [k * 0.043, 0.41, 0.36, 0.034, 0.012], [k * 0.054, 0.46, 0.35, 0.027, 0.009], [k * 0.06, 0.502, 0.342, 0.006]];
    head.limb('ear', ear, () => head.loft(ear, (b) => (b < 0 ? [0.58, 0.34, 0.29] : [0.36, 0.26, 0.21]), { sides: 9 }));
  });
  head.loft(between([[0, 0.27, 0.28, 0.07], [0, 0.3, 0.36, 0.074, 0.07], [0, 0.293, 0.44, 0.059, 0.055], [0, 0.262, 0.53, 0.035, 0.034], [0, 0.238, 0.6, 0.023, 0.022], [0, 0.23, 0.63, 0.019, 0.018]], 3), (b, s, u) => (b > 0.2 && u < 0.62 ? mix(PLATE, [0.22, 0.175, 0.14], Math.sin(u * 60) * 0.4 + Math.sin(s * 18) * 0.3) : PINK), { sides: 11 });
  [-1, 1].forEach((k) => {
    eye(head, k, 0.043, 0.316, 0.448, 0.0205, [0.13, 0.065, 0.035], [0.72, 0.1, 0.66]);
    head.ball(k * 0.008, 0.234, 0.647, 0.0045, BLACK, 1, 5);
  });
  head.ball(0, 0.232, 0.634, 0.0185, [0.4, 0.2, 0.18], 0.9);
  smile(head, 0.216, 0.6, 0.022, 0.07, 0.012);
  return { body, head, pivot: [0, 0.27, 0.28] };
}

export const MODELS = {
  heron: [heron, 1.12], crane: [crane, 1.12], raccoon: [raccoon, 1.15], squirrel: [squirrel, 1.25], hawk: [hawk, 1.2], bat: [bat, 1], turtle: [turtle, 1.25], armadillo: [armadillo, 1.4], tortoise: [tortoise, 1.3], spoonbill: [spoonbill, 1.05], ...MORE,
};

// Your own kind: one twice the size, one that has never seen the sun.
const KIN = {
  elder: [2.05],
  pale: [1.5, { iris: [[0.34, 0.46, 0.56], [0.1, 0.17, 0.26]], glow: [0.075, 0.062, 0.055], tone: ([r, g, b]) => (r > g * 1.9 ? [r, g, b] : mix([0.5, 0.42, 0.37], [1, 0.9, 0.8], (r + g + b) * 0.9)) }],
};

// What each one does with itself: how its head turns (`snap` is a bird's sudden
// glances, `ease` how quickly it follows), and what else moves. `t` runs in
// seconds, `near` from 0 to 1 as you come up, and `h` is the head to be posed.
const pulse = (t, every, long) => {
  const k = (t % every) / long;
  return k < 1 ? Math.sin(k * Math.PI) : 0;
};
const HABITS = {
  // Dead still, then one slow lean at something only it can see.
  heron: {
    snap: 3.1, ease: 7, act: (t, near, h, g) => { h.x += pulse(t, 11, 2.6) * 0.5 * (1 - near); g.rotation.x = pulse(t, 11, 2.6) * 0.07; },
  },
  // Never quite settles: bobs, and now and then hops on the spot.
  crane: {
    snap: 1.7, ease: 9, act: (t, near, h, g) => { h.x += Math.max(0, Math.sin(t * 1.9)) * 0.12; g.position.y = pulse(t, 7.3, 0.45) * 0.09; },
  },
  // Sweeps its bill from side to side, as it would in water.
  spoonbill: {
    ease: 5, act: (t, near, h) => { h.y += Math.sin(t * 2.4) * 0.2 * (1 - near * 0.6); h.x += 0.12 * (1 - near); },
  },
  hawk: {
    snap: 2.3, ease: 16, act: (t, near, h, g) => { h.z += Math.sin(Math.floor(t / 3.7) * 2.4) * 0.12; g.scale.x += pulse(t, 13, 0.8) * 0.05 * Math.abs(Math.sin(t * 24)); },
  },
  owl: {
    snap: 3.4, ease: 6, wide: 1.9, act: (t, near, h) => { h.z += Math.sin(Math.floor(t / 2.9) * 1.9) * 0.34 * (0.35 + near); h.x += pulse(t, 4.6, 0.7) * 0.1; },
  },
  crows: {
    snap: 1.3, ease: 14, act: (t, near, h, g) => { h.x += pulse(t, 3.9, 0.5) * 0.95 * (1 - near); h.z += Math.sin(Math.floor(t / 1.6) * 2.7) * 0.22; g.position.y = pulse(t + 1.1, 5.7, 0.28) * 0.07; },
  },
  // Checks over both shoulders, then has a little scheme.
  raccoon: {
    snap: 2.6, ease: 7, act: (t, near, h, g) => { h.z += Math.sin(t * 0.9) * 0.08 + near * 0.14 * Math.sin(t * 1.4); g.rotation.z = Math.sin(t * 1.3) * 0.025; },
  },
  // Everything at double speed.
  squirrel: {
    snap: 0.9, ease: 20, act: (t, near, h, g) => { h.x += Math.sin(t * 21) * 0.02 * pulse(t, 2.2, 1.2); g.position.y = pulse(t, 4.1, 0.22) * 0.05; },
  },
  bat: {
    ease: 4, act: (t, near, h, g) => { g.rotation.z = Math.sin(t * 1.5) * 0.012; h.z += Math.sin(t * 1.1) * 0.1; h.x -= pulse(t, 6.3, 1.4) * 0.25; },
  },
  // Pulls its head in when you turn up, and then thinks better of it.
  turtle: {
    ease: 2.6, act: (t, near, h, g, head) => { head.position.z -= pulse(t, 8.7, 2.2) * 0.09; h.x -= 0.05 + Math.sin(t * 0.8) * 0.06; },
  },
  tortoise: {
    ease: 1.6, act: (t, near, h, g, head) => { head.position.z -= (0.5 + 0.5 * Math.sin(t * 0.5)) * 0.05; h.x -= near * 0.12 * (1 + Math.sin(t * 1.1)); },
  },
  // Nose down, nose up, and the jump armadillos are known for.
  armadillo: {
    ease: 6, act: (t, near, h, g) => { h.x += (1 - near) * (0.22 + Math.sin(t * 9) * 0.05); g.position.y = pulse(t, 9.1, 0.34) * 0.16; },
  },
  rat: {
    snap: 1.4, ease: 14, act: (t, near, h) => { h.x += Math.sin(t * 16) * 0.022 * (0.4 + pulse(t, 2.7, 1.6)); h.z += near * Math.sin(t * 2.2) * 0.1; },
  },
  otter: {
    ease: 7, act: (t, near, h, g) => { h.z += Math.sin(t * 2.3) * 0.13; g.rotation.z = Math.sin(t * 2.3) * 0.035 * (0.4 + near); g.position.y = near * Math.abs(Math.sin(t * 4.6)) * 0.025; },
  },
  // Sways, freezes, sways.
  possum: {
    ease: 4, act: (t, near, h, g) => { g.rotation.z = Math.sin(t * 1.8) * 0.03 * (1 - pulse(t, 7.9, 3)); h.x += Math.sin(t * 11) * 0.015; },
  },
};

export class Animal {
  constructor(id, tex, world, high) {
    this.root = new Group();
    this.look = 0;
    this.near = 0;
    this.heads = [];
    this.habit = HABITS[id];
    if (KIN[id]) {
      const [size, look] = KIN[id];
      this.gator = new Gator(tex, { ...look, size });
      this.gator.root.scale.multiplyScalar(size);
      this.gator.boardPivot.visible = false;
      this.poser = new Skater(world);
      this.poser.world = null; // it only has eyes for you
      this.you = [new Vector3()];
      this.root.add(this.gator.root);
      return;
    }
    DETAIL.fine = true;
    if (id === 'crows') {
      const flock = crow();
      this.assemble(flock, 1.05, 0, 0, 0.1, pelt(id, high));
      this.assemble(flock, 0.92, -0.62, -0.32, 0.7, pelt(id, high));
      this.assemble(flock, 0.96, 0.6, -0.26, -0.5, pelt(id, high));
    } else {
      const [model, scale] = MODELS[id];
      this.assemble(model(), scale, 0, 0, 0, pelt(id, high));
    }
    DETAIL.fine = false;
  }

  assemble(model, scale, x, z, yaw, coat) {
    const group = new Group();
    group.position.set(x, 0, z);
    group.rotation.y = yaw;
    group.scale.setScalar(scale);
    const add = (sculpt, pivot = [0, 0, 0]) => {
      const mesh = new Mesh(sculpt.geometry().translate(...pivot.map((v) => -v)), coat.skin);
      mesh.position.set(...pivot);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      coat.grow(mesh);
      group.add(mesh);
      return mesh;
    };
    add(model.body);
    const head = add(model.head, model.pivot);
    this.heads.push({
      head, group, yaw, scale, face: coat.face, rest: model.pivot, look: 0, blink: this.heads.length * 1.3 + 1,
    });
    if (model.tail) this.tail = add(model.tail, model.tailPivot);
    this.root.add(group);
  }

  // `yaw` is where the visitor stands, relative to the way the animal faces, and
  // `far` how many metres off.
  update(time, dt, yaw, near, far = 4) {
    this.near += ((near ? 1 : 0) - this.near) * (1 - Math.exp(-3 * dt));
    if (this.gator) {
      this.you[0].set(Math.sin(yaw) * far, 0.4, Math.cos(yaw) * far);
      this.gator.update(this.poser, dt * 0.45, near ? this.you : null);
      this.gator.mouth(near ? 0.16 + Math.max(0, Math.sin(time * 5)) * 0.16 : 0.06);
      return;
    }
    const { habit } = this;
    this.heads.forEach((one, i) => {
      const {
        head, group, face, rest, scale,
      } = one;
      const t = time + i * 2.3;
      const about = habit.snap ? Math.sin(Math.floor(t / habit.snap) * 2.4) : Math.sin(t * 0.45);
      const most = habit.wide || 1.25;
      const want = (near ? Math.max(-most, Math.min(most, yaw - one.yaw)) : about * 0.8 * (most / 1.25));
      one.look += (want - one.look) * (1 - Math.exp(-habit.ease * dt));
      // Looks down at you, talks with its head, and breathes.
      const drop = near ? Math.atan2(rest[1] * scale - 0.2, Math.max(1.5, far)) * 0.5 : 0;
      head.position.set(...rest);
      group.position.y = 0;
      group.rotation.set(0, one.yaw, 0);
      const breath = Math.sin(t * 2.1) * 0.006;
      group.scale.set(scale * (1 + breath), scale * (1 - breath * 0.5), scale * (1 + breath));
      const h = Animal.turn.set(Math.sin(t * 1.7) * 0.03 + (drop + Math.sin(t * 7) * 0.035) * this.near, one.look, 0);
      habit.act(t, this.near, h, group, head);
      head.rotation.set(h.x, h.y, h.z);
      // The eyes get there first.
      face.gaze.value.set(Math.max(-0.26, Math.min(0.26, (want - one.look) * 0.5)), -drop * 0.25);
      one.blink -= dt;
      if (one.blink < -0.16) one.blink = Math.random() < 0.2 ? 0.2 : 1.8 + Math.random() * 3.4;
      face.blink.value = one.blink < 0 ? Math.sin((one.blink / -0.16) * Math.PI) : 0;
    });
    if (this.tail) {
      const flick = Math.max(0, Math.sin(time * 1.6)) ** 8 * Math.sin(time * 18) * 0.2;
      this.tail.rotation.set(flick, Math.sin(time * 1.1) * 0.12, flick * 0.5);
    }
  }
}
Animal.turn = new Vector3();
