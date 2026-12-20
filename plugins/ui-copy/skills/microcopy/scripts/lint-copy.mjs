#!/usr/bin/env node
// lint-copy: flags vague, blaming or leaky interface copy in markup, components and locale files.
// Zero dependencies; heuristic. It reads quoted strings and JSX/HTML text, so it may flag
// strings that never reach users (log messages): skip those.
//   node lint-copy.mjs [--json] <file|dir>...
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXT = new Set(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro', '.json', '.ts', '.js']);
const SKIP = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'out', 'coverage', '.vercel', '.svelte-kit']);
const NEXT_STEP = /\b(try|check|contact|retry|again|refresh|reload|sign in|log in|ask|use|enter|choose|select|make sure|wait)\b/i;

const RULES = [
  { re: /^(something went wrong|an error (has )?occurred|unknown error|error|oops[.!]*|failed|request failed)[.!]?$/i, level: 'warn', msg: (s) => `"${s}" says nothing. Say what failed and what to do next ("Couldn't save. Check your connection and try again.").` },
  { re: /\b(something went wrong|an error (has )?occurred|unexpected error)\b/i, level: 'warn', when: (s) => !NEXT_STEP.test(s), msg: (s) => `"${s}" has no next step. Add what the user can do.` },
  { re: /^invalid( \w+){0,2}[.!]?$/i, level: 'warn', msg: (s) => `"${s}" is a verdict, not a fix. Say the rule as an instruction ("Enter a date after today").` },
  { re: /^(this )?field is required[.!]?$|^required[.!]?$/i, level: 'warn', msg: (s) => `"${s}" doesn't say what to enter. Use "Enter your <thing>".` },
  { re: /^(no data|no results|nothing (here|found)|empty)[.!]?$/i, level: 'warn', msg: (s) => `"${s}" is a dead end. Say what goes here and offer the action that fills it, or echo the query and offer to clear it.` },
  { re: /^(click here|here|learn more|read more)$/i, level: 'info', msg: (s) => `"${s}" doesn't say where it goes. Name the destination.` },
  { re: /^oops\b/i, level: 'info', msg: (s) => `"${s}": drop "Oops". Errors should be calm and plain.` },
  { re: /\bsuccessfully\b/i, level: 'info', msg: (s) => `"${s}": "successfully" is redundant. "Saved" says it.` },
  { re: /\byou (didn't|did not|failed to|forgot to|must)\b/i, level: 'info', msg: (s) => `"${s}" blames the user. Describe the fix instead.` },
  { re: /\b(null|undefined|NaN|\[object Object\])\b/, level: 'warn', when: (s) => /\s/.test(s), msg: (s) => `"${s}" may show a programming value to users.` },
  { re: /^error:?\s*\d{3}\b|\berror code \d+\b(?![\s\S]*\b(try|contact)\b)/i, level: 'warn', msg: (s) => `"${s}" shows a code without meaning. Say what happened in words; keep the code as a reference.` },
  { re: /^(are you sure\??)$/i, level: 'warn', msg: () => `"Are you sure?" alone. Name the thing and the consequence, or use undo.` },
  { re: /^(yes|no)$/i, level: 'info', msg: (s) => `"${s}" as a button can't be read alone. Use the action ("Delete file" / "Keep file").` },
  { re: /\w!$/, level: 'info', when: (s) => /\b(error|fail|couldn'?t|can'?t|unable|invalid|wrong)\b/i.test(s), msg: (s) => `"${s}": no exclamation marks in errors.` },
];

function strings(text, ext) {
  const out = [];
  if (ext === '.json') {
    for (const m of text.matchAll(/:\s*"((?:[^"\\]|\\.){2,200})"/g)) out.push({ s: m[1], i: m.index });
    return out;
  }
  // JSX / HTML text nodes
  for (const m of text.matchAll(/>\s*([^<>{}\n]*[A-Za-z][^<>{}\n]*?)\s*</g)) out.push({ s: m[1].trim(), i: m.index });
  // Quoted strings (component props, toasts, error messages, i18n objects)
  for (const m of text.matchAll(/(["'`])((?:(?!\1)[^\\\n]|\\.){2,200})\1/g)) {
    const s = m[2];
    // One-word strings are usually enum values, ids or keys; count them only as UI props or toast text.
    if (!/\s/.test(s) && !/(label|title|text|message|description|placeholder|aria-label|heading|toast(\.\w+)?\(|alert\()\s*[=:(]?\s*\{?\s*$/i.test(text.slice(Math.max(0, m.index - 30), m.index))) continue;
    if (/[{}$<>=;]|https?:|\bclass(Name)?\b|\|\||&&|^\s*[\])},:?]|[\[({,:?]\s*$/.test(s)) continue;
    out.push({ s, i: m.index });
  }
  return out;
}

export function lintSource(src, file = '<input>') {
  const ext = extname(file);
  const text = src.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/^\s*\/\/.*$/gm, (c) => c.replace(/[^\n]/g, ' '));
  const issues = [];
  const seen = new Set();
  for (const { s, i } of strings(text, ext)) {
    const line = text.slice(0, i).split('\n').length;
    // Skip console/log/throw messages: developers read those, not users.
    const lineText = text.split('\n')[line - 1] || '';
    if (/console\.|logger\.|\blog\(|throw new|new Error\(|debug\(|assert/.test(lineText)) continue;
    for (const r of RULES) {
      if (!r.re.test(s) || (r.when && !r.when(s))) continue;
      const key = `${line}:${r.msg(s)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      issues.push({ level: r.level, file, line, msg: r.msg(s.length > 80 ? s.slice(0, 77) + '…' : s) });
      break;
    }
  }
  return issues;
}

function walk(p, out) {
  const st = statSync(p);
  if (st.isDirectory()) { for (const f of readdirSync(p)) if (!SKIP.has(f)) walk(join(p, f), out); }
  else if (EXT.has(extname(p)) && !/\.(test|spec|stories|d|config)\.[jt]sx?$/.test(p) && !/(package(-lock)?|tsconfig|\.eslintrc|manifest|catalog)\.json$/.test(p)) out.push(p);
  return out;
}

function main() {
  const args = process.argv.slice(2);
  const targets = args.filter((a) => !a.startsWith('--'));
  if (!targets.length) { console.error('usage: lint-copy.mjs [--json] <file|dir>...'); process.exit(2); }
  const files = targets.flatMap((t) => walk(t, []));
  const all = files.flatMap((f) => lintSource(readFileSync(f, 'utf8'), f));
  if (args.includes('--json')) console.log(JSON.stringify(all, null, 2));
  else if (!all.length) console.log(`✓ ${files.length} file(s), no copy issues`);
  else for (const i of all) console.log(`${i.level === 'warn' ? '!' : '·'} ${i.file}:${i.line}  ${i.msg}`);
  process.exit(0);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
