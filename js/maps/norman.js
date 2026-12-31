// Norman Hall: the old brick school round its courtyard oak, the Education
// Library, and the Opus coffee shop, with the streets outside. Two straight
// lines run right through it: from 13th Street by way of Opus and the courtyard
// to the blackboard in Room 104, and down the middle of the library.
import { planting } from '../scenery.js';
import {
  World, N, S, E, W,
} from '../world.js';
import { dress } from './norman-dress.js';

const CEIL = 4.6;
const READING = 7.2; // the reading room goes up into the roof
const OAK = [5, 1]; // the courtyard oak
const CREAM = [1, 0.86, 0.64];
// Flower beds under the courtyard walls, between the doors.
const BEDS = [
  [-15.7, -19.7, -2, -18.4], [6, -19.7, 25.7, -18.4], [24.4, -18.4, 25.7, -13.4], [24.4, -6.6, 25.7, -1.8], [24.4, 5.8, 25.7, 18.4],
  [-15.7, 18.4, 1.2, 19.7], [8.8, 18.4, 25.7, 19.7], [-15.7, -18.4, -14.4, -13.4], [-15.7, -6.6, -14.4, -3.4], [-15.7, 4.2, -14.4, 8.6], [-15.7, 15.4, -14.4, 18.4],
];

function build() {
  const world = new World('norman', {
    x0: -62, x1: 60, z0: -56, z1: 60,
  });
  world.oak = OAK;
  world.lawn = {
    x0: -30, x1: 44, z0: -52, z1: -34,
  };
  world.isGrass = (x, z) => {
    const { lawn: l } = world;
    if (x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1) return Math.abs(x - 2) > 4.6 && Math.abs(z + 43) > 2.2 && Math.hypot(x - 2, z + 43) > 5.6;
    return Math.hypot(x - OAK[0], z - OAK[1]) < 6.6 || BEDS.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
  };

  // --- Walls ---------------------------------------------------------------
  const brick = { mat: 'brick', to: CEIL };
  const skin = (tint, mat, h, dado, to = CEIL) => ({
    mat: 'plaster', to, tint, dado: { mat, h, tint: dado },
  });
  const hall = skin(CREAM, 'tile', 1.5, [0.95, 0.66, 0.3]);
  const east = skin([0.93, 0.9, 0.72], 'tile', 1.5, [0.36, 0.56, 0.44]);
  const room = skin([0.72, 0.78, 0.6], 'wood', 1, 0.62);
  const cafe = skin([0.86, 0.52, 0.27], 'wood', 1.2, 0.5);
  const kids = skin([0.98, 0.84, 0.5], 'plaster', 0.95, [0.14, 0.33, 0.35]);
  const library = skin([0.95, 0.85, 0.66], 'wood', 1.3, 0.6, READING);
  const row = (from, to, step, w, sill, head) => {
    const list = [];
    for (let c = from; c <= to + 0.01; c += step) list.push([c, w, sill, head]);
    return list;
  };
  const wall = (axis, at, from, to, skins, doors = [], windows = []) => world.wall(axis, at, from, to, {
    top: 12, skins, doors, windows,
  });
  // The street front, and the four rooms down the west side.
  wall('x', -28, -34.3, 34.3, [brick, hall], [[2, 6, 3.5]], [...row(-29, -5, 4.8, 2.4, 1.7, 3.8), ...row(9, 30, 4.8, 2.4, 1.7, 3.8)]);
  wall('z', -34, -28.3, -20, [brick, hall], [[-24, 4.5, 4.4]]);
  wall('z', -34, -20, 0, [brick, cafe], [[-10, 5, 3.3]], [[-16.6, 3.2, 1.35, 3.6], [-3.4, 3.2, 1.35, 3.6]]);
  wall('z', -34, 0, 20, [brick, kids], [], row(4, 14, 5, 2.6, 1.35, 3.8));
  wall('z', -34, 20, 40.3, [brick, library], [[30, 5, 3.3]], [[24, 2.6, 1.5, 4], [36, 2.6, 1.5, 4]]);
  // Either side of the north hall, and round the courtyard.
  wall('x', -20, -34, -16, [hall, cafe], [[-25, 5, 3.3]]);
  wall('x', -20, -16, 26, [hall, brick], [[2, 6, 3.4]], [...row(-12, -7, 5, 2.4, 1.7, 3.8), ...row(10, 22, 6, 2.4, 1.7, 3.8)]);
  wall('x', -20, 26, 34, [hall, east], [[30, 6, 3.6]]);
  wall('z', -16, -20, 0, [cafe, brick], [[-10, 5, 3.3]], [[-3.5, 3.2, 1.35, 3.6]]);
  wall('z', -16, 0, 20, [kids, brick], [[12, 5, 3.3]], [[5, 2.6, 1.35, 3.8]]);
  wall('z', 26, -20, 20, [brick, east], [[-10, 5, 3.4], [2, 6, 3.4]], [[-16, 2.4, 1.7, 3.8], [-4.2, 2.4, 1.7, 3.8], [9, 2.6, 1.7, 3.8], [15, 2.6, 1.7, 3.8]]);
  wall('x', 0, -34, -16, [cafe, kids], [[-25, 6, 3.4]]);
  wall('x', 20, -16, 26, [brick, library], [[5, 6, 3.4]], [[-10, 2.6, 1.5, 4], [-4, 2.6, 1.5, 4]]);
  wall('x', 20, 26, 34.3, [east, library], [[30, 5, 3.3]]);
  // East: the hall, Room 104, and the end of the library.
  wall('z', 34, -28.3, -20, [hall, brick], [[-24, 4.5, 3.3]]);
  wall('z', 34, -20, -18, [east, brick]);
  wall('z', 34, -18, 2, [east, room], [[-10, 4.6, 3.3]]);
  wall('z', 34, 2, 20, [east, brick], [], row(6, 18, 6, 2.6, 1.7, 3.8));
  wall('z', 34, 20, 40.3, [library, brick], [[30, 5, 3.3]], [[24, 2.6, 1.5, 4], [36, 2.6, 1.5, 4]]);
  wall('x', -18, 34, 48.3, [brick, room], [], [[37.6, 3, 1.1, 3.8], [44.4, 3, 1.1, 3.8]]);
  wall('x', 2, 34, 48.3, [room, brick], [], [[37.6, 3, 1.1, 3.8], [44.4, 3, 1.1, 3.8]]);
  wall('z', 48, -18.3, 2.3, [room, brick]);
  wall('x', 40, -34.3, 34.3, [library, brick], [[0, 6, 3.4]], [...row(-30, -8, 5.5, 3, 1.5, 4), ...row(8, 30, 5.5, 3, 1.5, 4)]);

  const lamp = [1.75, 1.6, 1.35];
  world.room('hall', -34, -28, 34, -20, CEIL, { lights: [9, 1], tint: [0.8, 0.77, 0.68], lamp });
  world.room('east', 26, -20, 34, 20, CEIL, { lights: [1, 6], tint: [0.76, 0.78, 0.68], lamp });
  world.room('class', 34, -18, 48, 2, CEIL, { lights: [3, 3], tint: 0.82, lamp });
  world.room('opus', -34, -20, -16, 0, CEIL, { mat: 'wood', tint: 0.4, beams: 5 });
  world.room('reading', -34, 0, -16, 20, CEIL, { tint: [0.34, 0.5, 0.58] });
  world.room('stacks', -34, 20, 34, 40, READING, { mat: 'wood', tint: 0.55, beams: 9 });

  // --- West steps, landing and the old hall: down the rail, along the bench,
  // over the trophies and out at the far end ------------------------------------
  world.ramp(-36.9, -24, 4.5, 5.2, 0, 1.4, E, { look: 'stairs', steps: 8 });
  world.box(-32.85, -24, 2.9, 7.4, 1.4, { look: 'stage' });
  world.ramp(-29.6, -24, 7.4, 3.6, 0, 1.4, W, { look: 'stairs', steps: 8 });
  world.rail([-32, 2.1, -24], [-27, 0.55, -24], 'rail', 'Schoolhouse Handrail');
  world.rail([-27, 0.55, -24], [-20.6, 0.55, -24], 'rail', 'Schoolhouse Handrail');
  world.gaps.push({
    id: 'schoolstairs', name: 'Late for class', points: 600, from: [-34.6, -31, -28, -20], minY: 1.3, to: [-27.7, -14, -28, -20], maxY: 0.6,
  });
  world.ledge(-10, -21.4, 6, 0.6, 0.5, { look: 'bench', railKind: 'bench', name: 'Hallway Bench' });
  world.ledge(14, -26.7, 8, 0.9, 1.05, { look: 'trophies', name: 'Trophy Case' });
  world.rail([10, 0.6, -23.4], [18, 0.6, -23.4], 'rail', 'Hallway Rail');
  // --- East hall ------------------------------------------------------------
  world.ledge(27.2, -4.2, 0.6, 4.6, 0.5, { look: 'bench', railKind: 'bench', name: 'Hallway Bench' });
  world.ledge(27.2, 12, 0.6, 6, 0.5, { look: 'bench', railKind: 'bench', name: 'Hallway Bench' });
  world.pyramid(30.4, 4, 4.4, 8, 0.8, 2, { mat: 'wood' });
  // --- Room 104: rows of desks either side of the way to the blackboard -------
  world.ledge(44.6, -10, 1, 3.6, 0.8, { look: 'desk', name: 'Teacher Desk' });
  [38.4, 41.4].forEach((x) => [-14.8, -5.2].forEach((z) => world.ledge(x, z, 0.9, 4, 0.72, { look: 'desk', name: 'Desk Row' })));

  // --- Opus: along the rope and over the counter -------------------------------
  world.ledge(-21, -4, 1.2, 6.4, 1.05, { look: 'counter', name: 'Opus Counter' });
  world.ledge(-18.6, -1.6, 3.6, 1.2, 1.05, { look: 'counter', name: 'Opus Counter' });
  world.rail([-30.4, 0.8, -5.9], [-23.8, 0.8, -5.9], 'rope', 'Queue Rope');
  world.ledge(-33.35, -3.4, 0.6, 5.4, 1.05, { look: 'bar', name: 'Window Bar' });
  world.ledge(-31.2, -19.2, 4.4, 0.8, 0.5, { look: 'bench', railKind: 'bench', name: 'Opus Bench' });
  world.ledge(-31.2, -16, 3.2, 1, 0.78, { look: 'cafeTable', name: 'Opus Table' });
  world.ledge(-17, -16.2, 0.9, 4.4, 1.05, { look: 'bar', name: 'Opus Table' });
  world.gaps.push({
    id: 'counter', name: 'Order up', points: 700, from: [-34, -21.4, -8.5, 0], minY: 0, to: [-20.4, -16, -8.5, 0], maxY: 0.4, over: 1.3,
  });

  // --- The children's corner -----------------------------------------------------
  world.ledge(-20.6, 4.6, 1.2, 5, 0.75, { look: 'readingTable', name: 'Reading Table' });
  world.ledge(-33.1, 9, 1, 9, 0.9, { look: 'lowShelf', name: 'Low Bookshelf' });
  world.pyramid(-30.4, 17, 3.4, 2.6, 0.5, 1.25, { look: 'openBook' });
  world.quarter(-25, 37.6, 10, 2.1, S, { deck: 1.1, name: 'Book Return Coping' });
  // --- The reading room: up the book return, along the desk, up the plank and
  // over the tops of the shelves, all in one line from door to door ----------------
  const LINE = 28.4;
  world.ramp(-19.1, LINE, 0.7, 7.8, 0.42, 1, E, { look: 'chute' });
  world.rail([-22.9, 0.46, LINE], [-15.2, 1.04, LINE], 'chute', 'Book Return');
  world.ledge(-11.6, LINE, 7, 1.2, 1, { look: 'desk', name: 'Checkout Desk' });
  world.ramp(10.4, LINE, 2.8, 4.2, 0, 1.3, E, { look: 'plank' });
  [15.7, 24.3].forEach((x) => [LINE, 35].forEach((z) => {
    world.box(x, z, 6, 1, 2.15, { look: 'shelf' });
    world.rail([x - 2.9, 2.2, z], [x + 2.9, 2.2, z], 'bench', 'Bookshelf Top');
  }));
  world.ledge(18, 23.2, 4.4, 1.3, 0.75, { look: 'readingTable', name: 'Map Table' });
  [-14, -7].forEach((x) => world.ledge(x, 35.6, 3.8, 1.3, 0.75, { look: 'readingTable', name: 'Reading Table' }));

  // --- Courtyard and the oak --------------------------------------------------
  const [ox, oz] = OAK;
  world.box(ox, oz, 2.6, 2.6, 6, { look: 'none', yaw: 0.6 });
  // A bench all the way round, but for where the limbs come down.
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    if (i !== 1 && i !== 5) {
      world.ledge(ox + Math.sin(a) * 7.6, oz + Math.cos(a) * 7.6, 5.7, 0.7, 0.5, {
        yaw: a, look: 'oakBench', railKind: 'bench', name: 'Oak Bench',
      });
    }
  }
  // Two great limbs that sweep down to the ground, each in two straight lengths.
  const limb = (points) => {
    for (let i = 1; i < points.length; i += 1) world.rail(points[i - 1], points[i], 'limb', 'Norman Oak');
  };
  limb([[ox - 2.6, 1.9, oz + 1.4], [ox - 7.8, 0.75, oz + 5], [ox - 13.4, 0.95, oz + 7.6]]);
  limb([[ox + 2.4, 1.9, oz - 1.6], [ox + 6.8, 0.8, oz - 6.4], [ox + 9.4, 1, oz - 12.6]]);
  world.quarter(-13.4, 0.4, 7, 2.4, W, { deck: 0.7, mat: 'wood', name: 'Courtyard Coping' });
  world.ledge(16.5, 17.6, 8, 0.7, 0.5, { look: 'bench', railKind: 'bench', name: 'Courtyard Bench' });
  world.ledge(-8, -17.6, 6, 0.7, 0.5, { look: 'bench', railKind: 'bench', name: 'Courtyard Bench' });

  // --- North front: steps, walks and planters --------------------------------
  world.box(2, -30.6, 12, 4.6, 0.9, { mat: 'granite' });
  world.ramp(2, -34.3, 12, 2.8, 0, 0.9, S, { look: 'stairs', steps: 5 });
  world.ramp(-6.6, -30.6, 4.6, 5.2, 0, 0.9, E, { mat: 'concrete' });
  world.ramp(10.6, -30.6, 4.6, 5.2, 0, 0.9, W, { mat: 'concrete' });
  world.ramp(2, -26.2, 6, 3.6, 0, 0.9, N, { mat: 'wood' });
  world.rail([2, 1.55, -31.8], [2, 0.62, -36], 'rail', 'Front Step Rail');
  world.gaps.push({
    id: 'frontsteps', name: 'Front steps', points: 500, from: [-4, 8, -33, -27], minY: 0.8, to: [-6, 10, -50, -35.7], maxY: 0.4,
  });
  world.ledge(-20, -32.2, 14, 1.4, 0.6, { mat: 'planter', name: 'Norman Planter' });
  world.climb('Scaffold gap', 43.2, -30.3, W, 4, { second: 8.4, pipe: 'Scaffold Pipe' });
  world.ledge(-41, -41, 9, 0.9, 0.7, { look: 'collegeSign', yaw: Math.PI / 4, name: 'College Sign' });

  // --- West: 13th Street, the mouth of the tunnel, the Opus patio, and a terrace
  // under the library windows with two planters to hop between --------------------
  [-15.6, -4.4].forEach((z) => world.ledge(-41.5, z, 1.2, 4, 0.76, { look: 'cafeTable', name: 'Patio Table' }));
  [10, 21].forEach((z) => world.ledge(-41.4, z, 1.4, 7.4, 0.6, { mat: 'planter', name: 'Terrace Planter' }));
  world.box(-35.6, 38, 2.2, 4.4, 1, { look: 'bikes' });
  world.quarter(-53, -53, 14, 2.8, N, { mat: 'concrete', name: 'North Coping' });
  world.quarter(-53, 57, 14, 2.8, S, { mat: 'concrete', name: 'South Coping' });
  world.ramp(-59.4, -10, 9, 4.8, 0, 1.6, W, { mat: 'concrete' });
  world.rail([-50, 0.62, 24], [-50, 0.62, 34], 'rail', 'Bike Rail');

  // --- East: the schoolyard behind its wall, then the car park -------------------
  world.quarter(54, -53, 11, 2.8, N, { mat: 'concrete', name: 'North Coping' });
  world.quarter(54, 57, 11, 2.8, S, { mat: 'concrete', name: 'South Coping' });
  world.pyramid(51, LINE, 8, 8, 1, 3, { mat: 'concrete' });
  [[13.6, 18], [38, 8]].forEach(([z, d]) => world.ledge(45.6, z, 0.9, d, 0.5, { mat: 'wall', name: 'Schoolyard Wall' }));
  world.box(40, 3.2, 0.3, 0.3, 4, { look: 'hoop' });
  [[-26.4, 0], [-13.6, 1], [9.2, 2]].forEach(([z, i]) => world.box(57.6, z, 4.4, 1.8, 1.4, { look: 'sedan', paint: i }));
  world.rail([47, 0.95, 43.2], [52.4, 0.95, 43.2], 'arm', 'Faculty Barrier');
  // Planting down the middle of the car park, and a skip for the old chairs.
  world.ledge(52, -10, 1.4, 14, 0.6, { mat: 'planter', name: 'Car Park Island' });
  world.box(41, -19.6, 4, 1.9, 1.2, { look: 'skip' });
  // --- South: the bus loop, and the island in the middle of it -------------------
  world.ramp(-6, 50, 4, 3.2, 0, 1.15, E, { mat: 'wood' });
  world.ramp(4, 50, 4, 3.2, 0, 1.15, W, { mat: 'wood' });
  world.gaps.push({
    id: 'bus', name: 'Missed the bus', points: 400, from: [-9, -4, 47, 53], minY: 0.6, to: [1, 12, 47, 53], maxY: 1.6,
  }, {
    id: 'bus', name: 'Missed the bus', points: 400, from: [2, 7, 47, 53], minY: 0.6, to: [-14, -3, 47, 53], maxY: 1.6,
  });
  world.ledge(24, 50, 12, 0.9, 0.5, { look: 'bench', railKind: 'bench', name: 'Bus Stop Bench' });
  world.box(-28, 46.6, 10.4, 2.5, 3, { look: 'bus' });

  // --- Trees -------------------------------------------------------------------
  // The oak was really three trees grown into one another, so it is here too.
  [[-0.5, 0.35, 0.3, 2.35], [0.65, 0.3, 2.5, 2.2], [0, -0.65, 4.4, 2.45]].forEach(([dx, dz, yaw, s]) => {
    world.props.push({
      kind: 'oak', x: ox + dx, z: oz + dz, s, yaw,
    });
  });
  const tree = (x, z, s, i) => {
    world.props.push({
      kind: 'oak', x, z, s, yaw: i * 2.1,
    });
    world.box(x, z, 0.9, 0.9, 5, { look: 'none', yaw: i });
  };
  [[-22, -48], [18, -48], [38, -47], [-42, 43], [22, 57]].forEach(([x, z], i) => tree(x, z, 1.05 + (i % 3) * 0.12, i));
  [[-46, -28], [-36.4, -52], [-45.4, 15.5], [42.4, -35.4], [56.6, 10], [56.6, -34], [14, 43.4], [-12, 43.4]].forEach(([x, z], i) => {
    world.props.push({
      kind: 'palm', x, z, s: 1 + (i % 3) * 0.1, yaw: i * 1.7,
    });
    world.box(x, z, 0.5, 0.5, 5, { look: 'none' });
  });
  [[-45.6, -19], [-45.6, -1], [-6, -37.5], [10, -37.5], [44.4, 3.4], [44.4, 41]].forEach(([x, z], i) => {
    world.props.push({
      kind: 'lamp', x, z, tone: i % 2,
    });
    world.box(x, z, 0.3, 0.3, 4, { look: 'none' });
  });
  return world;
}

function mask({
  rect, line, disc, GRASS, CONC, HERRING, BASKET, SLAB, SETTS, TAR, SHELL, TILE,
}) {
  rect(-75, -75, 75, 75, GRASS);
  rect(-62.6, -56.6, 60.6, 60.6, CONC);
  // 13th Street down the west side, the bus loop along the south.
  rect(-62.6, -56.6, -48.5, 60.6, TAR);
  rect(-48.5, 45, 46, 55, TAR);
  rect(17, 48.6, 31, 51.4, SLAB);
  // The corner with the college sign, and the front lawn with its walks.
  rect(-48.5, -56.6, -31, -33, SLAB);
  rect(-31, -53, 45, -33, CONC);
  rect(-30, -52, 44, -34, GRASS);
  rect(-30, -45.2, 44, -40.8, SLAB);
  rect(-30, -44.6, 44, -41.4, HERRING);
  rect(-2.6, -53, 6.6, -33, SLAB);
  rect(-2, -53, 6, -33, HERRING);
  disc(2, -43, 5.6, SLAB);
  rect(-34, -33, 49, -28, SLAB);
  // Coffee outside, then the terrace under the library windows.
  rect(-46.8, -20, -34, 1.4, BASKET);
  rect(-46.8, 1.4, -34, 2.6, SETTS);
  rect(-46.8, 2.6, -34, 42, SLAB);
  [15.5, 27, 33].forEach((z) => line([[-46.8, z], [-34, z]], 0.5, SETTS));
  // Blacktop for the schoolyard.
  rect(34, 2, 46.1, 42, TAR);
  // Courtyard: pale stone with beds round it, and brick walks from every door
  // to the ring round the oak. The straight one runs from Opus to Room 104.
  rect(-16, -20, 26, 20, SLAB);
  rect(-16, -12, 26, -8, HERRING);
  rect(0, -20, 4, 0, HERRING);
  rect(3, 2, 7, 20, HERRING);
  rect(4, 0, 26, 4, HERRING);
  rect(-16, 10, 4, 14, HERRING);
  disc(OAK[0], OAK[1], 11.2, HERRING);
  disc(OAK[0], OAK[1], 8.6, SHELL);
  disc(OAK[0], OAK[1], 6.6, GRASS);
  BEDS.forEach((bed) => rect(...bed, GRASS));
  // Glazed floors in the school.
  rect(-34, -28, 34, -20, TILE);
  rect(26, -20, 34, 20, TILE);
}

// Letters set round a circle, to be read from outside it.
const ring = (text, string, x, z, r, height, color, from = 0) => [...string].forEach((c, i) => {
  const a = from + (i / string.length) * Math.PI * 2;
  text(c, x + Math.sin(a) * r, z + Math.cos(a) * r, height, a, color);
});

// Everything indoors that is not tile, and what has been painted outside.
function paint(brush) {
  halls(brush);
  rooms(brush);
  library(brush);
  outside(brush);
}

// Terrazzo with a dark border and a yellow line down the middle, to keep to the
// right of.
function halls({
  g, rect, line, disc, text, X, L,
}) {
  const floor = (x0, z0, x1, z1, color, edge) => {
    rect(x0, z0, x1, z1, color);
    [[0.75, 0.3], [1.15, 0.08]].forEach(([in0, wide]) => {
      g.strokeStyle = edge;
      g.lineWidth = L(wide);
      g.strokeRect(X(x0 + in0), X(z0 + in0), L(x1 - x0 - in0 * 2), L(z1 - z0 - in0 * 2));
    });
  };
  floor(-34, -28, 34, -20, '#cdb58c', '#6d3a22');
  floor(26, -20, 34, 20, '#c3c2a0', '#2f5245');
  const joint = 'rgba(96,74,48,0.4)';
  for (let x = -26; x < 34; x += 4) line([[x, -26.8], [x, -21.2]], 0.05, joint);
  for (let z = -18; z < 20; z += 4) line([[27.2, z], [32.8, z]], 0.05, joint);
  line([[-27, -24], [-3.2, -24]], 0.13, '#c08a2c');
  line([[7.2, -24], [32.8, -24]], 0.13, '#c08a2c');
  text('WALK', -18, -25.4, 0.8, -Math.PI / 2, '#8a5526', '"Arial Black", Impact, sans-serif');
  text('WALK', 21.6, -22.4, 0.8, Math.PI / 2, '#8a5526', '"Arial Black", Impact, sans-serif');
  // The year they opened, where the front door meets the courtyard door.
  disc(2, -22.4, 1.9, '#2f5245');
  disc(2, -22.4, 1.66, '#cfa04a');
  disc(2, -22.4, 1.56, '#2f5245');
  ring(text, 'P. K. YONGE LABORATORY SCHOOL · ', 2, -22.4, 1.28, 0.26, '#e9d6a4');
  text('1934', 2, -22.4, 0.8, Math.PI, '#e9d6a4');
  // Green lozenges point the way down the east hall.
  for (let z = -16; z < 20; z += 4) {
    g.fillStyle = '#7d9a80';
    g.beginPath();
    [[30, z - 1.1], [30.7, z], [30, z + 1.1], [29.3, z]].forEach(([x, y]) => g.lineTo(X(x), X(y)));
    g.fill();
  }
}

function rooms({
  g, rect, line, disc, text, X, L,
}) {
  // Room 104: brown lino, polished along the way to the blackboard.
  rect(34, -18, 48, 2, '#8d7352');
  for (let x = 34; x < 48; x += 1) for (let z = -18; z < 2; z += 1) if ((x + z) % 2 === 0) rect(x, z, x + 1, z + 1, '#7b6247');
  // Opus: dark boards, worn pale between the street door and the courtyard.
  for (let z = -20; z < 0; z += 0.25) {
    const worn = Math.max(0, 1 - Math.abs(z + 10) / 2.6) * 34;
    const k = 74 + ((Math.abs(z * 4) * 7) % 11) * 2.4 + worn;
    rect(-34, z, -16, z + 0.25, `rgb(${k + 48},${k + 4},${k - 34})`);
    line([[-34, z], [-16, z]], 0.025, 'rgba(20,10,4,0.55)');
  }
  for (let x = -20.4; x < -16; x += 0.5) for (let z = -8; z < 0; z += 0.5) rect(x, z, x + 0.5, z + 0.5, Math.round(x * 2 + z * 2) % 2 ? '#d8c9a8' : '#3a302a');
  rect(-33.6, -18.4, -28.4, -13.4, '#7a2f24');
  g.strokeStyle = '#d9b36a';
  g.lineWidth = L(0.12);
  g.strokeRect(X(-33.3), X(-18.1), L(4.6), L(4.4));
  disc(-23, -4, 0.7, '#d9b36a');
  text('ORDER', -23.05, -4, 0.27, -Math.PI / 2, '#3a241a', '"Arial Black", Impact, sans-serif');
  // The children's corner: a carpet like a field, and the alphabet round a pond.
  rect(-34, 0, -16, 20, '#71865f');
  for (let i = 0; i < 90; i += 1) disc(-34 + ((i * 7.3) % 18), (i * 4.7) % 20, 0.12 + (i % 4) * 0.05, i % 2 ? '#7f946b' : '#647a55');
  disc(-25, 9, 5, '#a8451f');
  disc(-25, 9, 4.7, '#e4c98f');
  disc(-25, 9, 3.4, '#35606a');
  disc(-25, 9, 1.3, '#d99a34');
  for (let i = 0; i < 12; i += 1) line([[-25, 9], [-25 + Math.sin(i * 0.5236) * 2.3, 9 + Math.cos(i * 0.5236) * 2.3]], 0.14, '#d99a34');
  ring(text, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', -25, 9, 4.05, 0.8, '#7a2f24');
}

// Oak blocks, a long red runner from door to door, and a compass where it is
// crossed, under the globe.
function library({
  rect, line, disc, shape, text,
}) {
  rect(-34, 20, 34, 40, '#a37a4c');
  for (let x = -34; x < 34; x += 1) {
    for (let z = 20; z < 40; z += 1) {
      const k = (x * 7 + z * 13 + 900) % 5;
      rect(x, z, x + 1, z + 1, `rgb(${158 + k * 5},${116 + k * 4},${70 + k * 3})`);
      for (let i = 0; i < 4; i += 1) line((x + z) % 2 ? [[x + i / 4, z], [x + i / 4, z + 1]] : [[x, z + i / 4], [x + 1, z + i / 4]], 0.035, 'rgba(60,34,14,0.5)');
    }
  }
  const rug = (x0, z0, x1, z1, color, edge) => {
    rect(x0, z0, x1, z1, edge);
    rect(x0 + 0.16, z0 + 0.16, x1 - 0.16, z1 - 0.16, color);
    rect(x0 + 0.42, z0 + 0.42, x1 - 0.42, z1 - 0.42, edge);
    rect(x0 + 0.5, z0 + 0.5, x1 - 0.5, z1 - 0.5, color);
  };
  rug(-33.4, 26.6, 33.4, 31.4, '#6b2a25', '#c89a4e');
  rug(-17.4, 33.4, -3.6, 38, '#33505a', '#c89a4e');
  rug(12, 21.4, 25, 25.4, '#4d5f42', '#c89a4e');
  rug(11.8, 32.6, 28.2, 37.4, '#4d5f42', '#c89a4e');
  disc(1.6, 29, 4.6, '#c89a4e');
  disc(1.6, 29, 4.44, '#24424c');
  disc(1.6, 29, 3.3, '#c89a4e');
  disc(1.6, 29, 3.22, '#2d5560');
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const far = [3.1, 1.3, 2, 1.3][i % 4];
    const at = (b, r) => [1.6 + Math.sin(b) * r, 29 + Math.cos(b) * r];
    shape([at(a, far), at(a + 0.3, 0.55), at(a, 0)], '#e4c98f');
    shape([at(a, far), at(a - 0.3, 0.55), at(a, 0)], '#a8752e');
  }
  [['N', Math.PI], ['E', Math.PI / 2], ['S', 0], ['W', -Math.PI / 2]].forEach(([c, a]) => text(c, 1.6 + Math.sin(a) * 3.86, 29 + Math.cos(a) * 3.86, 0.8, a, '#e4c98f'));
}

function outside({
  g, rect, line, disc, shape, text, X, L,
}) {
  const chalk = 'rgba(238,232,214,0.9)';
  const yellow = '#d8a62c';
  // 13th Street, the crossing, and paint spilled from the tunnel on to it.
  [-55.25, -54.75].forEach((x) => line([[x, -50], [x, 54]], 0.14, yellow));
  for (let z = -14; z < -5; z += 1.2) rect(-62, z, -49, z + 0.6, chalk);
  line([[-48.4, -56], [-48.4, 45]], 0.22, '#a9a08c');
  const spill = ['#a8553a', '#4d6674', '#c79b43', '#7f8a52', '#b14a5f', '#e0d6bf'];
  for (let i = 0; i < 26; i += 1) disc(-61.6 + ((i * 7) % 13) * 0.62, -14 + ((i * 5) % 11) * 0.82, 0.16 + ((i * 3) % 5) * 0.11, spill[i % 6]);
  shape([[-62.6, -14.6], [-61.2, -14.6], [-61.2, -5.4], [-62.6, -5.4]], '#2a2c30');
  // The seal on the front walk.
  disc(2, -43, 3.4, '#5d3a2c');
  disc(2, -43, 3.2, '#cdbb96');
  disc(2, -43, 2.1, '#5d3a2c');
  disc(2, -43, 2, '#cdbb96');
  ring(text, 'COLLEGE OF EDUCATION · NORMAN HALL · ', 2, -43, 2.62, 0.62, '#5d3a2c');
  shape([[0.6, -42.1], [2, -42.5], [3.4, -42.1], [3.4, -43.8], [2, -44.2], [0.6, -43.8]], '#5d3a2c');
  line([[2, -42.5], [2, -44.2]], 0.08, '#cdbb96');
  // Round the oak.
  ring(text, 'SIT DOWN · LOOK UP · SIT DOWN · LOOK UP · ', OAK[0], OAK[1], 9.9, 0.95, '#e2d3ae');
  // The schoolyard: a court, four square, hopscotch, and a snake of letters.
  g.strokeStyle = chalk;
  g.lineWidth = L(0.1);
  g.beginPath();
  g.arc(X(40), X(8.6), L(1.8), 0, 7);
  g.stroke();
  [[[38.2, 2.4], [38.2, 8.6], [41.8, 8.6], [41.8, 2.4]], [[35.6, 2.4], [35.6, 6], [37, 9.4], [40, 10.6], [43, 9.4], [44.4, 6], [44.4, 2.4]]].forEach((p) => line(p, 0.1, chalk));
  [['#8f3f2a', 35.8, 14], ['#3f6470', 38, 14], ['#3f6470', 35.8, 16.2], ['#8f3f2a', 38, 16.2]].forEach(([c, x, z]) => rect(x, z, x + 2.2, z + 2.2, c));
  const hop = ['1', '2', '3', '45', '6', '78', '9'];
  hop.forEach((row, i) => [...row].forEach((c, k) => {
    const x = 42.6 + (row.length > 1 ? k * 0.9 - 0.45 : 0);
    const z = 21.4 - i * 0.95;
    rect(x - 0.42, z - 0.44, x + 0.42, z + 0.44, chalk);
    rect(x - 0.34, z - 0.36, x + 0.34, z + 0.36, ['#b14a5f', '#c79b43', '#4d6674'][(i + k) % 3]);
    text(c, x, z, 0.5, 0, '#f3ead2', '"Arial Black", Impact, sans-serif');
  }));
  const snake = Array.from({ length: 27 }, (_, i) => [36.2 + i * 0.33 + Math.sin(i * 0.7) * 0.2, 35.6 + Math.sin(i * 0.62) * 2.6]);
  line(snake, 1.05, '#7f8a52');
  snake.slice(0, 26).forEach(([x, z], i) => text(String.fromCharCode(65 + i), x, z, 0.62, 0, '#f3ead2', '"Arial Black", Impact, sans-serif'));
  disc(45, 34.4, 0.75, '#7f8a52');
  disc(45.2, 34.2, 0.14, '#1d1a16');
  // Bays in the car park, and the loop where the buses turn.
  const [from, to] = [-41.6, 47.4];
  for (let z = from; z < to; z += 3.2) if (Math.abs(z - 28) > 5) line([[55.4, z], [60.4, z]], 0.12, chalk);
  for (let z = 12.4; z < 22; z += 3.2) line([[46.1, z], [49.6, z]], 0.12, chalk);
  text('PERMIT ONLY', 51.6, -22, 1.3, Math.PI, yellow, '"Arial Black", Impact, sans-serif');
  text('ANY PERMIT BUT YOURS', 51.6, -20.4, 0.62, Math.PI, yellow, '"Arial Black", Impact, sans-serif');
  text('DEAN', 57.6, 4.4, 0.9, -Math.PI / 2, chalk, '"Arial Black", Impact, sans-serif');
  text('ASSOCIATE DEAN', 57.6, 14, 0.42, -Math.PI / 2, chalk, '"Arial Black", Impact, sans-serif');
  [[51.8, 12, 1], [51.8, 38, -1]].forEach(([x, z, k]) => shape([[x - 0.2, z - k * 1.6], [x + 0.2, z - k * 1.6], [x + 0.2, z], [x + 0.7, z], [x, z + k * 1.4], [x - 0.7, z], [x - 0.2, z]], chalk));
  [[56.8, -20.4], [58, 1.6], [57.2, 21], [47.6, 14.4]].forEach(([x, z], i) => disc(x, z, 0.3 + i * 0.09, 'rgba(40,34,28,0.35)'));
  for (let x = -44; x < 44; x += 5) line([[x, 53.6], [x + 2.5, 53.6]], 0.13, yellow);
  line([[-48, 45.25], [45.6, 45.25]], 0.2, yellow);
  text('BUS', 38, 47, 1.6, Math.PI / 2, chalk, '"Arial Black", Impact, sans-serif');
  // Skaters' chalk: the way over the kickers.
  [[-13, 1], [11, -1]].forEach(([x, k]) => line([[x - k * 1.2, 49.2], [x, 50], [x - k * 1.2, 50.8]], 0.18, 'rgba(224,150,120,0.9)'));
}

export const norman = {
  id: 'norman',
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  // Students on wheels: what they ride, the stops on their round, and how far along they start.
  traffic: [
    ['bike', [[-54, -50], [0, -52], [54, -50], [49.8, -10], [48, 20], [54, 53], [0, 54], [-50, 54], [-55, 20], [-55, -20]], 0],
    ['scooter', [[34, -38], [-36, -35], [-44, -50], [0, -54], [40, -50]], 0.3],
    ['board', [[-47.8, -32], [-47.8, 0], [-47.8, 40], [-54, 46], [-52, 6], [-54, -30]], 0.5],
    ['bike', [[56, 50], [54, 6], [54, -48], [0, -54], [-57, -52], [-58, 0], [-56, 56], [0, 57]], 0.6],
  ],
  people: {
    count: 36,
    spots: [
      [-4, -40, 'phone'], [-10, -44, 'talk'], [25, -42, 'phone'], [-38, -44, 'photo', -41, -41], [-4.6, -25.6, 'talk'], [-14, -25.6, 'phone'], [23.4, -26, 'read', 23.4, -28],
      [-24.6, -7, 'coffee', -21, -4], [-26.4, -7.2, 'talk'], [-18.4, -4, 'coffee', -21, -4], [-38, -17, 'coffee'], [-38, -3, 'talk'],
      [36, -5, 'read', 47, -10], [36.4, -15, 'phone', 47, -10], [-10, 11, 'read'], [8, -13, 'talk'], [18, 13, 'photo', 18, 20],
      [-3, 12, 'photo', 3, 0], [20, -2, 'talk'], [-22, 6, 'read'], [-28, 5, 'read'], [-20, 33, 'read'], [-9.4, 26.4, 'talk', -11, 28],
      [6, 37, 'phone'], [18, 31.6, 'read', 18, 35], [23, 25.6, 'read', 23, 28], [15, 21.8, 'photo', 17, 20], [6, 46.8, 'talk'],
      [28, 47.4, 'phone'], [-20, 43.6, 'phone', -28, 46], [40, 26, 'talk'], [37, 22, 'phone'], [52, 4, 'phone', 57, -13],
    ],
  },
  build,
  mask,
  paint,
  plants: () => [
    ...planting('azalea', [-31, -28.9], [-9, -28.9], 1.1),
    ...planting('azalea', [13.4, -28.9], [33, -28.9], 1.1),
    ...planting('azalea', [-33, 40.9], [-4, 40.9], 1.4),
    ...planting('azalea', [4, 40.9], [33, 40.9], 1.4),
    ...planting('palmetto', [-60, 63], [12, 63], 3),
    ...BEDS.flatMap(([x0, z0, x1, z1], i) => {
      const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
      const ends = x1 - x0 > z1 - z0 ? [[x0, z], [x1, z]] : [[x, z0], [x, z1]];
      return planting(i % 3 === 1 ? 'palmetto' : 'azalea', ...ends, i % 3 === 1 ? 1.5 : 1.1, 0, 0.8);
    }),
  ],
  dress,
  mirror: [0],
  tones: { SLAB: [1.07, 1, 0.9] },
  landmarks: ['shelf', 'lowShelf', 'openBook', 'chute', 'plank', 'stage', 'counter', 'bar', 'cafeTable', 'readingTable', 'desk', 'trophies', 'oakBench', 'collegeSign', 'bikes', 'hoop', 'sedan', 'skip', 'bus'],
  mood: {
    sun: [-0.62, 0.62, -0.4],
    below: 0x8a7763,
    air: 'leaf',
    grade: {
      shades: [0.004, -0.002, 0.008], lights: [0.016, 0.004, -0.016], punch: 0.24, color: 1.12,
    },
  },
  loading: 'Regrowing the oak',
  title: [2, 0, -40, Math.PI],
  treeline: [90, 92],
};
