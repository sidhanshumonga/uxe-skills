#!/usr/bin/env node
// measure-motion: what do this page's animations cost?
//
// Loads the page twice in headless Chrome: once as-is, once with every CSS
// animation/transition and Web Animation disabled. The difference is the cost of
// the motion: layout shift (CLS), first/largest contentful paint delay, dropped
// frames, layout and style work per second, and long tasks. It also lists every
// running animation and flags the ones that animate layout or paint properties.
//
// Zero dependencies: talks to Chrome over the DevTools protocol with Node's
// built-in WebSocket (Node 22+). Needs Chrome or Chromium installed.
//
//   node measure-motion.mjs <url | file.html> [options]
//   node measure-motion.mjs --snippet <id>          measure a ui-motion catalog snippet
//
// Options:
//   --duration <ms>        observation window after load (default 3000)
//   --cpu <n>              CPU slowdown, 4 ≈ mid-range phone (default 4, 1 = off)
//   --viewport <w>x<h>     default 390x844 (phone); try 1440x900 for desktop
//   --action <a>           click:<css> | hover:<css> | scroll  (measure an interaction)
//   --runs <n>             repeat each mode and take the median (default 1)
//   --json                 print the full report as JSON
//   --chrome <path>        Chrome binary (or set CHROME_PATH)
//   --show-url             print the URL in full (by default credentials, query and fragment are hidden)

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

// ── args ──────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf(name); return i >= 0 ? argv.splice(i, 2)[1] : def; };
const flag = (name) => { const i = argv.indexOf(name); return i >= 0 ? (argv.splice(i, 1), true) : false; };
const DURATION = Number(opt('--duration', 3000));
const CPU = Number(opt('--cpu', 4));
const [VW, VH] = opt('--viewport', '390x844').split('x').map(Number);
const ACTION = opt('--action');
const RUNS = Math.max(1, Number(opt('--runs', 1)));
const SNIPPET = opt('--snippet');
const CHROME = opt('--chrome', process.env.CHROME_PATH);
const JSON_OUT = flag('--json');
const SHOW_URL = flag('--show-url');
let target = argv.find((a) => !a.startsWith('--'));

if (!target && !SNIPPET) {
  console.error('usage: measure-motion.mjs <url | file.html> [--duration ms] [--cpu n] [--viewport WxH] [--action click:<css>|hover:<css>|scroll] [--runs n] [--json]\n       measure-motion.mjs --snippet <id>');
  process.exit(2);
}

// ── page source ───────────────────────────────────────────────────────
const tmp = mkdtempSync(join(tmpdir(), 'measure-motion-'));
if (SNIPPET) {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'motion', 'snippets', SNIPPET);
  if (!existsSync(dir)) { console.error(`No snippet "${SNIPPET}" in ${dir}`); process.exit(2); }
  const read = (f) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : '');
  const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui}</style><style>${read('snippet.css')}</style></head><body><main id="root">${read('snippet.html')}<p>Content below the snippet, to expose any layout shift it causes.</p></main><script>${read('snippet.js')}\nif (typeof mount === 'function') mount(document.getElementById('root'));</script></body></html>`;
  target = join(tmp, `${SNIPPET}.html`);
  writeFileSync(target, page);
}
const URL_ = /^https?:\/\//.test(target) ? target : pathToFileURL(resolve(target)).href;
// Reports never show credentials, query strings or fragments (they can hold tokens) unless --show-url.
function redactUrl(u) {
  try {
    const x = new URL(u);
    if (SHOW_URL || x.protocol === 'file:') return x.href;
    const hidden = x.username || x.password || x.search || x.hash;
    x.username = ''; x.password = ''; x.search = ''; x.hash = '';
    return x.href + (hidden ? ' (query and fragment hidden; --show-url to show)' : '');
  } catch { return '<url>'; }
}

// ── find Chrome ───────────────────────────────────────────────────────
function findChrome() {
  const candidates = [
    CHROME,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  if (!found) { console.error('Chrome not found. Install Chrome or pass --chrome <path> / set CHROME_PATH.'); process.exit(2); }
  return found;
}

// ── minimal CDP client ────────────────────────────────────────────────
async function launch() {
  const proc = spawn(findChrome(), [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${join(tmp, 'profile')}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars',
    '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((ok, fail) => {
    let buf = '';
    const t = setTimeout(() => fail(new Error('Chrome did not start within 15s')), 15000);
    proc.stderr.on('data', (d) => {
      buf += d;
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(t); ok(m[1]); }
    });
    proc.on('exit', (c) => fail(new Error(`Chrome exited (${c})`)));
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      const { ok, fail } = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? fail(new Error(msg.error.message)) : ok(msg.result);
    } else if (msg.method) listeners.forEach((l) => l(msg));
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, fail) => {
    const mid = ++id; pending.set(mid, { ok, fail });
    ws.send(JSON.stringify({ id: mid, method, params, ...(sessionId && { sessionId }) }));
  });
  const once = (method, sessionId, timeout = 30000) => new Promise((ok) => {
    const t = setTimeout(() => ok(null), timeout);
    const l = (m) => { if (m.method === method && m.sessionId === sessionId) { clearTimeout(t); listeners.splice(listeners.indexOf(l), 1); ok(m.params); } };
    listeners.push(l);
  });
  return { send, once, close: () => { try { ws.close(); } catch {} proc.kill(); } };
}

// ── in-page instrumentation ───────────────────────────────────────────
const OBSERVERS = `(() => {
  const m = window.__mm = { cls: 0, shifts: [], fcp: null, lcp: null, longTasks: [] };
  const po = (type, fn) => { try { new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true }); } catch {} };
  po('layout-shift', (e) => { if (!e.hadRecentInput) { m.cls += e.value; m.shifts.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), nodes: (e.sources || []).map((s) => s.node && s.node.nodeType === 1 ? (s.node.id ? '#' + s.node.id : s.node.tagName.toLowerCase() + (s.node.classList[0] ? '.' + s.node.classList[0] : '')) : null).filter(Boolean) }); } });
  po('paint', (e) => { if (e.name === 'first-contentful-paint') m.fcp = e.startTime; });
  po('largest-contentful-paint', (e) => { m.lcp = e.startTime; });
  po('longtask', (e) => m.longTasks.push({ t: Math.round(e.startTime), d: Math.round(e.duration) }));

  // What users see, beyond CLS: content hidden by entrance animations, and content
  // pushed around by other elements' animations (Chrome leaves many of these out of CLS).
  m.visibleAt = 0; m.displaced = []; m.hidden = [];
  const SEL = 'h1,h2,h3,h4,p,li,img,picture,video,button,a,label,input,figure,blockquote,[role=button]';
  const label = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + [...el.classList].slice(0, 2).map((c) => '.' + c).join('');
  const opacity = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return 0; o *= +cs.opacity; } return o; };
  const animating = (el) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) if (e.getAnimations && e.getAnimations().some((a) => a.playState === 'running')) return true; return false; };
  const start = () => {
    const els = [...document.querySelectorAll(SEL)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0; }).slice(0, 60);
    const st = new Map(els.map((e) => [e, { seen: null, wasHidden: false, rect: e.getBoundingClientRect(), moved: 0 }]));
    let y = scrollY; const t0 = performance.now();
    const sample = () => {
      const now = performance.now();
      // Movement only counts as motion-caused while some animation is actually running.
      const anyRunning = document.getAnimations().some((a) => a.playState === 'running');
      for (const [e, s] of st) {
        const vis = opacity(e) >= 0.9;
        if (!vis) s.wasHidden = true;
        if (vis && s.seen === null) s.seen = now;
        const r = e.getBoundingClientRect();
        const d = Math.abs(r.top - s.rect.top) + Math.abs(r.left - s.rect.left);
        if (d > 1 && anyRunning && scrollY === y && !animating(e)) { s.moved += d; if (s.at == null) s.at = Math.round(now); }
        s.rect = r;
      }
      y = scrollY;
      if (now - t0 < 7000) setTimeout(sample, 100); else finish();
    };
    const finish = () => {
      m.hidden = [...st].filter(([, s]) => s.wasHidden && s.seen !== null).map(([e, s]) => ({ el: label(e), visibleAt: Math.round(s.seen) })).sort((a, b) => b.visibleAt - a.visibleAt).slice(0, 8);
      m.visibleAt = Math.max(0, ...[...st.values()].filter((s) => s.seen !== null).map((s) => Math.round(s.seen)));
      m.displaced = [...st].filter(([, s]) => s.moved > 2).map(([e, s]) => ({ el: label(e), px: Math.round(s.moved), at: s.at })).sort((a, b) => b.px - a.px).slice(0, 8);
    };
    m.finish = finish;
    sample();
  };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();`;

// Disables all CSS motion before first paint, and makes Web Animations jump to their end.
const DISABLE = `(() => {
  const css = '*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}';
  const add = () => { const s = document.createElement('style'); s.textContent = css; (document.head || document.documentElement).appendChild(s); };
  if (document.documentElement) add(); else new MutationObserver((_, o) => { if (document.documentElement) { add(); o.disconnect(); } }).observe(document, { childList: true });
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (k, o) { const a = animate.call(this, k, typeof o === 'number' ? 0 : { ...(o || {}), duration: 0, delay: 0, iterations: 1 }); return a; };
})();`;

const FRAMES = `new Promise((ok) => {
  const out = []; let last = performance.now(); const end = last + DURATION;
  const tick = (t) => { out.push(t - last); last = t; t < end ? requestAnimationFrame(tick) : ok(out); };
  requestAnimationFrame(tick);
})`;

const ANIMS = `(() => {
  const LAYOUT = /^(width|height|min-width|min-height|max-width|max-height|top|left|right|bottom|inset|margin|padding|border-width|font-size|line-height|letter-spacing|flex-basis|gap|grid-template-columns|grid-template-rows)/;
  const HEAVY = /^(box-shadow|text-shadow|filter|backdrop-filter|background|background-image|background-position|background-size|border-radius|outline)$/;
  const label = (el) => !el || el.nodeType !== 1 ? '?' : el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + [...el.classList].slice(0, 2).map((c) => '.' + c).join('');
  return document.getAnimations().map((a) => {
    const kf = a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : [];
    const props = [...new Set(kf.flatMap((k) => Object.keys(k)).filter((p) => !['offset', 'easing', 'composite', 'computedOffset'].includes(p)))]
      .map((p) => p.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()));
    const timing = a.effect && a.effect.getTiming ? a.effect.getTiming() : {};
    const COMPOSITE = /^(transform|opacity|translate|scale|rotate|offset-distance|z-index|visibility)$/;
    const layout = props.filter((p) => LAYOUT.test(p)), heavy = props.filter((p) => HEAVY.test(p));
    const light = props.filter((p) => !LAYOUT.test(p) && !HEAVY.test(p) && !COMPOSITE.test(p));
    return {
      name: a.animationName || a.transitionProperty || a.id || 'web-animation',
      kind: a.constructor.name, target: label(a.effect && a.effect.target), props,
      // layout: re-lays out every frame. paint: repaints large areas. light-paint: small repaints
      // (color, stroke-dashoffset, clip-path) that are fine on small elements. composite: GPU only.
      cost: layout.length ? 'layout' : heavy.length ? 'paint' : light.length ? 'light-paint' : 'composite',
      duration: timing.duration, iterations: timing.iterations,
    };
  });
})()`;

const METRICS = ['LayoutCount', 'RecalcStyleCount', 'LayoutDuration', 'RecalcStyleDuration', 'ScriptDuration', 'TaskDuration'];
const metricsOf = (r) => Object.fromEntries(r.metrics.filter((m) => METRICS.includes(m.name)).map((m) => [m.name, m.value]));

async function measure(cdp, disabled) {
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (m, p) => cdp.send(m, p, s);
  await Promise.all(['Page.enable', 'Runtime.enable', 'Performance.enable'].map((m) => send(m)));
  await send('Emulation.setDeviceMetricsOverride', { width: VW, height: VH, deviceScaleFactor: 2, mobile: VW < 768 });
  if (CPU > 1) await send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: OBSERVERS });
  if (disabled) {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: DISABLE });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  }
  const loaded = cdp.once('Page.loadEventFired', s, 45000);
  await send('Page.navigate', { url: URL_ });
  await loaded;

  const evalv = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
  const before = metricsOf(await send('Performance.getMetrics'));
  const framesP = evalv(FRAMES.replace('DURATION', String(DURATION)));

  if (ACTION) {
    await new Promise((r) => setTimeout(r, 150));
    const [kind, ...rest] = ACTION.split(':');
    const sel = rest.join(':');
    if (kind === 'scroll') {
      await evalv(`(async () => { for (let i = 0; i < 12; i++) { scrollBy(0, innerHeight / 4); await new Promise((r) => setTimeout(r, 120)); } })()`);
    } else {
      const box = await evalv(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      if (!box) throw new Error(`--action: no element matches ${sel}`);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y });
      if (kind === 'click') {
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 });
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 });
      }
    }
  }

  const anims = await evalv(ANIMS);
  const frames = await framesP;
  const after = metricsOf(await send('Performance.getMetrics'));
  const mm = await evalv('(window.__mm.finish && window.__mm.finish(), (({ finish, ...rest }) => rest)(window.__mm))');
  await cdp.send('Target.closeTarget', { targetId });

  const secs = DURATION / 1000;
  const budget = 1000 / 60;
  const work = frames.slice(1); // first interval includes setup
  const sorted = [...work].sort((a, b) => a - b);
  const dropped = work.reduce((n, d) => n + Math.max(0, Math.round(d / budget) - 1), 0);
  const tbt = mm.longTasks.reduce((n, t) => n + Math.max(0, t.d - 50), 0);
  return {
    cls: +mm.cls.toFixed(4),
    shifts: mm.shifts.slice(0, 10),
    fcp: mm.fcp && Math.round(mm.fcp),
    lcp: mm.lcp && Math.round(mm.lcp),
    tbt: Math.round(tbt),
    contentVisibleMs: mm.visibleAt,
    hiddenByMotion: mm.hidden,
    displaced: mm.displaced,
    displacedPx: mm.displaced.reduce((n, d) => n + d.px, 0),
    longTasks: mm.longTasks.length,
    frames: {
      count: work.length,
      dropped,
      droppedPct: work.length ? +((dropped / (work.length + dropped)) * 100).toFixed(1) : 0,
      p95: sorted.length ? +sorted[Math.floor(sorted.length * 0.95)].toFixed(1) : 0,
      worst: sorted.length ? +sorted[sorted.length - 1].toFixed(1) : 0,
    },
    perSecond: {
      layouts: +((after.LayoutCount - before.LayoutCount) / secs).toFixed(1),
      styleRecalcs: +((after.RecalcStyleCount - before.RecalcStyleCount) / secs).toFixed(1),
      layoutMs: +(((after.LayoutDuration - before.LayoutDuration) * 1000) / secs).toFixed(2),
      styleMs: +(((after.RecalcStyleDuration - before.RecalcStyleDuration) * 1000) / secs).toFixed(2),
      scriptMs: +(((after.ScriptDuration - before.ScriptDuration) * 1000) / secs).toFixed(2),
    },
    animations: anims,
  };
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
function combine(runs) {
  if (runs.length === 1) return runs[0];
  const pick = (f) => median(runs.map(f));
  const r = structuredClone(runs[0]);
  r.cls = pick((x) => x.cls); r.fcp = pick((x) => x.fcp ?? 0); r.lcp = pick((x) => x.lcp ?? 0); r.tbt = pick((x) => x.tbt);
  r.frames.droppedPct = pick((x) => x.frames.droppedPct); r.frames.p95 = pick((x) => x.frames.p95);
  for (const k of Object.keys(r.perSecond)) r.perSecond[k] = pick((x) => x.perSecond[k]);
  return r;
}

// ── verdicts ──────────────────────────────────────────────────────────
// Thresholds: CLS per web.dev (0.1 good), paint deltas relative to the
// no-motion run, frame budget 16.7 ms at 60 Hz.
function verdicts(on, off) {
  const out = [];
  const add = (level, metric, msg) => out.push({ level, metric, msg });
  const dCls = +(on.cls - off.cls).toFixed(4);
  if (dCls >= 0.1) add('fail', 'CLS', `Animations add ${dCls} CLS (the "good" threshold for the whole page is 0.1). Something animates position or size in normal flow.`);
  else if (dCls >= 0.01) add('warn', 'CLS', `Animations add ${dCls} CLS. Move them to transform, or take the element out of flow.`);
  else add('pass', 'CLS', `Animations cause no meaningful layout shift (+${Math.max(0, dCls)}).`);

  const moved = on.displacedPx - off.displacedPx;
  if (moved >= 50) add('fail', 'Displacement', `Animations push other content around: ${on.displaced.slice(0, 4).map((d) => `${d.el} moved ${d.px}px`).join(', ')}. Chrome often leaves this out of CLS, but users see it. Animate transform instead of size/position, or reserve the space.`);
  else if (moved >= 8) add('warn', 'Displacement', `Animations nudge other content: ${on.displaced.slice(0, 3).map((d) => `${d.el} ${d.px}px`).join(', ')}.`);

  const late = on.contentVisibleMs - off.contentVisibleMs;
  if (late >= 500) add('fail', 'Hidden content', `Above-the-fold content stays invisible ${late} ms longer because of entrance animations (${on.hiddenByMotion.slice(0, 3).map((h) => `${h.el} at ${h.visibleAt} ms`).join(', ')}). Don't delay or fade in primary content; animate it from an already-visible state.`);
  else if (late >= 150) add('warn', 'Hidden content', `Entrance animations keep content hidden ${late} ms longer (${on.hiddenByMotion.slice(0, 2).map((h) => h.el).join(', ')}).`);

  for (const [k, label] of [['fcp', 'First paint (FCP)'], ['lcp', 'Largest paint (LCP)']]) {
    if (on[k] == null || off[k] == null) continue;
    const d = on[k] - off[k];
    if (d >= 300) add('fail', k.toUpperCase(), `${label} is ${d} ms later with motion. An entrance animation is probably hiding content (opacity: 0 or a delay) until it plays.`);
    else if (d >= 100) add('warn', k.toUpperCase(), `${label} is ${d} ms later with motion. Shorten or remove the delay on above-the-fold entrances.`);
    else add('pass', k.toUpperCase(), `${label} is not delayed by motion (${d >= 0 ? '+' : ''}${d} ms).`);
  }

  const f = on.frames;
  if (f.droppedPct >= 15) add('fail', 'Frames', `${f.droppedPct}% of frames dropped (p95 ${f.p95} ms against a 16.7 ms budget).`);
  else if (f.droppedPct >= 5) add('warn', 'Frames', `${f.droppedPct}% of frames dropped (p95 ${f.p95} ms).`);
  else add('pass', 'Frames', `Smooth: ${f.droppedPct}% dropped, p95 ${f.p95} ms.`);

  const extraLayouts = +(on.perSecond.layouts - off.perSecond.layouts).toFixed(1);
  const jsDriven = !on.animations.some((a) => a.cost === 'layout');
  const extraLayoutMs = +(on.perSecond.layoutMs + on.perSecond.styleMs - off.perSecond.layoutMs - off.perSecond.styleMs).toFixed(1);
  // Fail when layout runs every frame AND costs real time (≥30 ms per second ≈ 3% of the main thread at this CPU speed).
  if (extraLayouts >= 20 && extraLayoutMs >= 30) add('fail', 'Layout', `Motion forces ${extraLayouts} extra layouts per second (${on.perSecond.layoutMs} ms/s). ${jsDriven ? 'No CSS animation explains it, so it is likely JavaScript setting top/left/width/height every frame: set transform instead.' : 'It is animating a layout property.'}`);
  else if (extraLayouts >= 5) add('warn', 'Layout', `Motion forces ${extraLayouts} extra layouts per second (${extraLayoutMs} ms/s of layout and style work). Fine for a brief effect on a small, contained element; not for long or page-wide motion.`);
  else add('pass', 'Layout', 'No extra layout work from motion.');

  const extraTbt = on.tbt - off.tbt;
  if (extraTbt >= 200) add('fail', 'Main thread', `Motion adds ${extraTbt} ms of blocking time (long tasks). Look for JS-driven animation.`);
  else if (extraTbt >= 50) add('warn', 'Main thread', `Motion adds ${extraTbt} ms of blocking time.`);

  const costly = on.animations.filter((a) => a.cost === 'layout' || a.cost === 'paint');
  for (const a of costly.slice(0, 8)) {
    add(a.cost === 'layout' ? 'fail' : 'warn', 'Animation', `${a.target} "${a.name}" animates ${a.props.join(', ')}, which runs on the main thread (${a.cost}). Use transform/opacity instead.`);
  }
  return out;
}

// ── run ───────────────────────────────────────────────────────────────
const cdp = await launch();
try {
  const onRuns = [], offRuns = [];
  for (let i = 0; i < RUNS; i++) { onRuns.push(await measure(cdp, false)); offRuns.push(await measure(cdp, true)); }
  const on = combine(onRuns), off = combine(offRuns);
  const report = {
    url: SNIPPET ? `snippet:${SNIPPET}` : redactUrl(URL_),
    settings: { viewport: `${VW}x${VH}`, cpuSlowdown: CPU, durationMs: DURATION, action: ACTION ?? null, runs: RUNS },
    withMotion: on, withoutMotion: off,
    impact: {
      cls: +(on.cls - off.cls).toFixed(4),
      fcpMs: on.fcp != null && off.fcp != null ? on.fcp - off.fcp : null,
      lcpMs: on.lcp != null && off.lcp != null ? on.lcp - off.lcp : null,
      tbtMs: on.tbt - off.tbt,
      contentVisibleMs: on.contentVisibleMs - off.contentVisibleMs,
      displacedPx: on.displacedPx - off.displacedPx,
      droppedFramesPct: +(on.frames.droppedPct - off.frames.droppedPct).toFixed(1),
      layoutsPerSecond: +(on.perSecond.layouts - off.perSecond.layouts).toFixed(1),
      styleRecalcsPerSecond: +(on.perSecond.styleRecalcs - off.perSecond.styleRecalcs).toFixed(1),
    },
    verdicts: verdicts(on, off),
  };
  report.score = report.verdicts.some((v) => v.level === 'fail') ? 'fail' : report.verdicts.some((v) => v.level === 'warn') ? 'warn' : 'pass';

  if (JSON_OUT) console.log(JSON.stringify(report, null, 2));
  else {
    const icon = { pass: '✓', warn: '!', fail: '✗' };
    const i = report.impact;
    console.log(`Motion performance: ${report.url}`);
    console.log(`${VW}x${VH}, CPU ${CPU}x slower, ${DURATION} ms window${ACTION ? `, action ${ACTION}` : ''}${RUNS > 1 ? `, median of ${RUNS}` : ''}\n`);
    console.log('                 with motion   without   impact');
    console.log(`CLS              ${String(on.cls).padEnd(13)} ${String(off.cls).padEnd(9)} ${i.cls >= 0 ? '+' : ''}${i.cls}`);
    console.log(`FCP              ${`${on.fcp ?? '–'} ms`.padEnd(13)} ${`${off.fcp ?? '–'} ms`.padEnd(9)} ${i.fcpMs ?? '–'} ms`);
    console.log(`LCP              ${`${on.lcp ?? '–'} ms`.padEnd(13)} ${`${off.lcp ?? '–'} ms`.padEnd(9)} ${i.lcpMs ?? '–'} ms`);
    console.log(`Dropped frames   ${`${on.frames.droppedPct}%`.padEnd(13)} ${`${off.frames.droppedPct}%`.padEnd(9)} ${i.droppedFramesPct}%`);
    console.log(`Layouts / s      ${String(on.perSecond.layouts).padEnd(13)} ${String(off.perSecond.layouts).padEnd(9)} ${i.layoutsPerSecond}`);
    console.log(`Style recalcs/s  ${String(on.perSecond.styleRecalcs).padEnd(13)} ${String(off.perSecond.styleRecalcs).padEnd(9)} ${i.styleRecalcsPerSecond}`);
    console.log(`Content visible  ${`${on.contentVisibleMs} ms`.padEnd(13)} ${`${off.contentVisibleMs} ms`.padEnd(9)} ${i.contentVisibleMs >= 0 ? '+' : ''}${i.contentVisibleMs} ms`);
    console.log(`Displaced (px)   ${String(on.displacedPx).padEnd(13)} ${String(off.displacedPx).padEnd(9)} ${i.displacedPx}`);
    console.log(`Blocking time    ${`${on.tbt} ms`.padEnd(13)} ${`${off.tbt} ms`.padEnd(9)} ${i.tbtMs} ms`);
    const byCost = (c) => on.animations.filter((a) => a.cost === c).length;
    console.log(`\nRunning animations: ${on.animations.length} (${byCost('composite')} compositor-only, ${byCost('light-paint')} light paint, ${byCost('paint')} heavy paint, ${byCost('layout')} layout)\n`);
    for (const v of report.verdicts) console.log(`${icon[v.level]} ${v.metric.padEnd(12)} ${v.msg}`);
    const big = [...on.shifts].filter((x) => x.v >= 0.001).sort((a, b) => b.v - a.v);
    if (big.length) console.log(`\nBiggest shifts: ${big.slice(0, 5).map((s) => `${s.v} at ${s.t} ms${s.nodes.length ? ` (${s.nodes.join(', ')})` : ''}`).join('; ')}`);
    console.log(`\nOverall: ${report.score.toUpperCase()}`);
  }
  process.exitCode = report.score === 'fail' ? 1 : 0;
} finally {
  cdp.close();
  setTimeout(() => { try { rmSync(tmp, { recursive: true, force: true }); } catch {} }, 300);
}
