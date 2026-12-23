// The animals who hand out jobs. Each is a group facing +z with its feet at
// y = 0, and `parts` for whatever moves.
import { Group, Mesh } from '../vendor/three.module.min.js';
import { Gator } from './gator.js';
import { MORE } from './critters.js';
import { pelt } from './pelt.js';
import {
  BLACK, DETAIL, Sculpt, eye, mix,
} from './sculpt.js';
import { Skater } from './skater.js';

// Heron and crane: long legs, long neck, dagger bill.
function wader(o) {
  const body = new Sculpt();
  const head = new Sculpt();
  [-1, 1].forEach((k) => {
    body.loft([[k * 0.07, 0.86, -0.04, 0.05], [k * 0.07, 0.74, -0.03, 0.03], [k * 0.07, 0.5, -0.06, 0.016], [k * 0.07, 0.45, -0.065, 0.022], [k * 0.07, 0.4, -0.06, 0.015], [k * 0.07, 0.03, 0, 0.014], [k * 0.07, 0, 0, 0.018]], (b, s, u) => (u < 0.2 ? o.thigh : o.leg), { sides: 7 });
    [-0.5, 0, 0.5, Math.PI].forEach((a) => {
      const l = a === Math.PI ? 0.08 : 0.17;
      body.loft([[k * 0.07, 0.015, 0, 0.012], [k * 0.07 + Math.sin(a) * l, 0.008, Math.cos(a) * l, 0.005]], o.leg, { sides: 5, flat: true });
    });
    // Folded wing with darker flight feathers trailing behind.
    body.loft([[k * 0.1, 1.05, 0.2, 0.02, 0.03], [k * 0.15, 1.02, 0.08, 0.035, 0.12], [k * 0.155, 0.95, -0.12, 0.034, 0.145], [k * 0.12, 0.86, -0.34, 0.028, 0.1], [k * 0.05, 0.74, -0.56, 0.016, 0.04]], (b, s, u) => mix(o.wing, o.flight, (u - 0.45) * 2.2 - b * 0.3), { sides: 10 });
  });
  body.loft([[0, 0.98, 0.29, 0.03], [0, 0.98, 0.22, 0.095, 0.11], [0, 0.96, 0.08, 0.14, 0.155], [0, 0.92, -0.1, 0.135, 0.15], [0, 0.86, -0.3, 0.09, 0.1], [0, 0.78, -0.5, 0.035, 0.03]], (b) => mix(o.belly, o.back, b * 0.8 + 0.6), { sides: 14 });
  if (o.bustle) {
    for (let i = 0; i < 9; i += 1) {
      const x = (i - 4) * 0.035;
      body.loft([[x * 0.6, 0.96, -0.3, 0.03, 0.02], [x, 0.93, -0.45, 0.028, 0.016], [x * 1.4, 0.76, -0.58, 0.008, 0.008]], mix(o.wing, o.flight, i % 2 ? 0.2 : 0.6), { sides: 6 });
    }
  } else {
    for (let i = 0; i < 7; i += 1) body.loft([[(i - 3) * 0.022, 0.98, 0.24, 0.014], [(i - 3) * 0.028, 0.84, 0.27, 0.008], [(i - 3) * 0.03, 0.72, 0.24, 0.002]], mix(o.plumes, o.flight, i % 2 ? 0 : 0.6), { sides: 5 });
  }
  // Head and neck turn as one, from the base of the neck.
  head.loft(o.neck, (b, s, u) => (b < -0.55 && Math.floor(u * 22) % 2 && o.striped ? [0.09, 0.09, 0.1] : mix(o.throat, o.neckTone, b * 0.7 + 0.5)), { sides: 11 });
  const [, hy, hz] = o.neck[o.neck.length - 1];
  head.loft([[0, hy + 0.01, hz - 0.08, 0.02], [0, hy + 0.02, hz - 0.03, 0.046, 0.05], [0, hy + 0.02, hz + 0.04, 0.045, 0.048], [0, hy, hz + 0.1, 0.024, 0.026]], (b) => (b > 0.35 ? o.crown : o.face), { sides: 12 });
  head.loft([[0, hy + 0.002, hz + 0.09, 0.02, 0.022], [0, hy - 0.004, hz + 0.18, 0.013, 0.015], ...(o.spoon ? [
    [0, hy - 0.02, hz + 0.28, 0.02, 0.012], [0, hy - 0.026, hz + 0.34, 0.05, 0.011], [0, hy - 0.03, hz + 0.39, 0.048, 0.01], [0, hy - 0.032, hz + 0.42, 0.018, 0.006],
  ] : [[0, hy - 0.012, hz + 0.09 + o.bill, 0.002]])], (b) => mix(o.billTone, [0.1, 0.1, 0.09], b * 0.8), { sides: o.spoon ? 10 : 7 });
  [-1, 1].forEach((k) => {
    eye(head, k, 0.036, hy + 0.024, hz + 0.045, 0.012, o.iris);
    if (o.plume) {
      head.loft([[k * 0.03, hy + 0.045, hz + 0.02, 0.012, 0.01], [k * 0.032, hy + 0.05, hz - 0.08, 0.012, 0.012], [k * 0.02, hy + 0.01, hz - 0.26, 0.002]], BLACK, { sides: 6 });
    }
  });
  return { body, head, pivot: o.neck[0].slice(0, 3) };
}

const heron = () => wader({
  leg: [0.13, 0.12, 0.08],
  thigh: [0.42, 0.2, 0.1],
  wing: [0.19, 0.25, 0.33],
  flight: [0.035, 0.045, 0.07],
  back: [0.2, 0.26, 0.34],
  belly: [0.42, 0.45, 0.48],
  throat: [0.8, 0.8, 0.77],
  neckTone: [0.42, 0.38, 0.38],
  face: [0.9, 0.9, 0.87],
  crown: [0.85, 0.85, 0.83],
  billTone: [0.85, 0.5, 0.1],
  iris: [0.95, 0.75, 0.1],
  bill: 0.27,
  plume: true,
  striped: true,
  plumes: [0.75, 0.76, 0.76],
  neck: [[0, 0.98, 0.18, 0.075], [0, 1.08, 0.3, 0.052], [0, 1.2, 0.3, 0.038], [0, 1.32, 0.19, 0.034], [0, 1.45, 0.17, 0.034], [0, 1.55, 0.25, 0.034]],
});

// Every pink thing about it comes from what it eats.
const spoonbill = () => wader({
  leg: [0.42, 0.07, 0.09],
  thigh: [0.62, 0.3, 0.32],
  wing: [0.72, 0.27, 0.34],
  flight: [0.6, 0.04, 0.12],
  back: [0.74, 0.36, 0.41],
  belly: [0.78, 0.56, 0.55],
  throat: [0.82, 0.76, 0.72],
  neckTone: [0.84, 0.72, 0.7],
  face: [0.42, 0.45, 0.32],
  crown: [0.36, 0.4, 0.27],
  billTone: [0.44, 0.45, 0.39],
  iris: [0.7, 0.05, 0.04],
  spoon: true,
  plumes: [0.85, 0.5, 0.53],
  neck: [[0, 0.98, 0.18, 0.075], [0, 1.07, 0.3, 0.054], [0, 1.17, 0.33, 0.04], [0, 1.28, 0.26, 0.036], [0, 1.38, 0.24, 0.036], [0, 1.45, 0.3, 0.036]],
});

const crane = () => wader({
  leg: [0.03, 0.03, 0.03],
  thigh: [0.34, 0.33, 0.32],
  wing: [0.4, 0.38, 0.35],
  flight: [0.38, 0.23, 0.12],
  back: [0.4, 0.39, 0.37],
  belly: [0.5, 0.49, 0.47],
  throat: [0.55, 0.54, 0.52],
  neckTone: [0.42, 0.41, 0.4],
  face: [0.82, 0.81, 0.79],
  crown: [0.72, 0.04, 0.03],
  billTone: [0.17, 0.16, 0.14],
  iris: [0.9, 0.35, 0.05],
  bill: 0.17,
  bustle: true,
  neck: [[0, 1, 0.2, 0.08], [0, 1.14, 0.27, 0.05], [0, 1.32, 0.27, 0.036], [0, 1.5, 0.24, 0.033], [0, 1.64, 0.24, 0.034]],
});

// Hawk and crow: upright on short legs, wings folded.
function perched(o) {
  const body = new Sculpt();
  const head = new Sculpt();
  body.loft([[0, 0.1, -0.46, 0.05, 0.012], [0, 0.17, -0.3, 0.06, 0.02], [0, 0.26, -0.15, 0.1, 0.09], [0, 0.38, -0.01, 0.15, 0.15], [0, 0.5, 0.05, 0.145, 0.14], [0, 0.6, 0.06, 0.105, 0.105], [0, 0.66, 0.07, 0.07]], (b, s, u) => o.body(b, s, u), { sides: 14 });
  [-1, 1].forEach((k) => {
    body.loft([[k * 0.09, 0.58, 0.07, 0.03, 0.04], [k * 0.15, 0.5, 0.03, 0.035, 0.11], [k * 0.15, 0.36, -0.09, 0.03, 0.12], [k * 0.1, 0.22, -0.26, 0.02, 0.075], [k * 0.035, 0.11, -0.44, 0.008, 0.02]], (b, s, u) => o.wing(b, u), { sides: 9 });
    body.loft([[k * 0.07, 0.3, 0.03, 0.055, 0.06], [k * 0.07, 0.17, 0.04, 0.036], [k * 0.07, 0.1, 0.045, 0.018]], (b, s, u) => o.body(-0.8, s, 0.45 + u * 0.1), { sides: 8 });
    body.loft([[k * 0.07, 0.13, 0.045, 0.015], [k * 0.07, 0.02, 0.05, 0.015]], o.leg, { sides: 6 });
    [-0.5, 0, 0.5, Math.PI].forEach((a) => {
      const l = a === Math.PI ? 0.06 : 0.09;
      const [x, z] = [k * 0.07 + Math.sin(a) * l, 0.05 + Math.cos(a) * l];
      body.loft([[k * 0.07, 0.016, 0.05, 0.014], [x, 0.014, z, 0.01], [x + Math.sin(a) * 0.03, 0, z + Math.cos(a) * 0.03, 0.002]], (b, s, u) => (u > 0.8 ? BLACK : o.leg), { sides: 5, flat: true });
    });
  });
  head.loft([[0, 0.62, 0.05, 0.075], [0, 0.7, 0.06, 0.082, 0.085], [0, 0.765, 0.075, 0.075, 0.08], [0, 0.81, 0.08, 0.045, 0.05], [0, 0.825, 0.08, 0.006]], (b, s, u) => o.head(b, u), { sides: 12 });
  head.loft(o.beak, o.beakTone, { sides: 8 });
  [-1, 1].forEach((k) => {
    eye(head, k, 0.062, 0.765, 0.115, 0.018, o.iris);
    if (o.brow) head.loft([[k * 0.035, 0.785, 0.15, 0.01], [k * 0.07, 0.795, 0.11, 0.013], [k * 0.08, 0.785, 0.06, 0.006]], o.wing(1, 0), { sides: 6, flat: true });
  });
  return { body, head, pivot: [0, 0.62, 0.05] };
}

const RUFOUS = [0.5, 0.17, 0.05];
const hawk = () => perched({
  body(b, s, u) {
    if (u < 0.3) return Math.floor(u * 22) % 2 ? [0.8, 0.76, 0.7] : [0.05, 0.035, 0.03]; // banded tail
    if (b > 0.2) return [0.13, 0.075, 0.045];
    return Math.floor(u * 26 + Math.abs(s) * 2) % 2 ? RUFOUS : [0.85, 0.7, 0.55];
  },
  wing: (b, u) => (u < 0.3 ? mix([0.42, 0.13, 0.04], [0.16, 0.09, 0.05], u * 3) : [0.1 + ((Math.floor(u * 18) % 2) * 0.12), 0.07 + ((Math.floor(u * 18) % 2) * 0.09), 0.05 + ((Math.floor(u * 18) % 2) * 0.07)]),
  head: (b, u) => mix([0.5, 0.22, 0.09], [0.26, 0.13, 0.07], b * 0.5 + u * 0.4),
  leg: [0.85, 0.62, 0.08],
  beak: [[0, 0.75, 0.13, 0.034, 0.034], [0, 0.752, 0.17, 0.026, 0.028], [0, 0.735, 0.2, 0.016, 0.018], [0, 0.7, 0.207, 0.003]],
  beakTone: (b, s, u) => (u < 0.3 ? [0.88, 0.68, 0.1] : [0.06, 0.06, 0.07]),
  iris: [0.35, 0.16, 0.05],
  brow: true,
});
const INK = [0.018, 0.02, 0.032];
const crow = () => perched({
  body: () => INK,
  wing: (b, u) => mix([0.02, 0.026, 0.05], INK, u),
  head: () => INK,
  leg: [0.02, 0.02, 0.02],
  beak: [[0, 0.75, 0.13, 0.034, 0.036], [0, 0.752, 0.2, 0.024, 0.028], [0, 0.735, 0.26, 0.004]],
  beakTone: [0.022, 0.022, 0.026],
  iris: [0.16, 0.08, 0.04],
});

function raccoon() {
  const body = new Sculpt();
  const head = new Sculpt();
  const tail = new Sculpt();
  const FUR = [0.22, 0.2, 0.18];
  const PALE = [0.52, 0.48, 0.42];
  const DARK = [0.035, 0.03, 0.03];
  body.loft([[0, 0, -0.02, 0.17, 0.16], [0, 0.09, -0.02, 0.225, 0.21], [0, 0.24, -0.01, 0.215, 0.2], [0, 0.42, 0.02, 0.165, 0.15], [0, 0.54, 0.05, 0.12, 0.11], [0, 0.6, 0.06, 0.08]], (b, s, u) => mix(PALE, FUR, b * 1.2 + 0.7 + Math.sin(u * 60) * 0.05), { sides: 16 });
  [-1, 1].forEach((k) => {
    body.loft([[k * 0.14, 0.2, 0.02, 0.09, 0.11], [k * 0.17, 0.09, 0.09, 0.075, 0.08], [k * 0.15, 0.035, 0.17, 0.045, 0.035]], FUR, { sides: 9 });
    body.loft([[k * 0.15, 0.035, 0.12, 0.05, 0.034], [k * 0.155, 0.03, 0.22, 0.046, 0.026], [k * 0.155, 0.02, 0.29, 0.02, 0.012]], DARK, { sides: 8 });
    body.loft([[k * 0.12, 0.5, 0.07, 0.055], [k * 0.16, 0.38, 0.13, 0.045], [k * 0.11, 0.31, 0.21, 0.034], [k * 0.05, 0.33, 0.25, 0.03]], (b, s, u) => mix(FUR, DARK, (u - 0.5) * 3), { sides: 8 });
    [-0.5, 0, 0.5].forEach((a) => body.loft([[k * 0.05, 0.33, 0.25, 0.012], [k * 0.03 + a * 0.03, 0.35 + a * 0.01, 0.3, 0.007]], DARK, { sides: 5 }));
    head.loft([[k * 0.095, 0.79, 0.01, 0.05, 0.022], [k * 0.115, 0.86, 0, 0.034, 0.016], [k * 0.12, 0.905, -0.005, 0.008]], (b) => (b < -0.3 ? [0.09, 0.07, 0.07] : PALE), { sides: 9 });
    eye(head, k, 0.057, 0.725, 0.142, 0.021, [0.06, 0.03, 0.015]);
  });
  head.loft([[0, 0.68, -0.1, 0.06], [0, 0.71, -0.04, 0.135, 0.12], [0, 0.71, 0.05, 0.145, 0.12], [0, 0.7, 0.11, 0.115, 0.098], [0, 0.68, 0.16, 0.065, 0.06], [0, 0.665, 0.22, 0.036, 0.034], [0, 0.66, 0.25, 0.015]], (b, s, u) => {
    if (u > 0.4 && u < 0.72 && Math.abs(s) > 0.28 && b > -0.3 && b < 0.72) return DARK; // the mask
    if (u > 0.4 && u < 0.72 && b >= 0.6 && Math.abs(s) > 0.2) return [0.75, 0.72, 0.66];
    if (u > 0.6) return Math.abs(s) < 0.3 && b > 0 ? [0.12, 0.1, 0.09] : [0.74, 0.71, 0.65];
    return b < -0.3 ? PALE : FUR;
  }, { sides: 24 });
  head.ball(0, 0.672, 0.252, 0.02, BLACK);
  const ring = [];
  for (let i = 0; i <= 14; i += 1) {
    const t = i / 14;
    ring.push([Math.sin(t * 2.3) * 0.4, 0.08 + Math.sin(t * 3) * 0.05, -0.17 - Math.sin(t * 2.6) * 0.24, 0.05 + Math.sin(Math.min(1, t * 1.3) * 2.6) * 0.045]);
  }
  tail.loft(ring, (b, s, u) => (Math.floor(u * 7.99) % 2 ? DARK : PALE), { sides: 10, flat: true });
  return {
    body, head, tail, pivot: [0, 0.62, 0.04], tailPivot: [0, 0.08, -0.16],
  };
}

function squirrel() {
  const body = new Sculpt();
  const head = new Sculpt();
  const tail = new Sculpt();
  const FUR = [0.27, 0.24, 0.21];
  const WHITE = [0.82, 0.78, 0.71];
  body.loft([[0, 0, -0.03, 0.11, 0.11], [0, 0.07, -0.04, 0.15, 0.15], [0, 0.2, -0.02, 0.135, 0.13], [0, 0.33, 0.02, 0.095, 0.095], [0, 0.42, 0.04, 0.065]], (b) => mix(WHITE, FUR, b * 2 + 1), { sides: 14 });
  [-1, 1].forEach((k) => {
    body.loft([[k * 0.09, 0.15, -0.02, 0.06, 0.08], [k * 0.12, 0.07, 0.05, 0.055, 0.06], [k * 0.1, 0.02, 0.12, 0.03, 0.02], [k * 0.1, 0.012, 0.2, 0.018, 0.01]], FUR, { sides: 9 });
    body.loft([[k * 0.075, 0.35, 0.06, 0.032], [k * 0.1, 0.27, 0.12, 0.024], [k * 0.04, 0.27, 0.16, 0.017]], FUR, { sides: 7 });
    head.loft([[k * 0.05, 0.58, 0.02, 0.024, 0.012], [k * 0.06, 0.63, 0.015, 0.02, 0.01], [k * 0.062, 0.665, 0.01, 0.004]], [0.36, 0.28, 0.22], { sides: 8 });
    head.ball(k * 0.062, 0.51, 0.1, 0.03, WHITE);
    eye(head, k, 0.072, 0.512, 0.106, 0.021, [0.04, 0.02, 0.015]);
  });
  head.loft([[0, 0.45, -0.02, 0.05], [0, 0.5, 0.01, 0.08, 0.08], [0, 0.505, 0.07, 0.083, 0.078], [0, 0.48, 0.13, 0.055, 0.05], [0, 0.465, 0.17, 0.025, 0.022], [0, 0.462, 0.183, 0.008]], (b) => (b < -0.35 ? WHITE : FUR), { sides: 14 });
  head.ball(0, 0.472, 0.183, 0.012, [0.2, 0.08, 0.07]);
  // An acorn, held close.
  body.ball(0, 0.265, 0.175, 0.034, [0.42, 0.2, 0.07], 1.25);
  body.loft([[0, 0.285, 0.175, 0.04], [0, 0.305, 0.175, 0.034], [0, 0.32, 0.175, 0.006]], [0.17, 0.1, 0.05], { sides: 8, bald: true });
  const plume = [[0, 0.05, -0.14, 0.04], [0, 0.07, -0.25, 0.09, 0.06], [0, 0.2, -0.33, 0.13, 0.08], [0, 0.4, -0.32, 0.15, 0.09], [0, 0.58, -0.27, 0.15, 0.09], [0, 0.71, -0.29, 0.13, 0.08], [0, 0.75, -0.39, 0.09, 0.06], [0, 0.69, -0.45, 0.02]];
  tail.loft(plume, (b, s) => mix(FUR, [0.75, 0.72, 0.68], (Math.abs(s) - 0.55) * 2.6), { sides: 14 });
  return {
    body, head, tail, pivot: [0, 0.45, 0.03], tailPivot: [0, 0.05, -0.12],
  };
}

// Hanging by the toes from the arm of a little signpost.
function bat() {
  const body = new Sculpt();
  const head = new Sculpt();
  const FUR = [0.13, 0.085, 0.06];
  const SKIN = [0.045, 0.034, 0.034];
  const WOOD = [0.24, 0.15, 0.085];
  body.loft([[0.42, 0, 0, 0.055], [0.42, 1.95, 0, 0.05]], WOOD, { sides: 8, bald: true });
  body.loft([[0.5, 1.82, 0, 0.045], [-0.3, 1.82, 0, 0.04]], WOOD, { sides: 8, flat: true, bald: true });
  body.loft([[0.42, 1.5, 0, 0.03], [0.2, 1.8, 0, 0.03]], WOOD, { sides: 6, flat: true, bald: true });
  body.loft([[0, 1.62, 0, 0.03], [0, 1.52, 0, 0.09, 0.08], [0, 1.36, 0.01, 0.12, 0.105], [0, 1.2, 0.015, 0.105, 0.095], [0, 1.1, 0.02, 0.06]], (b) => mix([0.24, 0.17, 0.12], FUR, b + 0.6), { sides: 12 });
  [-1, 1].forEach((k) => {
    body.loft([[k * 0.03, 1.6, 0, 0.016], [k * 0.035, 1.76, 0, 0.012], [k * 0.035, 1.855, 0.01, 0.014]], SKIN, { sides: 6 });
    // Wings wrapped round like an umbrella.
    body.loft([[k * 0.05, 1.68, -0.02, 0.02, 0.02], [k * 0.12, 1.55, 0, 0.032, 0.11], [k * 0.15, 1.36, 0.02, 0.034, 0.13], [k * 0.13, 1.2, 0.03, 0.03, 0.1], [k * 0.08, 1.08, 0.05, 0.012, 0.02]], (b, s, u) => (Math.floor(b * 3 + 9) % 2 ? SKIN : [0.075, 0.056, 0.055]).map((v) => v * (1.2 - u * 0.3)), { sides: 12 });
    // The head hangs upside down, so its ears point at the ground.
    head.loft([[k * 0.05, 0.99, 0.02, 0.045, 0.018], [k * 0.085, 0.92, 0.03, 0.042, 0.014], [k * 0.1, 0.86, 0.035, 0.01]], (b) => (b < 0 ? [0.27, 0.15, 0.13] : SKIN), { sides: 9 });
    eye(head, k, 0.042, 1.02, 0.1, 0.016, [0.03, 0.02, 0.02]);
  });
  head.loft([[0, 1.1, 0.02, 0.05], [0, 1.05, 0.03, 0.078, 0.08], [0, 1, 0.05, 0.075, 0.08], [0, 0.96, 0.05, 0.03]], FUR, { sides: 12 });
  head.loft([[0, 1.05, 0.09, 0.048, 0.04], [0, 1.06, 0.14, 0.036, 0.03], [0, 1.06, 0.165, 0.012]], [0.2, 0.13, 0.1], { sides: 9 });
  head.ball(0, 1.05, 0.165, 0.014, [0.16, 0.07, 0.07]);
  return { body, head, pivot: [0, 1.1, 0.02] };
}

function shelled(o) {
  const body = new Sculpt();
  const head = new Sculpt();
  const rows = 7;
  const cols = 20;
  // A dome of scutes, darker along the seams.
  body.pile = 0.01;
  const ids = [];
  for (let i = 0; i <= rows; i += 1) {
    ids.push([]);
    for (let j = 0; j < cols; j += 1) {
      const th = (i / rows) * Math.PI * 0.56;
      const ph = (j / cols) * Math.PI * 2;
      const seam = i % 2 === 0 || j % 4 === 0;
      const r = Math.sin(th);
      ids[i].push(body.vertex([r * Math.cos(ph) * o.width, o.lift + Math.cos(th) * o.height, r * Math.sin(ph) * o.length], seam ? o.seam : o.scute));
    }
  }
  for (let i = 0; i < rows; i += 1) {
    for (let j = 0; j < cols; j += 1) {
      const k = (j + 1) % cols;
      body.index.push(ids[i][j], ids[i][k], ids[i + 1][k], ids[i][j], ids[i + 1][k], ids[i + 1][j]);
    }
  }
  body.loft([[0, o.lift - 0.1, -o.length * 0.85, 0.05], [0, o.lift - 0.1, -o.length * 0.6, o.width * 0.75, 0.07], [0, o.lift - 0.1, o.length * 0.6, o.width * 0.75, 0.07], [0, o.lift - 0.1, o.length * 0.85, 0.05]], o.belly, { sides: 12 });
  [-1, 1].forEach((k) => [-1, 1].forEach((f) => {
    const [x, z] = [k * o.width * 0.72, f * o.length * 0.6];
    body.loft([[x * 0.8, o.lift - 0.06, z * 0.9, 0.075], [x * 1.2, o.lift - 0.12, z * 1.12, 0.07], [x * 1.32, 0.04, z * 1.2, o.foot], [x * 1.34, 0.005, z * 1.24, o.foot * 0.9]], (b, s) => mix(o.skin, o.stripe, Math.sin(s * 14) * 0.7), { sides: 9 });
    [-1, 0, 1].forEach((c) => body.loft([[x * 1.32 + c * 0.035, 0.03, z * 1.2 + 0.05, 0.012], [x * 1.34 + c * 0.04, 0.008, z * 1.2 + 0.1, 0.004]], [0.35, 0.3, 0.22], { sides: 5 }));
  }));
  body.loft([[0, o.lift - 0.08, -o.length * 0.9, 0.035], [0, o.lift - 0.14, -o.length * 1.2, 0.006]], o.skin, { sides: 6 });
  const hz = o.length + 0.16;
  head.loft([[0, o.lift - 0.04, o.length * 0.75, 0.065], [0, o.lift + 0.02, o.length + 0.02, 0.058], [0, o.lift + 0.08, hz - 0.03, 0.062, 0.058], [0, o.lift + 0.1, hz + 0.04, 0.066, 0.058], [0, o.lift + 0.09, hz + 0.1, 0.045, 0.04], [0, o.lift + 0.08, hz + 0.13, 0.014]], (b) => mix(o.skin, o.stripe, Math.sin(b * 11 + 1) * 0.9), { sides: 14 });
  [-1, 1].forEach((k) => eye(head, k, 0.052, o.lift + 0.122, hz + 0.06, 0.016, o.iris));
  return { body, head, pivot: [0, o.lift - 0.04, o.length * 0.75] };
}

const turtle = () => shelled({
  width: 0.33, length: 0.42, height: 0.24, lift: 0.2, foot: 0.05, scute: [0.075, 0.09, 0.035], seam: [0.36, 0.33, 0.08], belly: [0.7, 0.52, 0.14], skin: [0.05, 0.065, 0.035], stripe: [0.72, 0.62, 0.1], iris: [0.7, 0.6, 0.12],
});
const tortoise = () => shelled({
  width: 0.33, length: 0.4, height: 0.31, lift: 0.22, foot: 0.075, scute: [0.24, 0.17, 0.095], seam: [0.11, 0.08, 0.05], belly: [0.45, 0.36, 0.2], skin: [0.16, 0.135, 0.105], stripe: [0.2, 0.17, 0.135], iris: [0.05, 0.035, 0.03],
});

function armadillo() {
  const body = new Sculpt();
  const head = new Sculpt();
  const PLATE = [0.36, 0.3, 0.25];
  const GAP = [0.16, 0.115, 0.095];
  const PINK = [0.5, 0.33, 0.28];
  const shell = [];
  for (let i = 0; i <= 28; i += 1) {
    const t = i / 28;
    const r = Math.sin(Math.min(1, 0.06 + t * 0.94) * Math.PI) ** 0.55;
    const ridge = t > 0.32 && t < 0.68 && i % 2 ? 0.965 : 1; // the nine bands
    shell.push([0, 0.17 + r * 0.05, -0.4 + t * 0.74, 0.02 + r * 0.17 * ridge, 0.02 + r * 0.19 * ridge]);
  }
  body.loft(shell, (b, s, u) => {
    if (b < -0.55) return PINK;
    const band = u > 0.32 && u < 0.68 && Math.round(u * 28) % 2;
    return band ? GAP : mix(PLATE, [0.27, 0.22, 0.18], Math.sin(s * 26) * 0.5 + Math.sin(u * 70) * 0.3);
  }, { sides: 22 });
  const tail = [];
  for (let i = 0; i <= 12; i += 1) tail.push([0, 0.15 - i * 0.011, -0.38 - i * 0.036, (0.05 - i * 0.0037) * (i % 2 ? 0.86 : 1)]);
  body.loft(tail, (b, s, u) => (Math.round(u * 12) % 2 ? GAP : PLATE), { sides: 9 });
  [-1, 1].forEach((k) => {
    [-0.22, 0.2].forEach((z) => {
      body.loft([[k * 0.1, 0.17, z, 0.06], [k * 0.12, 0.08, z + 0.02, 0.04], [k * 0.12, 0.02, z + 0.04, 0.034]], PINK, { sides: 8 });
      [-1, 0, 1].forEach((c) => body.loft([[k * 0.12 + c * 0.022, 0.02, z + 0.06, 0.012], [k * 0.12 + c * 0.026, 0.006, z + 0.13, 0.003]], [0.5, 0.43, 0.33], { sides: 5 }));
    });
    head.loft([[k * 0.035, 0.36, 0.38, 0.02, 0.012], [k * 0.05, 0.43, 0.365, 0.03, 0.013], [k * 0.055, 0.49, 0.355, 0.006]], [0.4, 0.26, 0.22], { sides: 8 });
    eye(head, k, 0.05, 0.31, 0.46, 0.014, [0.04, 0.025, 0.02]);
  });
  head.loft([[0, 0.27, 0.28, 0.07], [0, 0.3, 0.37, 0.073, 0.07], [0, 0.29, 0.45, 0.055, 0.052], [0, 0.25, 0.56, 0.028, 0.028], [0, 0.23, 0.62, 0.018]], (b, s, u) => (b > 0.25 && u < 0.75 ? PLATE : PINK), { sides: 12 });
  head.ball(0, 0.232, 0.625, 0.014, [0.2, 0.1, 0.09]);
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

export class Animal {
  constructor(id, tex, world, high) {
    this.root = new Group();
    this.look = 0;
    this.nod = 0;
    this.heads = [];
    if (KIN[id]) {
      const [size, look] = KIN[id];
      this.gator = new Gator(tex, look);
      this.gator.root.scale.multiplyScalar(size);
      this.gator.boardPivot.visible = false;
      this.poser = new Skater(world);
      this.root.add(this.gator.root);
      return;
    }
    this.coat = pelt(id, high);
    DETAIL.fine = true;
    if (id === 'crows') {
      const flock = crow();
      this.assemble(flock, 1.05, 0, 0, 0.1);
      this.assemble(flock, 0.92, -0.62, -0.32, 0.7);
      this.assemble(flock, 0.96, 0.6, -0.26, -0.5);
    } else {
      const [model, scale] = MODELS[id];
      this.assemble(model(), scale, 0, 0, 0);
    }
    DETAIL.fine = false;
  }

  assemble(model, scale, x, z, yaw) {
    const group = new Group();
    group.position.set(x, 0, z);
    group.rotation.y = yaw;
    group.scale.setScalar(scale);
    const add = (sculpt, pivot = [0, 0, 0]) => {
      const mesh = new Mesh(sculpt.geometry().translate(...pivot.map((v) => -v)), this.coat.skin);
      mesh.position.set(...pivot);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.coat.grow(mesh);
      group.add(mesh);
      return mesh;
    };
    add(model.body);
    const head = add(model.head, model.pivot);
    head.userData.yaw = yaw;
    this.heads.push(head);
    if (model.tail) this.tail = add(model.tail, model.tailPivot);
    this.root.add(group);
  }

  // `yaw` is where the visitor stands, relative to the way the animal faces.
  update(time, dt, yaw, near) {
    if (this.gator) {
      this.gator.update(this.poser, dt * 0.45);
      this.gator.jaw.rotation.x = near ? 0.16 + Math.max(0, Math.sin(time * 5)) * 0.16 : 0.06;
      return;
    }
    const want = near ? Math.max(-1.25, Math.min(1.25, yaw)) : Math.sin(time * 0.45) * 0.7;
    this.look += (want - this.look) * (1 - Math.exp(-5 * dt));
    this.heads.forEach((head, i) => {
      const peck = i && !near ? Math.max(0, Math.sin(time * 2.1 + i * 2)) ** 6 * 1.1 : 0;
      const h = head;
      h.rotation.set(Math.sin(time * 1.7 + i) * 0.05 + peck + (near ? Math.sin(time * 7) * 0.05 : 0), this.look - head.userData.yaw, near ? Math.sin(time * 1.3 + i) * 0.13 : 0);
    });
    if (this.tail) {
      const flick = Math.max(0, Math.sin(time * 1.6)) ** 8 * Math.sin(time * 18) * 0.2;
      this.tail.rotation.set(flick, Math.sin(time * 1.1) * 0.12, flick * 0.5);
    }
  }
}
