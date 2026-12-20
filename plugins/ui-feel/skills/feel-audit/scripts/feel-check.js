#!/usr/bin/env node
// feel-check: loads a page in headless Chrome and checks what static linters can't see:
// whether keyboard focus is visible as you Tab through, focus lost to <body>, controls with no
// name, touch targets under 24px, horizontal overflow and tiny text on a phone, layout shift,
// main-thread blocking during load, disabled zoom, and motion that ignores reduced motion.
// Zero dependencies: Node 22+ (built-in WebSocket) and Chrome or Chromium.
//   node feel-check.js <url | file.html> [--viewport 390x844] [--cpu 4] [--tabs 40] [--json] [--chrome <path>] [--show-url] [--no-sandbox]
// Output shows the URL without credentials, query string or fragment (they can hold tokens);
// pass --show-url to print it in full. Chrome always runs sandboxed unless you pass --no-sandbox,
// which Chrome needs when running as root (for example in a container). Only use it for pages you trust.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf(name); return i >= 0 ? argv.splice(i, 2)[1] : def; };
const flag = (name) => { const i = argv.indexOf(name); return i >= 0 ? (argv.splice(i, 1), true) : false; };
const [VW, VH] = opt('--viewport', '390x844').split('x').map(Number);
const CPU = Number(opt('--cpu', 4));
const TABS = Number(opt('--tabs', 40));
const CHROME = opt('--chrome', process.env.CHROME_PATH);
const JSON_OUT = flag('--json');
const SHOW_URL = flag('--show-url');
const NO_SANDBOX = flag('--no-sandbox');
const target = argv.find((a) => !a.startsWith('--'));
if (!target) { console.error('usage: feel-check.js <url | file.html> [--viewport WxH] [--cpu n] [--tabs n] [--json] [--show-url] [--no-sandbox]'); process.exit(2); }
if (process.getuid?.() === 0 && !NO_SANDBOX) {
  console.error('feel-check: running as root, where Chrome refuses to start with its sandbox on.\nRun as a normal user, or pass --no-sandbox if this is a disposable container and you trust the page.');
  process.exit(2);
}
const URL_ = /^https?:\/\//.test(target) ? target : pathToFileURL(resolve(target)).href;
// What reports show: no username/password, query string or fragment, unless --show-url.
export function redactUrl(u) {
  try {
    const x = new URL(u);
    if (x.protocol === 'file:') return x.href;
    const hidden = x.username || x.password || x.search || x.hash;
    x.username = ''; x.password = ''; x.search = ''; x.hash = '';
    return x.href + (hidden ? ' (credentials, query and fragment hidden; --show-url to show)' : '');
  } catch { return '<url>'; }
}
const SHOWN_URL = SHOW_URL ? URL_ : redactUrl(URL_);
const tmp = mkdtempSync(join(tmpdir(), 'feel-check-'));

function findChrome() {
  const c = [CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    'C:/Program Files/Google/Chrome/Application/chrome.exe'].filter(Boolean).find((p) => existsSync(p));
  if (!c) { console.error('Chrome not found. Install Chrome or pass --chrome <path> / set CHROME_PATH.'); process.exit(2); }
  return c;
}

async function launch() {
  const proc = spawn(findChrome(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${join(tmp, 'p')}`, '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--mute-audio', ...(NO_SANDBOX ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((ok, fail) => {
    let buf = ''; const t = setTimeout(() => fail(new Error('Chrome did not start within 45s')), 45000);
    proc.stderr.on('data', (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); ok(m[1]); } });
    proc.on('exit', (c) => fail(new Error(`Chrome exited (${c})`)));
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
  let id = 0; const pending = new Map(); const listeners = [];
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.fail(new Error(m.error.message)) : p.ok(m.result); } else if (m.method) listeners.forEach((l) => l(m)); };
  const send = (method, params = {}, sessionId) => new Promise((ok, fail) => { const i = ++id; pending.set(i, { ok, fail }); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId && { sessionId }) })); });
  const once = (method, sessionId, timeout = 30000) => new Promise((ok) => { const t = setTimeout(() => ok(null), timeout); const l = (m) => { if (m.method === method && m.sessionId === sessionId) { clearTimeout(t); listeners.splice(listeners.indexOf(l), 1); ok(m.params); } }; listeners.push(l); });
  return { send, once, close: () => { try { ws.close(); } catch {} proc.kill(); } };
}

// Runs before the page's own scripts: records layout shifts and long tasks, and snapshots
// every focusable element's unfocused style so focus can be compared against it later.
const OBSERVE = `(() => {
  const f = window.__feel = { cls: 0, shifts: [], longTasks: [] };
  const po = (type, fn) => { try { new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true }); } catch {} };
  po('layout-shift', (e) => { if (!e.hadRecentInput) { f.cls += e.value; for (const s of e.sources || []) if (s.node && s.node.nodeType === 1) f.shifts.push(s.node.tagName.toLowerCase() + (s.node.id ? '#' + s.node.id : s.node.classList[0] ? '.' + s.node.classList[0] : '')); } });
  po('longtask', (e) => f.longTasks.push(Math.round(e.duration)));
})();`;

const SNAP = `(() => {
  const FOC = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"]),[contenteditable=""],[contenteditable=true]';
  const sig = (el) => { const s = getComputedStyle(el); return [s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 ? s.outlineStyle + s.outlineWidth + s.outlineColor : '', s.boxShadow, s.borderColor, s.backgroundColor, s.color, s.textDecorationLine, s.transform].join('|'); };
  window.__feelSig = sig;
  window.__feelBase = new Map([...document.querySelectorAll(FOC)].map((e) => [e, sig(e)]));
})();`;

const INSPECT = `(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const label = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + [...el.classList].slice(0, 2).map((c) => '.' + c).join('') + (el.textContent.trim() ? ' "' + el.textContent.trim().slice(0, 24) + '"' : '');
  const name = (el) => (el.getAttribute('aria-label') || '').trim() || (el.getAttribute('aria-labelledby') && [...el.getAttribute('aria-labelledby').split(' ')].map((i) => document.getElementById(i)?.textContent || '').join(' ').trim()) || el.textContent.trim() || el.getAttribute('title') || [...el.querySelectorAll('img[alt],svg title')].map((i) => i.getAttribute?.('alt') || i.textContent).join(' ').trim() || (el.labels && [...el.labels].map((l) => l.textContent).join(' ').trim()) || el.getAttribute('placeholder') || el.value || '';
  const CTRL = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=switch],[role=checkbox]';
  const ctrls = [...document.querySelectorAll(CTRL)].filter(vis);
  const unnamed = ctrls.filter((e) => !name(e)).map(label);
  const inText = (e) => e.tagName === 'A' && e.closest('p,li,td,dd') && e.closest('p,li,td,dd').textContent.trim().length > e.textContent.trim().length + 20;
  const small = ctrls.filter((e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight * 3 && (r.width < 24 || r.height < 24) && !inText(e) && !['checkbox', 'radio'].includes(e.type) || (['checkbox', 'radio'].includes(e.type) && !e.labels?.length && (r.width < 24 || r.height < 24)); }).map((e) => { const r = e.getBoundingClientRect(); return label(e) + ' ' + Math.round(r.width) + '×' + Math.round(r.height); });
  const overflow = document.scrollingElement.scrollWidth - innerWidth;
  const tiny = [...document.querySelectorAll('p,li,span,a,button,label,td,small,input,textarea')].filter((e) => vis(e) && e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => label(e) + ' ' + getComputedStyle(e).fontSize);
  const inputsZoom = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea')].filter((e) => vis(e) && parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => label(e) + ' ' + getComputedStyle(e).fontSize);
  const vp = document.querySelector('meta[name=viewport]')?.content || '';
  return { controls: ctrls.length, unnamed, small, overflow, tiny, inputsZoom, zoomDisabled: /user-scalable\\s*=\\s*(no|0)|maximum-scale\\s*=\\s*1(\\.0)?\\b/.test(vp), cls: window.__feel.cls, shifts: [...new Set(window.__feel.shifts)].slice(0, 6), tbt: window.__feel.longTasks.reduce((a, d) => a + Math.max(0, d - 50), 0) };
})()`;

const FOCUS_STEP = `(() => {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return { body: true };
  const r = el.getBoundingClientRect();
  const label = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + [...el.classList].slice(0, 2).map((c) => '.' + c).join('') + (el.textContent.trim() ? ' "' + el.textContent.trim().slice(0, 24) + '"' : '');
  const base = window.__feelBase?.get(el);
  const now = window.__feelSig(el);
  let changed = base === undefined ? null : base !== now;
  // A ring drawn by a wrapper (:focus-within) counts too.
  if (changed === false) for (let p = el.parentElement, i = 0; p && i < 3; p = p.parentElement, i++) { const s = getComputedStyle(p); if ((s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow !== 'none' && p.matches(':focus-within'))) { changed = true; break; } }
  const offscreen = r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth;
  const hidden = r.width === 0 || r.height === 0 || getComputedStyle(el).visibility === 'hidden';
  return { label, changed, hidden, offscreen, key: label + Math.round(r.top) + Math.round(r.left) };
})()`;

const ANIMS = `(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).map((a) => { const t = a.effect.target; return (t ? t.tagName.toLowerCase() + (t.classList[0] ? '.' + t.classList[0] : '') : '?') + ' ' + (a.animationName || a.constructor.name); }).slice(0, 8))()`;

async function run() {
  const cdp = await launch();
  try {
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId: s } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    const send = (m, p) => cdp.send(m, p, s);
    const evalv = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
    await Promise.all(['Page.enable', 'Runtime.enable'].map((m) => send(m)));
    await send('Emulation.setDeviceMetricsOverride', { width: VW, height: VH, deviceScaleFactor: 2, mobile: VW < 768 });
    if (CPU > 1) await send('Emulation.setCPUThrottlingRate', { rate: CPU });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: OBSERVE });
    const loaded = cdp.once('Page.loadEventFired', s, 45000);
    await send('Page.navigate', { url: URL_ });
    if (!(await loaded)) throw new Error('page did not finish loading within 45s');
    await new Promise((r) => setTimeout(r, 2500));
    const page = await evalv(INSPECT);
    await send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await evalv(SNAP);

    // Tab through the page as a keyboard user.
    const steps = []; const seen = new Set();
    for (let i = 0; i < TABS; i++) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await new Promise((r) => setTimeout(r, 120));
      const st = await evalv(FOCUS_STEP);
      if (st.key && seen.has(st.key)) break; // wrapped around
      if (st.key) seen.add(st.key);
      steps.push(st);
    }

    // Reload with reduced motion and look for loops that keep running.
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    const re = cdp.once('Page.loadEventFired', s, 45000);
    await send('Page.reload', {});
    await re; await new Promise((r) => setTimeout(r, 1500));
    const loops = await evalv(ANIMS);
    await cdp.send('Target.closeTarget', { targetId });
    return { page, steps, loops };
  } finally { cdp.close(); try { rmSync(tmp, { recursive: true, force: true }); } catch {} }
}

function verdicts({ page, steps, loops }) {
  const out = [];
  const add = (level, check, detail, items = []) => out.push({ level, check, detail, items });
  const noRing = steps.filter((x) => x.changed === false && !x.hidden).map((x) => x.label);
  const hiddenFocus = steps.filter((x) => x.hidden || x.offscreen).map((x) => x.label);
  const bodyAt = steps.findIndex((x) => x.body);
  const reached = steps.filter((x) => !x.body).length;
  if (!reached) add('fail', 'Keyboard', 'Tab never reached a control. Check that the page has focusable controls and nothing traps or removes focus.');
  else {
    noRing.length ? add('fail', 'Focus visible', `${noRing.length} of ${reached} focus stops show no visible change when focused (WCAG 2.4.7).`, noRing) : add('pass', 'Focus visible', `Every one of ${reached} focus stops shows a visible change.`);
    if (hiddenFocus.length) add('warn', 'Focus hidden', `Focus lands on ${hiddenFocus.length} element(s) that are invisible or off-screen without scrolling into view.`, hiddenFocus);
    if (bodyAt > 0 && bodyAt < steps.length - 1) add('warn', 'Focus lost', `Focus dropped to <body> after ${bodyAt} Tab presses, then continued. Something removes or hides the focused element.`);
  }
  page.unnamed.length ? add('fail', 'Names', `${page.unnamed.length} visible control(s) have no accessible name.`, page.unnamed) : add('pass', 'Names', `All ${page.controls} visible controls have a name.`);
  page.small.length ? add(page.small.length > 5 ? 'fail' : 'warn', 'Target size', `${page.small.length} control(s) are smaller than 24×24 px (WCAG 2.5.8); aim for 44×44 on touch.`, page.small) : add('pass', 'Target size', 'Every control is at least 24×24 px.');
  page.overflow > 1 ? add('fail', 'Overflow', `The page is ${page.overflow}px wider than a ${VW}px screen, so it scrolls sideways.`) : add('pass', 'Overflow', `No horizontal scrolling at ${VW}px.`);
  if (page.tiny.length) add('warn', 'Text size', `${page.tiny.length} text element(s) under 12px.`, page.tiny);
  if (page.inputsZoom.length && VW < 768) add('warn', 'Input zoom', `${page.inputsZoom.length} field(s) use text under 16px, so iOS Safari zooms in on focus.`, page.inputsZoom);
  if (page.zoomDisabled) add('fail', 'Zoom', 'The viewport meta disables pinch zoom. Remove user-scalable=no and maximum-scale=1.');
  page.cls >= 0.1 ? add('fail', 'Layout shift', `CLS ${page.cls.toFixed(3)} during load (good is under 0.1).`, page.shifts) : page.cls >= 0.01 ? add('warn', 'Layout shift', `CLS ${page.cls.toFixed(3)} during load.`, page.shifts) : add('pass', 'Layout shift', `CLS ${page.cls.toFixed(3)}.`);
  page.tbt >= 600 ? add('fail', 'Main thread', `${page.tbt} ms of blocking time during load at ${CPU}× CPU slowdown; taps in that window feel dead.`) : page.tbt >= 200 ? add('warn', 'Main thread', `${page.tbt} ms of blocking time during load at ${CPU}× CPU slowdown.`) : add('pass', 'Main thread', `${page.tbt} ms blocking time during load.`);
  loops.length ? add('warn', 'Reduced motion', `${loops.length} infinite animation(s) keep running with prefers-reduced-motion: reduce.`, loops) : add('pass', 'Reduced motion', 'No infinite animations run with reduced motion on.');
  return out;
}

try {
  const res = await run();
  const v = verdicts(res);
  if (JSON_OUT) console.log(JSON.stringify({ url: SHOWN_URL, viewport: `${VW}x${VH}`, cpu: CPU, checks: v, raw: res }, null, 2));
  else {
    console.log(`feel-check ${SHOWN_URL}  (${VW}×${VH}, ${CPU}× CPU)\n`);
    for (const c of v) {
      console.log(`${c.level === 'pass' ? '✓' : c.level === 'warn' ? '!' : '✗'} ${c.check.padEnd(15)} ${c.detail}`);
      for (const i of c.items.slice(0, 5)) console.log(`    ${i}`);
      if (c.items.length > 5) console.log(`    …and ${c.items.length - 5} more`);
    }
    const fails = v.filter((c) => c.level === 'fail').length, warns = v.filter((c) => c.level === 'warn').length;
    console.log(`\n${fails ? 'FAIL' : warns ? 'WARN' : 'PASS'}: ${fails} fail, ${warns} warn, ${v.length - fails - warns} pass`);
  }
  process.exit(v.some((c) => c.level === 'fail') ? 1 : 0);
} catch (e) {
  console.error(`feel-check failed: ${e.message}`);
  process.exit(2);
}
