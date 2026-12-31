#!/usr/bin/env node
// lint-forms: catches form mistakes in HTML, JSX, Vue and Svelte markup. Zero dependencies.
//   node lint-forms.js [--json] <file|dir>...      exit 1 when there are errors
//   node lint-forms.js --hook                      Claude Code PostToolUse hook (reads JSON on stdin)
import { readFileSync, readdirSync, lstatSync, statSync } from 'node:fs';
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
    const exprs = new Set(); // attributes whose value is an expression ({x}, :x, {`x`}), not a literal
    const raws = new Map(); // the value as written, quotes and braces included
    for (const [whole, shorthand, ...a] of raw.slice(m[0].length).matchAll(/\{\s*([A-Za-z_$][\w$]*)\s*\}|([:@\w-]+)(?:\s*=\s*("[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\}))?/g)) {
      if (shorthand) { attrs.set(shorthand, shorthand); exprs.add(shorthand); raws.set(shorthand, whole); continue; } // Svelte {id}
      a.unshift(whole); // a[1] is the attribute name, a[2] its value
      const key = a[1].replace(/^[:@]|^v-bind:/, '');
      if (a[2] !== undefined) raws.set(key, a[2]);
      attrs.set(key, a[2] === undefined ? true : a[2].replace(/^["'{]|["'}]$/g, ''));
      const constant = /^\{\s*(?:(["'])[^"'`{}]*\1|true|false|-?\d+)\s*\}$/.test(a[2] ?? ''); // {"email"}, {true}, {-1}
      if (a[2] !== undefined && !constant && (a[2][0] === '{' || /^(:|v-bind:)/.test(a[1]))) exprs.add(key);
      else if (constant) attrs.set(key, a[2].replace(/^\{\s*["']?|["']?\s*\}$/g, ''));
    }
    out.push({ tag: m[1], attrs, exprs, raws, raw, index: m.index });
  }
  return out;
}

// An id or for value reduced to comparable text: "email", {"email"}, {id}, {`${id}`} and
// "{id}-{index}" (Svelte, Astro) become email, email, id, ${id} and {id}-{index}.
const ref = (v) => String(v).trim().replace(/^(["'])([\s\S]*)\1$/, '$2').replace(/^\{([\s\S]*)\}$/, '$1').trim()
  .replace(/^(["'`])([\s\S]*)\1$/, '$2').replace(/\s+/g, '');

const get = (t, ...names) => { for (const n of names) if (t.attrs.has(n)) return t.attrs.get(n); return undefined; };
// The literal value of the first attribute present, or '' when it is an expression we can't read.
const literal = (t, ...names) => { for (const n of names) if (t.attrs.has(n)) return t.exprs.has(n) ? '' : String(t.attrs.get(n)); return ''; };

// Fields nobody can see or reach: honeypots (aria-hidden + tabIndex -1) and display:none inputs
// such as a file picker opened by a labelled button. They are out of the accessibility tree, so
// they need no label, and autocomplete="off" on a honeypot is correct. Heuristic: only obvious
// static markers count; a Tailwind "hidden" with a responsive "md:block" still gets checked.
function hiddenFromEveryone(t) {
  if (t.attrs.has('hidden') && !t.exprs.has('hidden') && t.attrs.get('hidden') !== 'false') return true;
  const style = String(get(t, 'style') ?? '');
  if (/display\s*:\s*["']?none|visibility\s*:\s*["']?hidden/.test(style)) return true;
  const cls = String(literal(t, 'className', 'class')).split(/\s+/);
  if (cls.includes('hidden') && !cls.some((c) => /^[\w-]+:(block|inline|inline-block|flex|inline-flex|grid|inline-grid|table|contents|flow-root)$/.test(c))) return true;
  const ariaHidden = literal(t, 'aria-hidden', 'ariaHidden');
  const tab = literal(t, 'tabIndex', 'tabindex').trim();
  return ariaHidden === 'true' && tab === '-1';
}
// autocomplete applies to inputs that take a text or numeric value (MDN), not to these.
const NO_AUTOFILL_TYPES = /^(checkbox|radio|file|range|color)$/;

export function lintSource(src, file = '<input>') {
  // Blank out comments (keeping line numbers) so markup mentioned in them isn't linted. JS comments
  // count only when they start a line, so "https://" in strings and "src/**/*.ts" globs survive.
  const blank = (c) => c.replace(/[^\n]/g, ' ');
  const text = src.replace(/<!--[\s\S]*?-->/g, blank).replace(/\{\/\*[\s\S]*?\*\/\}/g, blank)
    .replace(/^[ \t]*\/\*[\s\S]*?\*\//gm, blank).replace(/^[ \t]*\/\/.*$/gm, blank);
  const issues = [];
  const at = (i) => text.slice(0, i).split('\n').length;
  const add = (level, t, msg) => issues.push({ level, file, line: at(t.index), msg });
  const labelFor = new Set([...text.matchAll(/(?<![\w-])(?:for|htmlFor)\s*=\s*("[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\})/g)].map((m) => ref(m[1])));

  for (const t of findTags(text, ['input', 'select', 'textarea'])) {
    const type = String(get(t, 'type') ?? (t.tag === 'input' ? 'text' : t.tag)).toLowerCase();
    if (t.exprs.has('type') || /[{$]/.test(type)) continue; // dynamic type: can't judge
    if (hiddenFromEveryone(t)) continue;
    const name = literal(t, 'name', 'id').toLowerCase();
    const idRaw = t.raws.get('id');
    const id = idRaw === undefined ? undefined : ref(idRaw);
    // An id built from an expression ({id}, id={props.id}, id="{name}-select") usually comes from
    // the caller, whose <label for> is in another file we can't see, so it is not flagged.
    const idFromCaller = id !== undefined && (t.exprs.has('id') || /[{}]/.test(idRaw));
    // 1. Label
    if (!NO_LABEL_TYPES.test(type) && !t.attrs.has('{...') && !/\{\s*\.\.\./.test(t.raw)) {
      const before = text.slice(0, t.index);
      const wrapped = before.lastIndexOf('<label') > before.lastIndexOf('</label>');
      const named = get(t, 'aria-label', 'aria-labelledby', 'ariaLabel', 'title') !== undefined;
      const linked = id && labelFor.has(id);
      if (!wrapped && !named && !linked && !idFromCaller) {
        if (get(t, 'placeholder') !== undefined) add('error', t, `<${t.tag}${name ? ` "${name}"` : ''}> uses a placeholder as its only label. Add a visible <label> tied to it; placeholders vanish while typing.`);
        else add('error', t, `<${t.tag}${name ? ` "${name}"` : ''}> has no label. Add a <label for> / htmlFor, wrap it in <label>, or use aria-label for icon-only search fields.`);
      }
    }
    if (t.tag !== 'input' || NO_LABEL_TYPES.test(type) || NO_AUTOFILL_TYPES.test(type)) continue;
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

function walk(p, out, top = true) {
  let st;
  try { st = statSync(p); } catch (e) { if (top) throw e; return out; } // skip dangling symlinks inside a tree
  if (st.isDirectory()) { for (const f of readdirSync(p)) if (!SKIP.has(f)) walk(join(p, f), out, false); }
  else if (EXT.has(extname(p)) && !/\.(test|spec|stories)\.[jt]sx?$/.test(p)) out.push(p);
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
  if (!targets.length) { console.error('usage: lint-forms.js [--json] <file|dir>...'); process.exit(2); }
  const files = targets.flatMap((t) => walk(t, []));
  const all = files.flatMap((f) => lintSource(readFileSync(f, 'utf8'), f));
  if (args.includes('--json')) console.log(JSON.stringify(all, null, 2));
  else if (!all.length) console.log(`✓ ${files.length} file(s), no form issues`);
  else for (const i of all) console.log(`${i.level === 'error' ? '✗' : i.level === 'warn' ? '!' : '·'} ${i.file}:${i.line}  ${i.msg}`);
  process.exit(all.some((i) => i.level === 'error') ? 1 : 0);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
