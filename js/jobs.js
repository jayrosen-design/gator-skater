// The animals of each map and the jobs they hand out. A job is either a set of
// things to fetch or a hard spot to reach, against its own clock.
const fetch = (kind, spots) => spots.map(([x, y, z]) => ({
  kind, x, y, z,
}));

export const JOBS = {
  campus: [
    {
      id: 'heron',
      name: 'Blue Heron',
      at: [-21, 0, -30.6, -2.5],
      label: 'Catch five fish for the heron',
      ask: 'I had five fish lined up for lunch. I blinked, and now they are all over the plaza. You have the speed. I have the patience. Deal?',
      thanks: 'Straight down the hatch!',
      time: 55,
      fetch: fetch('fish', [[-37, 1.5, -30], [-10.4, 1.7, -34.1], [-20, 1.7, -8.3], [12, 1.5, -15], [22.6, 1.9, -36.3]]),
    },
    {
      id: 'raccoon',
      name: 'Raccoon',
      at: [-49, 0, 27, 1.9],
      label: 'Find the raccoon’s six slices',
      ask: 'Somebody left out a whole pizza. Then the wind got it. Six slices, and one blew right to the top of that scaffolding. These paws do not do heights.',
      thanks: 'Best trash day ever!',
      time: 75,
      fetch: fetch('pizza', [[-45, 1.5, 34], [-24.4, 1.7, 27.6], [-46.6, 2.7, 8.6], [-50.4, 1.5, 14], [-28, 1.5, 34], [-56.5, 4.7, 7.4]]),
    },
    {
      id: 'crane',
      name: 'Sandhill Crane',
      at: [-15.4, 0, 60.4, 2.6],
      label: 'Sit with the crane’s egg',
      ask: 'My nest is on top of the big Turlington ramp. Lovely view, terrible parking. The egg has been alone all morning. Up the plank, jump the gap, and keep it company?',
      thanks: 'Still warm. Bless you!',
      time: 45,
      spot: [-46.5, 2.48, 68.9],
      goal: 'Nest',
      prop: 'nest',
    },
  ],
  stadium: [
    {
      id: 'crows',
      name: 'The Crows',
      at: [-19, 4, -61.6, 2.7],
      label: 'Round up six sets of keys for the crows',
      ask: 'Caw! Shiny! Six sets of keys went missing from the tailgate. We did not take them. We would just very much like to have them.',
      thanks: 'Shiny! Shiny! Shiny!',
      time: 70,
      fetch: fetch('keys', [[-28.4, 5.5, -60.6], [-34, 5.8, -64.6], [-50, 5.5, -46], [-54, 6, -36], [-54, 6, -20], [-49.6, 5.5, -10]]),
    },
    {
      id: 'elder',
      name: 'Big Gator',
      at: [-15, 0, -27, 2.75],
      label: 'Top the TV tower for the Big Gator',
      ask: 'Hrrrm. Little {pal}. In my day we finished practice on top of the TV tower, out in the west lot. Nobody has made that jump since. Show me you have the tail for it.',
      thanks: 'Hrrrm. You will do.',
      time: 80,
      spot: [-62, 7.6, 54.4],
      goal: 'TV tower',
    },
  ],
  norman: [
    {
      id: 'squirrel',
      name: 'Grey Squirrel',
      at: [-6.4, 0, -6, -2.6],
      label: 'Gather six acorns for the squirrel',
      ask: 'Out there, a hurricane took this oak in 2024. In here she still stands, and she is still dropping acorns. Find me six and we will plant the next one.',
      thanks: 'Now, where to bury them?',
      time: 60,
      fetch: fetch('acorn', [[-11, 1.5, -14.6], [2, 1.5, -23.4], [22, 1.5, -11], [14, 1.5, 14.6], [-8.4, 2.3, 8.6], [-12, 1.5, 15.6]]),
    },
    {
      id: 'hawk',
      name: 'Red-shouldered Hawk',
      at: [15, 0, -37, -2.4],
      label: 'Reach the hawk’s nest',
      ask: 'See the scaffolding on the front of the building? My nest is at the far end. I can fly there. I want to know if you can. Jump the gap, or ride the pipe across.',
      thanks: 'Not bad, for something with no feathers!',
      time: 45,
      spot: [15, 3.6, -30.3],
      goal: 'Nest',
      prop: 'nest',
    },
  ],
  lake: [
    {
      id: 'bat',
      name: 'Free-tailed Bat',
      at: [12.2, 0, -39.2, -0.5],
      label: 'Fetch six moths for the bat',
      ask: 'Evening. Do you know how many bugs I eat in a night? Neither do I. I lose count. The moths are thick around the lamps. Bring me six to start with.',
      thanks: 'Crunchy! What is for seconds?',
      time: 65,
      fetch: fetch('moth', [[9.6, 1.6, -25], [-16, 1.5, -26.6], [-22, 1.6, -25.2], [-44.4, 1.6, -36.6], [29.4, 1.6, -25.4], [44, 1.6, -26]]),
    },
    {
      id: 'turtle',
      name: 'Turtle',
      at: [-9, 0.5, 9.6, -2.4],
      label: 'Get to the turtle’s raft',
      ask: 'No hurry. I am on my way to my basking raft, out past the south dock. I should be there by Thursday. You could be there in a minute. Two jumps, water all round. Keep it warm for me?',
      thanks: 'See you Thursday!',
      time: 85,
      spot: [-16.4, 0.5, 27],
      goal: 'Raft',
    },
  ],
  museum: [
    {
      id: 'armadillo',
      name: 'Armadillo',
      at: [25.4, 0, -16.4, -1.2],
      label: 'Catch five beetles for the armadillo',
      ask: 'That big shell over there is my great, great, great (keep going) grandmother. Armor runs in the family. So do beetles, and a school group let five of them out. Help?',
      thanks: 'Grandma would be proud!',
      time: 65,
      fetch: fetch('beetle', [[24, 1.5, -0.4], [9, 1.5, -15], [-17.4, 1.5, -5], [14.6, 1.5, 17], [24.4, 1.5, 9]]),
    },
    {
      id: 'tortoise',
      name: 'Gopher Tortoise',
      at: [-53.4, 0, 33, 2.2],
      label: 'Reach the tortoise’s welcome mat',
      ask: 'I dig burrows. Hundreds of other animals move in, and not one pays rent. Now the movers have left my welcome mat on that far container. I do not climb. I do not jump. You see the problem.',
      thanks: 'Home is where the mat is!',
      time: 45,
      spot: [-59.4, 3.2, 57],
      goal: 'Welcome mat',
      prop: 'mat',
    },
  ],
  sewers: [
    {
      id: 'rat',
      name: 'Sewer Rat',
      at: [-19.4, 0, 12.6, 2.4],
      label: 'Find five lost rings for the rat',
      ask: 'Welcome to Lost Property. Everything that goes down a drain in this town comes to me. This week it was five gold rings, and then somebody pulled a plug. They are all over the tunnels. Find them and I will find the owners. Probably.',
      thanks: 'Finders keepers! I mean, thank you!',
      time: 65,
      fetch: fetch('ring', [[-30, 1.5, -3], [-39.6, 1.5, 3], [-40, 1.5, 33], [-17, 1.6, 33.2], [0, 1.5, 25]]),
    },
    {
      id: 'pale',
      name: 'Pale Gator',
      at: [19.6, 0, -11, -0.9],
      label: 'Reach the pale gator’s sunny ledge',
      ask: 'Somebody flushed me down here in 1974. Never seen the sun. But there is a ledge at the top of Pump Street, and at this time of day, one warm beam gets in. Climb up there, {pal}. Sit in it. Then come and tell me what warm is like.',
      thanks: 'So that is what warm looks like.',
      time: 60,
      spot: [51.9, 3.6, 3.2],
      goal: 'Sunny ledge',
    },
  ],
  depot: [
    {
      id: 'otter',
      name: 'River Otter',
      at: [-10.5, 0.5, 8.6, 2.6],
      label: 'Get past the broken boardwalk to the far dock',
      ask: 'Best sunbathing in Gainesville is that far dock, and I cannot get to it without getting wet. Yes, I am an otter. I just did my fur. You have wheels: jump the hole in the boardwalk, then sit out there and tell me it is as good as it looks.',
      thanks: 'It IS as good as it looks? I knew it!',
      time: 60,
      spot: [-2.4, 1.1, 17.4],
      goal: 'Far dock',
    },
    {
      id: 'spoonbill',
      name: 'Roseate Spoonbill',
      at: [44.6, 0, -7.4, -2.2],
      label: 'Bring the spoonbill five shrimp',
      ask: 'You think I was born this pink? It is the shrimp, darling. Five a day, or I fade to a sort of beige. Somebody dropped my lunch all round the pond. Fetch it before anyone sees me in pastels.',
      thanks: 'Oh, I can feel myself blushing already.',
      time: 65,
      fetch: fetch('shrimp', [[51.5, 1.4, -13], [34, 1.5, -24.8], [33, 2, 7.2], [47, 1.3, 13], [29, 2, 45]]),
    },
  ],
  possum: [
    {
      id: 'possum',
      name: 'Old Possum',
      at: [-35.2, 2.3, 18, 2],
      label: 'Jump up to the judges’ deck',
      ask: 'Forty years I have run this jam, and I have fainted at every one of them. Best seat is the judges’ deck. Nobody gets up there without jumping the gap. Do it, hold your pose, and I will have a word with the scoreboard.',
      thanks: 'I nearly passed out. That is my highest score.',
      time: 60,
      spot: [-44, 5.9, 12.6],
      goal: 'Judges’ deck',
    },
    {
      id: 'owl',
      name: 'Barred Owl',
      at: [-9.4, 2.3, -29.6, 0.5],
      label: 'Bring back five of the judge’s scorecards',
      ask: 'Who? Who? Who took my tens? The wind did, that is who. Five perfect scorecards, blown all over this park. Without them everybody gets a one. Including you.',
      thanks: 'Ten. Ten. Ten. Ten. And a very generous nine.',
      time: 65,
      fetch: fetch('card', [[-28, 1.4, -23], [-10, 3.7, -5], [0, 3.8, 25], [32.4, 3.8, -5], [17.6, 3.7, -15]]),
    },
  ],
};

// How far away you can be and still strike up a conversation.
export const EARSHOT = 5.5;

// Nobody skates through a heron.
const GIRTH = { elder: [2, 3.6], pale: [1.5, 2.6], crows: [1.5, 1.2] };
export const plantCast = (world) => JOBS[world.id].forEach(({ id, at: [x, y, z, yaw] }) => {
  const [w, d] = GIRTH[id] || [0.7, 0.7];
  world.box(x, z, w, d, y + 1.3, { yaw, look: 'none' });
});

export const reached = ({ spot }, sk) => (sk.mode === 'ground' || sk.mode === 'grind')
  && Math.hypot(sk.pos.x - spot[0], sk.pos.z - spot[2]) < 1.9 && Math.abs(sk.pos.y - spot[1]) < 0.6;
