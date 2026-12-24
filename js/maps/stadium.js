// The football stadium: a sunken field you can drop into from the plaza, the
// lower stands, the concourse under the upper deck, and the grounds outside. The
// drawing of it is in stadium-dress.js.
import {
  World, N, S, E, W,
} from '../world.js';
import {
  AISLES, dress, G, GATES, paint, PIERS, TUNNEL,
} from './stadium-dress.js';

const LOT = -57.6; // west of here the tailgate is on grass

function build() {
  const world = new World('stadium', {
    x0: -64, x1: 64, z0: -71, z1: 71,
  });
  world.grade = G;
  world.turf = 9;
  world.isGrass = (x, z) => (Math.abs(x) < 17.6 && Math.abs(z) < 35) || (x < LOT && z > -55 && z < 23);

  // --- Terrain: street level all round a sunken bowl ----------------------
  world.terrain = [
    [-450, -450, 450, -75, G], [-450, 75, 450, 450, G], [-450, -75, -75, 75, G], [75, -75, 450, 75, G],
    [-32, -50, 32, 50, 0],
  ];
  const ground = (x0, z0, x1, z1) => {
    world.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, G, { look: 'ground' });
    world.terrain.push([x0, z0, x1, z1, G]);
  };
  ground(-75, -75, -30, 75);
  ground(30, -75, 75, 75);
  ground(-30, 48, 30, 75);
  ground(-30, -75, TUNNEL - 4.8, -48);
  ground(TUNNEL + 4.8, -75, 30, -48);
  ground(TUNNEL - 4.8, -75, TUNNEL + 4.8, -62);

  // --- Lower stands, banked all the way round -----------------------------
  // Just gentle enough to push on: a hair steeper, and whoever stops along a row
  // stays there.
  const stand = (x, z, w, yaw) => world.ramp(x, z, w, 10.2, 0, G, yaw, { look: 'bleachers' });
  stand(24.9, 0, 96, E);
  stand(-24.9, 0, 96, W);
  stand(0, 42.9, 60, S);
  stand(-23.4, -42.9, 13.2, N);
  stand(11.4, -42.9, 37.2, N);
  AISLES.forEach(([x, z, dx, dz]) => world.rail(
    [x + dx * 29.7, G + 0.55, z + dz * 47.7],
    [x + dx * 20.8, 0.94, z + dz * 38.8],
    'rail',
    'Aisle Rail',
  ));

  // --- The tunnel ----------------------------------------------------------
  world.ramp(TUNNEL, -51, 8.4, 22, 0, G, N, { mat: 'concrete' });
  [-4.4, 4.4].forEach((k) => {
    world.box(TUNNEL + k, -47.65, 0.8, 19.3, G + 9, { look: 'tunnel' });
    world.ledge(TUNNEL + k, -59.65, 0.8, 4.7, G + 0.45, { mat: 'wall', name: 'Tunnel Ledge' });
  });
  world.room('tunnel', TUNNEL - 4.8, -57.3, TUNNEL + 4.8, -38, G + 4.2, { bare: true });

  // The jaws at the end of it: teeth to either side, none in the way.
  [-1, 1].forEach((k) => world.box(TUNNEL + k * 4.5, -36.6, 0.9, 2.8, 1.6, { look: 'none' }));

  // --- On the field --------------------------------------------------------
  world.pyramid(0, 0, 11, 9, 1.2, 3.4, { mat: 'wood' });
  world.rail([-2.6, 1.85, 0], [2.6, 1.85, 0], 'rail', 'Fifty Yard Rail');
  [[1, S], [-1, N]].forEach(([k, yaw]) => {
    world.ramp(0, 27.5 * k, 5.4, 4.4, 0, 1.8, yaw, { mat: 'wood' });
    world.box(0, 36.2 * k, 0.34, 0.34, 3, { look: 'none' });
    world.rail([-2.8, 3.1, 34.6 * k], [2.8, 3.1, 34.6 * k], 'beam', 'Crossbar');
    world.gaps.push({
      id: 'fieldgoal',
      name: 'It is good!',
      points: 1500,
      from: [-3.4, 3.4, k > 0 ? 24 : -31, k > 0 ? 31 : -24],
      minY: 0,
      to: [-9, 9, k > 0 ? 35.5 : -50, k > 0 ? 50 : -35.5],
      maxY: 6,
      over: 3.5,
    });
  });
  [-1, 1].forEach((k) => [-9, 9].forEach((z) => {
    world.ledge(18.9 * k, z, 0.55, 8, 0.5, { look: 'bench', railKind: 'bench', name: 'Team Bench' });
  }));
  [[8, 15], [10.4, 16], [12.8, 17], [-8, -15], [-10.4, -16], [-12.8, -17]].forEach(([x, z]) => {
    world.box(x, z, 0.62, 0.62, 1.7, { look: 'dummy' });
  });
  world.box(14.6, -9.4, 0.7, 1.1, 0.9, { look: 'marker' });

  // --- Concourse under the upper deck --------------------------------------
  const shell = {
    base: G,
    top: G + 18,
  };
  const doors = (yaw) => GATES.filter((g) => g.yaw === yaw)
    .map((g) => [Math.abs(g.x) > 40 ? g.z : g.x, g.wide, 4.2]).sort((a, b) => a[0] - b[0]);
  const outside = { mat: 'brick', to: 5.4 };
  const inside = {
    mat: 'block', to: 13, tint: [0.84, 0.78, 0.66], dado: { mat: 'tile', h: 2.2, tint: [0.17, 0.26, 0.33] },
  };
  [-1, 1].forEach((k) => world.wall('z', 42.3 * k, -57.6, 57.6, {
    ...shell, doors: doors(k > 0 ? E : W), skins: k > 0 ? [inside, outside] : [outside, inside],
  }));
  world.wall('x', 57.3, -42, 42, { ...shell, doors: doors(S), skins: [inside, outside] });
  const [west, ...east] = doors(N);
  world.wall('x', -57.3, -42, TUNNEL - 4.8, { ...shell, doors: [west], skins: [outside, inside] });
  world.wall('x', -57.3, TUNNEL + 4.8, 42, { ...shell, doors: east, skins: [outside, inside] });
  // One turnstile to each side of a gate, and room for a team between them.
  GATES.forEach(({ x, z, yaw, wide }) => [-1, 1].forEach((k) => {
    const [along, out] = [(wide / 2 - 0.5) * k, -0.2];
    world.box(x + Math.cos(yaw) * along + Math.sin(yaw) * out, z - Math.sin(yaw) * along + Math.cos(yaw) * out, 0.6, 1.5, G + 1.05, { look: 'turnstile', yaw });
  }));
  PIERS.side.forEach((z) => [-1, 1].forEach((k) => world.box(43 * k, z, 0.9, 0.8, G + 14, { look: 'none' })));
  PIERS.north.forEach((x) => world.box(x, -58, 0.8, 0.9, G + 14, { look: 'none' }));
  PIERS.south.forEach((x) => world.box(x, 58, 0.8, 0.9, G + 14, { look: 'none' }));
  // A stone plinth fills the bays between the piers, wherever there is no gate or
  // window, so that nobody (and no camera) slides along with a cheek to the brick.
  const plinth = (x0, x1, z0, z1) => world.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, G + 0.45, { mat: 'stone' });
  const bays = [[-58.45, -40], [-18, -8], [8, 18], [40, 58.45]];
  bays.forEach(([a, b]) => plinth(42.6, 43.45, a, b));
  [...bays, [-27, -18], [18, 27]].forEach(([a, b]) => plinth(-43.45, -42.6, a, b));
  [[-42.6, -32.5], [-5, 1], [11, 20], [30.5, 42.6]].forEach(([a, b]) => plinth(a, b, -58.45, -57.6));
  [[-42.6, -26.5], [-17, -9], [9, 17], [27, 42.6]].forEach(([a, b]) => plinth(a, b, 57.6, 58.45));
  // The masts of the floodlights come down through the four corners.
  [-38, 38].forEach((x) => [-53, 53].forEach((z) => world.box(x, z, 0.7, 0.7, G + 26, { look: 'none' })));
  [[30, -57, 42, 57], [-42, -57, -30, 57], [-30, 48, 30, 57], [-30, -57, 30, -48]].forEach((r) => {
    world.room('concourse', ...r, G + 4.4, { bare: true });
  });
  [[1, 17], [-1, -17], [1, -17], [-1, 17]].forEach(([k, z]) => {
    world.ledge(39.58 * k, z, 0.96, 12, G + 1.05, { look: 'counter', name: 'Concession Counter' });
  });
  [-1, 1].forEach((k) => [-44, 44].forEach((z) => {
    world.ledge(35 * k, z, 0.7, 7, G + 0.5, { look: 'bench', railKind: 'bench', name: 'Concourse Bench' });
  }));
  [-1, 1].forEach((k) => world.rail([35.6 * k, G + 0.62, -6], [35.6 * k, G + 0.62, 6], 'rail', 'Concourse Rail'));

  // --- Gator Plaza: a line of stone along the front, open at the carpet -----
  world.ledge(8, -64.6, 7, 3.4, G + 0.75, { mat: 'granite', name: 'Statue Ledge' });
  world.box(8, -64.6, 4.6, 1.3, G + 2, { look: 'none' });
  [-34, 30].forEach((x) => world.ledge(x, -64.6, 12, 2.4, G + 0.6, { mat: 'planter', name: 'Plaza Planter' }));
  world.ledge(-21.6, -65.2, 4, 0.7, G + 0.5, { look: 'bench', railKind: 'bench', name: 'Donor Bench' });

  // --- Four corners of quarter pipe, so the ring road goes back and forth ---
  [-1, 1].forEach((k) => {
    world.quarter(53.4 * k, -66.4, 17, 3, N, { base: G, name: 'North Coping' });
    world.quarter(53.4 * k, 66.4, 17, 3, S, { base: G, name: 'South Coping' });
  });

  // --- East: Gator Walk, a stone for each title and one kept ready ----------
  world.pyramid(53.4, 0, 11, 11, G + 1.2, 3.5, { base: G, mat: 'stone' });
  [-42, -22, 22, 42].forEach((z) => world.ledge(53.4, z, 0.9, 8, G + 0.6, { look: 'title', name: 'Title Stone' }));
  [-22.5, 22.5].forEach((z) => {
    world.ledge(43.2, z, 0.8, 7.4, G + 1, { look: 'tickets', name: 'Ticket Window' });
    world.rail([46.4, G + 0.62, z - 4], [46.4, G + 0.62, z + 4], 'rail', 'Ticket Rail');
  });

  // --- West: the tailgate, nose to tail along x = -54 ------------------------
  world.ramp(-54, 8.3, 2.2, 2.6, G, G + 1, N, { mat: 'wood' });
  world.ledge(-54, 5.2, 2.1, 3.6, G + 1, { look: 'truck', name: 'Tailgate' });
  world.box(-54, 2.5, 2.1, 1.8, G + 1.95, { look: 'truck' });
  world.box(-54, 0.8, 2.1, 1.6, G + 1.2, { look: 'truck' });
  world.gaps.push({
    id: 'tailgate', name: 'Over the cab', points: 600, from: [-56, -52, 3, 10], minY: G, to: [-57, -51, -12, 0.2], maxY: G + 1.5, over: G + 2,
  });
  [44, 29, -20, -36].forEach((z) => {
    world.ledge(-54, z, 0.96, 4.4, G + 0.75, { look: 'table', railKind: 'ledge', name: 'Tailgate Table' });
  });
  world.box(-58.4, 9, 1.9, 0.9, G + 1.5, { look: 'smoker', yaw: 0.5 });
  world.box(-57.4, 0.4, 0.8, 0.5, G + 0.5, { look: 'cooler', yaw: 0.3 });
  [[-49.4, -4.6, N], [-49.4, 3.6, S]].forEach(([x, z, yaw]) => world.ramp(x, z, 0.9, 1.5, G + 0.06, G + 0.36, yaw, { look: 'cornhole' }));
  world.box(-61.9, 8, 0.4, 0.4, G + 9, { look: 'none' }); // flagpole

  // Television has the south-west corner: a truck, a mast, and the tower.
  world.box(-46.4, 48.6, 2.6, 9.6, G + 3.5, { look: 'van' });
  world.climb('TV tower gap', -62, 28.6, S, 4, { base: G });

  // --- South street ---------------------------------------------------------
  world.ramp(-12, 64.4, 4, 3.2, G, G + 1.15, E, { mat: 'wood' });
  world.ramp(-3, 64.4, 4, 3.2, G, G + 1.15, W, { mat: 'wood' });
  world.ledge(-7.5, 64.4, 1.1, 3, G + 0.75, { look: 'table', name: 'Cooler Table' });
  world.gaps.push({
    id: 'cooler', name: 'Cooler gap', points: 400, from: [-14.5, -10, 62, 67], minY: G + 0.6, to: [-6, 4, 62, 67], maxY: G + 1.6,
  }, {
    id: 'cooler', name: 'Cooler gap', points: 400, from: [-5, -0.5, 62, 67], minY: G + 0.6, to: [-19, -9, 62, 67], maxY: G + 1.6,
  });
  world.ledge(20, 64.4, 14, 0.9, G + 0.55, { mat: 'wall', name: 'Street Ledge' });
  world.rail([-36, G + 0.62, 64.4], [-25, G + 0.62, 64.4], 'rail', 'Student Line');

  const palm = (x, z, i) => {
    world.props.push({
      kind: 'palm', x, z, y: G, s: 1.05 + (i % 4) * 0.08, yaw: i * 1.9,
    });
    world.box(x, z, 0.5, 0.5, G + 5, { look: 'none' });
  };
  [[61.5, -50], [61.5, -30], [61.5, -10], [61.5, 10], [61.5, 30], [61.5, 50], [46, -54], [46, 54], [-46, -54],
    [-26, -69], [-2, -69], [18, -69], [42, 69], [30, 69], [-30, 69], [-42, 69]].forEach(([x, z], i) => palm(x, z, i));
  [[47.5, -11], [47.5, 11], [-47, -18], [-47, 18], [18, -61.6], [-24, -61.6]].forEach(([x, z], i) => {
    world.props.push({
      kind: 'lamp', x, z, y: G, tone: i % 2,
    });
    world.box(x, z, 0.3, 0.3, G + 4, { look: 'none' });
  });
  return world;
}

function mask({
  rect, line, disc, GRASS, BRICK, CONC, HERRING, BASKET, SLAB, SETTS, TAR, SHELL, TILE,
}) {
  const field = (x0, z0, x1, z1, fill, edge, wide = 0.5) => {
    rect(x0, z0, x1, z1, edge);
    rect(x0 + wide, z0 + wide, x1 - wide, z1 - wide, fill);
  };
  rect(-75, -75, 75, 75, GRASS);

  // Gator Plaza: herringbone, a granite ring under the bull gator, and a stone
  // carpet from the kerb down into the tunnel.
  field(-64.6, -71.6, 64.6, -57, HERRING, SLAB, 0.7);
  disc(8, -64.6, 6, SETTS);
  disc(8, -64.6, 5.2, BASKET);
  field(-17, -71.6, -7, -57, SLAB, SETTS, 0.6);

  // Gator Walk: slabs to queue on, basket weave to parade on, shell for the palms.
  rect(42, -57, 64.6, 58, SLAB);
  rect(47.6, -57, 60.4, 58, SETTS);
  rect(48.1, -57, 59.9, 58, BASKET);
  rect(60.4, -57, 64.6, 58, SHELL);
  rect(47.6, -7, 59.2, 7, SETTS);
  [-42, -22, 22, 42].forEach((z) => field(51.6, z - 5.6, 55.2, z + 5.6, SLAB, SETTS, 0.3));

  // The tailgate is on grass, worn through to the dirt where everybody drives,
  // with one tarred lane along the pavement.
  rect(-64.6, -57, -42, 60, SHELL);
  rect(-64.6, -55, LOT, 23, GRASS);
  [[-30, 5], [-9, 3.4], [15, 4.4]].forEach(([z, r]) => disc(LOT + 1, z, r, SHELL));
  rect(-51.6, -57, -42, 60, TAR);
  rect(-47, -57, -42, 60, SETTS);
  rect(-46.5, -57, -42, 60, SLAB);

  // The street, its kerbs, and the pavement the students wait on.
  rect(-64.6, 57, 64.6, 71.6, BRICK);
  rect(-64.6, 60.4, 64.6, 68.6, SETTS);
  rect(-64.6, 60.9, 64.6, 68.1, TAR);
  rect(-42, 57, 42, 60.4, SLAB);

  // Concourse, with tiles where things get spilled.
  rect(-42, -57, 42, 57, CONC);
  [-1, 1].forEach((k) => [-17, 17].forEach((z) => {
    const [a, b] = [36.4 * k, 42 * k];
    field(Math.min(a, b), z - 7.6, Math.max(a, b), z + 7.6, TILE, SETTS, 0.25);
  }));
  // A step of granite in every gate.
  GATES.forEach(({ x, z, yaw, wide }) => {
    const [ax, az] = [Math.cos(yaw) * (wide / 2 + 0.7), -Math.sin(yaw) * (wide / 2 + 0.7)];
    line([[x - ax, z - az], [x + ax, z + az]], 2.2, SETTS);
  });
  rect(-20, -38, 20, 38, CONC);
  rect(-18, -35.4, 18, 35.4, GRASS);
}

export const stadium = {
  id: 'stadium',
  // Students on wheels: what they ride, the stops on their round, and how far along they start.
  traffic: [
    ['bike', [[-58, -62], [-30, -63.4], [-19, -63.6], [16, -61], [50, -61], [58, -52], [59.6, -24], [59.6, 24], [56, 59], [0, 62], [-50, 61], [-49.4, 20], [-49.4, -24]], 0],
    ['scooter', [[49.6, -61], [0, -62.4], [-19, -63.6], [-30, -63.2], [-49, -61], [-49.4, -20], [-49.4, 22], [-49, 58], [20, 62], [50, 60], [59.6, 0]], 0.4],
    ['bike', [[50, 61], [-6, 60.4], [-49.6, 58], [-49.6, 0], [-50, -60], [-30, -63], [-19, -63.6], [20, -61], [59, -58], [60, 0]], 0.7],
    ['board', [[-49.8, -60], [-30, -63], [-19, -63.6], [14, -60.8], [49.6, -58], [49.6, 0], [49.6, 56], [-49, 57], [-49.8, 0]], 0.2],
  ],
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  people: {
    count: 36,
    spots: [
      [1, -61.5, 'photo', 8, -64.6], [21.4, -67.6, 'talk'], [-23.4, -60.2, 'phone'], [48.4, -31, 'talk'], [45, -20.4, 'phone'],
      [45, 24.4, 'talk'], [60, 0, 'phone'], [51, -25, 'photo', 53.4, -22], [37.4, 17, 'coffee', 40, 17], [37.4, -17, 'coffee', 40, -17],
      [-37.4, 17, 'coffee', -40, 17], [-37.4, -17, 'coffee', -40, -17], [-56.4, -21, 'coffee'], [-56.6, 3.6, 'talk'], [-57, 6.6, 'coffee', -58.4, 9],
      [-49.4, -1, 'photo', -49.4, 3.6], [-51.6, 43, 'talk'], [-48.8, 46, 'phone'], [0, 59, 'phone'], [-20, 59, 'talk'], [24, 59, 'phone'],
      [0, 52, 'talk'], [-16, -3, 'talk'], [9, -22, 'phone'],
    ],
  },
  build,
  mask,
  paint,
  dress,
  landmarks: ['bleachers', 'tunnel', 'dummy', 'counter', 'truck', 'table', 'turnstile', 'marker', 'title', 'tickets', 'smoker', 'cooler', 'cornhole', 'van'],
  loading: 'Chalking the yard lines',
  title: [-12, G, -66, 0],
  treeline: [94, 100],
  litter: 0.35,
};
