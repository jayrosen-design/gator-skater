// What everybody says about whoever is on the board. Most lines do for anyone,
// with the right word filled in; some only make sense for one kind of animal.
const WORDS = {
  gator: { it: 'gator', formal: 'alligator', tag: 'swamp thing', pal: 'cousin' },
  possum: { it: 'possum', formal: 'marsupial', tag: 'trash cat', pal: 'whiskers' },
  turtle: { it: 'turtle', formal: 'tortoise', tag: 'helmet head', pal: 'shellback' },
  armadillo: { it: 'armadillo', formal: 'armored vehicle', tag: 'tin can', pal: 'tank' },
  iguana: { it: 'iguana', formal: 'lizard', tag: 'salad breath', pal: 'cousin' },
  snake: { it: 'snake', formal: 'serpent', tag: 'shoelace', pal: 'cousin' },
};

// 'That was {A}.' is 'That was AN IGUANA.' if that is what it was.
export const fill = (text, { kind }) => text.replace(/\{(\w+)\}/g, (all, key) => {
  const { it } = WORDS[kind];
  const word = { ...WORDS[kind], a: `${/^[aeiou]/.test(it) ? 'an' : 'a'} ${it}` }[key.toLowerCase()];
  return key === key.toUpperCase() ? word.toUpperCase() : word;
});

// Which of the special lines fit.
const sorts = ({ kind, size }) => {
  if (kind !== 'gator') return ['animal', kind];
  if (size >= 1.2) return ['big'];
  return [size < 0.8 ? 'little' : 'gator'];
};

// One line about something, out of `lines` for everybody and `own` for a few.
export const quip = (random, about, ride, lines, own = {}) => {
  const list = [lines, ...sorts(ride).map((sort) => own[sort])].flatMap((some) => (some && some[about]) || []);
  return fill(list[Math.floor(random() * list.length)], ride);
};
