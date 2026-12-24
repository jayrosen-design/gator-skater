// Concrete poured in one piece: a bowl sunk into the ground, and banks that run
// into one another. Every wall reaches past its corners, and the highest one
// counts, so that corners join by themselves and leave no steps.
import { place } from '../buildings.js';
import { LIP_ANGLE } from '../world.js';

const BLUE = [0.3, 0.52, 0.6]; // it was going to be a swimming pool
const LINE = [0.86, 0.8, 0.66];

// One side of a ring walked clockwise as seen from above: its middle, its
// length, and the heading that points out of the ring.
export const side = ([ax, az], [bx, bz]) => ({
  x: (ax + bx) / 2, z: (az + bz) / 2, w: Math.hypot(bx - ax, bz - az), yaw: Math.atan2(bz - az, ax - bx),
});
const along = ({ x, z, yaw }, u, v) => [x + Math.cos(yaw) * u + Math.sin(yaw) * v, z - Math.sin(yaw) * u + Math.cos(yaw) * v];

// Coping round a line of points, one rail to each stretch.
const cope = (world, points, y, name) => points.slice(1).forEach((p, i) => {
  const s = side(points[i], p);
  const end = (k) => {
    const [x, z] = along(s, k * (s.w / 2 - 0.12), 0);
    return [x, y + 0.03, z];
  };
  world.rail(end(-1), end(1), 'coping', name);
});

const radius = (top) => top / (1 - Math.cos(LIP_ANGLE));

// The bowl. `lip` is a convex ring of [x, z, slope, past]: the wall that starts
// there is a transition, or a flat bank if it has a slope. `past` is how far a
// bank reaches beyond either end. `floors` are [z of the edge, height] from
// the shallow end to the deep one.
export function dropIn(world, lip, top, { coping, floors: [[z0, high], [z1, z2]], name }) {
  const xs = lip.map(([x]) => x);
  const zs = lip.map(([, z]) => z);
  const [x0, x1, n, s] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const [cx, w] = [(x0 + x1) / 2, x1 - x0];
  const look = 'none';
  world.box(cx, (n + s) / 2, w, s - n, 0, { look });
  world.box(cx, (z0 + z1) / 2, w, z0 - z1, high, { look });
  world.ramp(cx, (z1 + z2) / 2, w, z1 - z2, 0, high, 0, { look });
  // The ground all round it: four big slabs, and one behind every wall.
  const ground = (a, b, c, d) => world.box((a + c) / 2, (b + d) / 2, c - a, d - b, top, { look: 'ground' });
  const far = 80;
  ground(-far, -far, x0, far);
  ground(x1, -far, far, far);
  ground(x0, -far, x1, n);
  ground(x0, s, x1, far);
  lip.forEach(([x, z, slope, past = [2.6, 2.6]], i) => {
    const e = side([x, z], lip[(i + 1) % lip.length]);
    const [bx, bz] = along(e, 0, 2.5);
    world.box(bx, bz, e.w + 4.8, 5, top, { look: 'ground', yaw: e.yaw });
    if (slope) {
      const run = top / slope;
      const [px, pz] = along(e, (past[0] - past[1]) / 2, -run / 2);
      world.ramp(px, pz, e.w + past[0] + past[1], run, 0, top, e.yaw, { look });
    } else {
      const r = radius(top);
      const d = r * Math.sin(LIP_ANGLE);
      const [px, pz] = along(e, 0, -d / 2);
      world.addSolid({
        type: 'quarter', x: px, z: pz, w: e.w, d, r, top, yaw: e.yaw, look,
      });
    }
  });
  coping.forEach((points) => cope(world, points, top, name));
}

// A row of banks with something solid behind them, up to the coping.
export function steep(world, points, base, {
  rise, run, back, past, name,
}) {
  points.slice(1).forEach((p, i) => {
    const e = side(points[i], p);
    const [a, b] = [i ? past : 0, i < points.length - 2 ? past : 0];
    const w = e.w + a + b;
    const at = (v) => along(e, (a - b) / 2, v);
    world.ramp(...at(-run / 2), w, run, base, base + rise, e.yaw, { look: 'none' });
    world.box(...at(back[i] / 2), w, back[i], base + rise, { look: 'none', yaw: e.yaw });
  });
  cope(world, points, base + rise, name);
}

// ------------------------------------------------------------------ drawing
const STEPS = 14;
const lerp = (a, b, t) => a + (b - a) * t;

// A strip of wall from one height to the next, in the frame of its lip: v is
// how far in from the lip, y how high.
const strip = (b, hw, [v0, y0], [v1, y1], tint) => b.poly([[hw, y0, v0], [-hw, y0, v0], [-hw, y1, v1], [hw, y1, v1]], tint);

// Rounded blocks along a lip, a joint between each and the next.
function blocks(m, points, top) {
  points.slice(1).forEach((p, i) => {
    const e = side(points[i], p);
    place(m, e.x, top, e.z, e.yaw);
    const n = Math.max(1, Math.round(e.w / 0.62));
    for (let k = 0; k < n; k += 1) {
      const [a, b] = [-e.w / 2 + (e.w * k) / n + 0.012, -e.w / 2 + (e.w * (k + 1)) / n - 0.012];
      const g = 0.92 + ((k * 7 + i * 3) % 5) * 0.045;
      const tint = [g, g * 0.95, g * 0.84];
      m.stone.box(a, -0.07, -0.06, b, 0.02, 0.32, tint, { top: false });
      m.stone.poly([[a, 0.045, 0.06], [b, 0.045, 0.06], [b, 0.02, -0.06], [a, 0.02, -0.06]], tint);
      m.stone.poly([[a, 0.02, 0.32], [b, 0.02, 0.32], [b, 0.045, 0.06], [a, 0.045, 0.06]], tint);
    }
  });
}

// A band of pool tiles under the coping, some of them long gone.
function tiles(m, e, hw, foot, head, fine) {
  const size = fine ? 0.2 : 0.4;
  const rows = 2;
  for (let u = -hw; u < hw - 0.05; u += size) {
    for (let r = 0; r < rows; r += 1) {
      const luck = Math.abs(Math.sin((u + e.x) * 91.7 + r * 47.3 + e.z)) * 100;
      if (luck % 1 > 0.05) {
        const at = (t) => [lerp(foot[0], head[0], t) - 0.012, lerp(foot[1], head[1], t)];
        const dark = (Math.round((u + hw) / size) + r) % 2;
        const g = 0.85 + (luck % 0.3);
        const [p, q] = [at((r + 0.04) / rows), at((r + 0.96) / rows)];
        const [a, b] = [u + 0.008, Math.min(hw, u + size) - 0.008];
        m.paint.poly([[b, p[1], p[0]], [a, p[1], p[0]], [a, q[1], q[0]], [b, q[1], q[0]]], (dark ? [0.05, 0.2, 0.3] : [0.72, 0.68, 0.56]).map((v) => v * g));
      }
    }
  }
}

// Everything below `fill` has been painted the colour of water.
export function drawBowl({ m, high }, lip, top, {
  coping, floors: [[z0, up], [z1, z2]], fill, tongue, side: wide, bank,
}) {
  const xs = lip.map(([x]) => x);
  const zs = lip.map(([, z]) => z);
  const [x0, x1, n] = [Math.min(...xs), Math.max(...xs), Math.min(...zs)];
  place(m, 0, 0, 0, 0);
  const sheet = (a, ya, b, yb) => m.concrete.poly([[x0, ya, a], [x1, ya, a], [x1, yb, b], [x0, yb, b]], BLUE);
  sheet(z0, up, z1, up);
  sheet(z1, up, z2, 0);
  sheet(z2, 0, n, 0);
  // The walls, from the floor up: blue, a white line, bare concrete, tiles.
  const wall = (hw, profile) => profile.slice(1).forEach((q, i) => {
    const p = profile[i];
    const cuts = [p, ...[fill, fill + 0.09].filter((y) => y > p[1] && y < q[1]).map((y) => [lerp(p[0], q[0], (y - p[1]) / (q[1] - p[1])), y]), q];
    cuts.slice(1).forEach((b, k) => {
      const y = (cuts[k][1] + b[1]) / 2;
      const tint = (y < fill && BLUE) || (y < fill + 0.09 && LINE) || 0.94;
      strip(m.concrete, hw, cuts[k], b, tint);
    });
  });
  lip.forEach(([x, z, slope, past = [2.6, 2.6]], i) => {
    const e = side([x, z], lip[(i + 1) % lip.length]);
    if (slope) {
      const [a, b] = past;
      place(m, ...((p) => [p[0], 0, p[1]])(along(e, (a - b) / 2, 0)), e.yaw);
      wall((e.w + a + b) / 2, [[-top / slope, 0], [0, top]]);
      if (slope === bank) {
        place(m, e.x, 0, e.z, e.yaw);
        tiles(m, e, e.w / 2, [-0.42 / slope, top - 0.42], [-0.06 / slope, top - 0.06], high);
      }
      return;
    }
    const r = radius(top);
    const d = r * Math.sin(LIP_ANGLE);
    const at = (t) => [-d + r * Math.sin(t * LIP_ANGLE), r * (1 - Math.cos(t * LIP_ANGLE))];
    place(m, e.x, 0, e.z, e.yaw);
    wall(e.w / 2, Array.from({ length: STEPS + 1 }, (_, k) => at(k / STEPS)));
    tiles(m, e, e.w / 2, at(0.87), at(0.985), high);
  });
  // The hip, where the deck pushes a corner into the bowl.
  const [f, g] = [wide / 2, wide / 2 - top / bank];
  [-Math.PI / 4, -Math.PI * 0.75].forEach((yaw) => {
    place(m, tongue[0], 0, tongue[1], yaw);
    const cut = (y) => lerp(f, g, y / top);
    [[0, fill, BLUE], [fill, fill + 0.09, LINE], [fill + 0.09, top, 0.98]].forEach(([a, b, tint]) => m.concrete.poly([[-cut(a), a, cut(a)], [cut(a), a, cut(a)], [cut(b), b, cut(b)], [-cut(b), b, cut(b)]], tint));
  });
  coping.forEach((points) => blocks(m, points, top));
}

// A row of banks: smooth in front, board-marked behind, coping along the top.
export function drawBanks({ m }, points, base, { rise, run, back }) {
  const ends = points.length - 2;
  const turns = points.slice(1).map((p, i) => side(points[i], p).yaw);
  const mitre = (i) => (turns[i] === undefined || turns[i + 1] === undefined ? 0 : Math.tan((turns[i + 1] - turns[i]) / 2));
  points.slice(1).forEach((p, i) => {
    const e = side(points[i], p);
    place(m, e.x, base, e.z, e.yaw);
    const hw = e.w / 2;
    const [a, b] = [i ? 1.4 : 0, i < ends ? 1.4 : 0];
    m.concrete.poly([[hw + a, 0.004, -run], [-hw - b, 0.004, -run], [-hw - b, rise, 0], [hw + a, rise, 0]], 0.96);
    m.concrete.poly([[-hw - b, rise, 0.3], [hw + a, rise, 0.3], [hw + a, rise, 0], [-hw - b, rise, 0]], 1);
    // Every bank carries its own colour, in a stripe that joins the next.
    const at = (t) => [-run * (1 - t) - 0.006, rise * t + 0.012];
    [[0.42, 0.56, [0.62, 0.42, 0.12]], [0.6, 0.67, [0.5, 0.17, 0.22]]].forEach(([c, d, tint]) => {
      const [[v0, y0], [v1, y1]] = [at(c), at(d)];
      const [c0, c1] = [mitre(i - 1), mitre(i)].map(Math.abs);
      m.concrete.poly([[hw + v0 * c0, y0, v0], [-hw - v0 * c1, y0, v0], [-hw - v1 * c1, y1, v1], [hw + v1 * c0, y1, v1]], tint);
    });
    m.concrete.box(-hw - b, 0, 0.3, hw + a, rise, back[i], 0.72, { foot: 0.7 });
    if (!i) m.concrete.poly([[hw, 0, 0], [hw, 0, -run], [hw, rise, 0]], 0.75);
    if (i === ends) m.concrete.poly([[-hw, 0, -run], [-hw, 0, 0], [-hw, rise, 0]], 0.75);
  });
  blocks(m, points, base + rise);
}
