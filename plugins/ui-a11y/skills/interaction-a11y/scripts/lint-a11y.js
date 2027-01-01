#!/usr/bin/env node
// lint-a11y: static checks for interaction accessibility in HTML, JSX, Vue, Svelte and CSS.
// Zero dependencies. It sees markup and styles, not the running page; pair it with a manual
// keyboard pass and axe for the full picture.
//   node lint-a11y.js [--json] <file|dir>...     exit 1 when there are errors
//   node lint-a11y.js --hook                     Claude Code PostToolUse hook (reads JSON on stdin)
import { readFileSync, readdirSync, lstatSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MARKUP = new Set(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro']);
const STYLE = new Set(['.css', '.scss', '.sass', '.less']);
const SKIP = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'out', 'coverage', '.vercel', '.svelte-kit']);

function findTags(src, names) {
  const out = [];
  const re = new RegExp(`<(${names.join('|')})(?=[\\s/>])`, 'g');
  let m;
  while ((m = re.exec(src))) {
    let i = re.lastIndex, depth = 0, q = null;
    for (; i < src.length; i++) {
      const c = src[i];
      if (q) { if (c === q) q = null; continue; }
      if (c === '"' || c === "'" || c === '`') q = c;
      else if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === '>' && depth <= 0) break;
    }
    const raw = src.slice(m.index, i + 1);
    const attrs = new Map();
    for (const a of raw.slice(m[0].length).matchAll(/([:@\w-]+)(?:\s*=\s*("[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\}))?/g))
      attrs.set(a[1].replace(/^[:@]/, '').toLowerCase(), a[2] === undefined ? true : a[2].replace(/^["'{]|["'}]$/g, ''));
    const selfClosing = /\/>$/.test(raw);
    let inner = '';
    if (!selfClosing) {
      const close = src.indexOf(`</${m[1]}>`, i);
      if (close > -1) inner = src.slice(i + 1, close);
    }
    out.push({ tag: m[1], attrs, raw, inner, index: m.index });
  }
  return out;
}

const has = (t, ...n) => n.some((x) => t.attrs.has(x));
const val = (t, n) => (t.attrs.has(n) ? String(t.attrs.get(n)) : undefined);
const spread = (t) => /\{\s*\.\.\./.test(t.raw);
// A handler whose whole body is stopPropagation(), preventDefault() or moving focus to another
// element performs no action a keyboard user could miss (the focus target is reachable by Tab).
const INERT_HANDLER = /^\s*(?:\(\s*[\w$]*\s*(?::[^)]*)?\)|[\w$]+)\s*=>\s*(?:\{\s*)?(?:[\w$.?]+\.(?:stopPropagation|preventDefault|focus)\(\)\s*;?\s*)+\}?\s*$/;
const LITERAL_TRUE = (v) => v === 'true' || v === '' || v === 'disabled';

export function lintMarkup(src, file = '<input>') {
  const text = src.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ' ')).replace(/\{\/\*[\s\S]*?\*\/\}/g, (c) => c.replace(/[^\n]/g, ' '));
  const issues = [];
  const at = (i) => text.slice(0, i).split('\n').length;
  const add = (level, t, msg) => issues.push({ level, file, line: at(t.index), msg });

  // Click handlers on non-interactive elements.
  for (const t of findTags(text, ['div', 'span', 'li', 'td', 'tr', 'img', 'svg', 'p', 'section', 'article'])) {
    if (!has(t, 'onclick', 'v-on:click', 'on:click', 'click') || spread(t)) continue;
    const handler = val(t, 'onclick') ?? val(t, 'v-on:click') ?? val(t, 'on:click') ?? val(t, 'click');
    if (handler && INERT_HANDLER.test(handler)) continue;
    const role = val(t, 'role');
    if (/^(dialog|alertdialog|presentation|none|document|application)$/.test(role ?? '')) continue; // usually stopPropagation on a panel
    const backdrop = (t.raw.endsWith('/>') && t.tag === 'div') || /backdrop|overlay|scrim|underlay/i.test(t.raw);
    if (!role && backdrop) { add('info', t, 'Backdrop click-to-close is a fine mouse extra. Make sure Escape and a visible Close button dismiss it too.'); continue; }
    if (!role) add('error', t, `<${t.tag}> has a click handler but isn't a control. Use <button type="button"> (or <a href> for navigation).`);
    else {
      if (!has(t, 'tabindex')) add('error', t, `<${t.tag} role="${role}"> is clickable but can't be focused. Add tabIndex={0}, or better, use <button>.`);
      if (!has(t, 'onkeydown', 'onkeyup', 'onkeypress', 'v-on:keydown', 'on:keydown', 'keydown')) add('warn', t, `<${t.tag} role="${role}"> has no key handler. Enter and Space must activate it, or use <button>.`);
    }
  }
  // Anchors used as buttons.
  for (const t of findTags(text, ['a', 'Link'])) {
    if (spread(t)) continue;
    const href = val(t, 'href') ?? val(t, 'to');
    if ((href === undefined || href === '#' || /^javascript:/.test(href)) && has(t, 'onclick', 'v-on:click', 'on:click', 'click'))
      add('error', t, `<${t.tag}> without a real href acts as a button. Use <button type="button">; links are for navigation.`);
    const txt = t.inner.replace(/<[^>]*>|\{[^}]*\}/g, '').trim();
    if (/^(click here|here|read more|more|link|learn more)$/i.test(txt) && !has(t, 'aria-label', 'aria-labelledby'))
      add('warn', t, `Link text "${txt}" says nothing out of context. Name the destination ("Read the pricing guide").`);
  }
  // Icon-only buttons with no name.
  // tooltip and ariaLabel: design-system IconButtons (Grafana's, for one) turn a string tooltip
  // or the older camelCase prop into the aria-label.
  for (const t of findTags(text, ['button', 'Button', 'IconButton'])) {
    if (spread(t) || has(t, 'aria-label', 'aria-labelledby', 'title', 'label', 'tooltip', 'arialabel')) continue;
    if (t.raw.endsWith('/>')) { if (t.tag === 'IconButton') add('error', t, '<IconButton> has no aria-label. Name the action ("Close dialog").'); continue; }
    const inner = t.inner;
    const visible = inner.replace(/<(svg)[\s\S]*?<\/svg>/g, '').replace(/<[^>]*>/g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').trim();
    const hasIcon = /<svg|Icon\b|<[A-Z]\w*Icon|<i\s|<img/.test(inner);
    const srText = /sr-only|visually-hidden|VisuallyHidden/.test(inner);
    // A self-closing component that isn't an icon (<FormattedMessage … />, <Trans i18nKey … />,
    // <ButtonLabel />) renders content this linter can't see, usually the button's text.
    const names = [...new Set([...inner.matchAll(/<([A-Z][\w.]*)(?=[\s/>])/g)].map((m) => m[1]))].filter((n) => !/Icon|Svg|Spinner|Loader/.test(n));
    const textComponent = names.length > 0 && findTags(inner, names.map((n) => n.replace(/\./g, '\\.'))).some((c) => c.raw.endsWith('/>'));
    if (hasIcon && !visible && !srText && !textComponent) add('error', t, `Icon-only <${t.tag}> has no accessible name. Add aria-label with the action ("Delete invoice").`);
  }
  // Images.
  for (const t of findTags(text, ['img', 'Image'])) {
    if (spread(t)) continue;
    const alt = val(t, 'alt');
    if (alt === undefined) add('error', t, `<${t.tag}> has no alt. Describe what matters, or use alt="" if it's decorative.`);
    else if (/^(image|img|photo|picture|icon|logo|graphic)$/i.test(alt.trim()) || /\.(png|jpe?g|svg|webp|gif)$/i.test(alt.trim()))
      add('warn', t, `alt="${alt}" doesn't describe anything. Say what the image shows or why it's there.`);
  }
  // Focusable elements hidden from assistive tech, positive tabindex, autofocus.
  for (const t of findTags(text, ['button', 'a', 'input', 'select', 'textarea', 'Button', 'Link'])) {
    // A natively disabled control isn't focusable, so aria-hidden on it hides nothing a keyboard user can reach.
    const disabled = !/^(a|Link)$/.test(t.tag) && LITERAL_TRUE(val(t, 'disabled'));
    if (/^true$/.test(val(t, 'aria-hidden') ?? '') && !/^-1$/.test(val(t, 'tabindex') ?? '') && !disabled) add('error', t, `aria-hidden on a focusable <${t.tag}>: keyboard users reach it but screen readers can't see it. Remove aria-hidden or make it unfocusable.`);
  }
  for (const m of text.matchAll(/tab[iI]ndex\s*=\s*\{?\s*["']?([1-9]\d*)/g)) issues.push({ level: 'warn', file, line: at(m.index), msg: `tabindex="${m[1]}" overrides the natural tab order. Use 0 or -1 and fix the DOM order instead.` });
  for (const m of text.matchAll(/\b(autoFocus|autofocus)\b(?!\s*=\s*\{?\s*false)/g)) issues.push({ level: 'info', file, line: at(m.index), msg: 'autofocus is fine inside a dialog that just opened; on page load it skips content for screen-reader users.' });
  // Zoom disabled.
  for (const m of text.matchAll(/<meta[^>]+name=["']viewport["'][^>]*>/g)) if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/.test(m[0])) issues.push({ level: 'error', file, line: at(m.index), msg: 'The viewport meta disables zoom. Remove user-scalable=no and maximum-scale=1.' });
  // Document language.
  // Skip "<html" inside strings, template literals and regexes (HTML built or parsed in code).
  for (const m of text.matchAll(/(^|[^`'"\\/|\w])<html(?=[\s>])(?![^>]*\blang\s*=)[^>]*>/g)) issues.push({ level: 'warn', file, line: at(m.index + m[1].length), msg: '<html> has no lang. Screen readers need it to pick a voice: <html lang="en">.' });
  // Positive cases for CSS inside the markup file.
  issues.push(...lintStyle(text, file, true));
  return issues;
}

export function lintStyle(src, file = '<input>', embedded = false) {
  const text = src.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  const issues = [];
  const at = (i) => text.slice(0, i).split('\n').length;
  const hasFocusVisible = /:focus-visible|:focus-within|focus-visible:|focus-within:|focus:(ring|border|shadow|bg|outline-(?!none))|:focus\s*\{[^}]*(box-shadow|border-color|outline\s*:\s*(?!none|0)\d)/.test(text);
  for (const m of text.matchAll(/outline\s*:\s*(none|0)\b|outline-none\b|outline:\s*0\s*none/g)) {
    if (embedded && !/<style|className|class=|styled\.|css`/.test(text)) continue;
    if (!hasFocusVisible) issues.push({ level: 'error', file, line: at(m.index), msg: `"${m[0]}" removes the focus ring with no :focus-visible style in this file. Add a visible focus style (outline 2px, offset 2px).` });
  }
  for (const m of text.matchAll(/:focus\s*\{[^}]*outline\s*:\s*(none|0)/g))
    issues.push({ level: hasFocusVisible ? 'warn' : 'error', file, line: at(m.index), msg: ':focus { outline: none } hides focus for keyboard users. Style :focus-visible instead of removing :focus.' });
  return issues;
}

function walk(p, out, top = true) {
  let st;
  try { st = statSync(p); } catch (e) { if (top) throw e; return out; } // skip dangling symlinks inside a tree
  if (st.isDirectory()) { for (const f of readdirSync(p)) if (!SKIP.has(f)) walk(join(p, f), out, false); }
  else if ((MARKUP.has(extname(p)) || STYLE.has(extname(p))) && !/\.(test|spec|stories)\.[jt]sx?$/.test(p)) out.push(p);
  return out;
}
const lintFile = (f) => (STYLE.has(extname(f)) ? lintStyle : lintMarkup)(readFileSync(f, 'utf8'), f);

async function runHook() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  let file;
  try { file = JSON.parse(raw)?.tool_input?.file_path; } catch { return; }
  if (typeof file !== 'string' || !(MARKUP.has(extname(file)) || STYLE.has(extname(file)))) return;
  // Automatic checks only inspect regular files. Skip links and special devices.
  try { if (!lstatSync(file).isFile()) return; } catch { return; }
  let issues;
  try { issues = lintFile(file).filter((i) => i.level !== 'info'); } catch { return; }
  if (!issues.length) return;
  const lines = issues.slice(0, 8).map((i) => `- ${i.level.toUpperCase()} ${file}:${i.line} ${i.msg}`);
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: `ui-a11y lint found accessibility issues in the file you just edited:\n${lines.join('\n')}\nFix the errors before moving on; warnings are judgement calls.` } }));
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--hook')) return runHook();
  const targets = args.filter((a) => !a.startsWith('--'));
  if (!targets.length) { console.error('usage: lint-a11y.js [--json] <file|dir>...'); process.exit(2); }
  const files = targets.flatMap((t) => walk(t, []));
  const all = files.flatMap(lintFile);
  if (args.includes('--json')) console.log(JSON.stringify(all, null, 2));
  else if (!all.length) console.log(`✓ ${files.length} file(s), no interaction accessibility issues`);
  else for (const i of all) console.log(`${i.level === 'error' ? '✗' : i.level === 'warn' ? '!' : '·'} ${i.file}:${i.line}  ${i.msg}`);
  process.exit(all.some((i) => i.level === 'error') ? 1 : 0);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
