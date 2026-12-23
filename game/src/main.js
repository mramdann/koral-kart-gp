import { STEP, TITLE } from './config.js';
import { openStage } from './stage.js';
import { createCup, CUPS } from './race/cup.js';
import { createFeatBook } from './race/feats.js';
import { RACERS } from './race/roster.js';
import { ISLANDS } from './track/islands.js';
import { COUNTDOWN_TIME, createRace, INTRO_TIME } from './race/race.js';
import { createCamera, createCameraman } from './render/camera.js';
import { createMenus } from './render/menus.js';
import { createSound } from './audio/sound.js';
import { createInput } from './input.js';
import { reachRound, runScene, SCENES } from './shots.js';
const LONGEST_FRAME = 0.1, LAYOUT_HEIGHT = 720, SHARPEST = 1600;
const params = new URLSearchParams(window.location.search);
const canvas = document.getElementById('game'), status = document.getElementById('status'), context = canvas.getContext('2d', { alpha: false });
const camera = createCamera(), cameraman = createCameraman(camera), menus = createMenus(), featBook = createFeatBook();
let stage = null, race = null, detail = 1;
function resize() {
  const wanted = window.innerWidth * Math.min(2, window.devicePixelRatio || 1);
  const scale = (Math.min(wanted, SHARPEST) / window.innerWidth) * detail;
  canvas.width = Math.max(320, Math.round(window.innerWidth * scale));
  canvas.height = Math.max(180, Math.round(window.innerHeight * scale));
  camera.resize(canvas.width, canvas.height); }
function newRace(island, options) {
  stage = openStage(island); race = createRace(stage.course, { featBook, ...options });
  stage.effects.clear(); stage.scene.clearMarks(); stage.hud.reset(); }
function advance(input, sound) {
  const { effects, scene, hud } = stage, events = race.step(input);
  for (const ev of events) { effects.react(ev); hud.react(ev); if (sound !== null) sound.react(ev);
    if (ev.kart.isPlayer && (ev.type === 'spin' || ev.type === 'bump')) cameraman.shake(ev.type === 'spin' ? 0.8 : 0.3); }
  for (const k of race.karts) effects.trail(k, race.clock, scene.addTyreMark);
  if (race.player.finished && race.player.rank === 1 && race.sinceFinish < 14) effects.shower(race.player);
  if (race.cup !== null && race.player.finished) race.cup.score(race.ranking);
  effects.step(STEP); hud.step(STEP, race); }
function withLayout(paint) { const s = canvas.height / LAYOUT_HEIGHT; context.save(); context.scale(s, s); paint(canvas.width / s, LAYOUT_HEIGHT); context.restore(); }
function paintRace(time, muted) { stage.scene.draw(context, camera, race, time); withLayout((w, h) => { if (race.player.finished) menus.drawResults(context, race, w, h); else stage.hud.draw(context, race, w, h, time); menus.drawCorner(context, w, muted, true); }); }
function playShot(name) { const scene = SCENES[name] ?? SCENES[1]; const { cup, options } = reachRound(scene, params); newRace(scene.round, { ...options, cup }); const idle = { throttle: 0, brake: 0, steer: 0, drift: false, useItem: false }; runScene(name, race, () => { advance(idle, null); cameraman.film(race, STEP); }, params.has('moment') ? Number(params.get('moment')) : undefined); paintRace(race.clock + 10, false); requestAnimationFrame(() => { paintRace(race.clock + 10, false); window.__shotState = { clock: race.clock, rank: race.player.rank, lap: race.player.lap, at: race.player.place.s / race.course.length }; window.__shotReady = true; }); }
function playGame() {
  const input = createInput(canvas), sound = createSound(), totalEvents = 2 + ISLANDS.length;
  const choice = { racer: 0, difficulty: 1, event: 0, mode: 'cup', mirrored: false };
  let cup = null, screen = 'title', last = performance.now(), owed = 0, slowFrames = 0, useItem = false, frames = 0;
  const fixedSeed = Number.parseInt(params.get('seed') ?? '', 10);
  const freshSeed = () => (Number.isInteger(fixedSeed) ? fixedSeed : Math.floor(Math.random() * 1e9));
  const announce = (m) => { status.textContent = m; };
  const previewIsland = () => (choice.event < 2 ? CUPS[choice.event].islands[0] : choice.event - 2);
  function showTitle() { screen = 'title'; showGrid(); announce(TITLE + ': 6 islands, 12 rivals, falling reef tide every lap.'); }
  function showGrid() { newRace(previewIsland(), { seed: 5, racer: choice.racer, difficulty: choice.difficulty, mirrored: choice.mirrored, mode: choice.mode }); }
  function startEvent() { cup = (choice.mode !== 'trial' && choice.event < 2) ? createCup(choice.event) : null; startRace(); }
  function startRace() { screen = 'race'; owed = 0; const idx = cup !== null ? cup.islands[cup.round] : previewIsland();
    newRace(idx, { seed: freshSeed(), racer: choice.racer, difficulty: choice.difficulty, cup, mode: cup !== null ? 'cup' : choice.mode === 'trial' ? 'trial' : 'single', mirrored: choice.mirrored });
    announce(race.course.plan.name + '. On the grid.'); }
  function raceOn() { if (cup !== null && !cup.isOver()) { cup.nextRound(); startRace(); } else startEvent(); }
  function chooseRacer(i) { choice.racer = (i + RACERS.length) % RACERS.length; showGrid(); }
  function chooseEvent(i) { choice.event = (i + totalEvents) % totalEvents; showGrid(); announce(choice.event < 2 ? CUPS[choice.event].name + ', three races.' : race.course.plan.name + ', one race.'); }
  function handle(press) { let { kind, value } = press;
    if (kind === 'click') { const s = canvas.height / LAYOUT_HEIGHT; const a = menus.hit((press.x * canvas.width) / s, press.y * LAYOUT_HEIGHT); if (!a) return; ({ action: kind, value } = a); sound.play('click'); }
    if (kind === 'mute') sound.toggleMute();
    else if (screen === 'title') {
      if (kind === 'confirm' || kind === 'start') startEvent();
      else if (kind === 'event') chooseEvent(value); else if (kind === 'nextEvent') chooseEvent(choice.event + 1);
      else if (kind === 'racer') chooseRacer(value); else if (kind === 'previous') chooseRacer(choice.racer - 1); else if (kind === 'next') chooseRacer(choice.racer + 1);
      else if (kind === 'difficulty') choice.difficulty = value; else if (kind === 'mode') { choice.mode = value; showGrid(); } else if (kind === 'mirror') { choice.mirrored = !choice.mirrored; showGrid(); }
      else if (kind === 'harder') choice.difficulty = Math.min(2, choice.difficulty + 1); else if (kind === 'easier') choice.difficulty = Math.max(0, choice.difficulty - 1);
    } else if (kind === 'item') useItem = true;
    else if (kind === 'pause' && !race.player.finished) { screen = screen === 'paused' ? 'race' : 'paused'; announce(screen === 'paused' ? 'Paused.' : 'Racing.'); }
    else if (kind === 'restart' && race.player.finished) raceOn();
    else if (kind === 'restart' && screen === 'paused') startRace();
    else if (kind === 'title' && (screen === 'paused' || race.player.finished)) showTitle();
    else if (kind === 'confirm' && screen === 'paused') screen = 'race';
    else if (kind === 'confirm' && race.player.finished && race.sinceFinish > 1) raceOn(); }
  function watchPace(el) { slowFrames = el > 0.024 ? slowFrames + 1 : Math.max(0, slowFrames - 2); if (slowFrames < 45 || detail <= 0.5) return; slowFrames = 0; if (!camera.sparing) { camera.sparing = true; return; } detail = Math.max(0.5, detail - 0.17); resize(); }
  function frame(now) { requestAnimationFrame(frame); frames += 1; const el = (now - last) / 1000; last = now; const ps = input.takePresses(); if (ps.length > 0) sound.wake(); ps.forEach(handle); if (!document.hidden) watchPace(el); const t = now / 1000;
    if (screen === 'race') { owed += Math.min(el, LONGEST_FRAME); while (owed >= STEP) { const d = input.drive(); d.useItem = useItem; useItem = false; const fb = race.player.finished; advance(d, sound); if (race.player.finished && !fb) announce('Finished in place ' + race.player.rank + '.'); owed -= STEP; } cameraman.film(race, Math.min(el, LONGEST_FRAME), input.lookingBack()); }
    else if (screen === 'title') cameraman.showroom(race, t);
    sound.follow(screen === 'title' ? null : race, screen === 'paused'); menus.begin();
    if (screen === 'title') { stage.scene.draw(context, camera, race, t); withLayout((w, h) => { menus.drawTitle(context, w, h, choice, t, featBook.count ? featBook.count() : 0); menus.drawCorner(context, w, sound.isMuted(), false); }); }
    else { paintRace(race.clock + INTRO_TIME + COUNTDOWN_TIME, sound.isMuted()); if (screen === 'paused') withLayout((w, h) => menus.drawPause(context, w, h)); } }
  document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'race' && !race.player.finished) screen = 'paused'; });
  showTitle(); requestAnimationFrame(frame);
  if (params.has('probe')) window.__probe = () => ({ screen, race, course: race.course, event: choice.event, mode: choice.mode, mirrored: choice.mirrored, frames, muted: sound.isMuted(), areas: menus.areas() });
}
window.addEventListener('resize', resize); resize();
if (params.has('shot')) playShot(params.get('shot')); else playGame();
