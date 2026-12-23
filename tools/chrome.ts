// Runs the game in an installed Chrome for the other tools: starts serve.ts and a headless browser with
// its own throwaway profile, opens tabs over the DevTools socket, and collects every page error and
// every request that leaves this machine. Node 22 and Chrome are all it needs;
// CHROME names another browser and CHROME_FLAGS adds switches.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** The value after `--name` on the command line, or `fallback`. */
export function option(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  return at < 0 ? fallback : process.argv[at + 1]!;
}

const BROWSERS = [
  process.env.CHROME ?? '',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];

export interface Tab {
  /** Send one DevTools command and wait for its answer. */
  send: (method: string, params?: object) => Promise<any>;
  /** Evaluate an expression in the page and return its value. */
  read: (expression: string) => Promise<any>;
  /** Page errors and console errors so far. */
  problems: string[];
  /** Requests to anywhere but the local server. */
  outside: string[];
  close: () => Promise<void>;
}

/** Start the server and the browser, hand `work` a way to open tabs, and always clean up after. */
export async function withChrome<T>(width: number, height: number, work: (open: (query: string) => Promise<Tab>) => Promise<T>): Promise<T> {
  const path = BROWSERS.find((candidate) => candidate !== '' && existsSync(candidate));
  if (!path) throw new Error('No Chrome found: set CHROME to its path');
  const port = 8100 + (process.pid % 800);
  const home = `http://127.0.0.1:${port}/`;
  const profile = mkdtempSync(join(tmpdir(), 'koral-chrome-'));
  const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(port)], { stdio: 'ignore' });
  const flags = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', `--window-size=${width},${height}`, ...(process.env.CHROME_FLAGS ?? '').split(' ').filter(Boolean), 'about:blank'];
  const browser = spawn(path, flags, { stdio: ['ignore', 'ignore', 'pipe'] });

  async function debuggerAddress(): Promise<string> {
    let text = '';
    browser.stderr!.on('data', (chunk) => { text += chunk; });
    for (let i = 0; i < 150; i += 1) {
      const found = /DevTools listening on ws:\/\/([^/]+)\//.exec(text);
      if (found) return found[1]!;
      await pause(100);
    }
    throw new Error('Chrome never opened its DevTools port');
  }

  async function open(address: string, query: string): Promise<Tab> {
    const target = await (await fetch(`http://${address}/json/new?about:blank`, { method: 'PUT' })).json() as { webSocketDebuggerUrl: string; id: string };
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((done) => socket.addEventListener('open', done, { once: true }));
    const waiting = new Map<number, (value: any) => void>();
    const problems: string[] = [];
    const outside: string[] = [];
    let next = 0;
    socket.addEventListener('message', (event) => {
      const { id, method, params, result, error } = JSON.parse(String(event.data));
      if (id) {
        waiting.get(id)?.(result ?? error);
        waiting.delete(id);
      } else if (method === 'Runtime.exceptionThrown') problems.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
      else if (method === 'Runtime.consoleAPICalled' && params.type === 'error') problems.push(JSON.stringify(params.args.map((arg: any) => arg.value ?? arg.description)));
      else if (method === 'Network.requestWillBeSent') {
        const { url } = params.request;
        if (!url.startsWith(home) && !url.startsWith('data:') && !url.startsWith('about:')) outside.push(url);
      }
    });
    const send = (method: string, params: object = {}) => new Promise<any>((done) => {
      next += 1;
      waiting.set(next, done);
      socket.send(JSON.stringify({ id: next, method, params }));
    });
    const read = async (expression: string) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.value;
    await send('Runtime.enable');
    await send('Network.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: home + query });
    return {
      send, read, problems, outside,
      close: async () => {
        socket.close();
        await fetch(`http://${address}/json/close/${target.id}`);
      },
    };
  }

  try {
    const address = await debuggerAddress();
    return await work((query) => open(address, query));
  } finally {
    browser.kill();
    server.kill();
    await pause(600);
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      // Chrome can hold its profile a moment longer on Windows; the system's temp cleaning takes it.
    }
  }
}
