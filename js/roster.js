// Who you can ride as, and how each of them handles. No drawing in here.

// Handling is a multiple of the gator's own, so all ones is how the gator rides:
// flat-out speed, how hard a kick shoves, how tight a bend, how high an ollie,
// how fast a spin, and how long a grind or a manual stays upright. `size` is
// how big the body is, and `reach` how far ahead its nose looks for walls.
export const STATS = ['top', 'kick', 'turn', 'pop', 'spin', 'steady'];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ride = (size = 1, own = {}) => ({
  top: 1, kick: 1, turn: 1, pop: 1, spin: 1, steady: 1, ...own, size, reach: clamp(size, 0.8, 1.2),
});
export const PLAIN = ride();

// A small alligator is nippy and light on its wheels. A big one takes a while to
// get going, and is then hard to stop or to knock off a rail.
export const sized = (size) => {
  const big = size - 1;
  return ride(size, {
    top: 1 + big * 0.16, kick: 1 - big * 0.3, turn: 1 - big * 0.26, pop: 1 - big * 0.1, spin: 1 - big * 0.32, steady: 1 + big * 0.5,
  });
};

// `kind` is a model in animals.js or 'gator'; `look` is a hide in rides.js.
export const ROSTER = [
  { id: 'gator', kind: 'gator', name: 'The Gator', role: 'Belly first, brakes never', tint: 'moss', ride: PLAIN },
  { id: 'chomp', kind: 'gator', look: 'moss', name: 'Lil Chomp', role: 'Hatched last spring', tint: 'mustard', ride: sized(0.62) },
  { id: 'drainpipe', kind: 'gator', look: 'mud', name: 'Drainpipe', role: 'Outgrew the pipe', tint: 'rust', ride: sized(1.25) },
  { id: 'tiny', kind: 'gator', look: 'dark', name: 'Tiny', role: 'Not tiny', tint: 'denim', ride: sized(1.5) },
  { id: 'duchess', kind: 'gator', look: 'croc', name: 'Duchess', role: 'Queen of the half pipe', tint: 'plum', ride: sized(1.1) },
  { id: 'red', kind: 'gator', look: 'rival', name: 'Big Red', role: 'Down from the prairie with a grudge', tint: 'rust', ride: sized(1.2) },
  { id: 'possum', kind: 'possum', name: 'Awesome Possum', role: 'Owns the bowl. Ask it', tint: 'pink', ride: ride(1.1) },
  { id: 'turtle', kind: 'turtle', name: 'Shell Shock', role: 'Lives on the vert ramp', tint: 'moss', ride: ride(1.1) },
  { id: 'armadillo', kind: 'armadillo', name: 'Dillo', role: 'Will grind anything', tint: 'mustard', ride: ride(1.05) },
  { id: 'iguana', kind: 'iguana', name: 'Iggy', role: 'All tail, no brakes', tint: 'denim', ride: ride(1) },
  { id: 'snake', kind: 'snake', name: 'Noodle', role: 'No legs. No problem', tint: 'pink', ride: ride(1) },
  { id: 'mine', kind: 'gator', name: 'Your gator', role: 'Built by you', tint: 'plum', ride: PLAIN },
];

export const rider = (id) => ROSTER.find((r) => r.id === id) || ROSTER[0];
