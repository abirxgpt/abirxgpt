// Films one bar of the portfolio's turntable, frame by frame, for the picture at the top of this profile.
//   node tools/film.mjs [bar] [frames] [warm-up frames]
//   python tools/loop.py        joins film/h_*.png into film/deck.webp
// Needs Node 22 and Microsoft Edge. It draws in software, so it is slow (about 5 s a frame) but leaves the graphics card alone.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [bar = 1, frames = 48, warmUp = 14] = process.argv.slice(2).map(Number); // bar 1 is the first drop: the only time the fist goes up
const EDGE = process.env.EDGE ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const [WIDTH, HEIGHT, BEAT, FIRST] = [1200, 600, 60 / 124, 1.9237]; // BLOWUP: 124 beats a minute, first downbeat at 1.9237 s
const STEP = BEAT / 10; // ten pictures a beat, forty a bar
const HIDE = 'nav,header,.hint,.line,button,[class*=play],[class*=drop]{visibility:hidden!important}';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9300 + Math.floor(Math.random() * 400);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
const edge = spawn(
  EDGE,
  ['--headless=new', '--use-angle=d3d11-warp', '--ignore-gpu-blocklist', '--mute-audio', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'],
  { stdio: 'ignore' },
);

let socket;
let id = 0;
const waiting = new Map();
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    waiting.set(++id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
const run = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};

try {
  let page;
  for (let i = 0; i < 40 && !page; i++) {
    await sleep(250);
    page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((all) => all.find((x) => x.type === 'page')).catch(() => undefined);
  }
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (socket.onopen = r));
  socket.onmessage = (m) => {
    const d = JSON.parse(m.data);
    const w = waiting.get(d.id);
    if (!w) return;
    waiting.delete(d.id);
    if (d.error) w.reject(new Error(d.error.message));
    else w.resolve(d.result);
  };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1.34, mobile: false });
  // Replace the page's clock with one we can stop and move by hand.
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(() => {
      const raf = requestAnimationFrame.bind(window);
      let now = 0;
      let step = 1000 / 60;
      const tick = () => { now += step; raf(tick); };
      raf(tick);
      window.requestAnimationFrame = (f) => raf(() => f(now));
      performance.now = () => now;
      window.clock = { stop: () => (step = 0), add: (ms) => (now += ms) };
    })()`,
  });
  await send('Page.navigate', { url: 'https://abirxgpt.vercel.app/?debug' });
  for (let i = 0; i < 120 && !(await run('!!window.world')); i++) await sleep(500);
  await run(`{ const s = document.createElement('style'); s.textContent = ${JSON.stringify(HIDE)}; document.head.append(s); }`);
  await sleep(42000); // the characters are sculpted while the page is open

  // Hold the page at the top, and turn the record exactly once per bar so that the loop closes.
  await run(`(() => {
    clock.stop();
    scrollTo(0, 0);
    window.scrollTo = () => {};
    const turnsPerSecond = 100 / 3 / 60;
    Object.defineProperty(world.dj, 'rate', { configurable: true, get: () => 1 / (turnsPerSecond * ${4 * BEAT}) });
    window.step = (song, ms) => {
      clock.add(ms);
      world.song(song, 0);
      return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    };
  })()`);

  fs.mkdirSync('film', { recursive: true });
  for (let i = -warmUp; i < frames; i++) {
    await run(`step(${FIRST + bar * 4 * BEAT + i * STEP}, ${STEP * 1000})`);
    if (i < 0) continue;
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`film/h_${String(i).padStart(3, '0')}.png`, Buffer.from(data, 'base64'));
    console.log(`${i + 1} of ${frames}`);
  }
  await send('Browser.close').catch(() => {});
} finally {
  await sleep(500);
  edge.kill();
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}
process.exit(0);
