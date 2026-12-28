// Small CDP helper: one headless Chrome, several tabs in parallel. Usage: node cdp.mjs jobs.json
import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process';
export const PORT = +(process.env.CDP_PORT || 9341); const wait = ms => new Promise(r => setTimeout(r, ms));
const alive = async () => { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); return true; } catch { return false; } };
export async function chrome() {
  if (await alive()) return null;
  const p = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${process.env.TMPDIR || '/tmp'}/roch-cdp-prof`, '--no-first-run', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore', detached: true }); p.unref();
  for (let i = 0; i < 100 && !(await alive()); i++) await wait(200);
  return p;
}
// каждая проверка закрывает за собой вкладки, даже если упала: иначе Chrome копит их и грузит компьютер
const OPEN = new Set(), quit = process.exit.bind(process); let leaving = false;
process.exit = code => { if (leaving) return; leaving = true; Promise.race([Promise.all([...OPEN].map(id => fetch(`http://127.0.0.1:${PORT}/json/close/${id}`).catch(() => {}))), wait(3000)]).then(() => quit(code)); };
process.on('uncaughtException', e => { console.error(String(e && e.stack || e)); process.exit(1); }); process.on('unhandledRejection', e => { console.error(String(e && e.stack || e)); process.exit(1); }); process.on('SIGTERM', () => process.exit(143));
export async function tab({ w = 390, h = 844, dpr = 1, mobile, reduced = false, ls = {} } = {}) {
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  OPEN.add(t.id); const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r, { once: true }));
  let id = 0; const pend = new Map(), errs = [], reqs = [];
  ws.addEventListener('message', e => { const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) errs.push(m.params.response.status + ' ' + m.params.response.url);
    if (m.method === 'Network.requestWillBeSent') reqs.push({ url: m.params.request.url, body: m.params.request.postData || '' }); });
  const send = (method, params = {}) => new Promise(r => { const n = ++id; pend.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true }); await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  // analytics and messengers never leave the machine during checks
  await send('Network.setBlockedURLs', { urls: ['*roch-audit.com*', '*t.me/*', '*telegram*'] });
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: mobile ?? w < 800 });
  if (mobile ?? w < 800) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  if (reduced) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (Object.keys(ls).length) await send('Page.addScriptToEvaluateOnNewDocument', { source: Object.entries(ls).map(([k, v]) => `try{localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(v)})}catch(e){}`).join(';') });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bc=[];navigator.sendBeacon=function(u,b){try{new Response(b).text().then(function(x){window.__bc.push(x)})}catch(e){}return true}` });
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
  return { send, ev, errs, reqs, wait,
    go: async (url, ms = 1800) => { await send('Page.navigate', { url }); for (let i = 0; i < 60; i++) { await wait(100); if (await ev('document.readyState').catch(() => '') === 'complete') break; } await wait(ms); },
    shot: async (file, clip) => { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: +(process.env.JQ||82), ...(clip ? { clip: { ...clip, scale: 1 }, captureBeyondViewport: true } : {}) }); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(r.result.data, 'base64')); },
    // screencast: cast(dir) → stop() returns [[file, ms]]
    cast: async (dir, q = 85) => { fs.mkdirSync(dir, { recursive: true }); const f = []; let on = true; const h = e => { const m = JSON.parse(e.data); if (m.method !== 'Page.screencastFrame') return; send('Page.screencastFrameAck', { sessionId: m.params.sessionId }); if (!on) return; const p = `${dir}/${String(f.length).padStart(5, '0')}.jpg`; f.push([p, m.params.metadata.timestamp * 1000]); fs.writeFile(p, Buffer.from(m.params.data, 'base64'), () => {}); }; ws.addEventListener('message', h); await send('Page.startScreencast', { format: 'jpeg', quality: q, everyNthFrame: 1 }); return async () => { on = false; await send('Page.stopScreencast'); ws.removeEventListener('message', h); await wait(300); return f; }; },
    close: async () => { OPEN.delete(t.id); ws.close(); await fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`).catch(() => {}); } };
}
export async function pool(jobs, n, fn) { const q = [...jobs]; await Promise.all(Array.from({ length: Math.min(n, q.length) }, async () => { while (q.length) await fn(q.shift()); })); }
