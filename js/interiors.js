// Walls you can see from both sides, ceilings, and things to put in a room.
import {
  flat, place, quoins, windowWall,
} from './buildings.js';
import { WALL } from './world.js';

const TRIM = 0.14;
const SASH = [0.66, 0.64, 0.58]; // white paint, a while ago

// Paints one side of a wall between two heights, leaving the openings clear.
function skin(batch, from, to, lo, hi, openings, flip, tint) {
  const strip = (a, b, y0, y1) => {
    if (b - a < 0.005 || y1 - y0 < 0.005) return;
    if (flip) flat(batch, -b, y0, -a, y1, 0, tint);
    else flat(batch, a, y0, b, y1, 0, tint);
  };
  let u = from;
  openings.forEach((o) => {
    strip(u, o.a, lo, hi);
    strip(o.a, o.b, lo, Math.min(o.sill, hi));
    strip(o.a, o.b, Math.max(o.head, lo), hi);
    u = o.b;
  });
  strip(u, to, lo, hi);
}

export function drawWalls(m, world) {
  world.walls.forEach((w) => {
    const half = WALL / 2;
    const openings = [
      ...w.doors.map(([c, width, h]) => ({
        a: c - width / 2, b: c + width / 2, sill: 0, head: h, door: true,
      })),
      ...w.windows.map(([c, width, sill, head]) => ({
        a: c - width / 2, b: c + width / 2, sill, head,
      })),
    ].sort((p, q) => p.a - q.a);
    // Stand on each side in turn. `flip` is set where local x runs backwards.
    [0, 1].forEach((side) => {
      const {
        mat = 'plaster', tint = 1, to = w.top - w.base, dado = null, from = 0,
      } = w.skins[side] || {};
      const k = side ? 1 : -1;
      let flip;
      if (w.axis === 'x') {
        place(m, 0, w.base, w.at + k * half, side ? 0 : Math.PI);
        flip = !side;
      } else {
        place(m, w.at + k * half, w.base, 0, side ? Math.PI / 2 : -Math.PI / 2);
        flip = !!side;
      }
      if (dado) {
        skin(m[dado.mat], w.from, w.to, from, dado.h, openings, flip, dado.tint);
        skin(m[mat], w.from, w.to, dado.h, to, openings, flip, tint);
      } else skin(m[mat], w.from, w.to, from, to, openings, flip, tint);
      // Raised surrounds.
      openings.forEach((o) => {
        const a = flip ? -o.b : o.a;
        const b = flip ? -o.a : o.b;
        m.stone.box(a - TRIM, o.sill, 0, a, o.head + TRIM, 0.05);
        m.stone.box(b, o.sill, 0, b + TRIM, o.head + TRIM, 0.05);
        m.stone.box(a, o.head, 0, b, o.head + TRIM, 0.05, 1, { bottom: true });
        if (!o.door) m.stone.box(a - TRIM, o.sill - 0.1, 0, b + TRIM, o.sill, 0.1, 1, { bottom: true });
      });
    });
    // The thickness of the wall, seen inside each opening.
    place(m, w.axis === 'x' ? 0 : w.at, w.base, w.axis === 'x' ? w.at : 0, w.axis === 'x' ? 0 : -Math.PI / 2);
    openings.forEach((o) => {
      m.stone.poly([[o.a, o.sill, half], [o.a, o.sill, -half], [o.a, o.head, -half], [o.a, o.head, half]], 0.85);
      m.stone.poly([[o.b, o.sill, -half], [o.b, o.sill, half], [o.b, o.head, half], [o.b, o.head, -half]], 0.85);
      m.stone.poly([[o.a, o.head, -half], [o.b, o.head, -half], [o.b, o.head, half], [o.a, o.head, half]], 0.6);
      if (o.door) return;
      m.stone.poly([[o.a, o.sill, half], [o.b, o.sill, half], [o.b, o.sill, -half], [o.a, o.sill, -half]]);
      flat(m.pane, o.a, o.sill, o.b, o.head);
      const bars = Math.max(1, Math.round((o.b - o.a) / 0.6));
      for (let i = 1; i < bars; i += 1) {
        const x = o.a + ((o.b - o.a) * i) / bars;
        m.plaster.box(x - 0.025, o.sill, -0.03, x + 0.025, o.head, 0.03, SASH);
      }
      const rows = Math.max(1, Math.round((o.head - o.sill) / 0.62));
      for (let i = 1; i < rows; i += 1) {
        const y = o.sill + ((o.head - o.sill) * i) / rows;
        m.plaster.box(o.a, y - 0.025, -0.03, o.b, y + 0.025, 0.03, SASH, { bottom: true });
      }
    });
    if (w.cap) {
      const top = w.top - w.base;
      m.stone.box(w.from - 0.05, top - 0.12, -half - 0.06, w.to + 0.05, top, half + 0.06, 1, { bottom: true });
    }
  });
}

// Ceilings with rows of light panels. `lights` is how many along x and z.
export function drawCeilings(m, world) {
  world.rooms.forEach((r) => {
    if (r.id === 'door' || r.open || r.bare) return;
    place(m, 0, r.ceil, 0, 0);
    const {
      mat = 'plaster', tint = 0.8, lights = [0, 0], lamp = [1.7, 1.55, 1.3], size = [1.6, 0.45], beams = 0,
    } = r;
    m[mat].poly([[r.x0, 0, r.z0], [r.x1, 0, r.z0], [r.x1, 0, r.z1], [r.x0, 0, r.z1]], tint);
    const [nx, nz] = lights;
    for (let i = 0; i < nx; i += 1) {
      for (let j = 0; j < nz; j += 1) {
        const x = r.x0 + ((r.x1 - r.x0) * (i + 0.5)) / nx;
        const z = r.z0 + ((r.z1 - r.z0) * (j + 0.5)) / nz;
        const [w, d] = size;
        m.glow.box(x - w / 2, -0.06, z - d / 2, x + w / 2, 0, z + d / 2, lamp, { bottom: true, top: false });
      }
    }
    for (let i = 1; i < beams; i += 1) {
      const x = r.x0 + ((r.x1 - r.x0) * i) / beams;
      m.wood.box(x - 0.14, -0.32, r.z0, x + 0.14, 0, r.z1, 0.6, { bottom: true, top: false });
    }
  });
}

// Windowed storeys over a rectangle, from `y0` up to a cornice at `y1`.
// `corners` puts stones up the corners; the rest is as for `windowWall`.
export function storeys(m, {
  x0, z0, x1, z1,
}, y0, y1, {
  rows = 2, bay = 3.4, w = 1.5, h = 2, sill = 0.9, wall = 'brick', cornice = true, corners = false, panes, bars, lintel, lit, string,
} = {}, sides = ['N', 'S', 'E', 'W']) {
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const at = {
    N: [cx, z0, Math.PI, x1 - x0], S: [cx, z1, 0, x1 - x0], E: [x1, cz, Math.PI / 2, z1 - z0], W: [x0, cz, -Math.PI / 2, z1 - z0],
  };
  sides.forEach((side) => {
    const [x, z, yaw, width] = at[side];
    place(m, x, 0, z, yaw);
    windowWall(m, {
      x0: -width / 2, x1: width / 2, y0, y1: y1 - 0.5, cols: Math.max(1, Math.round(width / bay)), rows, w, h, sill, wall, panes, bars, lintel, lit, string,
    });
    if (corners) [-1, 1].forEach((k) => quoins(m, k * (width / 2), y0 + 0.16, y1 - 0.5, k));
    m.stone.box(-width / 2, y0 - 0.12, 0, width / 2, y0 + 0.16, 0.12, 1, { bottom: true });
    if (cornice) m.stone.box(-width / 2 - 0.3, y1 - 0.5, 0, width / 2 + 0.3, y1, 0.34, 1, { bottom: true });
  });
}

// ------------------------------------------------------------- furniture
// Each piece stands at (x, z), turned by `yaw`, its front facing local +z.

export function table(m, x, z, w, d, h, yaw = 0, top = 'wood', tint = 1, y = 0) {
  place(m, x, y, z, yaw);
  m[top].box(-w / 2, h - 0.07, -d / 2, w / 2, h, d / 2, tint, { bottom: true });
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => {
    const px = i * (w / 2 - 0.1);
    const pz = j * (d / 2 - 0.1);
    m.dark.box(px - 0.035, 0, pz - 0.035, px + 0.035, h - 0.07, pz + 0.035);
  });
}

export function chair(m, x, z, yaw, tint = [0.42, 0.14, 0.09]) {
  place(m, x, 0, z, yaw);
  m.paint.box(-0.23, 0.42, -0.23, 0.23, 0.47, 0.23, tint, { bottom: true });
  m.paint.box(-0.23, 0.52, -0.25, 0.23, 0.92, -0.2, tint);
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => {
    m.steel.bar([i * 0.2, 0, j * 0.22], [i * 0.19, 0.44, j * 0.19], 0.03, 0.03);
  });
}

export function sofa(m, x, z, w, yaw, tint) {
  place(m, x, 0, z, yaw);
  m.plaster.box(-w / 2, 0.1, -0.42, w / 2, 0.45, 0.45, tint, { foot: 0.7 });
  m.plaster.box(-w / 2, 0.45, -0.45, w / 2, 0.92, -0.2, tint);
  [-1, 1].forEach((k) => m.plaster.box(k * (w / 2) - 0.1, 0.1, -0.45, k * (w / 2) + 0.1, 0.65, 0.45, tint));
}

export function pendant(m, x, z, ceil, drop, tint = [0.05, 0.05, 0.05]) {
  place(m, x, ceil - drop, z, 0);
  m.dark.bar([0, 0.3, 0], [0, drop, 0], 0.02, 0.02);
  m.paint.tube([[0, 0.34, 0, 0.05], [0, 0.26, 0, 0.12], [0, 0, 0, 0.3]], 12, tint, { cap: false });
  m.glow.tube([[0, 0.06, 0, 0.1], [0, 0.12, 0, 0.1]], 8, [2.6, 2, 1.2]);
}

// Shallow frame for something hung on a wall; `place` the wall first.
export function frame(m, x, y, w, h, tint = 0.6) {
  m.wood.box(x - w / 2 - 0.08, y - h / 2 - 0.08, 0, x + w / 2 + 0.08, y + h / 2 + 0.08, 0.05, tint, { bottom: true });
}
