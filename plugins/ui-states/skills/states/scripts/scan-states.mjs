#!/usr/bin/env node
// scan-states: finds UI files that fetch data but don't handle loading, error or empty states.
// Heuristic and zero-dependency. It reads one file at a time, so a state handled in a parent
// component shows up here as a finding: treat results as places to look, not verdicts.
//   node scan-states.mjs [--json] [--strict] <file|dir>...
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXT = new Set(['.jsx', '.tsx', '.js', '.ts', '.mjs', '.vue', '.svelte', '.astro']);
const SKIP = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'out', 'coverage', '.vercel', '.svelte-kit']);

const FETCH = /\b(useQuery|useSuspenseQuery|useInfiniteQuery|useSWR|useSWRInfinite|createResource|useFetch|useAsyncData|fetch\s*\(|axios\.(get|post|put|patch|delete)|\$fetch\s*\(|useLoaderData|trpc\.[\w.]+\.useQuery)/;
const RENDERS = /(<\/[A-Za-z][\w.]*>)|(\/>)|(<template>)|(\{#if )/;
const LOADING = /\b(isLoading|isPending|isFetching|loading|pending|<Suspense|fallback\s*=|[Ss]keleton|[Ss]pinner|aria-busy|\{#await|navigation\.state)/;
const ERROR = /\b(isError|error|errors|ErrorBoundary|errorElement|onError|catch\b|\{:catch|failed|failure)/;
const LIST = /\.map\s*\(|v-for=|\{#each /;
const EMPTY = /(\.length\s*(===?|!==?|<|>)\s*0)|(!\s*[\w?.]+\.length)|(\.length\s*\?)|(\.length\s*&&)|isEmpty|[Ee]mpty|\{:else\}|v-else|[Nn]o (results|items|data|matches)|[Nn]othing (here|yet|found)/;
const SUSPENSE_DATA = /\b(useSuspenseQuery|use\s*\(|useLoaderData)/;

export function scanSource(src, file = '<input>') {
  const text = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/^\s*import\s[^;]*;?$/gm, (l) => l.replace(/[^\n]/g, ' '));
  const issues = [];
  const m = text.match(FETCH);
  if (!m || !RENDERS.test(text)) return issues;
  const line = text.slice(0, m.index).split('\n').length;
  const add = (level, msg) => issues.push({ level, file, line, msg });
  const suspense = SUSPENSE_DATA.test(text);
  if (!LOADING.test(text)) {
    if (suspense) add('info', `Fetches with "${m[1]}" (Suspense). Check that a parent <Suspense fallback> matches this layout.`);
    else add('warn', `Fetches with "${m[1]}" but shows no loading state. Add a delayed skeleton or inline spinner (see the states skill).`);
  }
  if (!ERROR.test(text)) add(suspense ? 'info' : 'warn', `Fetches with "${m[1]}" but never handles failure. Show an inline error with a retry${suspense ? ', or check a parent error boundary covers it' : ''}.`);
  if (LIST.test(text) && !EMPTY.test(text)) add('warn', `Renders a list from fetched data but has no empty state. Say what goes here and offer the action that fills it.`);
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
  if (!targets.length) { console.error('usage: scan-states.mjs [--json] [--strict] <file|dir>...'); process.exit(2); }
  const files = targets.flatMap((t) => walk(t, []));
  const all = files.flatMap((f) => scanSource(readFileSync(f, 'utf8'), f));
  if (args.includes('--json')) console.log(JSON.stringify(all, null, 2));
  else if (!all.length) console.log(`✓ ${files.length} file(s), every data-fetching view handles its states`);
  else {
    for (const i of all) console.log(`${i.level === 'warn' ? '!' : '·'} ${i.file}:${i.line}  ${i.msg}`);
    console.log(`\n${all.filter((i) => i.level === 'warn').length} warning(s) in ${files.length} file(s). Heuristic: a parent component may already handle a state.`);
  }
  process.exit(args.includes('--strict') && all.some((i) => i.level === 'warn') ? 1 : 0);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
