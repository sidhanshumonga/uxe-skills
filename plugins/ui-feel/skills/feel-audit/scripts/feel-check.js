#!/usr/bin/env node
// feel-check: loads a page in headless Chrome and checks what static linters can't see:
// whether keyboard focus is visible as you Tab through, focus hidden under sticky bars, focus lost
// to <body>, controls with no name, touch targets under 24px, horizontal overflow and tiny text on a phone, layout shift,
// main-thread blocking during load, disabled zoom, and motion that ignores reduced motion.
// Zero dependencies: Node 22+ (built-in WebSocket) and Chrome or Chromium.
//   node feel-check.js <url | file.html> [--viewport 390x844] [--cpu 4] [--tabs 40] [--json] [--chrome <path>] [--show-url] [--no-sandbox]
// Output shows the URL without credentials, query string or fragment (they can hold tokens);
// pass --show-url to print it in full. Chrome always runs sandboxed unless you pass --no-sandbox,
// which Chrome needs when running as root (for example in a container). Only use it for pages you trust.
import { supplemental, focusObscured } from './interaction.js';
import { score, verdicts } from './score.js';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf(name); return i >= 0 ? argv.splice(i, 2)[1] : def; };
const flag = (name) => { const i = argv.indexOf(name); return i >= 0 ? (argv.splice(i, 1), true) : false; };
const [VW, VH] = opt('--viewport', '390x844').split('x').map(Number);
const CPU = Number(opt('--cpu', 4));
const TABS = Number(opt('--tabs', 40));
const CHROME = opt('--chrome');
const JSON_OUT = flag('--json');
const SHOW_URL = flag('--show-url');
const NO_SANDBOX = flag('--no-sandbox');
const probes = {
  narrow: flag('--narrow'), drawer: opt('--drawer'), panel: opt('--panel'),
  selection: opt('--selection'), disclosure: opt('--disclosure'), tabs: TABS,
};
if (!!probes.drawer !== !!probes.panel) {
  console.error('--drawer and --panel must be provided together.');
  process.exit(2);
}
const target = argv.find((a) => !a.startsWith('--'));
if (!target || ![VW, VH, TABS].every(n => Number.isSafeInteger(n) && n > 0) || !Number.isFinite(CPU) || CPU < 1) { console.error('usage: feel-check.js <url | file.html> [--viewport WxH] [--cpu n] [--tabs n] [--json] [--show-url] [--no-sandbox]'); process.exit(2); }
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
    process.platform === 'win32' && join(homedir(), 'AppData/Local/Google/Chrome/Application/chrome.exe'),
    'C:/Program Files/Google/Chrome/Application/chrome.exe'].filter(Boolean).find((p) => existsSync(p));
  if (!c) { console.error('Chrome not found. Install Chrome or pass --chrome <path>.'); process.exit(2); }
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
  f.started = [];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.addEventListener('animationstart', e => {
      const anim = e.target.getAnimations().find(a => a.animationName === e.animationName);
      if (anim?.effect?.getComputedTiming().iterations === Infinity && !f.started.includes(e.animationName) && f.started.length < 12) f.started.push(e.animationName);
    }, true);
  }
  const po = (type, fn) => { try { if (!PerformanceObserver.supportedEntryTypes.includes(type)) return; new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true }); f[type] = true; } catch {} };
  po('layout-shift', (e) => { if (!e.hadRecentInput) { f.cls += e.value; for (const s of e.sources || []) if (s.node && s.node.nodeType === 1) f.shifts.push(s.node.tagName.toLowerCase() + (s.node.id ? '#' + s.node.id : s.node.classList[0] ? '.' + s.node.classList[0] : '')); } });
  po('longtask', (e) => f.longTasks.push(Math.round(e.duration)));
})();`;

const SNAP = `(() => {
  const FOC = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"]),[contenteditable=""],[contenteditable=true]';
  const sig = (el) => { const s = getComputedStyle(el); return [s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 ? s.outlineStyle + s.outlineWidth + s.outlineColor : '', s.boxShadow, s.borderColor, s.backgroundColor, s.color, s.textDecorationLine, s.transform].join('|'); };
  window.__feelSig = sig;
  const base = window.__feelBase = new Map();
  for (const el of document.querySelectorAll(FOC)) {
    for (let p = el, depth = 0; p && depth < 4; p = p.parentElement, depth++) {
      if (!base.has(p)) base.set(p, sig(p));
    }
  }
})();`;

const INSPECT = `(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const label = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + [...el.classList].slice(0, 2).map((c) => '.' + c).join('') + (el.textContent.trim() ? ' "' + el.textContent.trim().slice(0, 24) + '"' : '');
  const name = (el) => (el.getAttribute('aria-label') || '').trim() || (el.getAttribute('aria-labelledby') && [...el.getAttribute('aria-labelledby').split(' ')].map((i) => document.getElementById(i)?.textContent || '').join(' ').trim()) || (!el.matches('input,textarea,select') && el.textContent.trim()) || el.getAttribute('title') || [...el.querySelectorAll('img[alt],svg title')].map((i) => i.getAttribute?.('alt') || i.textContent).join(' ').trim() || (el.labels && [...el.labels].map((l) => l.textContent).join(' ').trim()) || (el.matches('input[type=button],input[type=submit],input[type=reset]') && el.value) || (el.type === 'image' && el.alt) || '';
  const CTRL = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=switch],[role=checkbox]';
  const ctrls = [...document.querySelectorAll(CTRL)].filter(vis);
  const unnamed = ctrls.filter((e) => !name(e)).map(label);
  const inText = (e) => e.tagName === 'A' && e.closest('p,li,td,dd') && e.closest('p,li,td,dd').textContent.trim().length > e.textContent.trim().length + 20;
  const small = ctrls.filter((e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight * 3 && (r.width < 24 || r.height < 24) && !inText(e) && !['checkbox', 'radio'].includes(e.type) || (['checkbox', 'radio'].includes(e.type) && !e.labels?.length && (r.width < 24 || r.height < 24)); }).map((e) => { const r = e.getBoundingClientRect(); return label(e) + ' ' + Math.round(r.width) + '×' + Math.round(r.height); });
  const overflow = document.scrollingElement.scrollWidth - innerWidth;
  const tiny = [...document.querySelectorAll('p,li,span,a,button,label,td,small,input,textarea')].filter((e) => vis(e) && e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => label(e) + ' ' + getComputedStyle(e).fontSize);
  const inputsZoom = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea')].filter((e) => vis(e) && parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => label(e) + ' ' + getComputedStyle(e).fontSize);
  const vp = document.querySelector('meta[name=viewport]')?.content || '';
  return { controls: ctrls.length, unnamed, small, overflow, tiny, inputsZoom, zoomDisabled: /user-scalable\\s*=\\s*(no|0)|maximum-scale\\s*=\\s*1(\\.0)?\\b/.test(vp), cls: window.__feel['layout-shift'] ? window.__feel.cls : null, shifts: [...new Set(window.__feel.shifts)].slice(0, 6), tbt: window.__feel.longtask ? window.__feel.longTasks.reduce((a, d) => a + Math.max(0, d - 50), 0) : null };
})()`;

const FOCUS_STEP = `(() => {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return { body: true };
  const r = el.getBoundingClientRect();
  const label = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + [...el.classList].slice(0, 2).map((c) => '.' + c).join('') + (el.textContent.trim() ? ' "' + el.textContent.trim().slice(0, 24) + '"' : '');
  const base = window.__feelBase?.get(el);
  const now = window.__feelSig(el);
  let changed = base === undefined ? null : base !== now;
  if (changed === false) {
    for (let p = el.parentElement, i = 0; p && i < 3; p = p.parentElement, i++) {
      if (window.__feelBase.has(p) && window.__feelBase.get(p) !== window.__feelSig(p)) { changed = true; break; }
    }
  }
  const offscreen = r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth;
  const hidden = r.width === 0 || r.height === 0 || getComputedStyle(el).visibility === 'hidden';
  // WCAG 2.4.11: is the focused element entirely covered by opaque fixed or sticky content (a
  // header, bottom bar, cookie banner)? Sample a 3×3 grid out to the edges; any point where the
  // element shows, or where the cover is see-through (WCAG lets translucent overlays pass), clears it.
  const alpha = (c) => { const m = c.match(/\\/\\s*([\\d.]+)\\s*\\)$/) || c.match(/^rgba\\(.*,\\s*([\\d.]+)\\)$/); return c === 'transparent' ? 0 : m ? +m[1] : 1; };
  const opaque = (from, to) => {
    for (let q = from; q; q = q.parentElement) {
      const s = getComputedStyle(q);
      if (q.matches('img,video,canvas') || s.backgroundImage !== 'none' || alpha(s.backgroundColor) >= 0.99) return true;
      if (q === to) return false;
    }
    return false;
  };
  const coveredBy = (() => {
    const x0 = Math.max(r.left, 0) + 1, x1 = Math.min(r.right, innerWidth) - 1, y0 = Math.max(r.top, 0) + 1, y1 = Math.min(r.bottom, innerHeight) - 1;
    if (hidden || offscreen || x1 <= x0 || y1 <= y0) return null;
    let by = null;
    for (const fx of [0, 0.5, 1]) for (const fy of [0, 0.5, 1]) {
      const hit = document.elementFromPoint(x0 + (x1 - x0) * fx, y0 + (y1 - y0) * fy);
      if (!hit || el.contains(hit) || hit.contains(el)) return null;
      let p = hit;
      while (p && !['fixed', 'sticky'].includes(getComputedStyle(p).position)) p = p.parentElement;
      if (!p || p.contains(el) || +getComputedStyle(p).opacity < 0.99 || !opaque(hit, p)) return null;
      by ||= p.tagName.toLowerCase() + (p.id ? '#' + p.id : p.classList[0] ? '.' + p.classList[0] : '');
    }
    return by;
  })();
  return { label, changed, hidden, offscreen, coveredBy, key: label + Math.round(r.top) + Math.round(r.left) };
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
    const navigation = await send('Page.navigate', { url: URL_ });
    if (navigation.errorText) throw new Error(navigation.errorText);
    if (!(await loaded)) throw new Error('page did not finish loading within 45s');
    await new Promise((r) => setTimeout(r, 2500));
    const status = await evalv("performance.getEntriesByType('navigation')[0]?.responseStatus");
    if (status >= 400) throw new Error('page returned HTTP ' + status);
    const page = await evalv(INSPECT);
    await send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await evalv(SNAP);

    // Tab through the page as a keyboard user.
    const steps = []; const seen = new Set();
    for (let i = 0; i < TABS; i++) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await new Promise((r) => setTimeout(r, 120));
      let st = await evalv(FOCUS_STEP);
      // A smooth scroll may still be bringing the element into view; look again before reporting.
      if (st.coveredBy) { await new Promise((r) => setTimeout(r, 600)); st = await evalv(FOCUS_STEP); }
      if (st.key && seen.has(st.key)) break; // wrapped around
      if (st.key) seen.add(st.key);
      steps.push(st);
    }

    // Reload with reduced motion and look for loops that keep running.
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    const re = cdp.once('Page.loadEventFired', s, 45000);
    await send('Page.reload', {});
    if (!(await re)) throw new Error('reduced motion reload timed out');
    await new Promise((r) => setTimeout(r, 1500));
    const loops = await evalv(ANIMS);
    const started = await evalv('window.__feel.started');
    const extra = await supplemental(send, evalv, probes, started.filter(name => !loops.some(loop => loop.endsWith(' ' + name))));
    const obscured = focusObscured(steps);
    if (obscured) extra.unshift(obscured);
    await cdp.send('Target.closeTarget', { targetId });
    return { page, steps, loops, extra };
  } finally { cdp.close(); try { rmSync(tmp, { recursive: true, force: true }); } catch {} }
}


try {
  const { extra, ...res } = await run();
  const v = verdicts(res, VW, CPU);
  const summary = score(v);
  if (JSON_OUT) console.log(JSON.stringify({ url: SHOWN_URL, viewport: `${VW}x${VH}`, cpu: CPU, tabs: TABS, score: summary, checks: v, supplemental: extra, raw: res }, null, 2));
  else {
    console.log(`feel-check ${SHOWN_URL}  (${VW}×${VH}, ${CPU}× CPU)\n`);
    console.log(`Browser score (${summary.version}): ${summary.value ?? 'N/A'}/100 · ${summary.earned} points · ${summary.measured}/${summary.total} dimensions measured · up to ${TABS} tabs`);
    for (const c of v) {
      console.log(`${c.level === 'pass' ? '✓' : c.level === 'warn' ? '!' : c.level === 'skip' ? '–' : '✗'} ${c.check.padEnd(15)} ${c.detail}`);
      for (const i of c.items.slice(0, 5)) console.log(`    ${i}`);
      if (c.items.length > 5) console.log(`    …and ${c.items.length - 5} more`);
    }
    for (const c of extra) {
      console.log('Supplemental ' + c.level + ' · ' + c.check + ': ' + c.detail);
      for (const item of c.items || []) console.log('    ' + item);
    }
    const all = [...v, ...extra];
    const fails = all.filter((c) => c.level === 'fail').length, warns = all.filter((c) => c.level === 'warn').length;
    console.log(`\n${fails ? 'FAIL' : warns ? 'WARN' : 'PASS'}: ${fails} fail, ${warns} warn, ${all.filter(c => c.level === 'pass').length} pass, ${all.filter(c => c.level === 'skip').length} skipped`);
  }
  process.exit([...v, ...extra].some((c) => c.level === 'fail') ? 1 : 0);
} catch (e) {
  console.error(`feel-check failed: ${e.message}`);
  process.exit(2);
}
