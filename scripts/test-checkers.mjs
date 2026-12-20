#!/usr/bin/env node
// Runs every plugin's checker on its fixtures in tests/fixtures/<plugin>/:
// bad.* must produce findings at warn level or above, good.* must produce none.
//   node scripts/test-checkers.mjs            static checkers only
//   node scripts/test-checkers.mjs --browser  also feel-check (needs Chrome)
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const P = (p) => join(ROOT, 'plugins', p);
const CHECKERS = {
  'ui-states': { script: P('ui-states/skills/states/scripts/scan-states.mjs'), json: true },
  'ui-optimistic': { script: P('ui-optimistic/skills/optimistic/scripts/scan-optimistic.mjs'), json: true },
  'ui-forms': { script: P('ui-forms/skills/forms/scripts/lint-forms.mjs'), json: true },
  'ui-a11y': { script: P('ui-a11y/skills/interaction-a11y/scripts/lint-a11y.mjs'), json: true },
  'ui-copy': { script: P('ui-copy/skills/microcopy/scripts/lint-copy.mjs'), json: true },
  'ui-feel': { script: P('ui-feel/skills/feel-audit/scripts/feel-check.mjs'), json: true, browser: true },
};
const browser = process.argv.includes('--browser');

let failed = 0;
for (const [plugin, c] of Object.entries(CHECKERS)) {
  if (c.browser && !browser) { console.log(`- ${plugin}: skipped (run with --browser)`); continue; }
  const dir = join(ROOT, 'tests/fixtures', plugin);
  for (const f of readdirSync(dir)) {
    let out;
    try { out = execFileSync('node', [c.script, '--json', join(dir, f)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000 }); }
    catch (e) { out = e.stdout; if (!out) { console.log(`✗ ${plugin}/${f}: checker crashed\n${e.stderr}`); failed++; continue; } }
    const res = JSON.parse(out);
    const findings = (Array.isArray(res) ? res : res.checks).filter((i) => ['warn', 'error', 'fail'].includes(i.level));
    const ok = f.startsWith('bad') ? findings.length > 0 : findings.length === 0;
    if (!ok) failed++;
    console.log(`${ok ? '✓' : '✗'} ${plugin}/${f}: ${findings.length} finding(s)${ok ? '' : f.startsWith('bad') ? ', expected some' : ', expected none:\n    ' + findings.map((i) => i.msg || i.detail).join('\n    ')}`);
  }
}
if (failed) { console.error(`\n${failed} fixture check(s) failed`); process.exit(1); }
console.log('\n✓ all checkers behave on their fixtures');
