// node rec.mjs <url?rec=1> <framesDir> <fps> <ms> [stillsDir stillTimes(comma) prefix]
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const [url, frames, fps = '30', ms = '8000', stillsDir, stillTimes = '', prefix = 'still', theme = 'light'] = process.argv.slice(2);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9800 + Math.floor(Math.random() * 90);
const profile = mkdtempSync(join(tmpdir(), 'rec-'));
const chrome = spawn('nice', ['-n', '10', CHROME, '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
const sleep = (t) => new Promise((r) => setTimeout(r, t));
let wsUrl;
for (let i = 0; i < 60 && !wsUrl; i++) { try { wsUrl = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} await sleep(200); }
const ws = new WebSocket(wsUrl); await new Promise((r) => (ws.onopen = r));
let seq = 0; const pend = new Map(); const logs = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } if (d.method === 'Runtime.exceptionThrown') logs.push(JSON.stringify(d.params.exceptionDetails).slice(0, 400)); if (d.method === 'Runtime.consoleAPICalled') logs.push(d.params.args.map((a) => a.value).join(' ')); };
const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] });
await send('Page.navigate', { url });
for (let i = 0; i < 100 && !(await ev('!!window.__ready')); i++) await sleep(100);
await ev('window.__ready'); await ev('document.fonts.ready.then(() => true)'); await sleep(500);
const shot = async (file, fmt = 'jpeg') => { const s = await send('Page.captureScreenshot', { format: fmt, quality: 92 }); writeFileSync(file, Buffer.from(s.result.data, 'base64')); };
if (stillsDir) { mkdirSync(stillsDir, { recursive: true }); for (const t of stillTimes.split(',').filter(Boolean)) { await ev(`window.__seek(${t})`); await sleep(150); await shot(join(stillsDir, `${prefix}-${t}.png`), 'png'); } }
if (frames && frames !== '-') {
  mkdirSync(frames, { recursive: true });
  const n = Math.round((+ms / 1000) * +fps);
  for (let i = 0; i < n; i++) { await ev(`window.__seek(${(i * 1000) / +fps})`); await shot(join(frames, String(i).padStart(4, '0') + '.jpg')); }
  console.log('frames', n);
}
if (logs.length) console.log('LOGS', logs.slice(0, 8).join('\n'));
chrome.kill(); await sleep(400); try { rmSync(profile, { recursive: true, force: true }); } catch {} process.exit(0);
