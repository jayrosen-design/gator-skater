import { reached } from './jobs.js';

// The runs: where they start, what is scattered about, and what counts as done.
const put = (kind, spots) => spots.map(([x, y, z]) => ({
  kind, x, y, z,
}));
const spell = (word, spots) => word.split('').map((char, i) => ({
  kind: 'letter', char, slot: i, x: spots[i][0], y: spots[i][1], z: spots[i][2],
}));

export const JOB_TIME = 15; // seconds an errand puts back on the clock
export const JOB_POINTS = 3000;

// Whether a skater at `p` touches an item.
export const inReach = (item, p) => Math.hypot(item.x - p.x, item.z - p.z) <= 1.45 && Math.abs(item.y - p.y - 0.4) <= 1.35;

export const RUNS = [
  {
    id: 'library',
    map: 'campus',
    name: 'Library Run',
    place: 'Library West and the Plaza of the Americas',
    blurb: 'Ten books are overdue. Bring them all back.',
    time: 180,
    spawn: [-28.4, 1.5, -54.4, 0],
    prize: 'book',
    word: 'GATOR',
    items: [
      ...put('book', [
        [-28.4, 2.2, -43.2], // over the stairs
        [-54.2, 5.4, -51.2], // above the terrace quarter pipe
        [5.3, 1.6, -49], // access ramp
        [9.6, 4.3, -67], // above the book-drop quarter pipe
        [37, 1.8, -51.4], // Smathers stoop
        [-45, 2.9, -46.2], // terrace ledge
        [0, 2.7, -5], // plaza hub
        [20, 1.5, -8.3], // plaza wall
        [57.5, 4.4, -5], // above the east quarter pipe
        [-3.5, 2.1, 27.6], // between the kickers
      ]),
      ...spell('GATOR', [
        [0, 1.6, -36.7], // flat rail
        [-57.5, 4.4, -5], // above the west quarter pipe
        [-9, 2.9, -46.2], // terrace ledge
        [-20, 1.5, -1.7], // plaza wall
        [57.5, 2.2, -28], // east bank
      ]),
    ],
    goals: [
      {
        id: 'books', label: 'Return all 10 overdue books', type: 'all', kind: 'book',
      },
      { id: 'word', label: 'Spell GATOR', type: 'word' },
      {
        id: 'gap', label: 'Clear the library stair set', type: 'gap', gap: 'stairs',
      },
      {
        id: 'score1', label: 'Score 10,000 points', type: 'score', target: 10000,
      },
      {
        id: 'score2', label: 'Score 50,000 points', type: 'score', target: 50000,
      },
    ],
  },
  {
    id: 'tower',
    map: 'campus',
    name: 'Tower Run',
    place: 'Century Tower and Turlington Plaza',
    blurb: 'Ten letters, one tower, plenty of yellow steel.',
    time: 180,
    spawn: [16, 0, 29.5, -0.92],
    word: 'UNIVERSITY',
    items: spell('UNIVERSITY', [
      [0, 1.6, 44], // tower steps
      [-6.9, 1.7, 52], // tower base ledge
      [28, 1.6, 42.8], // auditorium stoop
      [47.5, 4.4, 43.9], // above the auditorium quarter pipe
      [-21, 2.6, 42], // planter hop
      [-41.7, 2, 48], // yellow beam
      [-38, 4.4, 67.5], // above the Turlington quarter pipe
      [-58.5, 4.4, 42], // above the Marston quarter pipe
      [-40, 1.6, 42], // flat rail
      [-26, 1.5, 58.5], // Turlington ledge
    ]),
    goals: [
      { id: 'word', label: 'Spell UNIVERSITY', type: 'word' },
      {
        id: 'beam', label: 'Grind the yellow beams', type: 'grind', kind: 'beam',
      },
      {
        id: 'gap', label: 'Clear the planter hop', type: 'gap', gap: 'planter',
      },
      {
        id: 'roll', label: 'Land a Death Roll', type: 'trick', trick: 'Death Roll',
      },
      {
        id: 'score1', label: 'Score 25,000 points', type: 'score', target: 25000,
      },
    ],
  },
  {
    id: 'stadium',
    map: 'stadium',
    name: 'The Swamp',
    place: 'Ben Hill Griffin Stadium',
    blurb: 'Drop down the tunnel onto the field, then skate the stands and the gates.',
    time: 180,
    spawn: [-12, 4, -66.5, 0],
    prize: 'football',
    word: 'SWAMP',
    items: [
      ...put('football', [
        [-12, 2.9, -50], // the tunnel
        [0, 2.9, 0], // midfield funbox
        [0, 4.4, 34.6], // through the south uprights
        [0, 4.4, -34.6], // through the north uprights
        [25, 3.6, 9], // east aisle rail
        [-25, 3.6, -26], // west aisle rail
        [39.9, 6.1, 17], // concession counter
        [4.6, 5.9, -65.6], // at the feet of the bronze gator
        [53.4, 8.3, -67.2], // above the north-east quarter pipe
        [-54, 6.9, 2.4], // over the cab of the truck
      ]),
      ...put('helmet', [
        [9.4, 1.2, 13.4], // among the tackling dummies
        [-35, 5.7, 44], // concourse bench
        [22, 5.2, 60], // outside the south gate
      ]),
      ...spell('SWAMP', [
        [-7.5, 6.3, 64.4], // over the cooler table
        [-39.9, 6.1, -17], // west counter
        [53.4, 6.3, 0], // east pyramid
        [-53.4, 8.3, 67.2], // above the south-west quarter pipe
        [14, 3.6, 43], // south aisle rail
      ]),
    ],
    goals: [
      {
        id: 'footballs', label: 'Recover all 10 footballs', type: 'all', kind: 'football',
      },
      {
        id: 'helmets', label: 'Find the 3 lost helmets', type: 'all', kind: 'helmet',
      },
      { id: 'word', label: 'Spell SWAMP', type: 'word' },
      {
        id: 'gap', label: 'Jump through the uprights', type: 'gap', gap: 'fieldgoal',
      },
      {
        id: 'rail', label: 'Grind an aisle rail in the stands', type: 'grind', rail: 'Aisle Rail',
      },
      {
        id: 'score1', label: 'Score 30,000 points', type: 'score', target: 30000,
      },
    ],
  },
  {
    id: 'norman',
    map: 'norman',
    name: 'Norman Hall',
    place: 'Norman Hall and the Education Library',
    blurb: 'Through the old school halls, the library and Opus, round the courtyard oak.',
    time: 180,
    spawn: [2, 0, -46, 0],
    prize: 'book',
    word: 'NORMAN',
    items: [
      ...put('book', [
        [2, 2.3, -30], // front steps
        [-29.6, 2.4, -24], // school stairs
        [14, 2.4, -24], // hallway rail
        [30.4, 2.3, 4], // east hall hump
        [38.4, 1.9, -5.2], // desks in Room 104
        [-20.6, 2.1, 4.6], // children's reading table
        [-11.6, 2.4, 28.4], // checkout desk
        [18, 2.1, 23.2], // map table
        [20, 1.3, 31.7], // between the shelves
        [-25, 3.4, 38], // above the book return
      ]),
      ...put('coffee', [
        [-21, 2.3, -5], // on the counter
        [-41.5, 2, -15.6], // patio table
        [-10, 1.7, -21.4], // hallway bench
      ]),
      ...spell('NORMAN', [
        [-2.8, 2.1, 6], // the oak's west limb
        [11.8, 2.1, -5.4], // the oak's east limb
        [-53, 4.6, -53.6], // above the 13th Street quarter pipe
        [51, 2.3, 28.4], // car park pyramid
        [-1, 2.4, 50], // between the kickers
        [-58.4, 2.6, -10], // bank by the tunnel
      ]),
    ],
    goals: [
      {
        id: 'books', label: 'Return all 10 library books', type: 'all', kind: 'book',
      },
      {
        id: 'coffee', label: 'Pick up 3 Opus coffees', type: 'all', kind: 'coffee',
      },
      { id: 'word', label: 'Spell NORMAN', type: 'word' },
      {
        id: 'oak', label: 'Grind a limb of the Norman Oak', type: 'grind', rail: 'Norman Oak',
      },
      {
        id: 'gap', label: 'Leap the Opus counter', type: 'gap', gap: 'counter',
      },
      {
        id: 'score1', label: 'Score 30,000 points', type: 'score', target: 30000,
      },
    ],
  },
  {
    id: 'lake',
    map: 'lake',
    name: 'Lake Alice',
    place: 'Lake Alice and the Bat House',
    blurb: 'Sunset. Skate the boardwalk while the bats pour out. Mind the locals.',
    time: 180,
    spawn: [0, 0, -27, Math.PI],
    prize: 'bat',
    word: 'ALICE',
    items: [
      ...put('bat', [
        [-24, 1.6, -50], // under the west bat house
        [0, 3.2, -59], // off the wooden ramp
        [22, 1.6, -50], // under the east bat house
        [-34, 2.1, -46.2], // field fence
        [-58.4, 4.2, -31.5], // above the west end of the road
        [16, 2, -31.4], // road ledge
        [-20.6, 2.5, 6.5], // platform rail
        [7.2, 2.2, 4], // first broken span
        [24, 2.3, 27], // overlook bench
        [-7.5, 2.2, 50], // over the log
      ]),
      ...spell('ALICE', [
        [-35, 1.9, 16.6], // west boardwalk
        [20.8, 2.2, 4], // second broken span
        [-4.2, 2.2, 19], // fallen cypress
        [59.9, 3.8, 24], // above the spillway
        [8, 4.2, 59.4], // above the trail quarter pipe
      ]),
    ],
    goals: [
      {
        id: 'bats', label: 'Catch up with all 10 bats', type: 'all', kind: 'bat',
      },
      { id: 'word', label: 'Spell ALICE', type: 'word' },
      {
        id: 'gap', label: 'Jump a broken boardwalk span', type: 'gap', gap: 'span',
      },
      {
        id: 'fence', label: 'Grind the bat field fence', type: 'grind', rail: 'Bat Field Fence',
      },
      {
        id: 'log', label: 'Grind the fallen cypress', type: 'grind', rail: 'Fallen Cypress',
      },
      {
        id: 'score1', label: 'Score 30,000 points', type: 'score', target: 30000,
      },
    ],
  },
  {
    id: 'museum',
    map: 'museum',
    name: 'Florida Museum',
    place: 'Florida Museum of Natural History',
    blurb: 'Ten butterflies are out of the rainforest. Fetch them from among the bones.',
    time: 180,
    spawn: [0, 0, -50, 0],
    prize: 'butterfly',
    word: 'FOSSIL',
    items: [
      ...put('butterfly', [
        [0, 1.7, -18.6], // in front of the mammoth
        [-9, 2.4, -24], // ticket desk
        [-27, 2.3, -5], // glass-bottom boat
        [-30.7, 2.3, 17], // on the snake
        [-10, 2, 12], // orchid bed
        [10, 2, 12], // orchid bed
        [-9.8, 2.2, 17.4], // fig root
        [0, 2.7, 25.8], // over the falls pool
        [31, 2.6, 12], // the chief's house
        [36.6, 2, 27], // dugout canoe
      ]),
      ...put('tooth', [
        [20.6, 1.5, -12], // in the jaws
        [27, 3.9, -28.8], // above the dig pit
        [34, 2.7, -12], // on the glyptodont
      ]),
      ...spell('FOSSIL', [
        [-25, 2.5, -38], // museum sign
        [50, 4.6, -58.6], // above the plaza quarter pipe
        [-28, 2.9, -28.6], // limestone lip
        [-51, 2.4, 20.6], // over the crate
        [51, 4.6, 58.6], // above the trail quarter pipe
        [0, 1.9, 46.2], // trail bench
      ]),
    ],
    goals: [
      {
        id: 'butterflies', label: 'Catch all 10 butterflies', type: 'all', kind: 'butterfly',
      },
      {
        id: 'teeth', label: 'Find 3 megalodon teeth', type: 'all', kind: 'tooth',
      },
      { id: 'word', label: 'Spell FOSSIL', type: 'word' },
      {
        id: 'gap', label: 'Jump through the megalodon jaws', type: 'gap', gap: 'jaws',
      },
      {
        id: 'snake', label: 'Grind the Titanoboa', type: 'grind', rail: 'Titanoboa',
      },
      {
        id: 'score1', label: 'Score 30,000 points', type: 'score', target: 30000,
      },
    ],
  },
  {
    id: 'sewers',
    map: 'sewers',
    name: 'The Sewers',
    place: 'Under everything',
    blurb: 'Half pipes, slime and long green pipes. Eight rubber ducks went down the plughole. Go and get them.',
    time: 180,
    spawn: [0, 0, -28, 0],
    prize: 'duck',
    word: 'SEWER',
    items: [
      ...put('duck', [
        [-7.6, 1.8, 7.6], // on the big root, over the grating
        [-22.5, 4.1, -46.1], // above the Main Line half pipe
        [22.5, 4.5, -32.2], // above the deep end
        [-43.6, 2.3, -18.5], // on the hump in the Roots
        [-18.5, 2.3, 38], // under an arch of the canal pipe
        [18.5, 2.3, 38], // under another
        [43, 2.4, -18.5], // between the pump kickers
        [6.4, 2.4, 6.4], // over the green pool
      ]),
      ...spell('SEWER', [
        [16, 3.7, -18.3], // above the cistern coping
        [-52.3, 3.7, -18.5], // above the root coping
        [-44.2, 2.1, 18.6], // cypress root
        [22.5, 3.7, 46.3], // above the canal coping
        [47.6, 1.8, -18.5], // pump pipe
      ]),
    ],
    goals: [
      {
        id: 'ducks', label: 'Round up all 8 rubber ducks', type: 'all', kind: 'duck',
      },
      { id: 'word', label: 'Spell SEWER', type: 'word' },
      {
        id: 'gap', label: 'Jump the green pool', type: 'gap', gap: 'pool',
      },
      {
        id: 'root', label: 'Grind the Big Root', type: 'grind', rail: 'The Big Root',
      },
      {
        id: 'pipe', label: 'Grind a canal pipe', type: 'grind', rail: 'Canal Pipe',
      },
      {
        id: 'score1', label: 'Score 30,000 points', type: 'score', target: 30000,
      },
    ],
  },
  {
    id: 'depot',
    map: 'depot',
    name: 'Depot Park',
    place: 'Depot Park and the big pond',
    blurb: 'The last train left decades ago and forgot its lanterns. Round the pond, over the boardwalk, all aboard.',
    time: 180,
    spawn: [-54, 0, -26, Math.PI / 2],
    prize: 'lantern',
    word: 'TRAIN',
    items: [
      ...put('lantern', [
        [-31, 2.2, -42], // on the loading dock
        [-0.5, 2.4, -33.4], // on the flatcar
        [-7, 3.8, -50.6], // in the castle tower
        [38, 2.2, -40.8], // at the museum door
        [10.4, 1.9, 5.5], // on the boardwalk, before the gap
        [30, 1.9, 5.5], // and after it
        [-4, 2.3, -10], // on the fallen pine
        [-15.8, 2.3, 21], // boardwalk rail
        [-29, 2.1, 45], // rail trail hump
        [30, 2, 49.6], // trail fence
      ]),
      ...spell('TRAIN', [
        [-46, 1.6, -46.5],
        [-17, 2.2, -30.6],
        [57.8, 3.2, -13], // above the grotto coping
        [55.6, 3.4, 45], // above the trail coping
        [-55.6, 3.4, 45],
      ]),
    ],
    goals: [
      {
        id: 'lanterns', label: 'Find all 10 railroad lanterns', type: 'all', kind: 'lantern',
      },
      { id: 'word', label: 'Spell TRAIN', type: 'word' },
      {
        id: 'gap', label: 'Jump the broken boardwalk', type: 'gap', gap: 'boards',
      },
      {
        id: 'pine', label: 'Grind the Fallen Pine', type: 'grind', rail: 'Fallen Pine',
      },
      {
        id: 'car', label: 'Jump from the boxcar to the caboose', type: 'gap', gap: 'climb',
      },
      {
        id: 'score1', label: 'Score 30,000 points', type: 'score', target: 30000,
      },
    ],
  },
  {
    id: 'jam',
    map: 'possum',
    name: 'Possum Creek',
    place: 'Possum Creek Skatepark, jam night',
    blurb: 'Three minutes, four rivals, one scoreboard. The locals have had all year to get ready, and none of them has a job.',
    time: 180,
    spawn: [0, 3.5, 9.4, Math.PI], // on the start ramp
    prize: 'popcorn',
    word: 'POSSUM',
    items: [
      ...put('popcorn', [
        [-28, 3.9, -31.2], // above the deep end
        [-36.2, 3.9, -20], // above the deep end
        [24, 4.9, -24.7], // six set rail
        [24, 4.7, -8.6], // hip rail
        [0, 4.9, -8], // fun box rail
        [-11, 7.3, 25], // above the vert
        [11, 7.3, 25], // above the vert
        [0, 4.1, -36.9], // front row rail
      ]),
      ...spell('POSSUM', [
        [14, 3.7, -15], // flat bar
        [34.4, 3.9, -14.6], // manual pad
        [-26, 4.2, 12], // over the middle of the pump line
        [-1, 6.1, -32], // above the judges' coping
        [42.1, 4.1, -2], // front row rail
        [-44, 6.6, 22.6], // first deck of the climb
      ]),
    ],
    goals: [
      { id: 'win', label: 'Win the skate jam', type: 'place' },
      {
        id: 'popcorn', label: 'Catch all 8 boxes of popcorn', type: 'all', kind: 'popcorn',
      },
      { id: 'word', label: 'Spell POSSUM', type: 'word' },
      {
        id: 'gap', label: 'Clear the six set', type: 'gap', gap: 'six',
      },
      {
        id: 'hubba', label: 'Grind a Hubba Ledge', type: 'grind', rail: 'Hubba Ledge',
      },
      {
        id: 'score1', label: 'Score 40,000 points', type: 'score', target: 40000,
      },
    ],
  },
];

// The run to start on arriving at a map: the first with something left to do.
export const nextRun = (map, save) => {
  const here = RUNS.filter((r) => r.map === map);
  return here.find((r) => save.done(r).length < r.goals.length) || here[0];
};

// The same place with no clock and no goals.
export const freeSkate = (run) => ({
  ...run, time: Infinity, goals: [], free: true,
});

const KEY = 'gator-skater-v1';
const OLD_KEY = 'gator-grind-v1'; // the game's first name; its saves still count

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY)) || {};
  } catch {
    return {};
  }
};

export class Save {
  constructor() {
    this.data = {
      best: {}, goals: {}, jobs: {}, settings: { music: true, sound: true }, skater: 'gator', mine: null, ...read(),
    };
  }

  write() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // Private windows may refuse storage; the game still plays.
    }
  }

  done(run) {
    return this.data.goals[run.id] || [];
  }

  complete(run, goal) {
    const list = this.done(run);
    if (!list.includes(goal.id)) this.data.goals[run.id] = [...list, goal.id];
    this.write();
  }

  // Animals helped on a map, ever.
  helped(map) {
    return this.data.jobs[map] || [];
  }

  help(map, id) {
    const list = this.helped(map);
    if (!list.includes(id)) this.data.jobs[map] = [...list, id];
    this.write();
  }

  record(run, score) {
    if (run.free) return false;
    const best = this.data.best[run.id] || 0;
    if (score > best) {
      this.data.best[run.id] = score;
      this.write();
    }
    return score > best;
  }
}

// One attempt at a run: the clock, the pickups and the goal checks.
export class Session {
  constructor(run, save) {
    this.run = run;
    this.save = save;
    this.timeLeft = run.time;
    this.over = false;
    this.place = 0; // where you stand, if this is a contest
    this.letters = new Set();
    this.fresh = [];
    this.job = null; // the errand in hand, with its own clock
    this.jobLeft = 0;
    this.jobFound = 0;
    this.helped = new Set();
    this.found = {};
    this.totals = {};
    run.items.filter((i) => i.kind !== 'letter').forEach(({ kind }) => {
      this.found[kind] = 0;
      this.totals[kind] = (this.totals[kind] || 0) + 1;
    });
  }

  pickUp(item) {
    if (item.kind === 'letter') this.letters.add(item.slot);
    else this.found[item.kind] += 1;
  }

  accept(job) {
    this.job = job;
    this.jobLeft = job.time;
    this.jobFound = 0;
  }

  // The run clock waits while an errand is under way. Returns how it ended.
  errand(dt, sk) {
    const { job } = this;
    if (!job) return null;
    if (job.fetch ? this.jobFound === job.fetch.length : reached(job, sk)) {
      this.job = null;
      this.helped.add(job.id);
      this.save.help(this.run.map, job.id);
      this.timeLeft += JOB_TIME;
      return { type: 'helped', job };
    }
    this.jobLeft = Math.max(0, this.jobLeft - dt);
    if (this.jobLeft > 0) return null;
    this.job = null;
    return { type: 'late', job };
  }

  // Finishes when the clock is out and the last combo has been settled.
  tick(dt, sk) {
    if (this.over || this.job) return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft === 0 && sk.combo.length === 0 && sk.mode === 'ground') this.over = true;
  }

  // Goals reached this frame that this player had never finished before.
  check(sk, events) {
    const done = this.save.done(this.run);
    const met = this.run.goals.filter((g) => {
      if (done.includes(g.id)) return false;
      if (g.type === 'all') return this.found[g.kind] === this.totals[g.kind];
      if (g.type === 'word') return this.letters.size === this.run.word.length;
      if (g.type === 'score') return sk.score >= g.target;
      if (g.type === 'place') return this.over && this.place === 1;
      return events.some((e) => (g.type === 'gap' && e.type === 'gap' && e.id === g.gap)
        || (g.type === 'grind' && e.type === 'grind' && (e.kind === g.kind || e.name === g.rail))
        || (g.type === 'trick' && e.type === 'bank' && e.names.some((n) => n.includes(g.trick))));
    });
    met.forEach((g) => {
      this.fresh.push(g.id);
      this.save.complete(this.run, g);
    });
    return met;
  }
}
