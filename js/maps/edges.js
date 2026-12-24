// What stands between a park and its water. An edge is a run of low solids: too
// high to roll over by accident, low enough to ollie, and good to grind.
import { place } from '../buildings.js';
import { mulberry } from '../textures.js';

// Solid along a line of points, or `out` metres to one side of it. Going
// clockwise round a pond, the water is on the side of local +z.
export function edge(world, points, {
  top = 0.42, w = 0.5, kind = 'ledge', grind = true, out = 0, ...opts
}) {
  points.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = points[i];
    const yaw = Math.atan2(az - bz, bx - ax);
    const [x, z] = [(ax + bx) / 2 + Math.sin(yaw) * out, (az + bz) / 2 + Math.cos(yaw) * out];
    world[grind ? 'ledge' : 'box'](x, z, Math.hypot(bx - ax, bz - az) + w * 0.8, w, top, { yaw, railKind: kind, ...opts });
  });
}

// One weathered lump of limestone round (x, z), its top at height h: broad at
// the foot, where it is damp and green, and bleached on the shoulders.
const DAMP = [0.3, 0.31, 0.2];
export function lump(b, x, z, r, h, seed, tint = [0.78, 0.72, 0.6], foot = -0.3) {
  const rand = mulberry(seed);
  const turn = rand() * 6;
  const sides = 7;
  const spread = Array.from({ length: sides }, () => 0.78 + rand() * 0.42);
  const lean = [(rand() - 0.5) * 0.3 * r, (rand() - 0.5) * 0.3 * r];
  const ring = (k, y, up) => spread.map((far, i) => {
    const a = turn + ((i + (rand() - 0.5) * 0.4) / sides) * 6.283;
    const out = r * k * (1 + (far - 1) * (1 - up * 0.5));
    return [x + Math.cos(a) * out + lean[0] * up, y + (rand() - 0.5) * 0.16 * h * up, z - Math.sin(a) * out + lean[1] * up];
  });
  const rings = [ring(1.04, foot, 0), ring(1.08, h * 0.3, 0.3), ring(0.84, h * 0.78, 0.8), ring(0.4, h, 1)];
  rings.slice(1).forEach((hi, k) => hi.forEach((p, i) => {
    const j = (i + 1) % sides;
    const shade = [0.4, 0.75, 0.95][k] + rand() * 0.16;
    const damp = [0.6, 0.15, 0][k];
    b.poly([rings[k][i], rings[k][j], hi[j], p], tint.map((v, c) => (v * (1 - damp) + DAMP[c] * damp) * shade));
  }));
  b.poly(rings[3], tint);
}

const DRAW = {
  // Post, cap and two slats, on the edge of a deck.
  guard(m, s, hw, base, h) {
    const n = Math.max(1, Math.round(s.w / 2.2));
    for (let i = 0; i <= n; i += 1) {
      const u = -hw + 0.1 + ((s.w - 0.2) * i) / n;
      m.wood.box(u - 0.06, base - 0.3, -0.07, u + 0.06, h - 0.06, 0.07, 0.5 + ((i * 5) % 3) * 0.05);
    }
    m.wood.box(-hw, h - 0.07, -0.11, hw, h, 0.11, [0.86, 0.8, 0.7], { bottom: true });
    [0.06, 0.3].forEach((y) => m.wood.box(-hw, base + y, -0.025, hw, base + y + 0.15, 0.025, 0.6, { bottom: true }));
  },
  // Split rails between leaning posts, no two alike.
  fence(m, s, hw, base, h) {
    const n = Math.max(1, Math.round(s.w / 2.7));
    for (let i = 0; i <= n; i += 1) {
      const u = -hw + 0.1 + ((s.w - 0.2) * i) / n;
      m.wood.bar([u + ((i * 3) % 4) * 0.015, base - 0.2, 0], [u, h - 0.02, ((i * 7) % 3) * 0.02 - 0.02], 0.15, 0.15, 0.52 + ((i * 5) % 4) * 0.05);
      if (i === n) break;
      const v = u + (s.w - 0.2) / n;
      [h - 0.06, base + 0.36].forEach((y, k) => m.wood.bar([u - 0.12, y, 0.02], [v + 0.12, y - (k ? 0.03 : 0), -0.02], 0.09, 0.13, 0.66 + ((i * 3 + k) % 4) * 0.06));
    }
  },
  // Sheet piling: planks driven into the mud under a heavy cap.
  bulkhead(m, s, hw, base, h) {
    const hd = s.d / 2;
    for (let u = -hw; u < hw - 0.02; u += 0.42) {
      const k = 0.4 + ((Math.abs(u * 53) | 0) % 5) * 0.045; // eslint-disable-line no-bitwise
      m.wood.box(u, -0.9, -hd + 0.08, Math.min(hw, u + 0.4), h - 0.09, hd - 0.08, k, { top: false, foot: 0.6 });
    }
    m.wood.box(-hw, h - 0.1, -hd, hw, h, hd, [0.8, 0.72, 0.6], { bottom: true });
    for (let u = -hw + 0.6; u < hw; u += 2.4) m.dark.box(u - 0.05, h, -0.05, u + 0.05, h + 0.012, 0.05, 1.4);
  },
  // Timber posts, a flat rail to lean on, and wires you can see the lake through.
  cable(m, s, hw, base, h) {
    const n = Math.max(1, Math.round(s.w / 2.5));
    for (let i = 0; i <= n; i += 1) {
      const u = -hw + 0.08 + ((s.w - 0.16) * i) / n;
      m.wood.box(u - 0.07, -0.5, -0.07, u + 0.07, h - 0.05, 0.07, 0.48 + ((i * 5) % 3) * 0.05);
    }
    m.wood.box(-hw, h - 0.06, -0.12, hw, h, 0.12, [0.8, 0.72, 0.6], { bottom: true });
    [0.34, 0.54, 0.74].forEach((k) => m.steel.bar([-hw, h * k, 0], [hw, h * k, 0], 0.014, 0.014, 0.8));
  },
  // Flat iron, black once.
  iron(m, s, hw, base, h) {
    const n = Math.max(1, Math.round(s.w / 2.1));
    for (let i = 0; i <= n; i += 1) {
      const u = -hw + 0.04 + ((s.w - 0.08) * i) / n;
      m.dark.box(u - 0.035, 0, -0.035, u + 0.035, h + 0.04, 0.035, 1.2);
    }
    m.dark.box(-hw, h - 0.05, -0.05, hw, h, 0.05, 1.5, { bottom: true });
    m.dark.box(-hw, 0.52, -0.02, hw, 0.56, 0.02, 1.2, { bottom: true });
    for (let u = -hw + 0.2; u < hw; u += 0.21) m.dark.bar([u, 0.54, 0], [u, h - 0.04, 0], 0.018, 0.018, 1.2);
  },
  // Cattails, standing too thick to ride through.
  cattails(m, s, hw, base, h) {
    const rand = mulberry(Math.round(Math.abs(s.x * 7 + s.z * 3)) + 1);
    for (let i = 0; i < s.w * 26; i += 1) {
      const [u, v] = [(rand() * 2 - 1) * hw, (rand() - 0.5) * s.d * 1.15];
      const [a, y] = [rand() * 6.283, h * (0.6 + rand() * 0.5)];
      const [c, k, lean] = [Math.cos(a) * 0.028, Math.sin(a) * 0.028, (rand() - 0.5) * 0.7];
      const blade = [[u - c, -0.1, v - k], [u + c, -0.1, v + k], [u + k * 6 * lean + lean * 0.4, y, v - c * 6 * lean]];
      const g = 0.75 + rand() * 0.5;
      const tint = [0.2 * g, 0.235 * g, 0.09 * g];
      m.plaster.poly(blade, tint);
      m.plaster.poly([...blade].reverse(), tint);
      if (i % 9 === 0) m.wood.tube([[u, y * 0.92, v, 0.032], [u, y * 0.92 + 0.2, v, 0.032]], 5, [0.4, 0.22, 0.12]);
    }
  },
  // Coursed limestone with a sawn cap.
  stonewall(m, s, hw, base, h) {
    const hd = s.d / 2;
    let u = -hw;
    for (let i = 0; u < hw - 0.05; i += 1) {
      const v = Math.min(hw, u + 0.7 + ((i * 7) % 4) * 0.16);
      const k = 0.66 + ((i * 5) % 4) * 0.06;
      m.stone.box(u, -0.9, -hd + 0.07, v - 0.02, h - 0.1, hd - 0.07, [k, k * 0.93, k * 0.8], { top: false });
      u = v;
    }
    m.stone.box(-hw, h - 0.1, -hd, hw, h, hd, [1, 0.96, 0.87], { bottom: true });
  },
  // Poured concrete, chamfered where the board goes, streaked below.
  headwall(m, s, hw, base, h) {
    const hd = s.d / 2;
    m.concrete.box(-hw, -0.9, -hd, hw, h - 0.05, hd, 0.8, { top: false, foot: 0.6 });
    m.concrete.box(-hw, h - 0.05, -hd + 0.05, hw, h, hd - 0.05, 1.05);
    m.steel.tube([[-hw, h - 0.02, -hd + 0.03, 0.03], [hw, h - 0.02, -hd + 0.03, 0.03]], 6, 0.9);
  },
  boulders(m, s, hw, base, h) {
    // Big ones in a row, and what broke off them at their feet.
    const n = Math.max(1, Math.round(s.w / 1.3));
    for (let i = 0; i < n; i += 1) {
      const u = -hw + (s.w * (i + 0.5)) / n;
      const seed = Math.round(Math.abs(s.x * 31 + s.z * 17)) + i * 13 + 1;
      lump(m.stone, u, ((seed % 5) - 2) * 0.08, 0.78 + (seed % 3) * 0.1, h * (0.86 + ((seed * 7) % 5) * 0.06), seed);
      if (seed % 3) lump(m.stone, u + 0.6, (seed % 2 ? -1 : 1) * 0.72, 0.26 + (seed % 4) * 0.05, h * 0.36, seed + 5);
    }
  },
  // A trunk lying where it came down.
  trunk(m, s, hw, base, h) {
    const r = h * 0.56;
    m.wood.tube([[-hw, h - r, 0, r * 1.08], [0, h - r, 0.02, r], [hw, h - r, 0, r * 0.9]], 9, 0.5);
    [-1, 1].forEach((k) => m.wood.tube([[k * (hw - 0.01), h - r, 0, r * 0.8], [k * (hw + 0.012), h - r, 0, r * 0.8]], 9, 0.95));
    m.wood.tube([[hw * 0.4, h - r * 0.4, 0.1, 0.09], [hw * 0.4 + 0.2, h + 0.02, 0.5, 0.05]], 5, 0.45);
  },
  // Striped boards across the end of something that stops: jump, or turn round.
  barrier(m, s, hw, base, h) {
    [-hw + 0.25, hw - 0.25].forEach((u) => m.wood.box(u - 0.05, base, -0.09, u + 0.05, h - 0.02, 0.09, 0.45));
    const n = Math.round(s.w / 0.4);
    for (let i = 0; i < n; i += 1) {
      const [a, b] = [-hw + (s.w * i) / n, -hw + (s.w * (i + 1)) / n];
      m.paint.box(a, base + 0.12, -0.05, b, h, 0.05, i % 2 ? [0.62, 0.56, 0.45] : [0.66, 0.2, 0.05], { bottom: true });
    }
  },
};

export const EDGES = Object.keys(DRAW);

export function drawEdges({ m }, world) {
  world.solids.filter((s) => DRAW[s.look]).forEach((s) => {
    place(m, s.x, 0, s.z, s.yaw);
    DRAW[s.look](m, s, s.w / 2, s.base, s.top);
  });
}

// A raised crossing: asphalt up, bars of white across the top. Not an edge, but
// both parks have one.
export function table(m, s) {
  const [w, d, i] = [s.w / 2, s.d / 2, s.w / 2 - s.run];
  place(m, s.x, 0, s.z, 0);
  const TAR = [0.24, 0.24, 0.25];
  [-1, 1].forEach((k) => {
    const up = [[k * w, 0.005, k * d], [k * w, 0.005, -k * d], [k * i, s.top, -k * (d - s.run)], [k * i, s.top, k * (d - s.run)]];
    m.concrete.poly(up, TAR);
    const end = [[-k * w, 0.005, k * d], [k * w, 0.005, k * d], [k * i, s.top, k * (d - s.run)], [-k * i, s.top, k * (d - s.run)]];
    m.concrete.poly(end, TAR);
    // Teeth of white paint, so that it does not come as a surprise.
    for (let z = -d + 2.3; z < d - 2; z += 1.1) {
      const at = (t, v) => [k * (w - s.run * t), 0.012 + s.top * t, v];
      const tooth = [at(0.15, z), at(0.15, z + 0.7), at(0.85, z + 0.35)];
      m.concrete.poly(k < 0 ? tooth : tooth.reverse(), 1);
    }
  });
  const j = d - s.run;
  m.concrete.poly([[-i, s.top, j], [i, s.top, j], [i, s.top, -j], [-i, s.top, -j]], TAR);
  for (let u = -i + 0.35; u < i - 0.3; u += 1.05) m.concrete.poly([[u, s.top + 0.008, j], [u + 0.55, s.top + 0.008, j], [u + 0.55, s.top + 0.008, -j], [u, s.top + 0.008, -j]], 1.05);
}

// Whether a point is within `r` of a path through these points.
export const beside = (path, r) => {
  const legs = path.slice(1).map(([bx, bz], i) => {
    const [ax, az] = path[i];
    return [ax, az, bx - ax, bz - az, (bx - ax) ** 2 + (bz - az) ** 2];
  });
  return (x, z) => legs.some(([ax, az, dx, dz, len]) => {
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len));
    return (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2 < r * r;
  });
};
