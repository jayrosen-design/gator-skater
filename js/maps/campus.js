// The central campus: Library West, the Plaza of the Americas, Century Tower
// and Turlington Plaza.
import { buildLandmarks, place } from '../buildings.js';
import { bluePhone, planting } from '../scenery.js';
import {
  World, N, S, E, W,
} from '../world.js';

// Path layout shared by the ground texture and the rolling-resistance lookup.
const LAWN = {
  x0: -43, x1: 43, z0: -32, z1: 22, cx: 0, cz: -5,
};

const distToLine = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
};

function isGrass(x, z) {
  const l = LAWN;
  if (x < l.x0 || x > l.x1 || z < l.z0 || z > l.z1) return false;
  if (Math.hypot(x - l.cx, z - l.cz) < 9) return false;
  if (Math.abs(z - l.cz) < 3.4) return false;
  return distToLine(x, z, l.x0, l.z0, l.x1, l.z1) > 2.2
    && distToLine(x, z, l.x0, l.z1, l.x1, l.z0) > 2.2;
}

// The central campus, compressed for play. North is -z, east is +x, metres.
function build() {
  const world = new World('campus', {
    x0: -60.6, x1: 60.6, z0: -71, z1: 69.6,
  });
  world.lawn = LAWN;
  world.isGrass = isGrass;

  // --- Library West and its raised terrace -------------------------------
  world.box(-26, -66, 60, 20, 20, { look: 'libraryWest' });
  world.box(-26, -51, 60, 10, 1.5, { mat: 'terrace' });
  world.ledge(-46.3, -46.25, 19.4, 0.5, 2, { mat: 'wall', name: 'Library Ledge' });
  world.ledge(-8.45, -46.25, 13.9, 0.5, 2, { mat: 'wall', name: 'Library Ledge' });
  world.ramp(-26, -43.5, 20, 5, 0, 1.5, N, { look: 'stairs', steps: 10 });
  [-36.3, -15.7].forEach((x) => {
    world.ramp(x, -43.5, 0.6, 5.2, 0.5, 2, N, { mat: 'wall' });
    world.rail([x, 2, -46.1], [x, 0.5, -40.9], 'ledge', 'Hubba');
  });
  [-31, -26, -21].forEach((x) => {
    world.rail([x, 2.25, -46.4], [x, 0.72, -40.9], 'rail', 'Library Handrail');
  });
  world.ramp(1, -40, 5, 12, 0, 1.5, N, { mat: 'concrete' });
  world.rail([3.4, 2.2, -46], [3.4, 0.72, -34.2], 'rail', 'Access Rail');
  world.quarter(-53.5, -51.25, 9.5, 2.6, W, { base: 1.5, deck: 1.2, name: 'Terrace Coping' });

  // --- Passage between the two libraries ---------------------------------
  world.quarter(8, -66, 8, 3, N, { deck: 3.6, name: 'Book Drop Coping' });

  // --- Smathers Library ---------------------------------------------------
  world.box(37, -64, 50, 20, 13, { look: 'smathers' });
  world.ledge(37, -51.5, 12, 5, 0.9, { mat: 'terrace', name: 'Smathers Stoop' });
  world.ramp(37, -47.7, 8, 2.6, 0, 0.9, N, { look: 'stairs', steps: 6 });
  [32, 42].forEach((x) => {
    world.ledge(x, -47.7, 2, 2.6, 0.9, { mat: 'wall', name: 'Smathers Block' });
  });
  world.rail([37, 1.6, -49.2], [37, 0.7, -46.2], 'rail', 'Smathers Handrail');

  // --- Plaza of the Americas ---------------------------------------------
  world.pyramid(0, -5, 10.4, 10.4, 1.1, 3.1, { mat: 'concrete' });
  world.ledge(0, -5, 4, 0.5, 1.55, { mat: 'granite', name: 'Plaza Hub Ledge' });
  [[20, -8.3], [20, -1.7], [-20, -8.3], [-20, -1.7]].forEach(([x, z]) => {
    world.ledge(x, z, 12, 0.5, 0.5, { mat: 'wall', name: 'Plaza Wall' });
  });
  [[-32, -34.6], [-14, -34.6], [26, -34.6], [38, -34.6], [-34, 24.6], [30, 24.6], [16, 24.6]].forEach(([x, z]) => {
    world.ledge(x, z, 2.6, 0.55, 0.48, { look: 'bench', railKind: 'bench', name: 'Bench' });
  });
  world.rail([-5, 0.5, -37.4], [5, 0.5, -37.4], 'rail', 'Flat Rail');
  world.quarter(56.5, -5, 18, 3, E, { deck: 3.1, name: 'East Coping' });
  world.quarter(-56.5, -5, 18, 3, W, { deck: 3.1, name: 'West Coping' });
  world.ramp(57.2, -28, 14, 4.2, 0, 2.1, E, { mat: 'concrete' });
  world.box(60, -28, 1.6, 14, 2.1, { mat: 'concrete' });
  world.ramp(-57.2, -28, 14, 4.2, 0, 2.1, W, { mat: 'concrete' });
  world.box(-60, -28, 1.6, 14, 2.1, { mat: 'concrete' });
  world.ramp(-9, 27.6, 3.4, 3.4, 0, 1, E, { mat: 'wood' });
  world.ramp(2, 27.6, 3.4, 3.4, 0, 1, W, { mat: 'wood' });
  world.ramp(46.6, 10, 3.4, 3.4, 0, 1, N, { mat: 'wood' });
  world.ramp(-46.6, 10, 3.4, 3.4, 0, 1, N, { mat: 'wood' });
  [[60, 17], [-60, 17]].forEach(([x, z]) => world.box(x, z, 2, 22, 2.2, { look: 'hedge' }));
  world.box(69, -5, 16, 70, 15, { look: 'hallEast' });
  world.box(-69, -5, 16, 70, 15, { look: 'hallWest' });

  // --- University Auditorium and Century Tower ----------------------------
  world.box(32, 58, 44, 24, 11, { look: 'auditorium' });
  world.ledge(28, 44.4, 14, 3.2, 0.6, { mat: 'terrace', name: 'Auditorium Stoop' });
  world.ramp(28, 42, 9, 1.8, 0, 0.6, S, { look: 'stairs', steps: 4 });
  world.quarter(47.5, 43, 11, 3, S, { deck: 1.6, name: 'Auditorium Coping' });
  world.ledge(0, 52, 14, 14, 0.6, { mat: 'terrace', name: 'Tower Base' });
  world.box(0, 53, 7.6, 7.6, 48, { look: 'tower' });
  world.ramp(0, 43.9, 6, 2.2, 0, 0.6, S, { look: 'stairs', steps: 4 });
  world.ramp(-8.4, 52, 6, 2.8, 0, 0.6, E, { mat: 'concrete' });

  // --- Turlington Plaza, outside Marston Science Library -------------------
  world.box(-69, 52, 16, 36, 17, { look: 'marston' });
  world.box(-36, 76, 52, 12, 15, { look: 'turlington' });
  world.quarter(-38, 66.5, 24, 3, S, { deck: 2, name: 'Turlington Coping' });
  world.quarter(-57.5, 49, 18, 3, W, { deck: 2, name: 'Marston Coping' });
  const beam = (a, b, width) => {
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const run = Math.hypot(dx, dz);
    world.ramp((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, width, run, a[1], b[1], Math.atan2(dx, dz), { look: 'none' });
    world.rail(a, b, 'beam', 'Yellow Beam');
  };
  beam([-47, 0.35, 43.5], [-36.5, 1.75, 50.5], 0.5);
  beam([-45, 0.6, 54.5], [-33, 0.6, 46], 0.5);
  [[-21, 42], [-21, 58], [-50, 38]].forEach(([x, z]) => {
    world.ledge(x, z, 4, 4, 0.55, { mat: 'planter', name: 'Planter' });
  });
  world.ramp(-26.6, 42, 3.4, 3.4, 0, 1.05, E, { mat: 'wood' });
  world.ramp(-15.4, 42, 3.4, 3.4, 0, 1.05, W, { mat: 'wood' });
  world.rail([-40, 0.5, 38], [-31, 0.5, 38], 'rail', 'Flat Rail');
  world.box(-14, 51, 2.2, 1.8, 1.5, { look: 'rock', yaw: 0.4 });
  world.ledge(-30, 59, 9, 0.5, 0.5, { mat: 'granite', name: 'Turlington Ledge' });

  // --- Ways up: scaffolding on the west walk, a plank by the big ramp --------
  world.climb('Scaffold gap', -56.5, 30.5, N, 5, {
    run: 10.4, first: 4.6, gap: 5, second: 5,
  });
  world.ramp(-17.5, 68.2, 2.8, 9, 0, 2, W, { mat: 'wood' });
  world.gaps.push({
    id: 'climb', name: 'Walk the plank', points: 900, from: [-23, -18, 66.6, 69.7], minY: 1.2, to: [-50, -25.9, 67.9, 69.7], maxY: 2.6,
  });

  // --- Edges ---------------------------------------------------------------
  const hedge = (x, z, w, d) => world.box(x, z, w, d, 2.2, { look: 'hedge' });
  hedge(61, -47, 2, 14);
  hedge(-61, -48, 2, 16);
  hedge(-59, -57, 6, 2);
  hedge(61, 38, 2, 16);
  hedge(57.5, 47, 9, 2);
  hedge(-61, 32, 2, 4);
  hedge(5, 63, 10, 2);
  hedge(0, 70.6, 20, 2);
  hedge(8, -72, 8, 2);

  // --- Trees, palms and lamps ----------------------------------------------
  const oaks = [
    [-12, -26, 1.05], [14, -26, 1.15], [0, -19.5, 0.95], [-34, -17, 1.1], [-25, -13.6, 0.85],
    [34, -17, 1], [25, -13.4, 0.9], [-33, 7, 1], [33, 7.5, 1.1], [0, 11, 1.1],
    [-13, 17.5, 0.95], [14, 17, 1.05],
  ];
  oaks.forEach(([x, z, s], i) => {
    world.box(x, z, 0.95, 0.95, 5, { look: 'none', yaw: i });
    world.props.push({
      kind: 'oak', x, z, s, yaw: i * 2.4,
    });
  });
  [[-21, 42, 0.55], [-21, 58, 0.55], [-50, 38, 0.55], [8.5, -47, 0], [15, -46, 0], [59, -47, 0],
    [55.5, 33, 0], [-50.4, 35.4, 0], [10, 39.5, 0], [-9, 62, 0]].forEach(([x, z, y], i) => {
    if (y === 0) world.box(x, z, 0.5, 0.5, 6, { look: 'none' });
    world.props.push({
      kind: 'palm', x, z, y, s: 0.9 + ((i * 7) % 5) * 0.07, yaw: i * 1.7,
    });
  });
  [[-43.8, -39], [-20, -36.6], [18, -36.6], [48, -38], [51.5, 6], [-51.5, 6], [51.5, -18], [-51.5, -18],
    [-28, 32.5], [-14, 32.5], [8, 32.5], [24, 32.5], [40, 32.5], [-43, 32.5]].forEach(([x, z], i) => {
    world.props.push({
      kind: 'lamp', x, z, tone: i % 2,
    });
  });

  // --- Named gaps: leave the ground in `from`, touch down in `to` -----------
  world.gaps.push(
    {
      id: 'stairs', name: 'Library Stair Set', points: 750, from: [-36, -16, -56, -45.4], minY: 1.3, to: [-37, -15, -41.2, -30], maxY: 0.4,
    },
    {
      id: 'hub', name: 'Over the Hub', points: 500, from: [-5.3, 5.3, -10.3, 0.3], minY: 0.4, to: [-14, 14, -19, 9], maxY: 0.2,
    },
    {
      id: 'kicker', name: 'Kicker to Kicker', points: 500, from: [-11, -7, 25, 30], minY: 0.5, to: [-0.8, 9, 25, 30], maxY: 1.1,
    },
    {
      id: 'kicker', name: 'Kicker to Kicker', points: 500, from: [0, 4, 25, 30], minY: 0.5, to: [-16, -6.2, 25, 30], maxY: 1.1,
    },
    {
      id: 'planter', name: 'Planter Hop', points: 750, from: [-28.5, -24.6, 40, 44], minY: 0.5, to: [-18.6, -8, 39, 45], maxY: 1.2,
    },
    {
      id: 'planter', name: 'Planter Hop', points: 750, from: [-17.3, -13.4, 40, 44], minY: 0.5, to: [-34, -23.4, 39, 45], maxY: 1.2,
    },
  );

  return world;
}

function mask({
  rect, line, disc, GRASS, BRICK, CONC,
}) {
  rect(-75, -75, 75, 75, GRASS);
  rect(-61, -56, 61, 70, BRICK);
  rect(4, -72, 12, -46, BRICK);
  // Concrete bands across the brick walks.
  for (let x = -60; x <= 60; x += 8) rect(x - 0.25, -46, x + 0.25, -32, CONC);
  for (let z = -30; z <= 30; z += 8) {
    rect(-55, z - 0.25, -43, z + 0.25, CONC);
    rect(43, z - 0.25, 55, z + 0.25, CONC);
  }
  // The road south of the lawn, then the Turlington side.
  rect(-61, 30.5, 61, 37, CONC);
  rect(-61, 37, -10, 70, CONC);
  for (let x = -56; x <= -12; x += 8.8) rect(x - 0.5, 37, x + 0.5, 70, BRICK);
  for (let z = 41; z <= 69; z += 7) rect(-61, z - 0.5, -10, z + 0.5, BRICK);
  // Plaza of the Americas.
  const l = LAWN;
  rect(l.x0 - 1.2, l.z0 - 1.2, l.x1 + 1.2, l.z1 + 1.2, CONC);
  rect(l.x0, l.z0, l.x1, l.z1, GRASS);
  const paths = (extra, color) => {
    line([[l.x0, l.z0], [l.x1, l.z1]], 4.4 + extra, color);
    line([[l.x0, l.z1], [l.x1, l.z0]], 4.4 + extra, color);
    line([[l.x0, l.cz], [l.x1, l.cz]], 6.8 + extra, color);
    disc(l.cx, l.cz, 9 + extra / 2, color);
  };
  paths(0, CONC);
  paths(-1, BRICK);
  disc(l.cx, l.cz, 7.6, CONC);
  disc(l.cx, l.cz, 7.2, BRICK);
}

// A loose tribute to the big yellow beams outside the science library.
function drawSculpture(m, world) {
  const YELLOW = [0.95, 0.58, 0.02];
  place(m, 0, 0, 0, 0);
  world.rails.filter((r) => r.kind === 'beam').forEach((r) => {
    const drop = 0.21;
    m.paint.bar([r.a[0], r.a[1] - drop, r.a[2]], [r.b[0], r.b[1] - drop, r.b[2]], 0.42, 0.42, YELLOW);
  });
  [
    [[-43.5, 0, 50.5], [-37.5, 9.4, 45.6]], [[-38, 0, 51.6], [-44.8, 8.2, 46.8]],
    [[-41.6, 0, 44.6], [-39, 10.8, 52]], [[-45.4, 4.6, 50.6], [-34.4, 7.4, 48]],
    [[-43, 6.6, 44.2], [-37, 5.2, 53.4]], [[-36.4, 0, 46.8], [-42.6, 5.6, 52.6]],
  ].forEach(([a, b]) => m.paint.bar(a, b, 0.46, 0.46, YELLOW));
  m.concrete.at(-40.5, 0, 48.4, 0.3);
  m.concrete.box(-2.8, 0, -2.8, 2.8, 0.06, 2.8, 0.8);
}

export const campus = {
  id: 'campus',
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  // Students on wheels: what they ride, the stops on their round, and how far along they start.
  traffic: [
    ['bike', [[-46, -38], [-12, -41], [12, -41], [46, -38], [49, -5], [46, 33], [0, 34], [-46, 33], [-49, -5]], 0],
    ['scooter', [[-38, -31], [-10, -13], [10, -13], [38, -31], [46, 0], [38, 21], [10, 4], [-10, 4], [-38, 21], [-46, 0]], 0.1],
    ['bike', [[44, 31], [-8, 32], [-46, 30], [-46, -36], [14, -43], [46, -41]], 0.55],
    ['board', [[-43, 40], [-28, 40], [-9, 38], [-11, 63], [-26, 63], [-48, 61], [-53.5, 50]], 0.3],
    ['board', [[50, 24], [20, 36], [14, 40], [-24, 36], [-52, 24], [-50, -20], [-34, -37.5], [30, -38], [50, -20]], 0.7],
    ['scooter', [[24, -50], [10, -48], [8, -56], [7, -46], [-4, -42], [40, -40]], 0.4],
  ],
  people: {
    count: 46,
    spots: [
      [-26, -48, 'talk'], [-26, -39, 'phone'], [1, -32, 'phone'], [31, -44, 'talk'], [8, -58, 'phone'],
      [-10, -5, 'talk'], [12, -5, 'phone'], [0, 4, 'photo', 0, -5], [-38, -20, 'read'], [40, -22, 'talk'],
      [44, 14, 'phone'], [-44, 12, 'phone'], [0, 33, 'read'], [28, 39, 'talk'], [7, 45, 'photo', 0, 53],
      [-27, 50, 'talk'], [-38, 40, 'photo', -40.5, 48], [-50, 45, 'phone'], [-26, 55, 'coffee'], [50, -44, 'coffee'],
      [-50, -40, 'talk'], [20, 35, 'coffee'], [-14, -30, 'read'], [30, -10, 'phone'],
    ],
  },
  build,
  mask,
  plants: () => [
    ...planting('azalea', [12.5, -53.7], [30.5, -53.7], 1.1),
    ...planting('azalea', [43.5, -53.7], [61.5, -53.7], 1.1),
    ...planting('azalea', [10.5, 45.7], [20.6, 45.7], 1.1),
    ...planting('azalea', [35.6, 45.7], [41.6, 45.7], 1.1),
  ],
  dress(kit, world) {
    const { m, sign } = kit;
    buildLandmarks(m, world, sign);
    drawSculpture(m, world);
    bluePhone(kit, 57, 0, 46.15, Math.PI);
  },
  landmarks: ['libraryWest', 'smathers', 'auditorium', 'tower', 'marston', 'turlington', 'hallEast', 'hallWest'],
  title: [-22.6, 0, -34, 0.62],
};
