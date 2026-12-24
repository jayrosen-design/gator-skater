// Outdoor pieces that more than one map uses.
import { Mesh, MeshStandardMaterial } from '../vendor/three.module.min.js';
import { flat, onEnd, place } from './batch.js';
import { Gator } from './gator.js';
import { Skater } from './skater.js';
import { mulberry } from './textures.js';

export { backdrop } from './horizon.js';

// ------------------------------------------------------------ round the edge
// Each draws one stretch of boundary from `a` to `c` along local x, 0.5 m behind
// z = 0 and `height` tall. `rand` makes every stretch its own.
const pieces = (a, c, step, rand) => {
  const cuts = [a];
  while (c - cuts[cuts.length - 1] > step * 1.5) cuts.push(cuts[cuts.length - 1] + step * (0.75 + rand() * 0.5));
  return [...cuts, c].slice(1).map((to, i) => [cuts[i], to]);
};

const EDGES = {
  // Brick on a plinth, with a pier now and then, and a hedge behind that has
  // been clipped by more than one person.
  wall(m, a, c, height, rand) {
    m.brick.box(a, 0, -1.2, c, height - 0.34, -0.5, 1, { top: false, foot: 0.8 });
    onEnd(m.brick, (b) => b.box(a, height - 0.34, -1.2, c, height - 0.12, -0.5, 0.95, { top: false }));
    m.stone.box(a, 0, -0.52, c, 0.16, -0.44, 0.85);
    m.stone.box(a - 0.05, height - 0.12, -1.26, c + 0.05, height, -0.44, 1, { bottom: true });
    pieces(a, c, 11, rand).slice(1).forEach(([x]) => {
      m.brick.box(x - 0.4, 0, -1.26, x + 0.4, height + 0.22, -0.4, 0.96, { top: false, foot: 0.8 });
      m.stone.box(x - 0.48, height + 0.22, -1.34, x + 0.48, height + 0.36, -0.32, 1, { bottom: true });
    });
    pieces(a, c, 14, rand).forEach(([x0, x1]) => {
      if (rand() < 0.12) return; // it died, and nobody has replanted it
      const h = height + 0.1 + rand() * 0.75;
      m.hedge.box(x0, 0, -2.5 - rand() * 0.8, x1 - rand() * 0.5, h, -1.3, 0.85 + rand() * 0.2, { foot: 0.45 });
    });
  },

  // Split rails, leaning on posts that lean on the rails.
  rustic(m, a, c, height, rand) {
    pieces(a, c, 3, rand).forEach(([x0, x1]) => {
      const lean = (rand() - 0.5) * 0.16;
      const tall = height + rand() * 0.2;
      m.wood.bar([x0, -0.1, -0.6], [x0 + lean, tall, -0.6 + lean * 0.6], 0.15, 0.15, 0.52 + rand() * 0.25);
      [0.42, 0.9].forEach((h) => {
        const fell = h > 0.5 && rand() < 0.05;
        m.wood.bar([x0 - 0.2, height * h + (rand() - 0.5) * 0.08, -0.56], [x1 + 0.2, fell ? 0.06 : height * h + (rand() - 0.5) * 0.08, -0.64], 0.07, 0.13 + rand() * 0.04, 0.58 + rand() * 0.24);
      });
    });
  },

  // Iron railings on a low wall, between brick piers with stone caps.
  iron(m, a, c, height, rand) {
    const tall = height + 0.75;
    const n = Math.max(1, Math.round((c - a) / 5.6));
    for (let i = 0; i <= n; i += 1) {
      const x = a + ((c - a) * i) / n;
      m.brick.box(x - 0.38, 0, -1.08, x + 0.38, tall + 0.1, -0.32, 1, { top: false, foot: 0.8 });
      m.stone.box(x - 0.46, 0, -1.16, x + 0.46, 0.3, -0.24, 0.9);
      m.stone.box(x - 0.48, tall + 0.1, -1.18, x + 0.48, tall + 0.24, -0.22, 1, { bottom: true });
      m.stone.poly([[x - 0.4, tall + 0.24, -0.3], [x + 0.4, tall + 0.24, -0.3], [x, tall + 0.56, -0.7]]);
      m.stone.poly([[x + 0.4, tall + 0.24, -1.1], [x + 0.4, tall + 0.24, -0.3], [x, tall + 0.56, -0.7]].reverse());
      m.stone.poly([[x - 0.4, tall + 0.24, -1.1], [x - 0.4, tall + 0.24, -0.3], [x, tall + 0.56, -0.7]]);
    }
    m.brick.box(a, 0, -0.92, c, 0.42, -0.5, 0.95, { top: false, foot: 0.75 });
    m.stone.box(a, 0.42, -0.98, c, 0.52, -0.44, 1);
    [0.68, tall - 0.18].forEach((y) => m.dark.box(a, y, -0.74, c, y + 0.05, -0.68, 1.3, { bottom: true }));
    // Bars are only ever seen from this side.
    for (let x = a + 0.55; x < c - 0.4; x += 0.2) {
      if (rand() > 0.006) {
        flat(m.dark, x - 0.014, 0.52, x + 0.014, tall, -0.67, 1.4);
        m.dark.poly([[x - 0.03, tall, -0.67], [x + 0.03, tall, -0.67], [x, tall + 0.13, -0.67]], 1.4);
      }
    }
  },

  // Chain-link on galvanised posts, weeds along the foot.
  chain(m, a, c, height, rand) {
    const tall = height + 1.3;
    const n = Math.max(1, Math.round((c - a) / 3));
    for (let i = 0; i <= n; i += 1) {
      const x = a + ((c - a) * i) / n;
      m.steel.tube([[x, 0, -0.66, 0.035], [x, tall + 0.06, -0.66, 0.035]], 6, 0.75);
      if (i % 8 === 4) m.steel.bar([x, tall * 0.8, -0.66], [x + 1.3, 0, -0.66], 0.03, 0.03, 0.7);
    }
    m.steel.tube([[a, tall, -0.66, 0.022], [c, tall, -0.66, 0.022]], 5, 0.8);
    m.steel.bar([a, 0.12, -0.66], [c, 0.12, -0.66], 0.008, 0.008, 0.7);
    flat(m.wire, a, 0.04, c, tall, -0.64);
    m.concrete.box(a, -0.05, -0.85, c, 0.05, -0.45, 0.8);
    pieces(a, c, 9, rand).forEach(([x0, x1]) => {
      if (rand() < 0.5) m.hedge.box(x0, 0, -1.7, x0 + (x1 - x0) * rand(), 0.25 + rand() * 0.6, -0.8, 0.8, { foot: 0.5 });
    });
  },

  // Field stone, laid dry and capped with whatever was flattest.
  stone(m, a, c, height, rand) {
    const top = height * 0.78;
    let y = 0;
    [0.4, 0.34, 0.26].forEach((share, row) => {
      const h = top * share;
      pieces(a - row * 0.2, c, 0.62, rand).forEach(([x0, x1]) => {
        const k = 0.6 + rand() * 0.3;
        const z = -0.5 - rand() * 0.07;
        const d = () => (rand() - 0.5) * 0.06;
        const [p, q] = [Math.max(a, x0) + 0.02, x1 - 0.02];
        m.stone.poly([[p, y + 0.01, z], [q, y + 0.01 + d() * 0.4, z + d()], [q + d(), y + h, z - 0.02], [p + d(), y + h + d() * 0.5, z - 0.03]], [k, k * 0.95, k * 0.84]);
      });
      y += h;
    });
    m.dark.box(a, 0, -1.1, c, top - 0.02, -0.6, [0.9, 0.8, 0.62]);
    pieces(a, c, 0.95, rand).forEach(([x0, x1]) => {
      const k = 0.72 + rand() * 0.25;
      m.stone.box(x0 + 0.01, top - 0.02, -1.16 - rand() * 0.06, x1 - 0.01, top + 0.1 + rand() * 0.07, -0.42 - rand() * 0.06, [k, k * 0.95, k * 0.85]);
    });
  },

  none() {},
};

// What runs round the playable area: one of the styles above, or a function
// that is asked for each side ('N', 'S', 'E', 'W'). `gaps` leave openings.
export function perimeter(m, world, {
  gaps = [], height = 1.1, rustic = false, style = rustic ? 'rustic' : 'wall',
} = {}) {
  const b = world.bounds;
  const w = (b.x1 - b.x0) / 2 + 0.5;
  const d = (b.z1 - b.z0) / 2 + 0.5;
  const cx = (b.x0 + b.x1) / 2;
  const cz = (b.z0 + b.z1) / 2;
  [['N', cx, b.z0 - 0.2, 0, w], ['S', cx, b.z1 + 0.2, Math.PI, w], ['W', b.x0 - 0.2, cz, Math.PI / 2, d], ['E', b.x1 + 0.2, cz, -Math.PI / 2, d]].forEach(([side, x, z, yaw, half], i) => {
    const kind = typeof style === 'function' ? style(side) : style;
    const rand = mulberry(world.id.length * 97 + i);
    place(m, x, world.grade, z, yaw);
    let start = -half;
    [...gaps.filter((g) => g.yaw === yaw).map((g) => [g.at - g.width / 2, g.at + g.width / 2]), [half, half]].forEach(([a, c]) => {
      if (a - start > 0.1) EDGES[kind](m, start, a, height, rand);
      start = c;
    });
  });
}

// Plants of one kind in a line, a step apart, for a map's `plants`.
export function planting(kind, [x0, z0], [x1, z1], step, y = 0, size = 1) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step));
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n;
    const off = ((i * 5) % 7) / 7 - 0.43;
    return {
      kind, x: x0 + (x1 - x0) * t + off * step * 0.3, y, z: z0 + (z1 - z0) * t + off * step * 0.2, s: size * (0.8 + ((i * 3) % 5) * 0.1), yaw: i * 2.4,
    };
  });
}

// Palmetto and saplings crowding a rustic edge, for a map's `plants`.
export function thicket(world, high) {
  const b = world.bounds;
  const step = high ? 1.7 : 3;
  const y = world.grade;
  return [1.6, 3.4].flatMap((d, i) => [
    [[b.x0, b.z0 - d], [b.x1, b.z0 - d]], [[b.x0, b.z1 + d], [b.x1, b.z1 + d]],
    [[b.x0 - d, b.z0], [b.x0 - d, b.z1]], [[b.x1 + d, b.z0], [b.x1 + d, b.z1]],
  ].flatMap(([p, q]) => planting('palmetto', p, q, step * (1 + i * 0.4), y, 1.1 + i * 0.5)));
}

// A bicycle on its stand, front wheel towards local +x.
function bike(m, x, y, z, yaw, tint) {
  place(m, x, y, z, yaw);
  const hoop = (cx) => {
    const pts = Array.from({ length: 11 }, (_, i) => [cx + Math.cos((i / 10) * 6.283) * 0.33, 0.35 + Math.sin((i / 10) * 6.283) * 0.33, 0, 0.022]);
    m.dark.tube(pts, 4, 0.8, { cap: false });
    [0, 1.05, 2.09].forEach((a) => m.steel.bar([cx - Math.cos(a) * 0.31, 0.35 - Math.sin(a) * 0.31, 0], [cx + Math.cos(a) * 0.31, 0.35 + Math.sin(a) * 0.31, 0], 0.008, 0.008, 0.8));
  };
  hoop(-0.52);
  hoop(0.52);
  const tube = (a, b) => m.paint.bar([...a, 0], [...b, 0], 0.035, 0.035, tint);
  tube([-0.52, 0.35], [-0.08, 0.32]);
  tube([-0.52, 0.35], [-0.2, 0.8]);
  tube([-0.08, 0.32], [-0.22, 0.88]);
  tube([-0.08, 0.32], [0.36, 0.78]);
  tube([-0.2, 0.8], [0.35, 0.84]);
  tube([0.52, 0.35], [0.33, 0.96]);
  m.dark.box(-0.36, 0.88, -0.06, -0.1, 0.94, 0.06);
  m.dark.bar([0.32, 0.98, -0.27], [0.32, 0.98, 0.27], 0.03, 0.03);
}

// Steel hoops with bikes locked to most of them, along local x.
export function bikeRack({ m }, x, y, z, yaw, n) {
  const PAINT = [[0.32, 0.07, 0.05], [0.05, 0.12, 0.2], [0.5, 0.48, 0.42], [0.1, 0.2, 0.12], [0.04, 0.04, 0.05], [0.5, 0.3, 0.05]];
  for (let i = 0; i < n; i += 1) {
    const u = (i - (n - 1) / 2) * 0.75;
    place(m, x, y, z, yaw);
    m.steel.tube([[u, 0, -0.38, 0.025], [u, 0.78, -0.36, 0.025], [u, 0.86, -0.26, 0.025], [u, 0.86, 0.26, 0.025], [u, 0.78, 0.36, 0.025], [u, 0, 0.38, 0.025]], 5, 0.9, { cap: false });
    if (i % 4 !== 2) bike(m, x + Math.cos(yaw) * (u + 0.12), y, z - Math.sin(yaw) * (u + 0.12), yaw + Math.PI / 2 + (i % 2 ? Math.PI : 0), PAINT[i % 6]);
  }
}

// Mopeds parked side by side along local x, noses out towards +z.
export function scooters({ m }, x, y, z, yaw, n) {
  const PAINT = [[0.42, 0.44, 0.42], [0.36, 0.05, 0.04], [0.05, 0.05, 0.06], [0.2, 0.36, 0.38], [0.5, 0.46, 0.36]];
  for (let i = 0; i < n; i += 1) {
    const u = (i - (n - 1) / 2) * 0.95;
    const tint = PAINT[i % 5];
    place(m, x + Math.cos(yaw) * u, y, z - Math.sin(yaw) * u, yaw - Math.PI / 2 + ((i * 3) % 5) * 0.06 - 0.12);
    [-0.6, 0.62].forEach((cx) => {
      const ring = Array.from({ length: 11 }, (_, k) => [cx + Math.cos((k / 10) * 6.283) * 0.17, 0.22 + Math.sin((k / 10) * 6.283) * 0.17, 0, 0.055]);
      m.dark.tube(ring, 5, 0.9, { cap: false });
      m.steel.box(cx - 0.06, 0.16, -0.05, cx + 0.06, 0.28, 0.05, 0.7);
    });
    m.paint.tube([[-0.88, 0.58, 0, 0.05], [-0.66, 0.52, 0, 0.17], [-0.3, 0.46, 0, 0.18], [-0.04, 0.3, 0, 0.1]], 8, tint);
    m.paint.box(-0.08, 0.24, -0.15, 0.4, 0.3, 0.15, tint, { bottom: true });
    m.paint.poly([[0.38, 0.28, 0.17], [0.38, 0.28, -0.17], [0.5, 0.88, -0.14], [0.5, 0.88, 0.14]].reverse(), tint);
    m.paint.poly([[0.42, 0.28, 0.17], [0.42, 0.28, -0.17], [0.54, 0.88, -0.14], [0.54, 0.88, 0.14]], tint);
    m.paint.tube([[0.36, 0.38, 0, 0.05], [0.6, 0.45, 0, 0.08], [0.84, 0.34, 0, 0.04]], 6, tint);
    m.dark.tube([[-0.86, 0.68, 0, 0.06], [-0.5, 0.71, 0, 0.13], [-0.1, 0.62, 0, 0.07]], 8, 1.1);
    m.steel.tube([[0.5, 0.86, 0, 0.09], [0.6, 0.94, 0, 0.08]], 8, 0.9);
    m.dark.bar([0.46, 1, -0.3], [0.46, 1, 0.3], 0.035, 0.035);
    m.dark.bar([0.46, 1, 0.24], [0.42, 1.2, 0.3], 0.02, 0.02);
  }
}

// Boxes for the free papers, along local x.
export function newsBoxes({ m }, x, y, z, yaw) {
  [[0.5, 0.17, 0.04], [0.06, 0.13, 0.26], [0.42, 0.4, 0.34]].forEach((tint, i) => {
    const u = (i - 1) * 0.58;
    place(m, x + Math.cos(yaw) * u, y, z - Math.sin(yaw) * u, yaw + (i - 1) * 0.07);
    m.steel.box(-0.07, 0, -0.07, 0.07, 0.36, 0.07, 0.6);
    m.paint.box(-0.24, 0.36, -0.2, 0.24, 1.12, 0.2, tint, { bottom: true });
    m.dark.box(-0.18, 0.62, 0.2, 0.18, 0.98, 0.21, 1.2);
    m.concrete.box(-0.15, 0.62, 0.21, 0.15, 0.86, 0.215, 0.8);
    m.steel.box(-0.1, 1.02, 0.2, 0.1, 1.06, 0.24, 0.9);
  });
}

// A glass-backed bus shelter, open towards local +z.
export function busShelter({ m }, x, y, z, yaw, w = 5) {
  place(m, x, y, z, yaw);
  const hw = w / 2;
  m.concrete.box(-hw - 1, -0.05, -1.3, hw + 1, 0.06, 1.2);
  [-hw, 0, hw].forEach((u) => m.dark.box(u - 0.05, 0, -0.95, u + 0.05, 2.5, -0.85));
  [-hw, hw].forEach((u) => {
    m.dark.box(u - 0.05, 0, 0.55, u + 0.05, 2.5, 0.65);
    m.dark.box(u - 0.03, 0.3, -0.9, u + 0.03, 0.36, 0.6);
    m.pane.poly([[u, 0.36, -0.9], [u, 0.36, 0.6], [u, 2.2, 0.6], [u, 2.2, -0.9]]);
  });
  flat(m.pane, -hw, 0.36, hw, 2.2, -0.9);
  m.dark.box(-hw, 0.3, -0.93, hw, 0.36, -0.87);
  m.steel.box(-hw - 0.35, 2.5, -1.15, hw + 0.35, 2.62, 1.05, [0.62, 0.66, 0.66], { bottom: true });
  m.dark.box(-hw - 0.36, 2.44, 0.98, hw + 0.36, 2.66, 1.06, [2, 2.6, 3.4]);
  m.wood.box(-hw + 0.5, 0.42, -0.75, hw - 0.5, 0.48, -0.35, 0.8, { bottom: true });
  [-hw + 0.8, hw - 0.8].forEach((u) => m.dark.box(u - 0.04, 0, -0.7, u + 0.04, 0.42, -0.4));
  // The stop itself, and a bin.
  m.steel.box(hw + 0.7, 0, 0.7, hw + 0.76, 2.7, 0.76);
  m.paint.box(hw + 0.48, 2.1, 0.76, hw + 0.98, 2.75, 0.79, [0.06, 0.16, 0.34], { bottom: true });
  m.dark.tube([[-hw - 0.75, 0.06, 0.2, 0.26], [-hw - 0.75, 0.95, 0.2, 0.28], [-hw - 0.75, 1.02, 0.2, 0.2]], 10, 1.2);
}

// The tall blue post with a lamp on top and a button to call for help.
export function bluePhone({ m, sign, high }, x, y, z, yaw) {
  place(m, x, y, z, yaw);
  const BLUE = [0.05, 0.13, 0.34];
  m.paint.box(-0.2, 0, -0.15, 0.2, 2.95, 0.15, BLUE);
  m.steel.box(-0.13, 1.05, 0.15, 0.13, 1.5, 0.17, 0.8);
  m.dark.box(-0.05, 1.12, 0.17, 0.05, 1.2, 0.185);
  m.glow.tube([[0, 2.95, 0, 0.09], [0, 3.12, 0, 0.1], [0, 3.2, 0, 0.03]], 8, [0.5, 0.9, 2.2]);
  if (high) sign('EMERGENCY', 0, 2.3, 0.16, 1, 0.24, '#e8ecef').rotation.z = Math.PI / 2;
}

// Pop-up canopy on four legs.
export function tent(m, x, y, z, yaw, tint, size = 3.2) {
  place(m, x, y, z, yaw);
  const s = size / 2;
  const corners = [[-s, 2.35, s], [s, 2.35, s], [s, 2.35, -s], [-s, 2.35, -s]];
  corners.forEach((c, i) => {
    const n = corners[(i + 1) % 4];
    m.plaster.poly([c, n, [0, 3.3, 0]], tint);
    m.plaster.poly([n, c, [0, 3.28, 0]], tint.map((v) => v * 0.5));
    m.plaster.poly([[c[0], 2.05, c[2]], [n[0], 2.05, n[2]], n, c], tint);
    m.plaster.poly([[n[0], 2.05, n[2]], [c[0], 2.05, c[2]], c, n], tint.map((v) => v * 0.6));
    m.steel.bar([c[0], 0, c[2]], [c[0], 2.35, c[2]], 0.05, 0.05, 0.9);
  });
}

// A bronze alligator, cast from the player's own model.
export function bronzeGator(kit, x, y, z, yaw, scale) {
  const statue = new Gator(kit.tex);
  statue.update(new Skater(kit.world), 0.5);
  statue.jaw.rotation.x = 0.42;
  statue.boardPivot.visible = false;
  statue.root.scale.multiplyScalar(scale);
  statue.root.position.set(x, y - 0.1 * scale, z);
  statue.root.rotation.y = yaw;
  const bronze = new MeshStandardMaterial({
    color: 0x9a6c38, metalness: 0.8, roughness: 0.38, envMapIntensity: 2.2,
  });
  statue.root.traverse((o) => {
    if (o.isMesh) {
      o.material = bronze; // eslint-disable-line no-param-reassign
      o.castShadow = true; // eslint-disable-line no-param-reassign
    }
  });
  kit.scene.add(statue.root);
  return statue;
}

// A mesh from a one-off batch with its own material.
export function piece(kit, batch, options, flags) {
  return kit.add(new Mesh(batch.geometry(), new MeshStandardMaterial({ vertexColors: true, ...options })), flags);
}

// A stretch of decking, its top at the height of the solid it covers.
export function boardwalk(m, s) {
  // Planks run across the way you travel, on posts sunk in the mud.
  place(m, s.x, 0, s.z, 0);
  const across = s.w < s.d;
  const long = across ? s.d : s.w;
  const wide = across ? s.w : s.d;
  for (let u = -long / 2; u < long / 2 - 0.05; u += 0.3) {
    const k = 0.62 + ((Math.abs(u * 97) | 0) % 7) * 0.045; // eslint-disable-line no-bitwise
    const v = Math.min(u + 0.28, long / 2);
    if (across) m.wood.box(-wide / 2, s.top - 0.09, u, wide / 2, s.top, v, k, { foot: 0.6 });
    else m.wood.box(u, s.top - 0.09, -wide / 2, v, s.top, wide / 2, k, { foot: 0.6 });
  }
  [-1, 1].forEach((k) => {
    const e = k * (wide / 2 - 0.1);
    if (across) m.wood.box(e - 0.07, s.top - 0.36, -long / 2, e + 0.07, s.top - 0.08, long / 2, 0.45, { bottom: true });
    else m.wood.box(-long / 2, s.top - 0.36, e - 0.07, long / 2, s.top - 0.08, e + 0.07, 0.45, { bottom: true });
    for (let u = -long / 2 + 0.3; u < long / 2; u += 2.6) {
      const post = across ? [e, u] : [u, e];
      m.wood.tube([[post[0], -1, post[1], 0.12], [post[0], s.top - 0.1, post[1], 0.12]], 7, 0.42);
    }
  });
}

// Timber rails, field fences and fallen trunks, wherever the world has them.
export function timber(m, world) {
  place(m, 0, 0, 0, 0);
  const probe = {};
  world.rails.forEach((r) => {
    if (r.kind === 'log') {
      m.wood.tube([[r.a[0] - 1.6, r.a[1] - 0.6, r.a[2] - 0.6, 0.42], [r.a[0], r.a[1] - 0.36, r.a[2], 0.38], [r.b[0], r.b[1] - 0.3, r.b[2], 0.32], [r.b[0] + 2.6, r.b[1] - 1.1, r.b[2] + 1, 0.24]], 10, 0.46);
      m.wood.tube([[r.b[0] - 1, r.b[1] - 0.3, r.b[2] - 0.4, 0.12], [r.b[0] - 0.4, r.b[1] + 1.1, r.b[2] + 1.4, 0.04]], 6, 0.46);
    }
    if (r.kind !== 'timber' && r.kind !== 'fence') return;
    const tone = r.kind === 'fence' ? 0.8 : 0.66;
    m.wood.bar([r.a[0], r.a[1] - 0.05, r.a[2]], [r.b[0], r.b[1] - 0.05, r.b[2]], 0.16, 0.1, tone);
    if (r.kind === 'fence') m.wood.bar([r.a[0], r.a[1] - 0.48, r.a[2]], [r.b[0], r.b[1] - 0.48, r.b[2]], 0.05, 0.14, tone);
    const posts = Math.max(2, Math.round(r.len / 2.4) + 1);
    for (let i = 0; i < posts; i += 1) {
      const s = 0.08 + ((r.len - 0.16) * i) / (posts - 1);
      const [x, y, z] = [0, 1, 2].map((k) => r.a[k] + r.dir[k] * s);
      m.wood.box(x - 0.07, world.sample(x, z, probe).h - 0.05, z - 0.07, x + 0.07, y - 0.09, z + 0.07, tone * 0.85);
    }
  });
}

// A park sign on two posts.
export function noticeBoard({ m, sign }, x, z, yaw, lines, w = 2.4) {
  place(m, x, 0, z, yaw);
  [-1, 1].forEach((k) => m.wood.box(k * (w / 2 - 0.15) - 0.06, 0, -0.12, k * (w / 2 - 0.15) + 0.06, 1.5, 0, 0.5));
  m.wood.box(-w / 2, 0.8, 0, w / 2, 1.75, 0.07, 0.62, { bottom: true });
  lines.forEach(([text, y, h]) => sign(text, 0, y, 0.09, w - 0.3, h, '#fff1cf', { font: '600 92px Georgia, serif' }));
}
