import {
  ACESFilmicToneMapping, BasicShadowMap, Group, PCFShadowMap, Vector3, WebGLRenderer,
} from '../vendor/three.module.min.js';
import { MAPS } from './maps/index.js';
import { Skater } from './skater.js';
import { makeTextures } from './textures.js';
import { buildScene } from './scene.js';
import { Items } from './items.js';
import { daylight, Effects, Motes } from './effects.js';
import { ChaseCamera } from './camera.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Front } from './front.js';
import { Hud } from './hud.js';
import {
  JOB_POINTS, Save, Session, freeSkate, nextRun,
} from './runs.js';
import { EARSHOT, plantCast } from './jobs.js';
import { Cast } from './cast.js';
import { Contest } from './contest.js';
import { Nav } from './nav.js';
import { Crowd } from './crowd.js';
import { Officer, Struggle } from './officer.js';
import { People } from './people.js';
import { buildPlayer, chosen } from './player.js';
import { Riders } from './riders.js';
import { Post } from './post.js';
import { carve, relief } from './relief.js';
import { Rides } from './rides.js';
import { Studio } from './studio.js';
import { Traffic } from './traffic.js';
import { arrival, plantWays, wayNear } from './ways.js';
import { tagSheet, wearMap } from './wear.js';
import { Wheels } from './wheels.js';

const $ = (id) => document.getElementById(id);
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = window.matchMedia('(pointer: coarse)').matches;
const high = !phone && (navigator.hardwareConcurrency || 4) >= 4;

const DUST = [0.62, 0.55, 0.44];
const TURF = [[0.26, 0.36, 0.09], [0.42, 0.46, 0.18], [0.16, 0.25, 0.06]];
const SOIL = [0.2, 0.15, 0.1];
const SPARK = [[1, 0.85, 0.45], [1, 0.62, 0.2], [1, 0.95, 0.8]];
const PAPER = [[1, 0.97, 0.88], [1, 0.72, 0.3]];
const CONFETTI = [[0.77, 0.34, 0.43], [0.79, 0.61, 0.25], [0.54, 0.58, 0.35], [0.92, 0.86, 0.75]];
const WATER = [[0.55, 0.62, 0.6], [0.8, 0.85, 0.82]];

// Lowers the resolution when frames run long, and restores it when they do not.
// The film look goes first, and does not come back until the page is reloaded.
class Quality {
  constructor(renderer) {
    this.renderer = renderer;
    this.max = Math.min(window.devicePixelRatio || 1, phone ? 1.75 : 2);
    this.ratio = this.max;
    this.sum = 0;
    this.count = 0;
    this.tier = high ? 3 : 0; // how much of the film look there is time for
    renderer.setPixelRatio(this.ratio);
  }

  frame(ms) {
    if (ms > 200) return; // a tab switch, not a slow frame
    this.sum += ms;
    this.count += 1;
    if (this.count < 45) return;
    const mean = this.sum / this.count;
    this.sum = 0;
    this.count = 0;
    let next = this.ratio;
    if (mean > 24 && this.tier) {
      this.tier -= 1;
      return;
    }
    if (mean > 21) next = Math.max(0.6, this.ratio * 0.85);
    else if (mean < 17.2 && this.ratio < this.max) next = Math.min(this.max, this.ratio * 1.06);
    if (next !== this.ratio) {
      this.ratio = next;
      this.renderer.setPixelRatio(next);
    }
  }
}

class Game {
  constructor(renderer, tex) {
    this.renderer = renderer;
    this.tex = tex;
    this.save = new Save();
    this.items = new Items();
    this.errand = new Items(); // what a job asks you to fetch
    this.effects = new Effects(high);
    this.motes = new Motes(high ? 260 : 110);
    this.sk = new Skater(MAPS.campus.build());
    this.mount();
    this.chase = new ChaseCamera(this.sk.world, calm);
    this.sound = new Sound(this.save.data.settings);
    this.input = new Input({ stick: $('stick'), pad: $('pad') });
    this.hud = new Hud(this);
    this.front = new Front(this);
    this.quality = new Quality(renderer);
    if (high) this.post = new Post(renderer);
    this.mode = 'title';
    this.clock = 0;
    this.last = performance.now();

    this.input.onPause = () => this.togglePause();
    this.input.onMenu = (action) => (this.mode === 'title' ? this.front : this.hud).act(action);
    this.input.onTalk = () => this.talk();
    this.input.onDevice = (d) => {
      this.hud.setDevice(d);
      this.front.setDevice(d);
    };
    this.input.onDevice(this.input.device);
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.mode === 'run') this.togglePause();
        this.sound.sleep();
      } else this.sound.start();
    });
    ['click', 'keydown'].forEach((type) => window.addEventListener(type, () => this.sound.start(), { once: true })); // the theme, as soon as the browser allows it
    this.resize();
  }

  // Puts whoever the player has chosen on the board. It is called `gator`, but it
  // may well be a possum.
  mount() {
    const old = this.gator;
    this.who = chosen(this.save.data);
    this.gator = buildPlayer(this.who, this.tex, this.save.data.mine);
    this.sk.ride = this.who.ride;
    if (this.riders) {
      this.riders.welcome(this.who);
      this.rides.dress();
    }
    if (!old) return;
    if (old.root.parent) old.root.parent.add(this.gator.root);
    old.root.removeFromParent();
    old.dispose();
  }

  // Builds a map behind the loading screen and moves everything into it.
  async load(id) {
    if (this.map && this.map.id === id) return;
    this.mode = 'loading';
    const cover = $('loading');
    const bar = cover.querySelector('progress');
    this.map = MAPS[id];
    cover.querySelector('p').textContent = this.map.loading || 'Waxing the ledges';
    bar.value = 0.05;
    cover.classList.remove('done');
    await new Promise((resolve) => {
      setTimeout(resolve, 60); // let the cover appear first
    });
    if (this.stage) {
      this.stage.scene.remove(this.gator.root, this.items.group, this.errand.group, this.effects.points, this.motes.points);
      this.people.dispose();
      this.stage.dispose();
    }
    const world = this.map.build();
    plantCast(world);
    plantWays(world);
    this.stage = await buildScene(this.map, world, this.tex, this.renderer, high, (k) => {
      bar.value = k;
    });
    this.sk.world = world;
    this.chase.world = world;
    this.stage.scene.add(this.gator.root, this.items.group, this.errand.group, this.effects.points, this.motes.points);
    this.motes.suit(this.stage.mood.air || 'dust');
    if (this.stage.mirror) this.stage.mirror.hidden.push(this.motes.points);
    const { spots, count } = this.map.people;
    this.nav = new Nav(world);
    this.crowd = new Crowd(world, this.nav, { spots }, high ? count : Math.round(count * 0.7));
    const passing = this.map.traffic || [];
    this.traffic = new Traffic(world, this.nav, high ? passing : passing.filter((t, i) => i % 3 < 2));
    this.wheels = new Wheels(this.traffic.people);
    this.officer = new Officer(world, this.nav, this.crowd.spots);
    this.people = new People([...this.crowd.people, ...this.traffic.people, this.officer], high ? 8 : 4);
    this.cast = new Cast(world, this.tex, high);
    this.actors = new Group();
    // Other skaters, fewer of them on small machines.
    const locals = this.map.riders || [];
    this.riders = new Riders(world, high ? locals : locals.filter((r, i) => r.rival || i % 3 < 2));
    this.riders.welcome(this.who);
    this.rides = new Rides(this.riders.list, this.tex, high);
    this.actors.add(this.people.group, this.wheels.group, this.cast.group, this.rides.group);
    this.stage.scene.add(this.actors);
    this.indoors = 0;
  }

  // The first frame compiles the shaders and draws the big shadow map. Anyone
  // who moves stays out of it, or their shadow would stay behind for good.
  reveal() {
    this.advance(0.016);
    const movers = [this.people.group, this.wheels.group, this.rides.group, this.cast.marks, this.gator.root, this.items.group];
    movers.forEach((o) => {
      o.visible = false;
    });
    this.draw();
    this.stage.freezeShadows();
    movers.forEach((o) => {
      o.visible = true;
    });
    this.draw();
    $('loading').querySelector('progress').value = 1;
    $('loading').classList.add('done');
    this.last = performance.now();
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = $('game');
    this.renderer.setSize(w, h, false);
    this.chase.resize(w / h);
  }

  showTitle(at = 'home') {
    this.mode = 'title';
    this.input.playing = false;
    this.sound.duck(true);
    this.sound.cue('theme');
    this.sk.spawn(...this.map.title);
    this.items.load([]);
    this.clearJob();
    this.officer.away = true;
    this.struggle = null;
    this.hud.wait();
    this.front.open(at);
  }

  async startRun(run, spawn = run.spawn) {
    if (this.mode === 'loading') return;
    this.sound.start();
    this.front.close();
    const fresh = this.map.id !== run.map;
    if (fresh) {
      this.hud.wait();
      await this.load(run.map);
    }
    this.sound.duck(false);
    this.sound.cue(run.map, run.id);
    this.run = run;
    this.session = new Session(run, this.save);
    this.sk.spawn(...spawn);
    this.items.load(run.items);
    this.clearJob();
    this.struggle = null;
    this.riders.list.forEach((r) => r.start());
    this.contest = this.map.contest && !run.free ? new Contest(this.map.contest, this.riders) : null;
    this.officer.away = !!run.free || !!this.contest; // free skating is free of everything, and jam night is their night off
    this.officer.start(this.sk);
    this.chase.snap(this.sk);
    this.mode = 'run';
    this.offer = null;
    this.passed = this.door(); // straight out of one door is no reason to go back in
    this.input.release();
    this.input.playing = true;
    this.lastTick = 11;
    this.hud.startRun(run);
    if (fresh) this.reveal();
    this.sound.play({ type: 'start' });
  }

  togglePause() {
    if (this.mode === 'run') {
      this.mode = 'paused';
      this.input.playing = false;
      this.input.release();
      this.sound.duck(true);
      this.hud.pause(this.run, this.session);
    } else if (this.mode === 'paused') {
      this.mode = 'run';
      this.input.playing = true;
      this.sound.start();
      this.sound.duck(false);
      this.hud.resume();
    } else if (this.mode === 'title') this.front.act('back');
    else this.hud.act('back');
  }

  clearJob() {
    this.errand.load([]);
    this.cast.point(null);
  }

  // Who is near enough to talk to, and has something to say?
  listener() {
    const { sk, session } = this;
    if (this.mode !== 'run' || this.struggle || session.job || sk.mode !== 'ground') return null;
    const near = this.cast.nearest(sk.pos, EARSHOT);
    return near && !session.helped.has(near.job.id) ? near.job : null;
  }

  // A way out of the level, close enough to take.
  door() {
    const { sk, session } = this;
    if (this.mode !== 'run' || this.struggle || session.job || sk.mode !== 'ground' || this.listener()) return null;
    return wayNear(this.map.id, sk.pos);
  }

  // Every level is a run of its own: leaving one banks it, and the next starts
  // from the matching door.
  async leave(way) {
    const { run, sk, save } = this;
    const { score } = sk;
    save.record(run, score);
    this.sound.play({ type: 'leave', kind: way.kind });
    const next = nextRun(way.to, save);
    await this.startRun(run.free ? freeSkate(next) : next, arrival(this.map.id, way.to));
    if (score && !run.free) this.hud.react({ type: 'left', run, score });
  }

  // What is in reach. It stays on offer for a moment after the gator rolls past,
  // at full speed a manhole is under it for half a second, and for as long as one
  // that braked for it, and stopped a little late, stays put.
  scan(dt) {
    const job = this.listener();
    const way = !job && this.door();
    if (job || way) this.offer = { job, way, left: 2 };
    else if (this.offer) {
      if (!this.sk.parked) this.offer.left -= dt;
      if (this.offer.left <= 0 || this.session.job || this.struggle) this.offer = null;
    }
    if (!this.offer) this.passed = null;
  }

  // The trick buttons that take up the offer: Flip, which does nothing else on
  // the ground, and Ollie too once the gator has all but stopped.
  get answers() {
    const { offer, sk } = this;
    if (!offer || this.input.device === 'keys' || sk.mode !== 'ground' || this.passed === (offer.job || offer.way)) return [];
    return sk.speed < 5 ? ['flip', 'jump'] : ['flip'];
  }

  talk() {
    const { offer } = this;
    if (!offer || this.mode !== 'run') return;
    this.offer = null;
    if (offer.way) {
      this.leave(offer.way);
      return;
    }
    const { job } = offer;
    this.mode = 'talk';
    this.input.playing = false;
    this.input.release();
    this.sound.play({ type: 'talk', who: job.id });
    const back = () => {
      this.mode = 'run';
      this.input.playing = true;
      this.hud.resume();
    };
    this.hud.talk(job, () => {
      this.session.accept(job);
      this.sound.play({ type: 'accept' });
      this.errand.load(job.fetch || []);
      this.cast.point(job.spot || null);
      this.lastTick = 11;
      back();
    }, () => {
      this.passed = job;
      back();
    });
  }

  // One pull on the snare.
  tug() {
    if (!this.struggle || this.mode !== 'run') return;
    this.struggle.tap();
    this.chase.shake = Math.min(1, this.chase.shake + 0.35);
    this.sound.play({ type: 'tug', grip: this.struggle.grip });
  }

  wrestle(dt) {
    const { sk, officer, input } = this;
    ['jump', 'flip', 'grab', 'grind'].forEach((b) => {
      if (input.edges[`${b}Down`]) this.tug();
    });
    const end = this.struggle.update(dt);
    if (!end) return;
    this.struggle = null;
    if (end === 'lost') {
      this.finish(true);
      return;
    }
    // Off in whichever direction has the most room, away from the pole.
    const away = Math.atan2(sk.pos.x - officer.x, sk.pos.z - officer.z);
    const yaw = [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8].find((turn) => [2, 4, 6].every((far) => (
      Math.abs(this.nav.footing(sk.pos.x + Math.sin(away + turn) * far, sk.pos.z + Math.cos(away + turn) * far) - sk.pos.y) < 0.8)));
    sk.breakFree(away + (yaw || 0));
    sk.score += 1000;
    officer.lose();
    this.react({ type: 'free' });
  }

  finish(caught = false) {
    this.mode = 'results';
    this.input.playing = false;
    this.input.release();
    this.sound.duck(true);
    this.sound.play({ type: caught ? 'busted' : 'chimes' });
    const record = !caught && this.save.record(this.run, this.sk.score);
    this.hud.results(this.run, this.session, this.sk, record, caught);
  }

  frame(now) {
    const ms = Math.max(0, now - this.last); // the first frame can be stamped before boot ended
    this.last = now;
    const dt = Math.min(ms / 1000, 0.05);
    this.quality.frame(ms);
    this.input.poll();
    if (this.mode === 'title' && this.front.live) this.pose(dt);
    if (this.mode === 'loading' || (this.mode === 'title' && this.front.covered)) return;
    if (this.mode === 'talk') this.play(dt);
    else if (this.mode !== 'paused') this.advance(dt);
    this.draw();
  }

  draw() {
    this.stage.dome.position.copy(this.chase.camera.position);
    this.renderer.toneMappingExposure = this.stage.mood.exposure * (1 + this.indoors * 0.45);
    const { stage, gator } = this;
    const { lights, mood, mirror } = stage;
    const { tier } = this.quality;
    const riding = this.mode !== 'title';
    if (high) stage.soften(tier > 1);
    daylight(lights.sun, lights.around, high);
    if (mirror) {
      if (tier > 2) mirror.render(this.renderer, stage.scene, this.chase.camera);
      else mirror.off();
    }
    this.shoot(stage.scene, this.chase.camera, {
      light: lights.sun, mist: mood.mist, grade: mood.grade, time: this.clock, rider: gator.root, blur: riding && !calm, rush: calm || !riding ? 0 : Math.max(0, Math.min(1, (this.sk.speed - 9) / 9)),
    });
  }

  // Straight to the screen, or by way of the film look.
  shoot(scene, camera, look) {
    const { tier } = this.quality;
    if (tier) this.post.render(scene, camera, { ...look, detail: tier });
    else this.renderer.render(scene, camera);
  }

  // The garage behind the skater pages, built the first time somebody looks in.
  get studio() {
    if (!this.garage) this.garage = new Studio(this, calm);
    return this.garage;
  }

  pose(dt) {
    this.clock += dt;
    this.studio.update(dt);
    this.renderer.toneMappingExposure = 1.05;
    daylight(this.studio.key, this.studio.around, high);
    this.shoot(this.studio.scene, this.studio.camera, {
      light: this.studio.key, mist: 0.6, time: this.clock,
    });
  }

  advance(dt) {
    const { sk, session } = this;
    this.clock += dt;
    if (this.mode === 'run') {
      this.scan(dt);
      if (this.answers.some((b) => this.input.edges[`${b}Down`])) {
        this.talk();
        return;
      }
    }
    if (this.mode === 'run' && this.struggle) this.wrestle(dt);
    else if (this.mode === 'run') {
      sk.update(dt, this.input);
      const events = sk.events.splice(0);
      this.errand.collect(sk.pos).forEach((item) => {
        session.jobFound += 1;
        events.push({ type: 'collect', item, job: session.job });
      });
      const ended = session.errand(dt, sk);
      if (ended) {
        events.push(ended);
        if (ended.type === 'helped') sk.score += JOB_POINTS;
        this.clearJob();
        this.lastTick = 11;
      }
      this.items.collect(sk.pos).forEach((item) => {
        session.pickUp(item);
        events.push({ type: 'collect', item });
        sk.score += 250;
        sk.special = Math.min(1, sk.special + 0.06);
      });
      session.check(sk, events).forEach((goal) => events.push({ type: 'goal', goal }));
      events.forEach((e) => this.react(e));
      session.tick(dt, sk);
      this.countdown();
      this.judge();
      if (session.over) this.finish();
    }
    this.gator.root.position.copy(sk.view.pos);
    this.gator.root.quaternion.copy(sk.view.quat);
    this.gator.root.visible = this.mode !== 'title'; // the title screen has its own
    this.gator.update(sk, dt);
    if (this.struggle) this.thrash();
    this.trail(dt);
    this.items.update(dt);
    this.errand.update(dt);
    this.bystanders(dt);
    this.effects.update(dt);
    this.motes.update(this.clock, this.renderer.domElement.height);
    this.stage.update(this.clock, dt);
    // Eyes adjust to a roof overhead.
    const { room } = this.chase;
    this.indoors += ((room && !room.open ? 1 : 0) - this.indoors) * (1 - Math.exp(-3 * dt));
    this.sound.drive(sk, this.mode === 'run', this.chase.camera, this.crowd, this.officer);
    this.stage.followLight(this.gator.root.position);
    if (this.mode === 'title') {
      const swing = calm ? 0 : Math.sin(this.clock * 0.16) * 0.16;
      const tall = this.chase.camera.aspect < 0.9;
      this.chase.pose(sk.pos, 0.12 + swing, tall ? 9 : 5, 2.2, tall ? 2.6 : 3.4, tall ? 0 : 2.4);
    } else {
      this.chase.update(sk, dt);
      this.hud.update(sk, session, this.items, this.chase.camera);
    }
    this.play(dt);
  }

  // Keeps the scoreboard, for the stands and for the player.
  judge() {
    const { contest, session, sk } = this;
    if (!contest) return;
    contest.update(sk.score);
    session.place = contest.place;
    this.stage.world.table = contest.table;
    contest.news.splice(0).forEach((e) => this.react(e));
    if (session.over) session.check(sk, []).forEach((goal) => this.react({ type: 'goal', goal }));
  }

  // Everybody on screen who is not the gator.
  play(dt) {
    const { sk, session, chase } = this;
    if (this.mode === 'talk') this.clock += dt;
    chase.camera.updateMatrixWorld();
    this.people.update(this.clock, dt, sk.pos, chase.camera);
    this.rides.update(dt, chase.camera);
    this.cast.update(this.clock, dt, sk.pos, (job) => (this.mode === 'run' || this.mode === 'talk') && !session.job && !session.helped.has(job.id));
  }

  // Gets the stands on their feet.
  rouse(points) {
    const { world } = this.stage;
    world.cheer = Math.max(world.cheer || 0, Math.min(1, points / 5000));
  }

  bystanders(dt) {
    const {
      sk, crowd, officer, riders, traffic,
    } = this;
    const live = this.mode === 'run';
    crowd.update(dt, sk, live);
    traffic.update(dt, sk, officer.away ? crowd.people : [...crowd.people, officer], live && !this.struggle);
    this.wheels.update();
    traffic.events.splice(0).forEach((e) => this.sound.play(e));
    traffic.said.splice(0).forEach((line) => {
      if (live) this.hud.say(line);
    });
    // The jam waits while you run an errand, like the clock does.
    if (!this.contest || !this.session || !this.session.job) riders.update(dt, sk, [...crowd.people, ...traffic.people]);
    riders.list.forEach((r) => r.happened.splice(0).forEach((e) => {
      if (e.type === 'bank' && e.points > 1200) this.rouse(e.points);
      if (live && ['ollie', 'land', 'grind'].includes(e.type)) {
        this.sound.play({
          type: e.type, kind: e.kind, x: r.x, z: r.z,
        }, 0.6);
      }
    }));
    riders.said.splice(0).forEach((line) => {
      if (live) this.speak(line);
    });
    crowd.said.splice(0).forEach((line) => {
      const { who } = line;
      if (line.yelp) {
        this.sound.play({
          type: 'yelp', pitch: (who.id * 0.37) % 1, x: who.x, z: who.z,
        });
      } else this.speak(line);
    });
    this.roar = (this.roar || 0) - dt;
    if (live && this.roar <= 0) {
      const count = crowd.cheering(sk);
      if (count > 1) {
        this.roar = 3.2;
        this.sound.play({ type: 'cheer', count });
      }
    }
    if (!live || officer.away) return;
    officer.update(dt, sk);
    officer.said.splice(0).forEach((line) => this.speak(line));
    officer.events.splice(0).forEach((e) => {
      if (e.type === 'caught') {
        this.struggle = new Struggle(officer.round);
        sk.seize();
        this.chase.shake = 1.2;
      }
      if (e.type === 'missed') sk.score += 250;
      this.react({ ...e, x: officer.x, z: officer.z });
    });
  }

  // A line over somebody's head, and what it sounds like from here.
  speak(line) {
    const { who, kind } = line;
    this.hud.say(line);
    this.sound.play({
      type: 'say', kind, id: who.id, x: who.x, z: who.z,
    });
  }

  // On the end of a rope and not happy about it.
  thrash() {
    const { root, jaw } = this.gator;
    const { grip } = this.struggle;
    root.rotateZ(Math.sin(this.clock * 21) * (0.16 + grip * 0.4));
    root.rotateY(Math.sin(this.clock * 13) * (0.12 + grip * 0.25));
    if (jaw) jaw.rotation.x = 0.3 + Math.abs(Math.sin(this.clock * 9)) * 0.3;
    if (Math.random() < 0.3) {
      this.effects.emit(2, this.sk.pos, {
        color: DUST, spread: 3, up: 1.6, size: 0.16, life: 0.5, gravity: 4, alpha: 0.5,
      });
    }
  }

  countdown() {
    const { session } = this;
    const left = Math.ceil(session.job ? session.jobLeft : session.timeLeft);
    if (left < this.lastTick && left > 0) {
      this.lastTick = left;
      if (left <= 10) this.sound.play({ type: 'tick', left });
    }
  }

  react(e) {
    const { sk, effects, chase } = this;
    this.sound.play(e);
    this.hud.react(e);
    if (e.type === 'bank') {
      this.crowd.applaud(e.points);
      this.riders.applaud(e.points, sk.pos);
      this.rouse(e.points * 1.5);
    }
    if (e.type === 'push') {
      if (sk.onGrass) this.turf(4, 2.4, 2.8);
      effects.emit(2, sk.pos, {
        color: DUST, spread: 1.2, up: 0.5, size: 0.08, life: 0.5, gravity: -0.3, alpha: 0.28,
      });
    } else if (e.type === 'land') {
      chase.shake = Math.min(1, e.impact * 0.06);
      if (sk.onGrass) this.turf(e.clean ? 16 : 7, 5, 4.4);
      effects.emit(e.clean ? 9 : 4, sk.pos, {
        color: DUST, spread: 3.6, up: 0.5, size: 0.13, life: 0.8, gravity: -0.4, alpha: 0.45,
      });
    } else if (e.type === 'bail') {
      chase.shake = 1.4;
      if (sk.onGrass) this.turf(22, 5.6, 5);
      effects.emit(14, sk.pos, {
        color: DUST, spread: 4.4, up: 1.4, size: 0.2, life: 1.1, gravity: -0.5, alpha: 0.42,
      });
    } else if (e.type === 'splash') {
      effects.emit(70, sk.pos, {
        kind: 'drop', color: WATER, spread: 4.4, up: 6, size: 0.028, life: 1, gravity: 10, alpha: 0.85, wide: 0.9,
      });
      effects.emit(8, sk.pos, {
        color: WATER, spread: 2.4, up: 2.4, size: 0.28, life: 0.8, gravity: 3, alpha: 0.4, wide: 0.8,
      });
      effects.emit(3, sk.pos, {
        kind: 'ring', color: WATER, spread: 0, up: 0, size: 1.3, life: 1.8, gravity: 0, alpha: 0.3,
      });
    } else if (e.type === 'collect') {
      effects.emit(18, e.item, {
        kind: 'paper', color: e.item.kind === 'letter' ? CONFETTI : PAPER, spread: 5, up: 4, size: 0.07, life: 1.6, gravity: 5, floor: sk.pos.y,
      });
    } else if (['goal', 'helped', 'free'].includes(e.type)) {
      effects.emit(60, sk.pos, {
        kind: 'paper', color: CONFETTI, spread: 9, up: 11, size: 0.06, life: 3, gravity: 6,
      });
    }
  }

  trail(dt) {
    const { sk, effects } = this;
    if (this.mode !== 'run') return;
    if (sk.mode === 'grind' && Math.random() < dt * 70) {
      const metal = ['rail', 'coping', 'beam'].includes(sk.grind.rail.kind);
      effects.emit(metal ? 3 : 1, sk.pos, metal ? {
        kind: 'spark', color: SPARK, spread: 2.6, up: 2.4, size: 0.02, life: 0.55, gravity: 11, along: sk.fwd.clone().multiplyScalar(-2.4), wide: 0.08, floor: this.sk.world.sample(sk.pos.x, sk.pos.z, {}).h,
      } : {
        color: DUST, spread: 1, up: 0.5, size: 0.08, life: 0.5, gravity: 0.5, alpha: 0.4,
      });
    } else if (sk.mode === 'ground' && (sk.onGrass || sk.braking) && sk.speed > 4 && Math.random() < dt * 24) {
      if (sk.onGrass) this.turf(1, 2, 3.4);
      else {
        effects.emit(1, sk.pos, {
          color: DUST, spread: 0.8, up: 0.5, size: 0.09, life: 0.7, gravity: -0.3, alpha: 0.35,
        });
      }
    }
  }

  // Blades of grass, and a little of what they grew in.
  turf(count, spread, up) {
    this.effects.emit(count, this.sk.pos, {
      kind: 'blade', color: TURF, spread, up, size: 0.09, life: 1.1, gravity: 9, wide: 0.7,
    });
    this.effects.emit(Math.ceil(count / 3), this.sk.pos, {
      color: SOIL, spread, up: up * 0.6, size: 0.05, life: 0.45, gravity: 5, alpha: 0.5,
    });
  }
}

async function boot() {
  const bar = $('loading').querySelector('progress');
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
  } catch {
    $('loading').querySelector('p').textContent = 'This browser could not start WebGL, which the game needs. Try another browser, or turn on hardware acceleration.';
    return;
  }
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = high ? BasicShadowMap : PCFShadowMap; // light.js softens the first by itself
  const tex = await makeTextures((k) => {
    bar.value = k * 0.6;
  });
  tex.wear = wearMap(high ? 1024 : 512);
  if (high) relief.value = carve(1024);
  tex.tags = await tagSheet(high ? 2048 : 1024);
  const game = new Game(renderer, tex);
  await game.load('campus');
  game.showTitle();
  game.reveal();
  renderer.setAnimationLoop((now) => game.frame(now));
  window.gatorSkater = game; // handy in the console
}

boot();
