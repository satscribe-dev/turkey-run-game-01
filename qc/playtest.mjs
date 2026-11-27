// Turkey Run automated play-test (QC only, lives in qc/ — never in screenshots/):
// drives the real game in headless Chrome over CDP, presses keys like a player,
// and asserts the run progresses, jumps work, and no console errors appear.
// Run: node qc/playtest.mjs  (expects the game served at 127.0.0.1:8931)
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const PORT = 9223;
const errors = [];
let id = 0;
const pending = new Map();

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${PORT}`, '--window-size=1280,720', 'about:blank',
], { stdio: 'ignore' });

async function getTarget() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch { /* not up yet */ }
    await sleep(300);
  }
  throw new Error('no CDP target');
}

const target = await getTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const mid = ++id;
  pending.set(mid, { resolve, reject });
  ws.send(JSON.stringify({ id: mid, method, params }));
});
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id).resolve(msg.result);
    pending.delete(msg.id);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    errors.push(`EXCEPTION: ${msg.params.exceptionDetails.text} ${msg.params.exceptionDetails.exception?.description || ''}`);
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    errors.push(`CONSOLE ERROR: ${msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
  } else if (msg.method === 'Network.loadingFailed') {
    errors.push(`NETWORK FAILED: ${msg.params.errorText}`);
  }
};
const evaluate = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
  if (r.exceptionDetails) throw new Error(`eval failed: ${JSON.stringify(r.exceptionDetails)}`);
  return r.result.value;
};
const key = async (code, keyName, type) => {
  await send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: 32 });
};

await send('Runtime.enable');
await send('Network.enable');
await send('Page.enable');
await send('Page.navigate', { url: 'http://127.0.0.1:8931/index.html' });
await sleep(1500);

const checks = [];
const check = (name, ok, detail) => checks.push({ name, ok: !!ok, detail: detail ?? '' });

// 1. Title screen shows.
check('title screen', (await evaluate(`window.__turkeyGame.phase`)) === 'title');
// 2. Start with Space.
await key('Space', ' ', 'keyDown'); await key('Space', ' ', 'keyUp');
await sleep(300);
check('starts on Space', (await evaluate(`window.__turkeyGame.phase`)) === 'playing');
// 3. Run progresses: distance + score grow.
const d0 = await evaluate(`window.__turkeyGame.distanceM`);
await sleep(2500);
const d1 = await evaluate(`window.__turkeyGame.distanceM`);
const s1 = await evaluate(`window.__turkeyGame.score`);
check('distance grows while running', d1 > d0 + 5, `${d0.toFixed(1)}m -> ${d1.toFixed(1)}m`);
check('score grows while running', s1 > 0, `score=${s1}`);
// 4. Jump lifts the turkey.
await key('Space', ' ', 'keyDown'); await key('Space', ' ', 'keyUp');
await sleep(120);
const airY = await evaluate(`window.__turkeyGame.player.y`);
check('jump leaves the ground', airY < 556, `y=${airY}`);
await sleep(1200);
check('lands back on ground', (await evaluate(`window.__turkeyGame.player.onGround`)) === true);
// 5. Slide works.
await key('ArrowDown', 'ArrowDown', 'keyDown'); await key('ArrowDown', 'ArrowDown', 'keyUp');
await sleep(120);
check('slide activates', (await evaluate(`window.__turkeyGame.player.sliding`)) === true);
// 6. Pause / resume.
await key('KeyP', 'p', 'keyDown'); await key('KeyP', 'p', 'keyUp');
await sleep(200);
check('pause works', (await evaluate(`window.__turkeyGame.phase`)) === 'paused');
await key('KeyP', 'p', 'keyDown'); await key('KeyP', 'p', 'keyUp');
await sleep(200);
check('resume works', (await evaluate(`window.__turkeyGame.phase`)) === 'playing');
// 7. Keep playing: obstacles spawn, farmer chases, no crash over 8s.
await sleep(8000);
const d2 = await evaluate(`window.__turkeyGame.distanceM`);
const obs = await evaluate(`window.__turkeyGame.world.obstacles.length`);
const gap = await evaluate(`window.__turkeyGame.farmer.gap`);
check('still running after 8s more', d2 > d1 + 10, `${d2.toFixed(1)}m, obstacles=${obs}, farmerGap=${gap.toFixed(0)}`);
// 8. Force a caught end: drop lives and farmer gap via the exposed instance.
await evaluate(`window.__turkeyGame.lives = 1; window.__turkeyGame.farmer.gap = 30;`);
await sleep(1500);
const phase = await evaluate(`window.__turkeyGame.phase`);
check('caught end screen appears', phase === 'caught', `phase=${phase}`);
// 9. Restart from the end screen.
await key('KeyR', 'r', 'keyDown'); await key('KeyR', 'r', 'keyUp');
await sleep(300);
check('restart from end screen', (await evaluate(`window.__turkeyGame.phase`)) === 'playing'
  && (await evaluate(`window.__turkeyGame.lives`)) === 3);
// 10. Escaped end: jump to the goal.
await evaluate(`window.__turkeyGame.world.distancePx = 999 * 50;`);
await sleep(1500);
check('escaped end screen appears', (await evaluate(`window.__turkeyGame.phase`)) === 'escaped');
// 11. No console/network errors through the whole session.
check('no console or network errors', errors.length === 0, errors.join(' | '));

for (const c of checks) console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.detail ? ` — ${c.detail}` : ''}`);
const failed = checks.filter((c) => !c.ok).length;
console.log(failed === 0 ? 'PLAY-TEST: ALL PASS' : `PLAY-TEST: ${failed} FAILURES`);
ws.close();
chrome.kill();
process.exit(failed === 0 ? 0 : 1);
