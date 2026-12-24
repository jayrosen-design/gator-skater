// Everything drawn in HTML over the 3D view.
import { Vector3 } from '../vendor/three.module.min.js';
import { JOB_TIME, RUNS } from './runs.js';
import { JOBS } from './jobs.js';
import { fill } from './talk.js';
import { WAYS, wayLabel } from './ways.js';

const $ = (id) => document.getElementById(id);
export const make = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
};
export const number = (n) => Math.round(n).toLocaleString('en-US');

export const CONTROLS = {
  keys: [
    ['Steer', 'Arrows or W A S D. Down brakes to a stop'],
    ['Ollie', 'Hold Space, let go to pop'],
    ['Flip, grab, grind', 'J K L or Z X C, with a direction'],
    ['Manual', 'Hold grind as you land'],
    ['Death Roll', 'V in the air, once the meter fills'],
    ['Talk, or use a way out', 'T, next to an animal or a manhole'],
  ],
  pad: [
    ['Steer', 'Left stick or D-pad. Down brakes to a stop'],
    ['Ollie', 'Hold the bottom button, let go to pop'],
    ['Flip, grab, grind', 'Left, right and top buttons, with a direction'],
    ['Manual', 'Hold grind as you land'],
    ['Death Roll', 'Flip and grab together, once the meter fills'],
    ['Talk, or use a way out', 'Left button, next to an animal or a manhole'],
  ],
  touch: [
    ['Steer', 'Left thumb, anywhere. Down brakes to a stop'],
    ['Ollie', 'Hold, then let go to pop'],
    ['Flip, grab, grind', 'In the air, with a direction'],
    ['Manual', 'Hold Grind as you land'],
    ['Death Roll', 'The extra button that shows up once the meter fills'],
    ['Talk, or use a way out', 'Flip turns into Talk by an animal, and Go by a manhole'],
  ],
};
const HINTS = {
  keys: ['Hold Space, let go to ollie', 'Press J in the air for a kickflip', 'Hold L near a rail or ledge to grind', 'Ride straight up a ramp for big air', 'Hold K to grab, let go before you land', 'Hold Down to stop by an animal or a manhole, then press T'],
  pad: ['Hold the bottom button, let go to ollie', 'Press the left button in the air to flip', 'Hold the top button near a rail to grind', 'Ride straight up a ramp for big air', 'Hold the right button to grab, let go before you land', 'Pull back to stop by an animal or a manhole, then the left button'],
  touch: ['Hold Ollie, then let go to jump', 'Tap Flip in the air', 'Hold Grind near a rail or ledge', 'Ride straight up a ramp for big air', 'Hold Grab in the air, let go before you land', 'Pull down to stop by an animal or a manhole, then tap Talk or Go'],
};
// One, several, and what to say once they are all in.
const PRIZES = {
  book: ['Book', 'books', 'Every book returned'],
  football: ['Football', 'footballs', 'Every football recovered'],
  helmet: ['Helmet', 'helmets', 'Every helmet found'],
  coffee: ['Coffee', 'coffees', 'Fully caffeinated'],
  bat: ['Bat', 'bats', 'Every bat is home'],
  butterfly: ['Butterfly', 'butterflies', 'Every butterfly found'],
  tooth: ['Shark tooth', 'shark teeth', 'Every tooth dug up'],
  duck: ['Duck', 'ducks', 'Every duck rescued'],
  lantern: ['Lantern', 'lanterns', 'Every lantern found'],
  popcorn: ['Popcorn', 'popcorn', 'Every box caught'],
  ring: ['Ring'],
  shrimp: ['Shrimp'],
  card: ['Scorecard'],
  fish: ['Fish'],
  pizza: ['Slice'],
  keys: ['Keys'],
  acorn: ['Acorn'],
  moth: ['Moth'],
  beetle: ['Beetle'],
};
const TALK = { keys: ' (T)', pad: ' (left button)', touch: '' };
const MASH = { keys: 'Tap Space!', pad: 'Tap the bottom button!', touch: 'Tap, tap, tap!' };
const head = new Vector3();
// A box drawn by hand, and the cross that goes through it.
const BOX = '<svg viewBox="0 0 28 26" aria-hidden="true"><path d="M5 6.5 22.5 5 23 21.5 5.5 22.5 4.6 5.5"/><path d="M1.5 3.5 26 25M27 2 2.5 24.5"/></svg>';

// Moves the focus to the nearest button in a direction, passing over any in `skip`.
const HEADING = {
  left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1],
};
export function steer(root, dir, skip = null) {
  const here = document.activeElement;
  const list = [...root.querySelectorAll('button, input')].filter((b) => b.offsetParent && (b === here || !skip || !skip.contains(b)));
  let to = list[0];
  if (list.includes(here)) {
    const middle = (el) => {
      const r = el.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2];
    };
    const [dx, dy] = HEADING[dir];
    const [x, y, w, h] = middle(here);
    let least = Infinity;
    to = here;
    list.forEach((b) => {
      const [bx, by, bw, bh] = middle(b);
      const ahead = (bx - x) * dx + (by - y) * dy;
      // How far out of line: nothing, if the two overlap.
      const aside = Math.max(0, dx ? Math.abs(by - y) - h - bh : Math.abs(bx - x) - w - bw) * 3 + (dx ? Math.abs(by - y) : Math.abs(bx - x)) * 0.2;
      if (b !== here && ahead > 6 && ahead + aside < least) {
        least = ahead + aside;
        to = b;
      }
    });
  }
  to.focus({ focusVisible: true });
  to.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  return to;
}

export class Hud {
  constructor(game) {
    this.game = game;
    this.el = {};
    ['game', 'hud', 'score', 'meter', 'time', 'pointer', 'books', 'word', 'toasts', 'balance', 'combo', 'hint', 'menu',
      'menu-title', 'menu-lead', 'menu-body', 'menu-actions', 'controls', 'menu-foot', 'talk', 'task', 'board', 'patrol', 'mash', 'says'].forEach((id) => {
      this.el[id] = $(id);
    });
    this.bar = this.el.meter.querySelector('i');
    this.label = $('meter-label');
    this.needle = this.el.balance.querySelector('i');
    this.arrow = this.el.pointer.querySelector('svg');
    this.distance = this.el.pointer.querySelector('span');
    this.tricks = this.el.combo.querySelector('p');
    this.sum = this.el.combo.querySelector('b');
    this.wheels = ['flip', 'jump'].map((act) => {
      const el = document.querySelector(`#pad [data-act=${act}]`);
      return { act, el, name: el.textContent };
    });
    this.shown = {};
    this.shownScore = 0;
    this.lines = [];
    // Phones only send a click for a lone finger, and in play the other thumb is
    // on the stick.
    this.el.game.addEventListener('touchstart', (e) => {
      const button = e.touches.length > 1 && e.target.closest('#talk, #pause, .card button');
      if (!button) return;
      e.preventDefault();
      button.click();
    }, { passive: false });
    $('pause').addEventListener('click', () => game.togglePause());
    this.el.game.addEventListener('click', (e) => {
      if (e.target.closest('button:not([data-act]):not(#mash)')) game.sound.play({ type: 'choose' });
    });
    this.el.talk.addEventListener('click', () => game.talk());
    this.el.mash.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      game.tug();
    });
    const { settings } = game.save.data;
    const switches = [...document.querySelectorAll('[data-setting]')];
    const show = () => switches.forEach((b) => b.setAttribute('aria-pressed', String(settings[b.dataset.setting])));
    show();
    switches.forEach((b) => b.addEventListener('click', () => {
      settings[b.dataset.setting] = !settings[b.dataset.setting];
      show();
      game.sound.start();
      game.sound.applySettings();
      game.save.write();
    }));
  }

  // Writes text only when it has changed, to keep layout quiet.
  text(key, el, value) {
    if (this.shown[key] === value) return;
    this.shown[key] = value;
    el.textContent = value;
  }

  setDevice(device) {
    this.device = device;
    this.el.game.classList.toggle('touching', device === 'touch');
    this.el.controls.replaceChildren(...CONTROLS[device].flatMap(([a, b]) => [make('b', '', a), make('span', '', b)]));
  }

  openMenu(title, lead, body, actions, {
    full = false, controls = true, look = '', leave,
  } = {}) {
    const { el } = this;
    el['menu-title'].textContent = title;
    el['menu-lead'].textContent = lead;
    el['menu-body'].replaceChildren(...body);
    el['menu-actions'].replaceChildren(...actions.map(([label, fn, go]) => {
      const b = make('button', go ? 'act go' : 'act', label);
      b.type = 'button';
      b.addEventListener('click', fn);
      return b;
    }));
    el.controls.hidden = !controls;
    el.menu.className = `${full ? 'full' : ''} ${look}`;
    el.menu.hidden = false;
    el.hud.hidden = true;
    el.game.classList.add('resting');
    el.menu.querySelector('.sheet').scrollTop = 0;
    this.leave = leave || (() => {});
    if (this.device !== 'touch') this.buttons()[0].focus({ preventScroll: true, focusVisible: false });
  }

  buttons() {
    return [...this.el.menu.querySelectorAll('button')];
  }

  // What a key or a pad button does while a menu is up.
  act(action) {
    if (this.el.menu.hidden) return;
    const list = this.buttons();
    if (HEADING[action]) {
      steer(this.el.menu, action);
      this.game.sound.play({ type: 'move' });
    } else if (action === 'go') (list.find((b) => b === document.activeElement) || list[0]).click();
    else if (action === 'back' || action === 'start') {
      this.game.sound.play({ type: 'back' });
      this.leave();
    }
  }

  // An animal with something on its mind.
  talk(job, accept, decline) {
    const prize = job.spot ? 'Get there' : `Fetch all ${job.fetch.length}`;
    const timed = Number.isFinite(this.game.session.timeLeft);
    head.set(...job.at).project(this.game.chase.camera);
    this.openMenu(job.name, fill(job.ask, this.game.sk.ride), [make('p', 'terms', `${prize} in ${job.time} seconds.${timed ? ` Your run waits, and gains ${JOB_TIME} seconds if you make it.` : ''}`)], [
      ['Deal!', accept, true],
      ['Not now', decline],
    ], { look: head.x < 0 ? 'card' : 'card left', controls: false, leave: decline });
  }

  // Clears the way for the title screen or the loading screen.
  wait() {
    this.el.menu.hidden = true;
    this.el.hud.hidden = true;
    this.el.game.classList.add('resting');
    this.el.game.classList.remove('hot', 'snared');
  }

  startRun(run) {
    const { el } = this;
    this.resume();
    this.shown = {};
    this.shownScore = 0;
    this.boardWait = 0;
    el.toasts.replaceChildren();
    el.combo.className = '';
    this.hush();
    this.opening = 1.9;
    this.warned = false;
    el.word.replaceChildren(...run.word.split('').map((c) => make('span', '', c)));
    el.books.hidden = !run.prize;
    this.comboHold = 0;
    this.hintAt = 1.2;
    this.hintIndex = this.game.save.data.best[run.id] ? HINTS.keys.length : 0;
    el.hint.classList.remove('on');
    this.toast(run.place);
  }

  goalList(run, { fresh = [], helped: met = new Set(), jobs = true } = {}) {
    const done = this.game.save.done(run);
    const ul = make('ul', 'goals');
    run.goals.forEach((g) => {
      const li = make('li');
      li.innerHTML = BOX;
      li.append(make('span', '', g.label));
      if (done.includes(g.id)) li.classList.add('done');
      if (fresh.includes(g.id)) li.classList.add('new');
      ul.append(li);
    });
    if (!jobs) return ul;
    const helped = this.game.save.helped(run.map);
    JOBS[run.map].forEach((job) => {
      const li = make('li', 'job');
      li.innerHTML = BOX;
      li.append(make('span', '', job.label));
      if (helped.includes(job.id)) li.classList.add('done');
      if (met.has(job.id)) li.classList.add('new');
      ul.append(li);
    });
    return ul;
  }

  pause(run, session) {
    this.game.sound.play({ type: 'page' });
    this.openMenu('Paused', run.place, [this.goalList(run, session)], [
      ['Keep skating', () => this.game.togglePause(), true],
      ['Start over', () => this.game.startRun(run)],
      ['Quit to the map', () => this.game.showTitle('map')],
    ], { full: true, leave: () => this.game.togglePause() });
  }

  resume() {
    this.el.menu.hidden = true;
    this.el.hud.hidden = false;
    this.el.game.classList.remove('resting');
    if (document.activeElement) document.activeElement.blur();
  }

  results(run, session, sk, record, caught) {
    const tally = make('div', 'tally');
    const cell = (label, value) => {
      const d = make('div');
      d.append(make('b', '', value), label);
      tally.append(d);
    };
    cell('Score', number(sk.score));
    cell('Best combo', number(sk.bestCombo));
    const { contest } = this.game;
    if (contest) cell(`of ${contest.table.length} in the jam`, contest.rank);
    else cell('Best run', number(this.game.save.data.best[run.id] || 0));
    const left = run.goals.length - this.game.save.done(run).length;
    const [top] = contest ? contest.table : [];
    const lead = (top && (top.you ? 'You won the jam! The old possum has fainted.' : `${top.name} takes the jam with ${number(top.points)}. Rematch?`))
      || (caught && 'The gator catcher got you. Keep moving, jump the snare, and if it lands, tap like mad.')
      || (session.fresh.length && `${session.fresh.length} new ${session.fresh.length === 1 ? 'goal' : 'goals'} done${left ? `, ${left} to go` : '. That is all of them'}.`)
      || (record && 'Your best score yet.')
      || 'The bells are ringing. One more go?';
    const next = RUNS[(RUNS.findIndex((r) => r.id === run.id) + 1) % RUNS.length];
    this.openMenu(caught ? 'Caught!' : 'Time!', lead, [tally, this.goalList(run, session)], [
      ['Skate again', () => this.game.startRun(run), true],
      [next.name, () => this.game.startRun(next)],
      ['Pick a spot', () => this.game.showTitle('spots')],
      ['Your skater', () => this.game.showTitle('skaters')],
    ], {
      full: true, controls: false, look: caught ? 'over caught' : 'over', leave: () => this.game.showTitle('spots'),
    });
  }

  toast(text, className = '') {
    const p = make('p', className, text);
    p.addEventListener('animationend', () => p.remove());
    this.el.toasts.append(p);
    while (this.el.toasts.children.length > 3) this.el.toasts.firstChild.remove();
  }

  // Who is winning the jam, twice a second.
  board(contest, busy) {
    const { board } = this.el;
    board.hidden = !contest || busy;
    this.boardWait = (this.boardWait || 0) - 1;
    if (board.hidden || this.boardWait > 0) return;
    this.boardWait = 30;
    board.replaceChildren(...contest.table.map(({ name, points, you }, i) => {
      const li = make('li', you ? 'you' : '', `${i + 1} ${name}`);
      li.append(make('b', '', number(points)));
      return li;
    }));
  }

  // Speech bubbles over people's heads, three at a time.
  say({ who, text, kind }) {
    if (this.opening > 0) return; // the name of the place comes first
    const old = this.lines.findIndex((l) => l.who === who);
    if (old >= 0) this.lines.splice(old, 1)[0].p.remove();
    else if (this.lines.length > 2) this.lines.shift().p.remove();
    const p = make('p', kind === 'officer' ? 'officer' : '', text);
    this.el.says.append(p);
    this.lines.push({ who, p, left: 2.1 });
  }

  hush() {
    this.lines.splice(0).forEach((l) => l.p.remove());
  }

  // Pins each bubble to its speaker.
  bubbles(camera, dt) {
    this.opening -= dt;
    const { clientWidth: w, clientHeight: h } = this.el.game;
    this.lines = this.lines.filter((l) => {
      const { who, p } = l;
      l.left -= dt;
      if (l.left <= 0) {
        p.remove();
        return false;
      }
      head.set(who.x, who.y + who.lift + 2.05, who.z).project(camera);
      const seen = head.z < 1 && Math.abs(head.x) < 0.98 && Math.abs(head.y) < 1.1;
      p.style.visibility = seen ? 'visible' : 'hidden';
      const x = Math.max(0.12, Math.min(0.88, head.x / 2 + 0.5)) * w;
      const y = Math.max(160, h * 0.2, (0.5 - head.y / 2) * h); // clear of the clock and the tape
      p.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      return true;
    });
  }

  react(e) {
    const { el } = this;
    if (e.type === 'helped') this.toast(`${e.job.name}: ${e.job.thanks}`, 'goal');
    else if (e.type === 'late') this.toast(`Out of time. The ${e.job.name.replace(/^The /, '')} will wait.`, 'bad');
    else if (e.type === 'left') this.toast(`${e.run.name}: ${number(e.score)} banked`);
    else if (e.type === 'lead') this.toast(e.you ? 'You take the lead!' : `${e.name} takes the lead`, e.you ? 'goal' : 'bad');
    else if (e.type === 'free') this.toast('Broke free!', 'goal');
    else if (e.type === 'missed') this.toast('Slipped the snare');
    else if (e.type === 'whistle' && !this.warned) {
      this.warned = true;
      this.hintAt = 4.5;
      el.hint.textContent = 'Gator catcher! Keep moving, jump the pole';
      el.hint.classList.add('on');
    }
    if (e.type === 'collect') {
      const { session, run } = this.game;
      const { kind } = e.item;
      if (e.job) this.toast(`${PRIZES[kind][0]} ${session.jobFound} of ${e.job.fetch.length}`);
      else if (kind !== 'letter') {
        const [one, , all] = PRIZES[kind];
        const n = session.found[kind];
        this.toast(n === session.totals[kind] ? all : `${one} ${n} of ${session.totals[kind]}`);
      } else {
        el.word.children[e.item.slot].classList.add('got');
        if (session.letters.size === run.word.length) this.toast(run.word);
      }
    } else if (e.type === 'goal') this.toast(e.goal.label, 'goal');
    else if (e.type === 'gap') this.toast(e.name);
    else if (e.type === 'bank') {
      this.comboHold = 1.3;
      el.combo.className = 'on banked';
      this.text('sum', this.sum, `+${number(e.points)}`);
    } else if (e.type === 'bail') {
      this.toast(e.reason, 'bad');
      if (e.lost) {
        this.comboHold = 1.2;
        el.combo.className = 'on lost';
        this.text('sum', this.sum, `${number(e.lost)} lost`);
      }
    }
  }

  update(sk, session, items, camera) {
    const { el } = this;
    const dt = 1 / 60;
    this.shownScore += (sk.score - this.shownScore) * 0.22;
    if (Math.abs(sk.score - this.shownScore) < 6) this.shownScore = sk.score;
    this.text('score', el.score, number(this.shownScore));
    this.bar.style.transform = `scaleX(${sk.special.toFixed(3)})`;
    if (this.shown.hot !== sk.hot) {
      this.shown.hot = sk.hot;
      el.game.classList.toggle('hot', sk.hot);
      this.label.textContent = sk.hot ? 'Death Roll ready' : 'Special';
    }
    const { job } = session;
    const clock = job ? session.jobLeft : session.timeLeft;
    el.time.classList.toggle('errand', !!job);
    el.task.hidden = !job;
    if (job) this.text('task', el.task, job.fetch ? `${job.label}, ${session.jobFound}/${job.fetch.length}` : job.label);
    if (Number.isFinite(clock)) {
      const s = Math.ceil(clock);
      this.text('time', el.time, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
      el.time.classList.toggle('low', s <= 10);
    } else this.text('time', el.time, '');
    this.board(this.game.contest, !!job);
    const { prize } = session.run;
    if (prize) this.text('books', el.books, `${session.found[prize]}/${session.totals[prize]} ${PRIZES[prize][1]}`);

    if (sk.combo.length) {
      this.comboHold = 0;
      el.combo.className = 'on';
      const names = sk.combo.map((e) => e.name);
      const cut = names.length > 6 ? ['…', ...names.slice(-6)] : names;
      this.text('tricks', this.tricks, cut.join(' + '));
      this.text('sum', this.sum, `${number(sk.comboBase)} × ${sk.combo.length}`);
    } else if (this.comboHold > 0) {
      this.comboHold -= dt;
      if (this.comboHold <= 0) el.combo.className = '';
    } else if (el.combo.className) el.combo.className = '';

    const balancing = sk.mode === 'grind' || !!sk.manual;
    el.balance.classList.toggle('on', balancing);
    if (balancing) {
      el.balance.classList.toggle('tall', !!sk.manual);
      this.needle.style.transform = `translateX(${(sk.balance * 80).toFixed(1)}px)`;
    }

    const next = this.target(sk, session, items);
    el.pointer.style.visibility = next ? 'visible' : 'hidden';
    if (next) {
      this.aim(this.arrow, next, sk, camera);
      this.text('near', this.distance, `${next.name}, ${Math.round(Math.hypot(next.x - sk.pos.x, next.z - sk.pos.z))} m`);
    }
    this.company(sk, camera);
    this.bubbles(camera, dt);
    this.coach(sk, dt);
  }

  // Where the compass points: the job in hand, then pickups, then the animals.
  target(sk, session, items) {
    const { errand, cast } = this.game;
    const { job } = session;
    if (job && job.spot) return { x: job.spot[0], z: job.spot[2], name: job.goal };
    const near = (job ? errand : items).nearest(sk.pos);
    if (near) {
      const {
        x, z, kind, char,
      } = near.item;
      return { x, z, name: kind === 'letter' ? `Letter ${char}` : PRIZES[kind][0] };
    }
    const [open] = cast.members.filter((m) => !session.helped.has(m.job.id));
    if (job) return null;
    if (open) return { x: open.job.at[0], z: open.job.at[2], name: open.job.name };
    // Nothing left here: point at the nearest way out.
    const [way] = WAYS[this.game.map.id].map(({ at: [x, , z] }) => ({ x, z, name: 'Way out' })).sort((a, b) => Math.hypot(a.x - sk.pos.x, a.z - sk.pos.z) - Math.hypot(b.x - sk.pos.x, b.z - sk.pos.z));
    return way;
  }

  // Turns an arrow towards something, as seen from the camera.
  aim(arrow, to, sk, camera) {
    const e = camera.matrixWorld.elements;
    const dx = to.x - sk.pos.x;
    const dz = to.z - sk.pos.z;
    const right = dx * e[0] + dz * e[2];
    const ahead = -(dx * e[8] + dz * e[10]);
    arrow.style.transform = `rotate(${Math.atan2(right, ahead).toFixed(2)}rad)`;
  }

  // Somebody to talk to, somebody to run from, or a rope to break.
  company(sk, camera) {
    const { el } = this;
    const {
      officer, struggle, offer, answers,
    } = this.game;
    const { job, way } = offer || {};
    el.talk.hidden = !offer;
    this.wheels.forEach(({ act, el: wheel, name }) => {
      const on = answers.includes(act);
      this.text(act, wheel, on ? (job && 'Talk') || 'Go' : name);
      wheel.classList.toggle('ask', on);
    });
    if (way) this.text('talk', el.talk, `${wayLabel(way)}${TALK[this.device]}`);
    else if (job) this.text('talk', el.talk, `Talk to ${job.name.startsWith('The') ? job.name.toLowerCase() : `the ${job.name.toLowerCase()}`}${TALK[this.device]}`);
    const after = !officer.away && ['spot', 'chase', 'lunge'].includes(officer.state) && officer.distance < 30;
    el.patrol.hidden = !after;
    if (after) {
      this.aim(el.patrol.querySelector('svg'), officer, sk, camera);
      el.patrol.classList.toggle('close', officer.distance < 7);
      this.text('patrol', el.patrol.querySelector('span'), officer.state === 'lunge' ? 'Jump!' : `Catcher, ${Math.round(officer.distance)} m`);
    }
    el.mash.hidden = !struggle;
    el.game.classList.toggle('snared', !!struggle);
    if (struggle) {
      this.text('mash', el.mash.querySelector('b'), MASH[this.device]);
      el.mash.querySelector('i').style.transform = `scaleX(${struggle.grip.toFixed(3)})`;
      this.text('mashTime', el.mash.querySelector('span'), `Break the snare. ${Math.ceil(struggle.left)} seconds`);
    }
  }

  // First-time tips, shown one after another early in a run.
  coach(sk, dt) {
    const list = HINTS[this.device];
    if (this.hintIndex > list.length) return;
    this.hintAt -= dt;
    if (this.hintAt > 0) return;
    const { hint } = this.el;
    if (this.hintIndex < list.length) hint.textContent = list[this.hintIndex];
    hint.classList.toggle('on', this.hintIndex < list.length);
    this.hintIndex += 1;
    this.hintAt = 4.2;
  }
}
