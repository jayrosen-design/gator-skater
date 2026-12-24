// Where everything in the sewers is. The rules and the drawing both read this.
export const TALL = 8.5; // crown of the big tunnels
export const LOW = 6; // and of the short ones between them
export const HALL = 11; // the cistern
export const DEN = 4.4; // the locals' ceiling
export const KERB = 0.45; // too tall to roll over, easy to hop

// The cistern: an eight-sided island in a ring of water, with a bridge to each
// side of the hall. Half the ring is under gratings that you can ride over. The
// other half is two open pools, north-west and south-east, railed off but for a
// low lip to leap from. Distances are from the middle to a flat side.
export const ISLAND = 7.5;
export const SHORE = 10.4;
export const DECK = 0.45;
export const RIM = 0.95; // the lip of the island
export const RAIL = 0.85; // the railings round a pool, and those up on the island
export const HIGH = 1.15;
export const BRIDGE = 3.1; // half as wide as a bridge
export const SKIRT = 4.4; // how far out the bridges and gratings slope
export const LEAP = 4.4; // how wide the lips are
export const octagon = (x, z) => Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2);

// The canal: four open lengths, [x0, x1], with gratings and a way across between.
export const CANAL = [[-33, -21.5], [-15.5, -4], [4, 15.5], [21.5, 33]];
export const BANKS = [36.8, 39.2]; // its near and far sides

// Water you can hear and see but not fall into, under iron bars in the floor:
// between the lengths of the canal, on to the outfall, down both sides of the
// Spillway from the cistern, and in from the swamp. [x0, z0, x1, z1]
export const GRATED = [
  [-21, 36.8, -16, 39.2], [16, 36.8, 21, 39.2], [33.6, 37.65, 52.4, 38.35],
  [-7, 12.4, -6.2, 36.4], [6.2, 12.4, 7, 36.4], [-36.9, 7.6, -36.2, 12.4], [-36.9, 24.6, -36.2, 36.4],
];

export const isWater = (x, z) => {
  const ring = octagon(x, z);
  return (x * z > 0 && ring > ISLAND && ring < SHORE && Math.min(Math.abs(x), Math.abs(z)) > BRIDGE)
    || (z > BANKS[0] && z < BANKS[1] && CANAL.some(([a, b]) => x > a && x < b));
};

// Solid ground between the tunnels, as [x0, z0, x1, z1].
export const MASS = [
  [-36, -30, -8, -20], [-36, -20, -24, -7], [8, -30, 36, -20], [24, -20, 36, -7],
  [-36, 20, -8, 30], [-36, 7, -24, 20], [24, 7, 36, 20],
  // Round the den, which has a way in from the cistern and one from the canal.
  [8, 20, 11, 30], [29, 20, 36, 30], [11, 20, 12.5, 21], [22, 20, 29, 21], [11, 29, 14, 30], [26, 29, 29, 30],
];

// Vaulted lengths: [x0, z0, x1, z1, which way they run, where the arch springs, crown, zone].
export const VAULTS = [
  [-36, -48, -9, -30, 'x', 3.6, TALL, 'main'], [9, -48, 36, -30, 'x', 3.6, TALL, 'main'],
  [-36, 30, -9, 48, 'x', 3.6, TALL, 'canal'], [9, 30, 36, 48, 'x', 3.6, TALL, 'canal'],
  [-54, -30, -36, -7, 'z', 3.6, TALL, 'roots'], [-54, 7, -36, 30, 'z', 3.6, TALL, 'roots'],
  [36, -30, 54, -7, 'z', 3.6, TALL, 'pump'], [36, 7, 54, 30, 'z', 3.6, TALL, 'pump'],
  [-8, -30, 8, -20, 'z', 2.6, LOW, 'tile'], [-8, 20, 8, 30, 'z', 2.4, LOW, 'spill'],
  [-36, -7, -24, 7, 'x', 2.4, LOW, 'culvert'], [24, -7, 36, 7, 'x', 2.4, LOW, 'gallery'],
];

// Flat-topped chambers where they meet, and whose they are.
export const CHAMBERS = [
  [-54, -48, -36, -30, 'main'], [-9, -48, 9, -30, 'main'], [36, -48, 54, -30, 'main'], [-54, -7, -36, 7, 'roots'],
  [36, -7, 54, 7, 'pump'], [-54, 30, -36, 48, 'canal'], [-9, 30, 9, 48, 'canal'], [36, 30, 54, 48, 'outfall'],
];

// Eight columns hold up the lantern in the roof. They stand in the ring, clear of
// every way across it.
export const COLUMNS = [1, 3, 5, 7, 9, 11, 13, 15].map((k) => [Math.sin((k * Math.PI) / 8 + (k % 4 === 1 ? 0.02 : -0.02)) * 9.75, Math.cos((k * Math.PI) / 8 + (k % 4 === 1 ? 0.02 : -0.02)) * 9.75]);

// The big root goes through the whole hall, corner to corner: up out of the
// floor, over a grating, through the island and out again. [from, to] of each.
export const ROOTS = [[[-11.3, 0.5, 11.3], [-4, 1.05, 4]], [[4, 1.05, -4], [11.3, 0.5, -11.3]]];

// Banked corners, so that nobody loses their speed on the way round: the way
// each one faces out, and how high.
export const BERMS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
export const BERM = 1.7;
