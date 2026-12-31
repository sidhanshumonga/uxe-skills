#!/usr/bin/env node
// scan-states: finds UI files that fetch data but don't handle loading, error or empty states.
// Heuristic and zero-dependency. It reads one file at a time, so a state handled in a parent
// component shows up here as a finding: treat results as places to look, not verdicts. The one
// exception is a Next.js App Router page, where it also looks for loading.* and error.* files.
//   node scan-states.js [--json] [--strict] <file|dir>...
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXT = new Set(['.jsx', '.tsx', '.js', '.ts', '.mjs', '.vue', '.svelte', '.astro']);
const SKIP = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'out', 'coverage', '.vercel', '.svelte-kit']);

// Hook names end at a word boundary, so URL-state hooks such as nuqs' useQueryState(s) don't count as fetching.
const FETCH = /\b((?:useQuery|useSuspenseQuery|useInfiniteQuery|useSWR|useSWRInfinite|createResource|useAsyncData)\b|useFetch|fetch\s*\(|axios\.(?:get|post|put|patch|delete)|\$fetch\s*\(|useLoaderData|trpc\.[\w.]+\.useQuery\b)/;
const RENDERS = /(<\/[A-Za-z][\w.]*>)|(\/>)|(<template>)|(\{#if )/;
const LOADING = /\b(isLoading|isPending|isFetching|loading|pending|<Suspense|fallback\s*=|[Ss]keleton|[Ss]pinner|aria-busy|\{#await|navigation\.state)/;
const ERROR = /\b(isError|error|errors|ErrorBoundary|errorElement|onError|catch\b|\{:catch|failed|failure)/;
const TEMPLATE_LIST = /v-for=|\{#each /;
const CONSTANT = /^[A-Z][A-Z0-9_]*$/;
const EMPTY = /(\.length\s*(===?|!==?|<|>)\s*0)|(!\s*[\w?.]+\.length)|(\.length\s*\?)|(\.length\s*&&)|isEmpty|[Ee]mpty|\{:else\}|v-else|[Nn]o (results|items|data|matches)|[Nn]othing (here|yet|found)/;
const SUSPENSE_DATA = /\b(useSuspenseQuery|use\s*\(|useLoaderData)/;

// True when the file renders markup from a list that could come back empty. A .map() counts only
// when its callback returns JSX, and not when it maps over something fixed: an UPPER_CASE
// constant, Object.keys/values/entries of a constant or enum, an array literal, Array.from or
// Array(n) skeleton rows, or an array literal declared in this file. Lists that can't be empty
// (navigation links, theme options, placeholder rows) don't need an empty state.
function rendersDynamicList(text) {
  if (TEMPLATE_LIST.test(text)) return true;
  const re = /\??\.map\s*\(/g;
  let m;
  while ((m = re.exec(text))) {
    const open = m.index + m[0].length - 1;
    let depth = 0, end = open;
    for (; end < text.length; end++) {
      if (text[end] === '(') depth++;
      else if (text[end] === ')' && --depth === 0) break;
    }
    if (!/<(?:[A-Za-z][\w.]*[\s/>]|>)/.test(text.slice(open, end))) continue; // a data transform, not rendering
    if (!isFixedReceiver(text.slice(Math.max(0, m.index - 200), m.index), text)) return true;
  }
  return false;
}

function isFixedReceiver(before, text) {
  if (/(?:^|[({=,:;>])\s*\[[^\]]*\]\s*$/.test(before) || /\(\s*\[[^\]]*\]\s*(?:as\s+const\s*)?\)\s*$/.test(before)) return true; // [a, b].map, (['a', 'b'] as const).map
  if (/\)\s*$/.test(before)) {
    return /Object\.(?:keys|values|entries)\(\s*[A-Z]\w*\s*\)\s*$/.test(before) || /\b(?:Array\.from\(\s*\{\s*length\s*:[^{}()]+\}\s*\)|Array\(\s*\d+\s*\)(?:\.fill\([^()]*\))?)\s*$/.test(before);
  }
  const chain = before.match(/([A-Za-z_$][\w$]*)(?:\??\.[A-Za-z_$][\w$]*)*\s*$/);
  if (!chain) return false;
  const root = chain[1];
  if (CONSTANT.test(root)) return true;
  if (chain[0].trim() !== root) return false; // obj.items.map: the root may be fetched
  return new RegExp(`\\b(?:const|let)\\s+${root.replace(/\$/g, '\\$')}\\s*(?::[^=]+)?=\\s*\\[`).test(text);
}

// Next.js App Router: a Server Component page.* is wrapped by the nearest loading.* (a Suspense
// boundary) and error.* (an error boundary) in its own folder or any folder above it, up to app/.
// Client pages ('use client') don't suspend or throw on a failed useQuery/SWR call by default, so
// those boundaries don't cover them. Returns null when the file is not a server page in app/.
const ROUTE_EXT = ['.tsx', '.jsx', '.ts', '.js'];
function appRouterBoundaries(file, text) {
  if (!/^page\.[jt]sx?$/.test(basename(file)) || /^\s*['"]use client['"]/.test(text)) return null;
  const dirs = [];
  for (let d = dirname(resolve(file)); ; d = dirname(d)) {
    dirs.push(d);
    if (basename(d) === 'app') break;
    if (dirname(d) === d) return null; // not under an app/ folder: not an App Router page
  }
  const has = (name) => dirs.some((d) => ROUTE_EXT.some((e) => existsSync(join(d, name + e))));
  return { loading: has('loading'), error: has('error') };
}

export function scanSource(src, file = '<input>') {
  const text = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/^\s*import\s[^;]*;?$/gm, (l) => l.replace(/[^\n]/g, ' '));
  const issues = [];
  const m = text.match(FETCH);
  if (!m || !RENDERS.test(text)) return issues;
  const line = text.slice(0, m.index).split('\n').length;
  const add = (level, msg) => issues.push({ level, file, line, msg });
  const suspense = SUSPENSE_DATA.test(text);
  const route = file === '<input>' ? null : appRouterBoundaries(file, text);
  if (!LOADING.test(text) && !route?.loading) {
    if (route) add('warn', `Server page fetches with "${m[1]}" but no loading.tsx covers it. Add loading.tsx next to this page with a skeleton of its layout, or wrap the slow part in <Suspense fallback>.`);
    else if (suspense) add('info', `Fetches with "${m[1]}" (Suspense). Check that a parent <Suspense fallback> matches this layout.`);
    else add('warn', `Fetches with "${m[1]}" but shows no loading state. Add a delayed skeleton or inline spinner (see the states skill).`);
  }
  if (route && !ERROR.test(text)) { if (!route.error) add('warn', `Server page fetches with "${m[1]}" but no error.tsx covers it. Add a 'use client' error.tsx in this route segment that says what failed and calls retry() (reset() before Next.js 16.3).`); }
  else if (!ERROR.test(text)) add(suspense ? 'info' : 'warn', `Fetches with "${m[1]}" but never handles failure. Show an inline error with a retry${suspense ? ', or check a parent error boundary covers it' : ''}.`);
  if (rendersDynamicList(text) && !EMPTY.test(text)) add('warn', `Renders a list from fetched data but has no empty state. Say what goes here and offer the action that fills it.`);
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
  if (!targets.length) { console.error('usage: scan-states.js [--json] [--strict] <file|dir>...'); process.exit(2); }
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
