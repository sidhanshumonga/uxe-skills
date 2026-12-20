#!/usr/bin/env node
// Measures every catalog snippet with the motion-perf skill's measure-motion.mjs and
// fails on hard regressions: dropped frames, layout shift, displaced content, or
// layout-property animation. "Hidden content" is reported but not enforced: many
// snippets are meant to appear on an event, which page-load measurement can't see.
//
//   node scripts/perf-catalog.mjs              all snippets
//   node scripts/perf-catalog.mjs id1 id2      just these
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MEASURE = join(ROOT, 'plugins/ui-motion/skills/motion-perf/scripts/measure-motion.mjs');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(join(ROOT, 'plugins/ui-motion/skills/motion/snippets')).sort();
const ENFORCED = new Set(['Frames', 'CLS', 'Displacement', 'Animation']);

let failed = 0;
console.log('snippet                 score  frames dropped  layouts/s  CLS     notes');
for (const id of ids) {
  let r;
  try {
    r = JSON.parse(execFileSync('node', [MEASURE, '--snippet', id, '--duration', '1500', '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));
  } catch (e) {
    // measure-motion exits 1 on "fail" but still prints the report
    try { r = JSON.parse(e.stdout); } catch { console.log(`${id.padEnd(23)} ERROR  ${String(e.message).split('\n')[0]}`); failed++; continue; }
  }
  const hard = r.verdicts.filter((v) => v.level === 'fail' && ENFORCED.has(v.metric));
  const soft = r.verdicts.filter((v) => v.level !== 'pass' && !hard.includes(v)).map((v) => v.metric);
  if (hard.length) failed++;
  console.log(`${id.padEnd(23)} ${(hard.length ? 'FAIL' : 'ok').padEnd(6)} ${String(r.withMotion.frames.droppedPct + '%').padEnd(15)} ${String(r.impact.layoutsPerSecond).padEnd(10)} ${String(r.impact.cls).padEnd(7)} ${[...hard.map((v) => v.msg), ...[...new Set(soft)].map((m) => `(${m})`)].join(' ')}`);
}
console.log(failed ? `\n✗ ${failed} snippet(s) failed` : `\n✓ ${ids.length} snippets within budget`);
process.exit(failed ? 1 : 0);
