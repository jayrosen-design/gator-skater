// Who you can ride as, and how each of them handles. No drawing in here.

// Handling is a multiple of the gator's own, so all ones is how the gator rides:
// flat-out speed, how hard a kick shoves, how tight a bend, how high an ollie,
// how fast a spin, and how long a grind or a manual stays upright. `kind` is what
// sort of animal it is, `size` how big the body is, and `reach` how far ahead its
// nose looks for walls.
export const STATS = ['top', 'kick', 'turn', 'pop', 'spin', 'steady'];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ride = (kind, size = 1, own = {}) => ({
  top: 1, kick: 1, turn: 1, pop: 1, spin: 1, steady: 1, ...own, kind, size, reach: clamp(size, 0.8, 1.2),
});
export const PLAIN = ride('gator');

// A small alligator is nippy and light on its wheels. A big one takes a while to
// get going, and is then hard to stop or to knock off a rail.
export const sized = (size) => {
  const big = size - 1;
  return ride('gator', size, {
    top: 1 + big * 0.12, kick: 1 - big * 0.3, turn: 1 - big * 0.26, pop: 1 - big * 0.1, spin: 1 - big * 0.32, steady: 1 + big * 0.5,
  });
};

// The small animals, each with something it is best at and something it is not:
// the possum is the all-rounder who goes up, the turtle is slow to start or turn
// but then nothing stops it, the armadillo is built for rails, the iguana is quick
// off the mark and all nerves, and the snake turns on nothing at all but has
// nothing to kick with.
const POSSUM = ride('possum', 1.1, {
  kick: 0.96, pop: 1.1, spin: 1.06, steady: 0.88,
});
const TURTLE = ride('turtle', 1.1, {
  top: 1.1, kick: 0.88, turn: 0.84, pop: 1.02, spin: 0.88, steady: 1.25,
});
const ARMADILLO = ride('armadillo', 1.05, {
  top: 0.97, kick: 1.08, turn: 0.95, pop: 0.95, spin: 0.9, steady: 1.4,
});
const IGUANA = ride('iguana', 1, {
  top: 1.05, kick: 1.12, turn: 1.14, pop: 0.95, spin: 1.12, steady: 0.8,
});
const SNAKE = ride('snake', 1, {
  top: 0.96, kick: 0.84, turn: 1.3, spin: 1.04, steady: 1.4,
});

// `kind` is a model in animals.js or 'gator'; `look` is a hide in rides.js. `role`
// goes under the name, and `story` is for whoever stops to read it.
export const ROSTER = [
  {
    id: 'gator', kind: 'gator', name: 'The Gator', role: 'Belly first, brakes never', tint: 'moss', ride: PLAIN,
    story: 'Found a skateboard one morning and has not walked anywhere since. Wanted on campus for questioning, and for autographs.',
  },
  {
    id: 'chomp', kind: 'gator', look: 'moss', name: 'Lil Chomp', role: 'Hatched last spring', tint: 'pink', ride: sized(0.62),
    story: 'Learned to skate before learning to swim. Spins like a bottle cap, weighs about as much, and is not tired, you are tired.',
  },
  {
    id: 'drainpipe', kind: 'gator', look: 'mud', name: 'Drainpipe', role: 'Outgrew the bathtub', tint: 'mustard', ride: sized(1.25),
    story: 'Was flushed as a baby and took it personally. Runs the half pipe on Main Line, where nobody has asked for a turn since.',
  },
  {
    id: 'tiny', kind: 'gator', look: 'dark', name: 'Tiny', role: 'Not tiny', tint: 'rust', ride: sized(1.5),
    story: 'Takes a whole parking lot to get going and another one to stop. The name was a joke. Nobody has explained it to Tiny.',
  },
  {
    id: 'duchess', kind: 'gator', look: 'croc', name: 'Duchess', role: 'Royalty. Do not check', tint: 'plum', ride: sized(1.1),
    story: 'Claims to be a crocodile from an old family. Skates the sewer half pipe like a ballroom, and expects you to clap.',
  },
  {
    id: 'red', kind: 'gator', look: 'rival', name: 'Big Red', role: 'Here about a grudge', tint: 'denim', ride: sized(1.2),
    story: 'Came down from Paynes Prairie with a bigger board and a grudge. The board is fine. The grudge is about a sandwich.',
  },
  {
    id: 'possum', kind: 'possum', name: 'Awesome Possum', role: 'Owns the bowl. Just ask', tint: 'pink', ride: POSSUM,
    story: 'Goes higher than anyone and has never learned to come down. Slams are not slams, they are playing dead, and it is on purpose.',
  },
  {
    id: 'turtle', kind: 'turtle', name: 'Shell Shock', role: 'Wins the race. Eventually', tint: 'rust', ride: TURTLE,
    story: 'Has not left the vert ramp since spring. Slow to start and slower to turn, but once rolling, nobody passes. The hare never writes.',
  },
  {
    id: 'armadillo', kind: 'armadillo', name: 'Dillo', role: 'Will grind anything', tint: 'denim', ride: ARMADILLO,
    story: 'Born in armor and has been wearing it down on handrails ever since. Give Dillo a long enough ledge and you can go home.',
  },
  {
    id: 'iguana', kind: 'iguana', name: 'Iggy', role: 'All tail, no patience', tint: 'plum', ride: IGUANA,
    story: 'Somebody’s ex-pet, and you can see why. Off the line before you have finished saying go, and off the rail just as quickly.',
  },
  {
    id: 'snake', kind: 'snake', name: 'Noodle', role: 'No legs. No problem', tint: 'moss', ride: SNAKE,
    story: 'A corn snake who turns on a dime and has nothing to push with. How Noodle ollies is between Noodle and the board.',
  },
  {
    id: 'mine', kind: 'gator', name: 'Your gator', role: 'Built by you', tint: 'mustard', ride: PLAIN,
    story: 'Put together out of a parts bin by somebody with taste. If the legs do not match, that was a decision, and it was yours.',
  },
];

export const rider = (id) => ROSTER.find((r) => r.id === id) || ROSTER[0];
