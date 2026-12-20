#!/usr/bin/env node
// lint-forms: catches form mistakes in HTML, JSX, Vue and Svelte markup. Zero dependencies.
//   node lint-forms.mjs [--json] <file|dir>...      exit 1 when there are errors
//   node lint-forms.mjs --hook                      Claude Code PostToolUse hook (reads JSON on stdin)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXT = new Set(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro']);
const SKIP = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'out', 'coverage', '.vercel', '.svelte-kit']);
const NO_LABEL_TYPES = /^(hidden|submit|button|reset|image)$/;

// Returns [{ tag, attrs: Map, raw, index }] for the given element names, handling JSX braces and quotes.
export function findTags(src, names) {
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
      attrs.set(a[1].replace(/^[:@]|^v-bind:/, ''), a[2] === undefined ? true : a[2].replace(/^["'{]|["'}]$/g, ''));
    out.push({ tag: m[1], attrs, raw, index: m.index });
  }
  return out;
}

const get = (t, ...names) => { for (const n of names) if (t.attrs.has(n)) return t.attrs.get(n); return undefined; };

export function lintSource(src, file = '<input>') {
  const text = src.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ' ')).replace(/\{\/\*[\s\S]*?\*\/\}/g, (c) => c.replace(/[^\n]/g, ' '));
  const issues = [];
  const at = (i) => text.slice(0, i).split('\n').length;
  const add = (level, t, msg) => issues.push({ level, file, line: at(t.index), msg });
  const labelFor = new Set([...text.matchAll(/\b(?:for|htmlFor)\s*=\s*["{]?["']?([\w:-]+)/g)].map((m) => m[1]));

  for (const t of findTags(text, ['input', 'select', 'textarea'])) {
    const type = String(get(t, 'type') ?? (t.tag === 'input' ? 'text' : t.tag)).toLowerCase();
    if (/[{$]/.test(type)) continue; // dynamic type: can't judge
    const name = String(get(t, 'name', 'id') ?? '').toLowerCase();
    const id = get(t, 'id');
    // 1. Label
    if (!NO_LABEL_TYPES.test(type) && !t.attrs.has('{...') && !/\{\s*\.\.\./.test(t.raw)) {
      const before = text.slice(0, t.index);
      const wrapped = before.lastIndexOf('<label') > before.lastIndexOf('</label>');
      const named = get(t, 'aria-label', 'aria-labelledby', 'ariaLabel', 'title') !== undefined;
      const linked = id && labelFor.has(String(id));
      if (!wrapped && !named && !linked) {
        if (get(t, 'placeholder') !== undefined) add('error', t, `<${t.tag}${name ? ` "${name}"` : ''}> uses a placeholder as its only label. Add a visible <label> tied to it; placeholders vanish while typing.`);
        else add('error', t, `<${t.tag}${name ? ` "${name}"` : ''}> has no label. Add a <label for> / htmlFor, wrap it in <label>, or use aria-label for icon-only search fields.`);
      }
    }
    if (t.tag !== 'input' || NO_LABEL_TYPES.test(type)) continue;
    const ac = get(t, 'autocomplete', 'autoComplete');
    // 2. Type and inputmode
    if (type === 'number' && /(zip|postal|phone|tel|mobile|otp|code|pin|card|cvc|cvv|account|ssn)/.test(name))
      add('warn', t, `type="number" on "${name}" drops leading zeros and changes on scroll. Use type="text" inputmode="numeric".`);
    if (type === 'text' && /(^|[^a-z])e-?mail/.test(name)) add('warn', t, `"${name}" looks like an email field. Use type="email" (right keyboard, built-in checks).`);
    if (type === 'text' && /(phone|mobile|^tel)/.test(name)) add('warn', t, `"${name}" looks like a phone field. Use type="tel".`);
    // 3. Autocomplete
    const wantsAc = /(e-?mail|phone|mobile|^tel|first.?name|last.?name|full.?name|given|family|^name$|address|street|city|postal|zip|country|card|cc-|username|password|otp|one-time)/;
    if (ac === undefined && (type === 'password' || type === 'email' || type === 'tel' || wantsAc.test(name)))
      add('warn', t, `<input${name ? ` "${name}"` : ''} type="${type}"> has no autocomplete. Add the matching token (e.g. ${type === 'password' ? '"current-password" or "new-password"' : type === 'email' ? '"email"' : type === 'tel' ? '"tel"' : '"name", "postal-code", "cc-number", "one-time-code"'}) so autofill works.`);
    if (ac !== undefined && /^(off|false)$/.test(String(ac)) && (type === 'password' || wantsAc.test(name)))
      add('warn', t, `autocomplete="off" on "${name || type}" breaks password managers and autofill. Use the right token instead.`);
    // 4. Paste blocked
    if (/onPaste|onpaste|@paste/.test(t.raw) && /preventDefault|return false/.test(t.raw))
      add('error', t, 'Blocking paste stops password managers and people who copy codes. Allow paste.');
  }

  // 5. Submit disabled until valid
  for (const t of findTags(text, ['button', 'Button', 'input'])) {
    const type = String(get(t, 'type') ?? '');
    if (t.tag === 'input' && type !== 'submit') continue;
    const dis = get(t, 'disabled', ':disabled');
    if (typeof dis === 'string' && /!\s*(form\.)?(is)?valid|isValid\s*===?\s*false|!\s*\w*(formState\.)?isValid|!canSubmit|hasErrors|errors\.length/i.test(dis) && !/submitting|pending|loading/i.test(dis))
      add('warn', t, `Submit is disabled until the form is valid (disabled={${dis}}). Keep it enabled, then show every error and focus the first one on submit.`);
  }

  // 6. Generic submit labels
  for (const m of text.matchAll(/<(button|Button)[^>]*>\s*(Submit|OK|Ok|Send|Go)\s*<\/(button|Button)>/g))
    issues.push({ level: 'info', file, line: at(m.index), msg: `Button says "${m[2]}". Name the result instead ("Create account", "Send invite", "Pay $42").` });

  // 7. Validation on every keystroke from the first character
  if (/mode\s*:\s*['"]onChange['"]/.test(text) && /useForm\s*\(/.test(text))
    issues.push({ level: 'info', file, line: at(text.search(/mode\s*:\s*['"]onChange['"]/)), msg: `useForm mode "onChange" shows errors while people are still typing. Use mode "onTouched" with reValidateMode "onChange".` });

  return issues;
}

function walk(p, out) {
  const st = statSync(p);
  if (st.isDirectory()) { for (const f of readdirSync(p)) if (!SKIP.has(f)) walk(join(p, f), out); }
  else if (EXT.has(extname(p)) && !/\.(test|spec|stories)\.[jt]sx?$/.test(p)) out.push(p);
  return out;
}

async function runHook() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  let file;
  try { file = JSON.parse(raw)?.tool_input?.file_path; } catch { return; }
  if (!file || !EXT.has(extname(file))) return;
  let src;
  try { src = readFileSync(file, 'utf8'); } catch { return; }
  if (!/<(input|select|textarea|form)\b/.test(src)) return;
  const issues = lintSource(src, file).filter((i) => i.level !== 'info');
  if (!issues.length) return;
  const lines = issues.slice(0, 8).map((i) => `- ${i.level.toUpperCase()} ${file}:${i.line} ${i.msg}`);
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: `ui-forms lint found form issues in the file you just edited:\n${lines.join('\n')}\nFix the errors before moving on; warnings are judgement calls.` } }));
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--hook')) return runHook();
  const targets = args.filter((a) => !a.startsWith('--'));
  if (!targets.length) { console.error('usage: lint-forms.mjs [--json] <file|dir>...'); process.exit(2); }
  const files = targets.flatMap((t) => walk(t, []));
  const all = files.flatMap((f) => lintSource(readFileSync(f, 'utf8'), f));
  if (args.includes('--json')) console.log(JSON.stringify(all, null, 2));
  else if (!all.length) console.log(`✓ ${files.length} file(s), no form issues`);
  else for (const i of all) console.log(`${i.level === 'error' ? '✗' : i.level === 'warn' ? '!' : '·'} ${i.file}:${i.line}  ${i.msg}`);
  process.exit(all.some((i) => i.level === 'error') ? 1 : 0);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
