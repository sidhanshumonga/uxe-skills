#!/usr/bin/env node
// lint-motion: flags animations that hurt performance or accessibility.
// Zero dependencies. Usage:
//   node lint-motion.mjs <file|dir>...        human-readable report, exit 1 on errors
//   node lint-motion.mjs --json <file>...     machine-readable
//   node lint-motion.mjs --hook               Claude Code PostToolUse hook (reads JSON on stdin)
import { readFileSync, readdirSync, lstatSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXT = new Set(['.css', '.scss', '.sass', '.less', '.html', '.vue', '.svelte', '.astro', '.jsx', '.tsx', '.js', '.ts', '.mjs']);
const SKIP_DIRS = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'out', 'coverage', '.vercel']);

// Properties that force layout on every frame.
const LAYOUT = /^(width|height|min-width|min-height|max-width|max-height|top|left|right|bottom|inset(-.*)?|margin(-.*)?|padding(-.*)?|border(-(top|right|bottom|left))?-width|border-width|font-size|line-height|letter-spacing|word-spacing|flex(-basis|-grow|-shrink)?|grid-template(-.*)?|gap|row-gap|column-gap)$/;
// Properties that repaint large areas every frame.
const HEAVY_PAINT = /^(box-shadow|text-shadow|filter|backdrop-filter|background|background-image|background-position|background-size|border-radius|outline(-.*)?)$/;

function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');
}

// Returns [{ name, body, index, end }] for every @keyframes block (handles nested braces).
export function keyframeBlocks(src) {
  const out = [];
  const re = /@(?:-webkit-)?keyframes\s+([\w-]+)\s*\{/g;
  let m;
  while ((m = re.exec(src))) {
    let depth = 1, i = re.lastIndex;
    while (i < src.length && depth) { if (src[i] === '{') depth++; else if (src[i] === '}') depth--; i++; }
    out.push({ name: m[1], body: src.slice(re.lastIndex, i - 1), index: m.index, end: i });
  }
  return out;
}

function propsIn(body) {
  const props = new Set();
  for (const m of body.matchAll(/([a-z-]+)\s*:/g)) props.add(m[1]);
  return [...props];
}

function lineOf(src, index) { return src.slice(0, index).split('\n').length; }

export function lintSource(src, file = '<input>') {
  const text = stripComments(src);
  const issues = [];
  const add = (level, index, msg) => issues.push({ level, file, line: lineOf(text, index), msg });
  const animated = new Set();

  for (const kf of keyframeBlocks(text)) {
    for (const p of propsIn(kf.body)) {
      animated.add(p);
      if (LAYOUT.test(p)) add('error', kf.index, `@keyframes ${kf.name} animates "${p}", which triggers layout every frame. Use transform (translate/scale) instead.`);
      else if (HEAVY_PAINT.test(p)) add('warn', kf.index, `@keyframes ${kf.name} animates "${p}", which repaints every frame. Prefer transform/opacity on a pseudo-element.`);
    }
  }

  for (const m of text.matchAll(/transition(?:-property)?\s*:\s*([^;}{\n]+)/g)) {
    const value = m[1];
    if (/\ball\b/.test(value)) add('warn', m.index, `"transition: all" animates layout properties by accident. List the properties you mean.`);
    for (const part of value.split(',')) {
      const prop = part.trim().split(/\s+/)[0];
      if (!prop || /^(all|none|inherit|initial|unset|var\()/.test(prop)) continue;
      animated.add(prop);
      if (LAYOUT.test(prop)) add('error', m.index, `transition on "${prop}" triggers layout. Transition transform instead.`);
      else if (HEAVY_PAINT.test(prop)) add('warn', m.index, `transition on "${prop}" repaints. Consider opacity on a pseudo-element.`);
    }
    for (const d of value.matchAll(/(\d*\.?\d+)(ms|s)\b/g)) {
      const ms = d[2] === 's' ? parseFloat(d[1]) * 1000 : parseFloat(d[1]);
      if (ms > 700) add('warn', m.index, `transition of ${ms}ms feels sluggish for UI feedback. Keep interactions under ~400ms.`);
    }
  }

  // JS-driven layout animation: el.animate([{ width: ... }]) or style.top = in rAF loops
  for (const m of text.matchAll(/\.animate\(\s*\[([\s\S]*?)\]/g)) {
    for (const p of m[1].matchAll(/([a-zA-Z]+)\s*:/g)) {
      const css = p[1].replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
      if (LAYOUT.test(css)) add('error', m.index, `element.animate() animates "${css}", which triggers layout.`);
    }
  }

  const usesMotion = animated.size > 0 || /\banimation(-name)?\s*:/.test(text);
  const handlesReduce = /prefers-reduced-motion|accessibilityReduceMotion|useReducedMotion|reducedMotion/i.test(text);
  if (usesMotion && !handlesReduce) add('warn', 0, `Animations found but no prefers-reduced-motion handling. Add @media (prefers-reduced-motion: reduce) { … } that removes or softens them.`);

  const willChange = [...text.matchAll(/will-change\s*:/g)];
  if (willChange.length > 3) add('warn', willChange[3].index, `will-change is used ${willChange.length} times. Each one costs GPU memory; apply it only while animating.`);

  return { issues, animated: [...animated] };
}

function walk(p, out) {
  const st = statSync(p);
  if (st.isDirectory()) {
    for (const f of readdirSync(p)) if (!SKIP_DIRS.has(f)) walk(join(p, f), out);
  } else if (EXT.has(extname(p))) out.push(p);
  return out;
}

async function runHook() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  let file;
  try { file = JSON.parse(raw)?.tool_input?.file_path; } catch { return; }
  if (typeof file !== 'string' || !EXT.has(extname(file))) return;
  // Automatic checks only inspect regular files. Skip links and special devices.
  try { if (!lstatSync(file).isFile()) return; } catch { return; }
  let src;
  try { src = readFileSync(file, 'utf8'); } catch { return; }
  if (!/@keyframes|transition|animation|\.animate\(/.test(src)) return; // fast exit
  const { issues } = lintSource(src, file);
  if (!issues.length) return;
  const lines = issues.slice(0, 8).map((i) => `- ${i.level.toUpperCase()} ${file}:${i.line} ${i.msg}`);
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PostToolUse',
      additionalContext: `ui-motion lint found motion issues in the file you just edited:\n${lines.join('\n')}\nFix the errors before moving on; warnings are judgement calls.`,
    },
  }));
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--hook')) return runHook();
  const json = args.includes('--json');
  const targets = args.filter((a) => !a.startsWith('--'));
  if (!targets.length) { console.error('usage: lint-motion.mjs [--json] <file|dir>...'); process.exit(2); }
  const files = targets.flatMap((t) => walk(t, []));
  const all = files.flatMap((f) => lintSource(readFileSync(f, 'utf8'), f).issues);
  if (json) console.log(JSON.stringify(all, null, 2));
  else if (!all.length) console.log(`✓ ${files.length} file(s), no motion issues`);
  else for (const i of all) console.log(`${i.level === 'error' ? '✗' : '!'} ${i.file}:${i.line}  ${i.msg}`);
  process.exit(all.some((i) => i.level === 'error') ? 1 : 0);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
