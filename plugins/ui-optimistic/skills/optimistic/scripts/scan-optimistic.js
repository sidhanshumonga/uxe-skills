#!/usr/bin/env node
// scan-optimistic: flags optimistic updates without a rollback, and confirmation dialogs that
// would be better as undo. Heuristic, zero-dependency; treat results as places to look.
//   node scan-optimistic.js [--json] [--strict] <file|dir>...
import { lstatSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXT = new Set(['.jsx', '.tsx', '.js', '.ts', '.mjs', '.vue', '.svelte']);
const SKIP = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'out', 'coverage', '.vercel', '.svelte-kit']);

export function scanSource(src, file = '<input>') {
  // Blank out comments with spaces, keeping newlines so reported lines stay right. A block
  // comment only starts after whitespace or punctuation, so a glob like 'src/**/*.ts' in a
  // string isn't mistaken for one.
  const blank = (c) => c.replace(/[^\n]/g, ' ');
  const text = src
    .replace(/(^|[\s;{}(),=:[])(\/\*[\s\S]*?\*\/)/g, (_, pre, c) => pre + blank(c))
    .replace(/^(\s*)(\/\/.*)$/gm, (_, pre, c) => pre + blank(c));
  const issues = [];
  const at = (i) => text.slice(0, i).split('\n').length;
  const add = (level, index, msg) => issues.push({ level, file, line: at(index), msg });

  // TanStack Query: onMutate that writes the cache but no onError to restore it. The hook is
  // useMutation in React, Preact, Vue and Solid, createMutation in Svelte (and older Solid),
  // injectMutation in Angular and createMutationController in Lit; calls may carry type
  // arguments (useMutation<Todo, Error, string>(…)). mutationOptions(…) objects are skipped:
  // their onError is often added where they are spread into the hook, in another file.
  const mutations = [...text.matchAll(/\b(useMutation|createMutation|injectMutation|createMutationController)\s*(?:<[^()]*?>\s*)?\(/g)];
  for (const [k, m] of mutations.entries()) {
    const block = text.slice(m.index, Math.min(m.index + 2000, mutations[k + 1]?.index ?? Infinity));
    // onMutate as an option key (not the onMutateResult parameter of v5 callbacks), with the
    // cache write inside it rather than in onSuccess/onSettled, which is a pessimistic update.
    const opt = block.search(/\bonMutate\s*(?::|\()/);
    if (opt < 0) continue;
    const rest = block.slice(opt);
    const end = rest.slice(1).search(/\bon(?:Success|Settled|Error)\s*(?::|\()/);
    const body = end < 0 ? rest : rest.slice(0, end + 1);
    if (/setQuer(?:y|ies)Data/.test(body) && !/\bonError\b/.test(block))
      add('warn', m.index, `${m[1]} applies an optimistic update in onMutate but has no onError to roll it back and tell the user.`);
  }
  // SWR optimisticData. rollbackOnError defaults to true (swr.vercel.app/docs/mutation), so the
  // data reverts by itself; the risks are turning that off, or reverting without telling anyone.
  // Error handling counts as: try/catch, .catch(), onError, or toast.promise(…, { error }).
  const handled = /\bcatch\b|onError|\.promise\s*\(/;
  const opts = [...text.matchAll(/\boptimisticData\b(?=\s*[:,}])/g)];
  for (const [k, m] of opts.entries()) {
    const from = Math.max(0, m.index - 600);
    const before = text.slice(from, m.index);
    const last = (re) => [...before.matchAll(re)].pop()?.index ?? -1;
    const hook = last(/\buseSWRMutation\s*[(<]/g);
    const call = last(/\b(mutate|trigger)\s*\(/g);
    if (hook < 0 && call < 0) continue; // not an SWR option (a parameter or variable of that name)
    // The call's own options: from the call to the next optimisticData (or 400 chars on).
    const near = text.slice(from + Math.max(hook, call), Math.min(m.index + 400, opts[k + 1]?.index ?? Infinity));
    if (/rollbackOnError\s*:\s*false\b/.test(near)) {
      add('warn', m.index, 'SWR optimisticData with rollbackOnError: false: a failed request leaves the predicted data on screen. Keep the default rollback unless you retry the request yourself.');
      continue;
    }
    // useSWRMutation: the trigger is called elsewhere, so only flag a file with no error handling at all.
    // mutate(): skip a call whose promise is returned or assigned (its caller may handle the error);
    // otherwise look for handling in the enclosing top-level declaration.
    let silent;
    if (hook > call) silent = !handled.test(text);
    else {
      const pos = from + call;
      const lead = text.slice(Math.max(0, pos - 40), pos).replace(/(\w+\.)+$/, '').trimEnd();
      if (/(\breturn|=>|[=(,?:])$/.test(lead)) continue;
      const start = [...text.slice(0, pos).matchAll(/\n(?=[^\s})\]])/g)].pop()?.index ?? 0;
      const next = text.slice(m.index).search(/\n(?=[^\s})\]])/);
      silent = !handled.test(text.slice(start, next < 0 ? text.length : m.index + next));
    }
    if (silent) add('warn', m.index, 'SWR rolls optimisticData back when the request fails, but nothing here catches the error, so the change reverts silently. Wrap the call in try/catch (or add onError) and tell the user what failed.');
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

function walk(p, out, top = true) {
  let st;
  try { st = statSync(p); } catch (e) { if (top) throw e; return out; } // skip broken symlinks inside a tree
  if (st.isDirectory()) {
    if (!top && lstatSync(p).isSymbolicLink()) return out; // don't follow linked folders (loops, duplicates)
    for (const f of readdirSync(p)) if (!SKIP.has(f)) walk(join(p, f), out, false);
  } else if (EXT.has(extname(p)) && !/\.(test|spec|stories|d)\.[jt]sx?$/.test(p)) out.push(p);
  return out;
}

function main() {
  const args = process.argv.slice(2);
  const targets = args.filter((a) => !a.startsWith('--'));
  if (!targets.length) { console.error('usage: scan-optimistic.js [--json] [--strict] <file|dir>...'); process.exit(2); }
  const files = targets.flatMap((t) => walk(t, []));
  const all = files.flatMap((f) => scanSource(readFileSync(f, 'utf8'), f));
  if (args.includes('--json')) console.log(JSON.stringify(all, null, 2));
  else if (!all.length) console.log(`✓ ${files.length} file(s), no risky optimistic updates or confirm dialogs`);
  else for (const i of all) console.log(`${i.level === 'warn' ? '!' : '·'} ${i.file}:${i.line}  ${i.msg}`);
  process.exit(args.includes('--strict') && all.some((i) => i.level === 'warn') ? 1 : 0);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
