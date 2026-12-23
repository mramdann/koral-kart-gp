// Takes the screenshots in shots.json from the running game: opens each scene in its own tab, waits for
// the game to say it is on screen, and saves what the browser painted as a JPEG under the size cap.
// Nothing touches the picture afterwards.
//   node tools/capture.ts [--only 2] [--out dir] [--size 1280x800] [--query "&seed=7&moment=22.5"]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { option, pause, root, withChrome, type Tab } from './chrome.ts';

const MAX_BYTES = 262144;
const only = option('only', '');
const out = option('out', join(root, 'screenshots'));
/** Extra parameters try a scene at another race or moment. */
const extra = option('query', '');
const [width, height] = option('size', '1280x800').split('x').map(Number) as [number, number];

/** The best JPEG that fits the cap, found by halving the range of qualities. */
async function photograph(tab: Tab): Promise<{ quality: number; bytes: Buffer } | null> {
  let [low, high] = [50, 94];
  let best: { quality: number; bytes: Buffer } | null = null;
  while (low <= high) {
    const quality = Math.floor((low + high) / 2);
    const { data } = await tab.send('Page.captureScreenshot', { format: 'jpeg', quality });
    const bytes = Buffer.from(data, 'base64');
    if (bytes.length <= MAX_BYTES) {
      best = { quality, bytes };
      low = quality + 1;
    } else high = quality - 1;
  }
  return best;
}

async function capture(tab: Tab, name: string): Promise<boolean> {
  let state: any = null;
  for (let i = 0; i < 240 && state === null && tab.problems.length === 0; i += 1) {
    await pause(250);
    state = (await tab.read('window.__shotReady ? window.__shotState : null')) ?? null;
  }
  for (const problem of tab.problems) console.error(`${name}: page error: ${problem}`);
  for (const url of tab.outside) console.error(`${name}: asked the network for ${url}`);
  const photo = state === null ? null : await photograph(tab);
  if (photo === null) console.error(`${name}: ${state === null ? 'the scene was never ready' : 'no quality fits the cap'}`);
  else {
    writeFileSync(join(out, name), photo.bytes);
    console.log(`${name}: ${width}x${height}, quality ${photo.quality}, ${photo.bytes.length} bytes, ${JSON.stringify(state)}`);
  }
  await tab.close();
  return photo !== null && tab.problems.length === 0 && tab.outside.length === 0;
}

mkdirSync(out, { recursive: true });
const shots = (JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8')) as { name: string; query: string }[])
  .filter(({ name }) => only === '' || only.split(',').some((digit) => name.startsWith(digit)));
// Side by side: the scenes do not depend on each other.
const results = await withChrome(width, height, (open) => Promise.all(shots.map(async ({ name, query }) => capture(await open(query + extra), name))));
process.exitCode = results.every(Boolean) ? 0 : 1;
