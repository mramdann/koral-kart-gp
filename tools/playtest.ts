// Plays the game the way a person does, with real key presses, mouse moves and clicks sent to Chrome,
// and checks that each one does what the screen says. ?probe only lets it read the race; every action
// goes through the keyboard and the mouse.
//   node tools/playtest.ts [menus | keys | mouse] [--out dir]   (no name: all three, side by side)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { option, pause, withChrome, type Tab } from './chrome.ts';

const [WIDTH, HEIGHT] = [1280, 720];
const out = option('out', '');
const KEYS: Record<string, [string, number]> = {
  KeyW: ['w', 87], KeyA: ['a', 65], KeyD: ['d', 68], KeyS: ['s', 83], KeyE: ['e', 69], KeyP: ['p', 80], KeyM: ['m', 77], KeyR: ['r', 82],
  Space: [' ', 32], Tab: ['Tab', 9], Enter: ['Enter', 13], Escape: ['Escape', 27], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39], ArrowUp: ['ArrowUp', 38],
};

interface Report { name: string; passed: number; failed: string[] }

/** Where the player is and where the road goes next, read in one call. */
const VIEW = `(() => {
  const { screen, race, course, frames, muted } = window.__probe();
  const p = race.player;
  const look = course.pointAt(p.place.s + 6 + p.speed * 0.45);
  const aim = course.pointAt(p.place.s + 6 + p.speed * 0.45, look.line);
  let error = Math.atan2(aim.y - p.y, aim.x - p.x) - p.course;
  error = Math.atan2(Math.sin(error), Math.cos(error));
  let bend = 0;
  for (let i = 0; i < 9; i += 1) bend = Math.max(bend, Math.abs(course.pointAt(p.place.s + 4 + i * 3).curve ?? 0));
  return { screen, frames, muted, error, bend, clock: race.clock, lap: p.lap, rank: p.rank, speed: p.speed, item: p.item, charges: p.charges, drift: p.drift,
    charge: p.driftCharge, boost: p.boostTime, finished: p.finished, x: p.x, course: p.course, sinceFinish: race.sinceFinish, racer: p.racer.name, surface: p.surface, difficulty: race.difficulty, island: race.course.plan.id, round: race.cup ? race.cup.round : -1, points: race.cup ? race.cup.pointsOf(p.racer) : -1 };
})()`;

function player(tab: Tab, name: string) {
  const report: Report = { name, passed: 0, failed: [] };
  const down = new Set<string>();
  const key = async (code: string, press: boolean) => {
    if (down.has(code) === press) return;
    if (press) down.add(code);
    else down.delete(code);
    const [text, number] = KEYS[code]!;
    await tab.send('Input.dispatchKeyEvent', { type: press ? 'rawKeyDown' : 'keyUp', code, key: text, windowsVirtualKeyCode: number });
  };
  const mouse = (type: string, x: number, y: number, button = 'none', buttons = 0) => tab.send('Input.dispatchMouseEvent', { type, x, y, button, buttons, clickCount: type === 'mouseMoved' ? 0 : 1 });
  const view = () => tab.read(VIEW);
  /** Wait until the game has painted twice more, so whatever was pressed has been dealt with. */
  const settle = async () => {
    const from = await tab.read('window.__probe().frames');
    for (let i = 0; i < 100 && (await tab.read('window.__probe().frames')) < from + 2; i += 1) await pause(50);
  };
  return {
    report, key, mouse, view,
    tap: async (code: string) => {
      await key(code, true);
      await pause(60);
      await key(code, false);
      await settle();
    },
    /** Click the button that does `action`, wherever the menu drew it. */
    click: async (action: string, value?: number) => {
      const area = await tab.read(`window.__probe().areas.findLast((a) => a.action === '${action}' && (${value ?? 'undefined'} === undefined || a.value === ${value}))`);
      if (!area) return void report.failed.push(`no button for ${action}`);
      const scale = HEIGHT / 720;
      const [x, y] = [(area.x + area.width / 2) * scale, (area.y + area.height / 2) * scale];
      await mouse('mouseMoved', x, y);
      await mouse('mousePressed', x, y, 'left', 1);
      await pause(60);
      await mouse('mouseReleased', x, y, 'left');
      await settle();
    },
    check: (what: string, ok: boolean, seen: unknown = '') => {
      if (ok) report.passed += 1;
      else report.failed.push(`${what} ${JSON.stringify(seen)}`);
    },
    waitFor: async (test: (now: any) => boolean, seconds: number) => {
      for (let i = 0; i < seconds * 10; i += 1) {
        const now = await view();
        if (now && test(now)) return now;
        await pause(100);
      }
      return view();
    },
    picture: async (label: string) => {
      if (out === '') return;
      const { data } = await tab.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
      writeFileSync(join(out, `${name}-${label}.jpg`), Buffer.from(data, 'base64'));
    },
    done: async () => {
      report.failed.push(...tab.problems.map((problem) => `page error: ${problem}`), ...tab.outside.map((url) => `network request: ${url}`));
      await tab.close();
      return report;
    },
  };
}

type Open = (query: string) => Promise<Tab>;

/** Title choices, start, pause, mute, restart and back to the title, by key and by click. */
async function testMenus(open: Open): Promise<Report> {
  const hands = player(await open('?probe&seed=3'), 'menus');
  let now = await hands.waitFor((view) => view.screen === 'title' && view.frames > 5, 20);
  hands.check('opens on the title', now?.screen === 'title', now);
  await hands.picture('title');
  await hands.tap('ArrowRight');
  now = await hands.view();
  hands.check('right arrow picks the next racer', now.racer === 'BRAM', now.racer);
  await hands.tap('ArrowUp');
  await hands.click('racer', 3);
  now = await hands.view();
  hands.check('a click picks a racer', now.racer === 'TOGO', now.racer);
  await hands.click('event', 2);
  hands.check('a click picks an island', (await hands.view()).island === 'bara', (await hands.view()).island);
  await hands.tap('Tab');
  hands.check('Tab moves to the next island', (await hands.view()).island === 'lampion', (await hands.view()).island);
  await hands.picture('title-night');
  await hands.click('event', 0);
  await hands.click('difficulty', 0);
  await hands.tap('KeyM');
  hands.check('M mutes', (await hands.view()).muted === true);
  await hands.click('mute');
  hands.check('the speaker button unmutes', (await hands.view()).muted === false);
  await hands.click('start');
  now = await hands.view();
  hands.check('START starts the race with the chosen racer and difficulty', now.screen === 'race' && now.racer === 'TOGO' && now.difficulty === 0, now);
  await hands.waitFor((view) => view.clock > -1.4, 10);
  await hands.picture('lights');
  await hands.tap('KeyP');
  const stopped = await hands.view();
  await pause(500);
  now = await hands.view();
  hands.check('P pauses the clock', now.screen === 'paused' && now.clock === stopped.clock, [now.screen, now.clock, stopped.clock]);
  await hands.picture('paused');
  await hands.tap('Escape');
  hands.check('Escape resumes', (await hands.view()).screen === 'race');
  await hands.click('pause');
  hands.check('the pause button pauses', (await hands.view()).screen === 'paused');
  await hands.click('restart');
  now = await hands.view();
  hands.check('restart goes back to the grid', now.screen === 'race' && now.clock < -3, now.clock);
  await hands.click('pause');
  await hands.click('title');
  hands.check('and out to the title', (await hands.view()).screen === 'title');
  return hands.done();
}

/** Steer by key for `seconds`, or until `until` says so, drifting through bends and using items. */
async function driveByKeys(hands: ReturnType<typeof player>, seconds: number, until: (now: any) => boolean) {
  const seen = { items: 0, drifts: 0, turbos: 0, top: 0, offRoad: 0, looks: 0 };
  let last = await hands.view();
  const end = Date.now() + seconds * 1000;
  await hands.key('KeyW', true);
  while (Date.now() < end) {
    const now = await hands.view();
    if (until(now)) break;
    const limit = now.drift !== 0 ? 0.02 : 0.06;
    await hands.key('KeyA', now.error > limit);
    await hands.key('KeyD', now.error < -limit);
    const slide = Math.abs(now.error) > 0.3 && now.speed > 15 && now.bend > 0.03;
    const keep = now.drift !== 0 && now.bend > 0.022 && now.error * now.drift < 0.22;
    await hands.key('Space', slide || keep);
    if (now.item !== '' && now.bend < 0.02) {
      await hands.tap('KeyE');
      seen.items += 1;
    }
    if (now.drift !== 0 && last.drift === 0) seen.drifts += 1;
    if (now.boost > 0.3 && last.charge > 0.75 && now.charge === 0) seen.turbos += 1;
    if (now.surface !== 'road' && now.surface !== 'deck') seen.offRoad += 1;
    seen.looks += 1;
    seen.top = Math.max(seen.top, now.speed);
    last = now;
    await pause(12);
  }
  for (const code of ['KeyW', 'KeyA', 'KeyD', 'Space']) await hands.key(code, false);
  return seen;
}

/** A whole race on the keyboard: lights, three laps, items, drifts, the flag, and another race. */
async function testKeys(open: Open): Promise<Report> {
  const hands = player(await open('?probe&seed=3'), 'keys');
  await hands.waitFor((view) => view.screen === 'title' && view.frames > 5, 20);
  await hands.tap('Enter');
  await hands.waitFor((view) => view.clock > -0.5, 10);
  await hands.key('KeyW', true);
  let now = await hands.waitFor((view) => view.clock > 0.1, 4);
  hands.check('revving on the last light gives a rocket start', now.boost > 0, now.boost);
  const [startFrames, startTime] = [now.frames, Date.now()];
  const seen = await driveByKeys(hands, 170, (view) => view.finished);
  now = await hands.view();
  const pace = (now.frames - startFrames) / ((Date.now() - startTime) / 1000);
  hands.check('three laps by keyboard reach the flag', now.finished && now.lap === 4, now);
  hands.check('the cup pays points for the place', now.round === 0 && now.points === [10, 7, 5, 3, 2, 1][now.rank - 1], [now.rank, now.points]);
  hands.check('drifts and mini-turbos happen', seen.drifts > 3 && seen.turbos > 0, seen);
  hands.check('items are picked up and used', seen.items > 0, seen);
  console.log(`keys: finished ${now.rank} of 6 in ${now.clock.toFixed(1)} s; ${JSON.stringify(seen)}; ${pace.toFixed(0)} frames a second`);
  await hands.waitFor((view) => view.sinceFinish > 2, 6);
  await hands.picture('results');
  await hands.tap('Enter');
  now = await hands.view();
  hands.check('Enter goes on to the next island of the cup', now.screen === 'race' && now.island === 'bara' && now.round === 1 && now.clock < 0, now);
  return hands.done();
}

/** Drive with the mouse: hold left to go, point to steer, right button drifts. */
async function testMouse(open: Open): Promise<Report> {
  const hands = player(await open('?probe&seed=3'), 'mouse');
  await hands.waitFor((view) => view.screen === 'title' && view.frames > 5, 20);
  await hands.click('start');
  await hands.waitFor((view) => view.clock > 0.1, 10);
  await hands.mouse('mousePressed', WIDTH / 2, HEIGHT * 0.6, 'left', 1);
  const end = Date.now() + 26000;
  let [offRoad, looks] = [0, 0];
  while (Date.now() < end) {
    const now = await hands.view();
    const steer = Math.max(-1, Math.min(1, -now.error * 3.4));
    await hands.mouse('mouseMoved', WIDTH * (0.5 + steer / 3.4), HEIGHT * 0.6, 'none', 1);
    looks += 1;
    if (now.surface !== 'road' && now.surface !== 'deck') offRoad += 1;
    await pause(12);
  }
  let now = await hands.view();
  await hands.picture('driving');
  hands.check('holding the left button drives most of a lap', now.lap === 1 && now.speed > 12 && offRoad < looks * 0.2, { lap: now.lap, speed: now.speed, offRoad, looks });
  await hands.mouse('mouseReleased', WIDTH / 2, HEIGHT * 0.6, 'left');
  await pause(900);
  const slower = await hands.view();
  hands.check('letting go slows the kart', slower.speed < now.speed, [now.speed, slower.speed]);
  await hands.key('KeyS', true);
  await pause(1600);
  now = await hands.view();
  await hands.key('KeyS', false);
  hands.check('S brakes and then reverses', now.speed < 0.5, now.speed);
  return hands.done();
}

const tests: Record<string, (open: Open) => Promise<Report>> = { menus: testMenus, keys: testKeys, mouse: testMouse };
const chosen = process.argv.slice(2).filter((word) => word in tests);
if (out !== '') mkdirSync(out, { recursive: true });
const reports = await withChrome(WIDTH, HEIGHT, (open) => Promise.all((chosen.length > 0 ? chosen : Object.keys(tests)).map((name) => tests[name]!(open))));
for (const { name, passed, failed } of reports) console.log(`${name}: ${passed} passed, ${failed.length} failed${failed.map((line) => `\n  FAILED ${line}`).join('')}`);
process.exitCode = reports.every(({ failed }) => failed.length === 0) ? 0 : 1;
