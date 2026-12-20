#!/usr/bin/env node
// scan-optimistic: flags optimistic updates without a rollback, and confirmation dialogs that
// would be better as undo. Heuristic, zero-dependency; treat results as places to look.
//   node scan-optimistic.mjs [--json] [--strict] <file|dir>...
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXT = new Set(['.jsx', '.tsx', '.js', '.ts', '.mjs', '.vue', '.svelte']);
const SKIP = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'out', 'coverage', '.vercel', '.svelte-kit']);

export function scanSource(src, file = '<input>') {
  const text = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const issues = [];
  const at = (i) => text.slice(0, i).split('\n').length;
  const add = (level, index, msg) => issues.push({ level, file, line: at(index), msg });

  // TanStack Query: onMutate that writes the cache but no onError to restore it.
  const mutations = [...text.matchAll(/useMutation\s*\(/g)];
  for (const [k, m] of mutations.entries()) {
    const block = text.slice(m.index, Math.min(m.index + 2000, mutations[k + 1]?.index ?? Infinity));
    if (/onMutate/.test(block) && /setQueryData/.test(block) && !/onError/.test(block))
      add('warn', m.index, 'useMutation applies an optimistic update in onMutate but has no onError to roll it back and tell the user.');
  }
  // SWR optimisticData without rollbackOnError.
  for (const m of text.matchAll(/optimisticData\s*:/g)) {
    const block = text.slice(Math.max(0, m.index - 400), m.index + 400);
    if (!/rollbackOnError/.test(block)) add('warn', m.index, 'SWR optimisticData without rollbackOnError: a failed request leaves the wrong data on screen.');
  }
  // useOptimistic with no error path near the action.
  if (/useOptimistic\s*\(/.test(text) && !/catch|onError|error/i.test(text))
    add('warn', text.search(/useOptimistic\s*\(/), 'useOptimistic reverts on failure, but nothing tells the user. Catch the error and show a message.');
  // window.confirm / "Are you sure" on reversible actions.
  for (const m of text.matchAll(/\b(window\.)?confirm\s*\(\s*[`'"]([^`'"]*)/g)) {
    const msg = m[2];
    if (/delete|remove|archive|discard|clear|leave/i.test(msg) || !msg)
      add('warn', m.index, `confirm("${msg.slice(0, 40)}") blocks a reversible action. Do it immediately and offer Undo, or use a specific dialog if it truly can't be undone.`);
  }
  for (const m of text.matchAll(/[Aa]re you sure\??/g))
    add('info', m.index, '"Are you sure?" is rarely read. If the action can be undone, use undo; otherwise name the thing and the consequence.');
  // Autosave copy that claims success before the request finishes.
  for (const m of text.matchAll(/set\w*\(\s*['"`]saved['"`]\s*\)/gi)) {
    const before = text.slice(Math.max(0, m.index - 300), m.index);
    if (!/await|then\s*\(|onSuccess|res\.ok|response\.ok/.test(before))
      add('info', m.index, 'Status set to "saved" without an awaited request just before it. Only show Saved once the server confirms.');
  }
  return issues;
}

function walk(p, out) {
  const st = statSync(p);
  if (st.isDirectory()) { for (const f of readdirSync(p)) if (!SKIP.has(f)) walk(join(p, f), out); }
  else if (EXT.has(extname(p)) && !/\.(test|spec|stories|d)\.[jt]sx?$/.test(p)) out.push(p);
  return out;
}

function main() {
  const args = process.argv.slice(2);
  const targets = args.filter((a) => !a.startsWith('--'));
  if (!targets.length) { console.error('usage: scan-optimistic.mjs [--json] [--strict] <file|dir>...'); process.exit(2); }
  const files = targets.flatMap((t) => walk(t, []));
  const all = files.flatMap((f) => scanSource(readFileSync(f, 'utf8'), f));
  if (args.includes('--json')) console.log(JSON.stringify(all, null, 2));
  else if (!all.length) console.log(`✓ ${files.length} file(s), no risky optimistic updates or confirm dialogs`);
  else for (const i of all) console.log(`${i.level === 'warn' ? '!' : '·'} ${i.file}:${i.line}  ${i.msg}`);
  process.exit(args.includes('--strict') && all.some((i) => i.level === 'warn') ? 1 : 0);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
