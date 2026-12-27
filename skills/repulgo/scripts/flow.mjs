#!/usr/bin/env node
// Recorre un flujo de interfaz en Chrome, Edge o Chromium headless, sin dependencias (Node 22 o superior).
// Uso: node flow.mjs URL [flujo.mjs] [--out CARPETA]
//   Sin flujo, revisa el diseño en cinco anchos.
//   flujo.mjs exporta: export default async ({ go, size, click, type, key, js, wait, check, shot, layout }) => { ... }
//   BROWSER=/ruta/al/navegador fuerza un navegador concreto.
// Sale con código 1 si falla alguna comprobación.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const WIDTHS = [320, 390, 768, 1024, 1440];
const args = process.argv.slice(2);
const outAt = args.indexOf('--out');
const out = resolve(outAt >= 0 ? args.splice(outAt, 2)[1] : 'capturas');
const [base, flowFile] = args;
if (!base) { console.error('Uso: node flow.mjs URL [flujo.mjs] [--out CARPETA]'); process.exit(2); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findBrowser() {
  if (process.env.BROWSER) return process.env.BROWSER;
  const win = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean)
    .flatMap((d) => [join(d, 'Google/Chrome/Application/chrome.exe'), join(d, 'Microsoft/Edge/Application/msedge.exe')]);
  const mac = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Chromium.app/Contents/MacOS/Chromium'];
  const linux = (process.env.PATH ?? '').split(delimiter)
    .flatMap((d) => ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'].map((n) => join(d, n)));
  return [...win, ...mac, ...linux].find((p) => existsSync(p));
}

const results = [];
const check = (name, ok, detail = '') => {
  results.push(!!ok);
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` · ${detail}` : ''}`);
  return !!ok;
};

const bin = findBrowser();
if (!bin) { console.error('No encontré Chrome, Edge ni Chromium. Indica la ruta en BROWSER.'); process.exit(2); }
const profile = mkdtempSync(join(tmpdir(), 'repulgo-'));
const flags = ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`];
if (process.env.CI) flags.push('--no-sandbox');
const browser = spawn(bin, [...flags, 'about:blank'], { stdio: 'ignore' });
let ws;

try {
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 150 && !existsSync(portFile); i++) await sleep(200);
  await sleep(100);
  const port = readFileSync(portFile, 'utf8').split('\n')[0].trim();
  const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = () => ko(new Error('No pude conectar con el navegador')); });

  let id = 0;
  const pending = new Map();
  const problems = new Set();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      if (p) { clearTimeout(p.timer); m.error ? p.ko(new Error(m.error.message)) : p.ok(m.result); }
    } else if (m.method === 'Runtime.exceptionThrown') {
      problems.add('excepción: ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).split('\n')[0]);
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      problems.add('consola: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
    } else if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) {
      problems.add(`red: ${m.params.response.status} ${m.params.response.url}`);
    }
  };
  const send = (method, params = {}) => new Promise((ok, ko) => {
    const n = ++id;
    const timer = setTimeout(() => { pending.delete(n); ko(new Error(`Sin respuesta del navegador: ${method}`)); }, 20000);
    pending.set(n, { ok, ko, timer });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const js = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const wait = async (expression, ms = 10000) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) {
      try { if (await js(expression)) return true; } catch { /* la página está cambiando */ }
    }
    return false;
  };
  const size = (width, height = 844) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 768 });
  const go = async (path = '') => {
    const url = new URL(path, base).href;
    const before = await js('performance.timeOrigin');
    await send('Page.navigate', { url });
    if (!(await wait(`performance.timeOrigin !== ${before} && document.readyState === 'complete'`, 20000))) throw new Error(`No terminó de cargar: ${url}`);
    await js('document.fonts.ready.then(() => true)');
  };
  // Clic con el puntero. Devuelve false si el control no existe, no se ve o está tapado por otro elemento.
  const click = async (selector) => {
    const p = await js(`(() => {
      const e = document.querySelector(${JSON.stringify(selector)});
      if (!e) return null;
      let r = e.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) { e.scrollIntoView({ block: 'center', behavior: 'instant' }); r = e.getBoundingClientRect(); }
      const x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y);
      return r.width && r.height && top && (e === top || e.contains(top)) ? { x, y } : null;
    })()`);
    if (!p) return false;
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...p });
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount: 1 });
    return true;
  };
  const KEYS = { Enter: [13, '\r'], Escape: [27], Tab: [9], Backspace: [8], ArrowUp: [38], ArrowDown: [40], ArrowLeft: [37], ArrowRight: [39] };
  const key = async (name) => {
    const [windowsVirtualKeyCode, text] = KEYS[name];
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code: name, windowsVirtualKeyCode, ...(text && { text }) });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code: name, windowsVirtualKeyCode });
  };
  // Reemplaza el contenido del campo escribiendo como una persona.
  const type = async (selector, text) => {
    if (!(await click(selector))) return false;
    await js('document.activeElement.select?.()');
    if (text) await send('Input.insertText', { text }); else await key('Backspace');
    return true;
  };
  const shot = async (name) => {
    mkdirSync(out, { recursive: true });
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}.png`), Buffer.from(data, 'base64'));
  };
  const layout = async (path = '', widths = WIDTHS) => {
    for (const w of widths) {
      await size(w);
      await go(path);
      const f = await js(`(() => {
        const cw = document.documentElement.clientWidth;
        const seen = (e) => { const r = e.getBoundingClientRect(); return r.width && r.height && r.bottom > 0 && getComputedStyle(e).visibility !== 'hidden'; };
        return {
          over: document.documentElement.scrollWidth - cw,
          cut: [...document.querySelectorAll('a,button,input,select,textarea,h1,h2,h3,p,img')].filter((e) => seen(e) && e.getBoundingClientRect().right > cw + 1).map((e) => e.tagName.toLowerCase()),
          broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).length,
        };
      })()`);
      check(`diseño ${path || '/'} a ${w} px`, f.over <= 0 && !f.cut.length && !f.broken,
        [f.over > 0 && `desborda ${f.over} px`, f.cut.length && `cortados: ${[...new Set(f.cut)].join(', ')}`, f.broken && `${f.broken} imágenes rotas`].filter(Boolean).join('; '));
      await shot(`diseno-${(path || 'inicio').replace(/[^\w-]+/g, '-')}-${w}`);
    }
  };

  for (const domain of ['Page', 'Runtime', 'Network']) await send(`${domain}.enable`);
  await send('Page.bringToFront');
  if (flowFile) {
    const flow = (await import(pathToFileURL(resolve(flowFile)).href)).default;
    await flow({ go, size, click, type, key, js, wait, check, shot, layout, sleep });
  } else {
    await layout();
  }
  check('sin errores de consola, red ni excepciones', !problems.size, [...problems].join(' | '));
  await send('Browser.close').catch(() => {});
} catch (error) {
  check('ejecución', false, error.message);
} finally {
  try { ws?.close(); } catch { /* ya cerrado */ }
  for (let i = 0; i < 20 && browser.exitCode === null; i++) await sleep(100);
  if (browser.exitCode === null) browser.kill();
  // En Windows los procesos hijos del navegador retienen el perfil unos segundos después de cerrar.
  let removed = false;
  for (let i = 0; i < 30 && !removed; i++) {
    try { rmSync(profile, { recursive: true, force: true }); removed = true; } catch { await sleep(500); }
  }
  if (!removed) console.error(`No pude borrar el perfil temporal: ${profile}`);
}

const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed} de ${results.length} comprobaciones correctas. Capturas en ${out}`);
process.exit(failed ? 1 : 0);
