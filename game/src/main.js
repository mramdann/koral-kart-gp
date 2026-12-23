// Boot and the one loop. Input is read every frame, the race advances in fixed 1/60 s steps, and the
// scene, dashboard and menus are painted on one canvas. Screens: title, race, paused, results.
//
// ?seed=N repeats a race exactly. ?shot=1..4 plays one of the scenes in shots.js, paints it, and sets
// window.__shotReady when the picture is on screen. ?probe lets tools/playtest.ts read the race while it
// plays with real key presses and clicks.
import { STEP, TITLE } from './config.js';
import { openStage } from './stage.js';
import { createCup } from './race/cup.js';
import { COUNTDOWN_TIME, createRace, INTRO_TIME } from './race/race.js';
import { createCamera, createCameraman } from './render/camera.js';
import { createMenus } from './render/menus.js';
import { createSound } from './audio/sound.js';
import { createInput } from './input.js';
import { reachRound, runScene, SCENES } from './shots.js';

/** Catch up at most this much in one frame; a longer stall (a hidden tab) is dropped. */
const LONGEST_FRAME = 0.1;
const LAYOUT_HEIGHT = 720;
const SHARPEST = 1600;

const params = new URLSearchParams(window.location.search);
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const context = canvas.getContext('2d', { alpha: false });

const camera = createCamera();
const cameraman = createCameraman(camera);
const menus = createMenus();

/** The island on screen: { course, effects, scene, hud }. */
let stage = null;
let race = null;
let detail = 1;

function resize() {
  const wanted = window.innerWidth * Math.min(2, window.devicePixelRatio || 1);
  const scale = (Math.min(wanted, SHARPEST) / window.innerWidth) * detail;
  canvas.width = Math.max(320, Math.round(window.innerWidth * scale));
  canvas.height = Math.max(180, Math.round(window.innerHeight * scale));
  camera.resize(canvas.width, canvas.height);
}

function newRace(island, options) {
  stage = openStage(island);
  race = createRace(stage.course, options);
  stage.effects.clear();
  stage.scene.clearMarks();
  stage.hud.reset();
}

/** One fixed step of everything that moves. `sound` is null while a scene is being staged. */
function advance(input, sound) {
  const { effects, scene, hud } = stage;
  const events = race.step(input);
  for (const event of events) {
    effects.react(event);
    hud.react(event);
    if (sound !== null) sound.react(event);
    if (event.kart.isPlayer && (event.type === 'spin' || event.type === 'bump')) cameraman.shake(event.type === 'spin' ? 0.8 : 0.3);
  }
  for (const kart of race.karts) effects.trail(kart, race.clock, scene.addTyreMark);
  if (race.player.finished && race.player.rank === 1 && race.sinceFinish < 14) effects.shower(race.player);
  if (race.cup !== null && race.player.finished) race.cup.score(race.ranking);
  effects.step(STEP);
  hud.step(STEP, race);
}

/** Lay out the 2D layers in a space 720 high, as wide as the window's shape asks. */
function withLayout(paint) {
  const scale = canvas.height / LAYOUT_HEIGHT;
  context.save();
  context.scale(scale, scale);
  paint(canvas.width / scale, LAYOUT_HEIGHT);
  context.restore();
}

function paintRace(time, muted) {
  stage.scene.draw(context, camera, race, time);
  withLayout((width, height) => {
    if (race.player.finished) menus.drawResults(context, race, width, height);
    else stage.hud.draw(context, race, width, height, time);
    menus.drawCorner(context, width, muted, true);
  });
}

function playShot(name) {
  const scene = SCENES[name] ?? SCENES[1];
  const { cup, options } = reachRound(scene, params);
  newRace(scene.round, { ...options, cup });
  const idle = { throttle: 0, brake: 0, steer: 0, drift: false, useItem: false };
  runScene(name, race, () => {
    advance(idle, null);
    cameraman.film(race, STEP);
  }, params.has('moment') ? Number(params.get('moment')) : undefined);
  paintRace(race.clock + 10, false);
  requestAnimationFrame(() => {
    paintRace(race.clock + 10, false);
    window.__shotState = { clock: race.clock, rank: race.player.rank, lap: race.player.lap, at: race.player.place.s / race.course.length };
    window.__shotReady = true;
  });
}

function playGame() {
  const input = createInput(canvas);
  const sound = createSound();
  /** `event` is 0 for the cup, or 1 to 3 for a single race on that island. */
  const choice = { racer: 0, difficulty: 1, event: 0 };
  let cup = null;
  const fixedSeed = Number.parseInt(params.get('seed') ?? '', 10);
  const freshSeed = () => (Number.isInteger(fixedSeed) ? fixedSeed : Math.floor(Math.random() * 1e9));
  let screen = 'title';
  let last = performance.now();
  let owed = 0;
  let slowFrames = 0;
  let useItem = false;
  let frames = 0;

  const announce = (message) => { status.textContent = message; };

  function showTitle() {
    screen = 'title';
    showGrid();
    announce(`${TITLE}. Choose a racer with left and right and an event with Tab, then press Enter to start.`);
  }

  /** The title's backdrop: the chosen island with the field on its grid. */
  function showGrid() {
    newRace(Math.max(0, choice.event - 1), { seed: 5, racer: choice.racer, difficulty: choice.difficulty });
  }

  function startEvent() {
    cup = choice.event === 0 ? createCup() : null;
    startRace();
  }

  function startRace() {
    screen = 'race';
    owed = 0;
    newRace(cup === null ? choice.event - 1 : cup.round, { seed: freshSeed(), racer: choice.racer, difficulty: choice.difficulty, cup });
    announce(`${race.course.plan.name}. On the grid. Three lights, then go.`);
  }

  /** After the flag: the cup's next island, a new cup, or the same island again. */
  function raceOn() {
    if (cup !== null && !cup.isOver()) {
      cup.nextRound();
      startRace();
    } else startEvent();
  }

  function chooseRacer(index) {
    choice.racer = (index + 6) % 6;
    showGrid();
  }

  function chooseEvent(index) {
    choice.event = index % 4;
    showGrid();
    announce(choice.event === 0 ? 'Koral Cup, three races.' : `${race.course.plan.name}, one race.`);
  }

  /** What each press does depends on the screen; a click becomes the button under it. */
  function handle(press) {
    let { kind, value } = press;
    if (kind === 'click') {
      const scale = canvas.height / LAYOUT_HEIGHT;
      const area = menus.hit((press.x * canvas.width) / scale, press.y * LAYOUT_HEIGHT);
      if (!area) return;
      ({ action: kind, value } = area);
      sound.play('click');
    }
    if (kind === 'mute') sound.toggleMute();
    else if (screen === 'title') {
      if (kind === 'confirm' || kind === 'start') startEvent();
      else if (kind === 'event') chooseEvent(value);
      else if (kind === 'nextEvent') chooseEvent(choice.event + 1);
      else if (kind === 'racer') chooseRacer(value);
      else if (kind === 'previous') chooseRacer(choice.racer - 1);
      else if (kind === 'next') chooseRacer(choice.racer + 1);
      else if (kind === 'difficulty') choice.difficulty = value;
      else if (kind === 'harder') choice.difficulty = Math.min(2, choice.difficulty + 1);
      else if (kind === 'easier') choice.difficulty = Math.max(0, choice.difficulty - 1);
    } else if (kind === 'item') useItem = true;
    else if (kind === 'pause' && !race.player.finished) {
      screen = screen === 'paused' ? 'race' : 'paused';
      announce(screen === 'paused' ? 'Paused.' : 'Racing.');
    } else if (kind === 'restart' && race.player.finished) raceOn();
    else if (kind === 'restart' && screen === 'paused') startRace();
    else if (kind === 'title' && (screen === 'paused' || race.player.finished)) showTitle();
    else if (kind === 'confirm' && screen === 'paused') screen = 'race';
    else if (kind === 'confirm' && race.player.finished && race.sinceFinish > 1) raceOn();
  }

  /** Too many slow frames in a row: paint more plainly, then with fewer pixels, rather than drop the pace. */
  function watchPace(elapsed) {
    slowFrames = elapsed > 0.024 ? slowFrames + 1 : Math.max(0, slowFrames - 2);
    if (slowFrames < 45 || detail <= 0.5) return;
    slowFrames = 0;
    if (!camera.sparing) {
      camera.sparing = true;
      return;
    }
    detail = Math.max(0.5, detail - 0.17);
    resize();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    frames += 1;
    const elapsed = (now - last) / 1000;
    last = now;
    const presses = input.takePresses();
    if (presses.length > 0) sound.wake();
    presses.forEach(handle);
    if (!document.hidden) watchPace(elapsed);

    const time = now / 1000;
    if (screen === 'race') {
      owed += Math.min(elapsed, LONGEST_FRAME);
      while (owed >= STEP) {
        const drive = input.drive();
        drive.useItem = useItem;
        useItem = false;
        const finishedBefore = race.player.finished;
        advance(drive, sound);
        if (race.player.finished && !finishedBefore) announce(`Finished in place ${race.player.rank}.`);
        owed -= STEP;
      }
      cameraman.film(race, Math.min(elapsed, LONGEST_FRAME), input.lookingBack());
    } else if (screen === 'title') cameraman.showroom(race, time);
    sound.follow(screen === 'title' ? null : race, screen === 'paused');

    menus.begin();
    if (screen === 'title') {
      stage.scene.draw(context, camera, race, time);
      withLayout((width, height) => {
        menus.drawTitle(context, width, height, choice, time);
        menus.drawCorner(context, width, sound.isMuted(), false);
      });
    } else {
      paintRace(race.clock + INTRO_TIME + COUNTDOWN_TIME, sound.isMuted());
      if (screen === 'paused') withLayout((width, height) => menus.drawPause(context, width, height));
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'race' && !race.player.finished) screen = 'paused';
  });
  showTitle();
  requestAnimationFrame(frame);
  if (params.has('probe')) window.__probe = () => ({ screen, race, course: race.course, event: choice.event, frames, muted: sound.isMuted(), areas: menus.areas() });
}

window.addEventListener('resize', resize);
resize();
if (params.has('shot')) playShot(params.get('shot'));
else playGame();
