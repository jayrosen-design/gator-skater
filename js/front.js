// The front of the game: title screen, spot select, who skates, the crew, how to skate.
import { CREW } from './crew.js';
import {
  CONTROLS, make, number, steer,
} from './hud.js';
import { JOBS } from './jobs.js';
import {
  NAME_LENGTH, SLOTS, recipe, surprise,
} from './parts.js';
import { chosen } from './player.js';
import { ROSTER, STATS, rider } from './roster.js';
import {
  JOB_POINTS, JOB_TIME, RUNS, freeSkate, nextRun,
} from './runs.js';
import { DEATH_ROLL, FLIPS, GRABS } from './skater.js';
import { PLACES, WAYS } from './ways.js';

// The trailers: file name, and what the button says.
const FILMS = [['everybody-rides', 'Everybody rides'], ['trailer', 'From the lake'], ['one-shot-left', 'One shot left'], ['overdue', 'Overdue']];
const TABS = [['map', 'Map'], ['spots', 'Spots'], ['skaters', 'Skaters'], ['crew', 'Crew'], ['skills', 'How to']];
const LIVE = ['skaters', 'garage']; // pages with somebody real behind them
export const HANDLING = {
  top: 'Speed', kick: 'Push', turn: 'Turn', pop: 'Pop', spin: 'Spin', steady: 'Balance',
};
// For anybody without a keyboard, or without an idea.
export const NAMES = ['Chomp', 'Bitey', 'Kevin', 'Lunchbox', 'Sir Snaps', 'Mudflap', 'Toothache', 'Gnasher', 'No Refunds', 'Pancake', 'Swamp Mom', 'Bad Idea', 'Doug', 'Crouton', 'Ex-Handbag', 'Wheelie Bin'];
const TINTS = {
  library: 'pink', tower: 'mustard', stadium: 'moss', norman: 'rust', lake: 'plum', museum: 'denim', sewers: 'moss', depot: 'rust', jam: 'pink',
};
const DEVICES = [['keys', 'Keyboard'], ['pad', 'Controller'], ['touch', 'Touch']];
const PROMPTS = {
  keys: { home: 'Arrows, then Enter', rest: 'Q and E flip pages. Esc goes back', live: 'Drag to turn it round. Q and E flip pages. Esc goes back' },
  pad: { home: 'D-pad, then the bottom button', rest: 'Bumpers flip pages. Right button goes back', live: 'Right stick turns it round. Bumpers flip pages. Right button goes back' },
  touch: { home: '', rest: '', live: '' },
};
const RULES = [
  ['String it together', 'Points add up while the combo lasts, then multiply by the number of tricks in it.'],
  ['Mix it up', 'The same trick twice in one combo pays less each time.'],
  ['Keep it alive', 'Hold grind as you land for a manual. Roll to the next ramp or rail with the combo still running.'],
  ['Land it', 'Hit the ground mid-trick and you lose the lot. Let go of a grab before you touch down.'],
];

const DOORS = {
  manhole: 'Manhole', shaft: 'Shaft up', fence: 'Hole in the fence', pipe: 'Outfall pipe',
};

const button = (className, fn, ...children) => {
  const b = make('button', className);
  b.type = 'button';
  b.append(...children);
  b.addEventListener('click', fn);
  return b;
};
const picture = (name, className = '', alt = '') => {
  const img = make('img', className);
  img.src = `img/${name}.webp`;
  img.alt = alt;
  img.decoding = 'async';
  return img;
};

// The lines on the map: roads, water, holes in fences, and the pipes that run
// under all of it. Drawn from the same list of doors the levels use.
function chart() {
  const seen = new Set();
  const lines = Object.entries(WAYS).flatMap(([from, doors]) => doors.map(({ to }) => {
    const ends = [from, to].sort();
    const key = ends.join(' ');
    if (seen.has(key)) return '';
    seen.add(key);
    const [[ax, ay], [bx, by]] = ends.map((id) => PLACES[id].at);
    const bend = ((ax * 7 + by * 3) % 5) * 9 - 18; // no two quite straight
    const [mx, my] = [(ax + bx) / 2 + (by - ay) * 0.12 + bend, (ay + by) / 2 - (bx - ax) * 0.06 + bend];
    const d = `M${ax} ${ay}Q${mx.toFixed(0)} ${my.toFixed(0)} ${bx} ${by}`;
    const pipe = ends.includes('sewers');
    return `<g class="${pipe ? 'drain' : 'path'}" data-ends="${key}"><path d="${d}"/><path d="${d}"/></g>`;
  }));
  return `<svg viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
    <path class="wet" d="M286 402q30-52 96-46t112 30q22 44-38 66t-112 8-58-58zM790 494q52-22 104-6t34 52-88 34-74-38 24-42z"/>
    <path class="road" d="M-20 268Q240 236 520 300T1020 300M500 -20Q540 180 512 300T500 640M-20 560Q300 520 506 560T1020 596M716 -20Q742 140 734 306T716 640"/>
    ${lines.join('')}
  </svg><p class="key"><b>Holes in fences</b><i>Sewer pipes</i></p>`;
}

export class Front {
  constructor(game) {
    this.game = game;
    this.el = document.getElementById('front');
    this.screen = this.el.querySelector('.screen');
    this.scene = this.el.querySelector('.scene');
    this.prompt = this.el.querySelector('.prompt');
    this.at = 'home';
    [this.run] = RUNS;
    [this.who] = CREW;
    this.tabs = TABS.map(([to, label]) => button('tab', () => this.go(to), label));
    this.el.querySelector('nav').append(button('exit', () => this.back(), 'Back'), ...this.tabs);
  }

  // Whether the level behind is completely hidden.
  get covered() {
    return this.at !== 'home';
  }

  // And whether that is because the garage is in front of it.
  get live() {
    return LIVE.includes(this.at);
  }

  get hint() {
    return PROMPTS[this.device][(this.at === 'home' && 'home') || (this.live ? 'live' : 'rest')];
  }

  setDevice(device) {
    this.device = device;
    this.manual = device;
    this.prompt.textContent = this.hint;
    if (this.at === 'skills' && !this.el.hidden) this.go('skills');
  }

  open(at) {
    this.el.hidden = false;
    this.go(at);
  }

  close() {
    if (this.at === 'garage') this.dress();
    this.el.hidden = true;
  }

  // Back in the level, the player's own gator may have a new hat on.
  dress() {
    if (this.game.save.data.skater === 'mine') this.game.mount();
  }

  // The garage is a room off some other page. Everything else is off the title screen.
  back() {
    this.go(this.at === 'garage' ? this.door : 'home');
  }

  go(at) {
    const turned = this.at !== at;
    if (turned) {
      this.game.sound.play({ type: at === 'home' ? 'back' : 'page' });
      const from = this.at === 'garage' ? this.door : this.at;
      if (this.at === 'garage') this.dress();
      // Whoever was on show as you left the page is who you ride.
      if (this.at === 'skaters' && (this.rider.id !== 'mine' || this.game.save.data.mine)) this.choose(this.rider.id);
      if (at === 'garage') this.door = from;
      else if (at === 'skaters' && from !== 'skaters') {
        this.from = from;
        this.rider = rider(this.game.save.data.skater);
      }
    }
    this.at = at;
    this.el.dataset.at = at;
    this.el.classList.toggle('live', this.live);
    this.tabs.forEach((b, i) => {
      if (TABS[i][0] === (at === 'garage' ? 'skaters' : at)) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    this.prompt.textContent = this.hint;
    this.screen.className = `screen ${at}`;
    this.scene.style.backgroundImage = ''; // the last page's poster, which would hide a live one
    this.screen.replaceChildren(...this[at]());
    const tile = this.screen.querySelector('.tile[aria-pressed=true]');
    if (tile) tile.pick();
    this.screen.querySelectorAll('.picks [aria-pressed=true]').forEach((b) => this.reach(b));
    if (turned && this.screen.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.screen.animate([{ transform: 'translateX(36px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 190, easing: 'cubic-bezier(.2,.8,.3,1)' });
    }
    if (this.device !== 'touch') this.focus(false);
  }

  // Puts the focus where a player would want to start.
  focus(focusVisible) {
    const b = this.screen.querySelector('[aria-pressed=true], .item') || this.screen.querySelector('.big') || this.tabs[0];
    b.focus({ preventScroll: true, focusVisible });
  }

  act(action) {
    const at = TABS.findIndex(([id]) => id === (this.at === 'garage' ? 'skaters' : this.at));
    if (action === 'back') {
      if (this.at !== 'home') this.back();
    } else if (action === 'prev' || action === 'next') {
      const from = at < 0 && action === 'prev' ? 0 : at; // from a page with no tab, start at either end
      if (this.at !== 'home') this.go(TABS[(from + (action === 'next' ? 1 : -1) + TABS.length) % TABS.length][0]);
    } else if (action === 'go' || action === 'start') {
      const here = document.activeElement;
      // Nobody types on a controller: the button by the name has some ready.
      if (this.el.contains(here)) (here.matches('input') ? here.nextElementSibling : here).click();
      else this.focus(true);
    } else {
      // Between the strip and the rest, go where it matters: the chosen tile, or the way in.
      const strip = this.screen.querySelector('.strip');
      const inside = strip && strip.contains(document.activeElement);
      if (strip && action === 'down' && !inside) {
        this.focus(true);
        return;
      }
      const way = this.screen.querySelector('.big, .alt');
      if (inside && action === 'up' && way) {
        way.focus({ focusVisible: true });
        return;
      }
      const to = this.step(action);
      this.game.sound.play({ type: 'move' });
      if (to.pick) to.pick(); // tiles show what they hold as soon as you reach them
    }
  }

  // On to the next button that way. Rows are walked in order, and so are lists that
  // pick as you go, whatever shape they are in. Across a list is what comes before or
  // after it on the page, entered at whatever is picked there already.
  step(action) {
    const here = document.activeElement;
    const list = here.closest('nav, .strip, .picks, .tag, .gorow');
    let to = null;
    if (list) {
      const picks = list.matches('.picks');
      const down = getComputedStyle(list).getPropertyValue('--runs').trim() === 'down';
      const [back, on, out, into] = down ? ['up', 'down', 'left', 'right'] : ['left', 'right', 'up', 'down'];
      const beside = { [back]: here.previousElementSibling, [on]: here.nextElementSibling }[action];
      const across = picks && { [out]: list.previousElementSibling, [into]: list.nextElementSibling }[action];
      to = beside || (across && (across.querySelector('[aria-pressed=true]') || across.firstElementChild));
      if (!to && !picks && action === 'right') to = here; // the end of a row is the end
    }
    if (!to) to = steer(this.el, action, list && list.matches('.picks') ? list : null);
    const other = to.closest('.picks');
    if (other && other !== list) to = other.querySelector('[aria-pressed=true]');
    to.focus({ focusVisible: true });
    return to;
  }

  // Scrolls a list no further than it takes to show `b`, and that there is more past it.
  reach(b) {
    const { parentNode: list } = b;
    const near = (now, at, size, room) => Math.max(at + size + 30 - room, Math.min(at - 30, now));
    list.scrollTo(near(list.scrollLeft, b.offsetLeft, b.offsetWidth, list.clientWidth), near(list.scrollTop, b.offsetTop, b.offsetHeight, list.clientHeight));
  }

  // Presses one tile of a strip in, and slides it into view.
  mark(strip, at) {
    [...strip.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === at)));
    const { offsetLeft: x, offsetWidth: w } = strip.children[at];
    strip.scrollTo({ left: x + w / 2 - strip.clientWidth / 2 });
  }

  // ------------------------------------------------------------ title screen
  home() {
    const { save } = this.game;
    const goals = RUNS.reduce((n, run) => n + run.goals.length, 0);
    const done = RUNS.reduce((n, run) => n + save.done(run).length, 0);
    const animals = CREW.filter((c) => c.job);
    const helped = animals.filter((c) => save.helped(c.map).includes(c.job)).length;
    const next = RUNS.find((run) => save.done(run).length < run.goals.length) || RUNS[0];
    const item = (label, note, fn) => button('item', fn, make('span', '', label), make('small', '', note));
    const list = make('div', 'list');
    list.append(
      item('Drop in', next.name, () => this.game.startRun(next)),
      item('Your skater', chosen(save.data).name, () => this.go('skaters')),
      item('Create a gator', 'Heads, legs, hats, regrets', () => this.go('garage')),
      item('Trailers', 'One minute each, sound on', () => this.go('film')),
      item('World map', `${done} of ${goals} goals done`, () => this.go('map')),
      item('The crew', `${helped} of ${animals.length} animals helped`, () => this.go('crew')),
      item('How to skate', 'Keys, pad and thumbs', () => this.go('skills')),
    );
    const title = make('h1');
    title.append(document.querySelector('#loading .logo').cloneNode(true));
    return [picture('hero', 'hero', 'The gator in mid-air, board under its belly, mouth wide open'), title, make('p', 'line', 'Three minutes. One board. No thumbs.'), list];
  }

  // ----------------------------------------------------------------- trailers
  film() {
    const film = make('video');
    Object.assign(film, {
      width: 1280, height: 720, controls: true, playsInline: true, preload: 'none',
    });
    const start = () => film.play().catch(() => {});
    const cuts = make('div', 'cuts');
    const show = ([id, name]) => {
      Object.assign(film, { src: `video/${id}.mp4`, poster: `video/${id}.webp` });
      film.setAttribute('aria-label', `Gator Skater trailer: ${name}`);
      [...cuts.children].forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === name)));
    };
    cuts.append(...FILMS.map((f) => button('tab', () => {
      show(f);
      start();
    }, f[1])));
    show(FILMS[0]);
    const play = button('big', () => (film.paused ? start() : film.pause()), 'Play');
    const row = make('div', 'gorow');
    row.append(play, button('alt', () => this.go('map'), 'Pick a spot'));
    // The game's own tune steps aside while the trailer has the floor. Leaving
    // the page takes the video off it, which pauses it too.
    film.addEventListener('play', () => {
      play.textContent = 'Pause';
      this.game.sound.hush(true);
    });
    film.addEventListener('pause', () => {
      play.textContent = film.ended ? 'Play it again' : 'Play';
      this.game.sound.hush(false);
    });
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) start(); // or press Play
    const frame = make('div', 'frame');
    frame.append(film);
    return [frame, cuts, row];
  }

  // ---------------------------------------------------------------- world map
  map() {
    const { save, run: last } = this.game;
    const here = last && last.map;
    const atlas = make('div', 'atlas');
    atlas.innerHTML = chart();
    const card = make('article', 'paper');
    const row = make('div', 'gorow');
    const pins = [];
    const show = (id) => {
      this.spot = id;
      this.el.dataset.tint = TINTS[RUNS.find((r) => r.map === id).id];
      pins.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
      atlas.querySelectorAll('[data-ends]').forEach((p) => p.classList.toggle('on', p.dataset.ends.split(' ').includes(id)));
      const ways = make('ul', 'ways');
      ways.append(...WAYS[id].map((way) => {
        const li = make('li', way.kind);
        li.append(make('b', '', PLACES[way.to].name), make('span', '', DOORS[way.kind]));
        return li;
      }));
      const runs = RUNS.filter((r) => r.map === id);
      const next = nextRun(id, save);
      card.replaceChildren(
        make('h2', '', PLACES[id].name),
        make('p', 'where', next.place),
        make('p', '', next.blurb),
        make('h3', '', 'Ways out'),
        ways,
      );
      card.scrollTop = 0;
      row.replaceChildren(...[next, ...runs.filter((r) => r !== next)]
        .map((r, i) => button(i ? 'alt' : 'big', () => this.game.startRun(r), i ? r.name : 'Skate it')));
    };
    Object.entries(PLACES).forEach(([id, { name, at: [x, y] }]) => {
      const runs = RUNS.filter((r) => r.map === id);
      const [goals, done] = [runs.flatMap((r) => r.goals).length, runs.flatMap((r) => save.done(r)).length];
      const b = button('pin', () => (this.spot === id && this.armed ? this.game.startRun(nextRun(id, save)) : show(id)), picture(`${runs[0].id}-small`), make('span', '', name), make('small', '', `${done}/${goals}`));
      if (id === here) b.append(make('em', '', 'You are here'));
      b.dataset.id = id;
      b.dataset.tint = TINTS[runs[0].id];
      b.style.setProperty('--x', x / 10);
      b.style.setProperty('--y', y / 6.2);
      b.pick = () => show(id);
      pins.push(b);
    });
    atlas.append(...pins);
    // As on the spots page: the first press picks, the second drops in.
    atlas.addEventListener('pointerdown', (e) => {
      const pin = e.target.closest('.pin');
      this.armed = !!pin && pin.getAttribute('aria-pressed') === 'true';
    });
    atlas.addEventListener('click', () => {
      this.armed = true;
    });
    this.armed = true;
    show(this.spot || here || 'campus');
    return [atlas, card, row];
  }

  // -------------------------------------------------------------- spot select
  spots() {
    const card = make('article', 'paper');
    const row = make('div', 'gorow');
    const strip = make('div', 'strip');
    const show = (run) => {
      this.run = run;
      this.scene.style.backgroundImage = `url("img/${run.id}.webp")`;
      this.screen.dataset.tint = TINTS[run.id];
      const { save } = this.game;
      const best = save.data.best[run.id];
      const locals = make('ul', 'locals');
      JOBS[run.map].forEach((job) => {
        const li = make('li', save.helped(run.map).includes(job.id) ? 'helped' : '');
        li.append(picture(job.id), make('span', '', job.name));
        locals.append(li);
      });
      card.replaceChildren(
        make('h2', '', run.name),
        make('p', 'where', run.place),
        make('p', '', best ? `${run.blurb} Best so far: ${number(best)}.` : run.blurb),
        this.game.hud.goalList(run, { jobs: false }),
        make('h3', '', 'Who needs a hand'),
        locals,
      );
      card.scrollTop = 0;
      row.replaceChildren(
        button('big', () => this.game.startRun(run), 'Skate it'),
        button('alt', () => this.game.startRun(freeSkate(run)), 'Free skate'),
      );
      this.mark(strip, RUNS.indexOf(run));
    };
    strip.append(...RUNS.map((run) => {
      const b = button('tile', () => (this.run === run && this.armed ? this.game.startRun(run) : show(run)), picture(`${run.id}-small`), make('span', '', run.name));
      b.dataset.tint = TINTS[run.id];
      b.pick = () => show(run);
      return b;
    }));
    // A second press on the same tile drops in; the first only shows it.
    strip.addEventListener('pointerdown', (e) => {
      const tile = e.target.closest('.tile');
      this.armed = !!tile && tile.getAttribute('aria-pressed') === 'true';
    });
    strip.addEventListener('click', () => {
      this.armed = true;
    });
    this.armed = true;
    show(this.run);
    return [card, row, strip];
  }

  // ------------------------------------------------------- the live skater
  // The part of a page with nothing in it, for the garage to be seen through. Drag
  // whoever is in there round, or poke them for a trick. Left and right do it too.
  stage() {
    const { studio } = this.game;
    const stage = make('div', 'stage');
    let x = 0;
    let far = 0;
    stage.addEventListener('pointerdown', (e) => {
      stage.setPointerCapture(e.pointerId);
      x = e.clientX;
      far = 0;
    });
    stage.addEventListener('pointermove', (e) => {
      if (!stage.hasPointerCapture(e.pointerId)) return;
      studio.drag((e.clientX - x) * 0.011);
      far += Math.abs(e.clientX - x);
      x = e.clientX;
    });
    stage.addEventListener('pointerup', () => far < 8 && studio.trick());
    Object.assign(stage, { tabIndex: 0, role: 'slider', ariaLabel: 'Turn them round', ariaValueMin: -180, ariaValueMax: 180 });
    const turned = () => { stage.ariaValueNow = Math.round((Math.atan2(Math.sin(studio.yaw), Math.cos(studio.yaw)) * 180) / Math.PI); };
    turned();
    stage.addEventListener('keydown', (e) => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!way) return;
      e.preventDefault();
      e.stopPropagation();
      studio.drag(way * 0.25);
      turned();
    });
    studio.box = stage;
    return stage;
  }

  // One colour for the page and for the paper on the garage wall.
  paint(tint) {
    this.el.dataset.tint = tint;
    this.game.studio.tint.set(getComputedStyle(this.el).getPropertyValue('--tint').trim());
  }

  // From now on it is `id` on the player's board.
  choose(id) {
    const { save } = this.game;
    save.data.skater = id;
    save.write();
    this.game.mount();
  }

  // Wherever the last run was, or else the next one with something left to do.
  drop() {
    const { run, save } = this.game;
    this.game.startRun(run || RUNS.find((r) => save.done(r).length < r.goals.length) || RUNS[0]);
  }

  // ------------------------------------------------------------- who skates
  skaters() {
    const { save, studio } = this.game;
    const stage = this.stage();
    const card = make('article', 'paper');
    const row = make('div', 'gorow');
    const strip = make('div', 'strip');
    const name = make('h2');
    const role = make('p', 'where');
    const story = make('p', 'story');
    const size = make('dd');
    const stats = make('dl', 'stats');
    const bars = STATS.map((id) => {
      const bar = make('i');
      Object.entries({ role: 'meter', 'aria-label': HANDLING[id], 'aria-valuemin': 0, 'aria-valuemax': 10 }).forEach((a) => bar.setAttribute(...a));
      const dd = make('dd');
      dd.append(bar);
      stats.append(make('dt', '', HANDLING[id]), dd);
      return bar;
    });
    stats.append(make('dt', '', 'Size'), size);
    card.append(name, role, stats, story);
    const pick = (who) => {
      if (who.id === 'mine' && !save.data.mine) this.go('garage');
      else {
        this.choose(who.id);
        this.go(this.from);
      }
    };
    const show = (who) => {
      this.rider = who;
      this.paint(who.tint);
      const them = chosen({ ...save.data, skater: who.id });
      studio.show(them, save.data.mine, true);
      studio.wide();
      name.textContent = them.name;
      role.textContent = who.role;
      story.textContent = who.story || '';
      size.textContent = `${studio.shoes} shoes, nose to tail`;
      bars.forEach((bar, i) => {
        const v = them.ride[STATS[i]]; // from 0.8 to 1.4, and 1 goes in the middle
        const k = Math.max(0.06, Math.min(1, v < 1 ? (v - 0.8) / 0.4 : 0.5 + (v - 1) / 0.8));
        bar.style.setProperty('--k', k.toFixed(3));
        bar.setAttribute('aria-valuenow', Math.round(k * 10));
      });
      card.scrollTop = 0;
      const own = who.id === 'mine';
      const built = !own || save.data.mine;
      row.replaceChildren(button('big', () => pick(who), (!built && 'Build me') || (who.id === save.data.skater ? 'Keep me' : 'Pick me')));
      if (own && built) row.append(button('alt', () => this.go('garage'), 'Rebuild me'));
      if (!own) {
        row.append(button('alt', () => {
          this.choose(who.id);
          this.drop();
        }, 'Skate now'));
      }
      stage.replaceChildren(...(who.id === save.data.skater ? [make('b', 'stamp', 'In use')] : []));
      this.mark(strip, ROSTER.indexOf(who));
    };
    strip.append(...ROSTER.map((who) => {
      const used = who.id === save.data.skater;
      const b = button('tile', () => (this.rider === who && this.armed ? pick(who) : show(who)), picture(`skater-${who.id}`));
      b.setAttribute('aria-label', used ? `${who.name}, in use` : who.name);
      if (used) b.append(make('em', '', 'In use'));
      b.dataset.tint = who.tint;
      b.pick = () => show(who);
      return b;
    }));
    // As on the spots page: a second press on the same tile takes it.
    strip.addEventListener('pointerdown', (e) => {
      const tile = e.target.closest('.tile');
      this.armed = !!tile && tile.getAttribute('aria-pressed') === 'true';
    });
    strip.addEventListener('click', () => {
      this.armed = true;
    });
    this.armed = true;
    show(this.rider);
    return [card, stage, row, strip];
  }

  // -------------------------------------------------- Create a Gator Skater
  garage() {
    const { save, studio } = this.game;
    this.paint(rider('mine').tint);
    const stage = this.stage();
    const slots = make('div', 'slots picks');
    const parts = make('div', 'parts picks');
    let mine = recipe(save.data.mine);
    let before = null; // what a surprise, or starting over, took away
    const press = (list, id) => [...list.children].forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.id === id));
      if (b.dataset.id === id) this.reach(b);
    });
    const field = make('input');
    const over = button('alt', () => {});

    const wear = (entrance) => {
      studio.show(chosen({ skater: 'mine', mine }), mine, entrance);
      SLOTS.forEach(({ id, options }, i) => {
        slots.children[i].lastChild.textContent = options.find((o) => o.id === mine[id]).label;
      });
      press(parts, mine[this.slot]);
      over.textContent = before ? 'Put it back' : 'Start over';
    };
    const put = (next, entrance = false) => {
      mine = recipe(next);
      save.data.mine = mine;
      save.write();
      wear(entrance);
    };
    const open = (slot) => {
      this.slot = slot.id;
      parts.replaceChildren(...slot.options.map(({ id, label }) => {
        const b = button('part', () => {
          if (mine[slot.id] !== id) {
            before = null;
            put({ ...mine, [slot.id]: id });
          }
          studio.look(slot.id);
        }, label);
        b.dataset.id = id;
        b.pick = () => b.click();
        return b;
      }));
      parts.setAttribute('aria-label', slot.label);
      press(slots, slot.id);
      press(parts, mine[slot.id]);
    };
    slots.append(...SLOTS.map((slot) => {
      const b = button('slot', () => {
        open(slot);
        studio.look(slot.id);
      }, make('b', '', slot.label), make('span'));
      b.dataset.id = slot.id;
      b.pick = () => b.click();
      return b;
    }));
    [[slots, 'Parts'], [parts, '']].forEach(([el, label]) => {
      el.setAttribute('role', 'group');
      el.setAttribute('aria-label', label);
    });

    Object.assign(field, {
      type: 'text', maxLength: NAME_LENGTH, value: mine.name, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done',
    });
    field.setAttribute('aria-label', 'Name, painted under the board');
    field.addEventListener('input', () => {
      before = null;
      put({ ...mine, name: field.value });
    });
    field.addEventListener('focus', () => studio.look('name', true));
    field.addEventListener('blur', () => {
      field.value = mine.name;
      studio.look('name');
    });
    // Letters are letters in here, not ways round the menu. Up and down still are, and
    // so is right once there is no more name to go through.
    field.addEventListener('keydown', (e) => {
      const out = ['ArrowUp', 'ArrowDown', 'Escape'].includes(e.key) || (e.key === 'ArrowRight' && field.selectionStart === field.value.length);
      if (e.key === 'Enter') this.focus(true);
      if (!out) e.stopPropagation();
    });
    const other = button('alt', () => {
      const list = NAMES.filter((n) => n !== mine.name);
      put({ ...mine, name: list[Math.floor(Math.random() * list.length)] });
      field.value = mine.name;
      studio.look('name');
    }, 'Rename');
    const tag = make('div', 'tag');
    tag.append(field, other);

    const whole = (next) => {
      put(next, true);
      field.value = mine.name;
      studio.wide();
    };
    over.addEventListener('click', () => {
      const back = before;
      before = back ? null : mine;
      whole(back);
    });
    const row = make('div', 'gorow');
    row.append(
      button('big', () => {
        Object.assign(save.data, { mine, skater: 'mine' });
        save.write();
        this.drop();
      }, 'Save and skate'),
      button('alt', () => {
        before = before || mine;
        whole(surprise(mine));
      }, 'Surprise me'),
      over,
    );
    open(SLOTS.find((s) => s.id === this.slot) || SLOTS[0]);
    wear(true);
    studio.wide();
    return [make('h2', '', 'Create a Gator Skater'), tag, slots, parts, row, stage];
  }

  // ----------------------------------------------------------------- the crew
  crew() {
    const figure = make('figure');
    const card = make('article');
    const strip = make('div', 'strip');
    const show = (c) => {
      this.who = c;
      this.el.dataset.tint = c.tint;
      this.screen.dataset.tint = c.tint;
      const job = c.job && JOBS[c.map].find((j) => j.id === c.job);
      const helped = job && this.game.save.helped(c.map).includes(c.job);
      figure.replaceChildren(picture(c.id, '', c.name));
      if (helped) figure.append(make('b', 'stamp', 'Helped'));
      const how = make('ol');
      how.append(...c.how.map((step) => make('li', '', step)));
      card.replaceChildren(
        make('h2', '', c.name),
        make('p', 'where', c.role),
        make('p', 'story', c.story),
        make('h3', '', job ? job.label : 'How it works'),
        how,
      );
      if (job) {
        const run = RUNS.find((r) => r.map === c.map);
        card.append(make('p', 'pay', `${job.time} seconds. Pays ${number(JOB_POINTS)} points and ${JOB_TIME} more seconds on your run.`), button('alt', () => this.game.startRun(run), `Go and find ${c.name.startsWith('The') ? 'them' : 'it'}`));
      }
      card.scrollTop = 0;
      this.mark(strip, CREW.indexOf(c));
    };
    strip.append(...CREW.map((c) => {
      const b = button('tile', () => show(c), picture(c.id));
      b.setAttribute('aria-label', c.name);
      b.dataset.tint = c.tint;
      b.pick = () => show(c);
      return b;
    }));
    show(this.who);
    return [figure, card, strip];
  }

  // ------------------------------------------------------------ how to skate
  skills() {
    this.el.dataset.tint = 'pink';
    const keys = make('article', 'paper');
    const pick = make('div', 'devices');
    const list = make('dl');
    const show = (device) => {
      this.manual = device;
      list.replaceChildren(...CONTROLS[device].flatMap(([a, b]) => [make('dt', '', a), make('dd', '', b)]));
      [...pick.children].forEach((b, i) => b.setAttribute('aria-pressed', String(DEVICES[i][0] === device)));
    };
    pick.append(...DEVICES.map(([id, label]) => {
      const b = button('device', () => show(id), label);
      b.pick = () => show(id);
      return b;
    }));
    keys.append(make('h2', '', 'Thumbs not needed'), pick, list);
    show(this.manual);

    const tricks = make('article', 'tricks');
    const table = make('table');
    const line = (tag, ...cells) => {
      const tr = make('tr');
      tr.append(...cells.map((c) => make(tag, '', c)));
      return tr;
    };
    table.append(line('th', 'Hold', 'Flip', 'Grab'), ...[['n', 'Nothing'], ['l', 'Left'], ['r', 'Right'], ['u', 'Up'], ['d', 'Down']]
      .map(([k, way]) => line('td', way, `${FLIPS[k].name} ${FLIPS[k].points}`, `${GRABS[k].name} ${GRABS[k].points}`)));
    const rules = make('dl');
    rules.append(...RULES.flatMap(([a, b]) => [make('dt', '', a), make('dd', '', b)]));
    tricks.append(make('h2', '', 'The bag of tricks'), table, make('p', 'pay', `${DEATH_ROLL.name}: ${number(DEATH_ROLL.points)}, with a full special meter.`), rules);
    return [keys, tricks];
  }
}
