#!/usr/bin/env node
// Runs every plugin's checker on its fixtures in tests/fixtures/<plugin>/:
// bad.* must produce findings at warn level or above, good.* must produce none.
// For feel-check, supplemental findings count too, and bad-* files may lower the score or add one.
//   node scripts/test-checkers.mjs            static checkers only
//   node scripts/test-checkers.mjs --browser  also feel-check (needs Chrome)
// Running as root (some containers), Chrome can't start sandboxed. Set
// UXE_CHROME_NO_SANDBOX=1 to pass --no-sandbox to feel-check; the fixtures are local files.
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const P = (p) => join(ROOT, 'plugins', p);
const CHECKERS = {
  'ui-states': { script: P('ui-states/skills/states/scripts/scan-states.js'), json: true },
  'ui-optimistic': { script: P('ui-optimistic/skills/optimistic/scripts/scan-optimistic.js'), json: true },
  'ui-forms': { script: P('ui-forms/skills/forms/scripts/lint-forms.js'), json: true },
  'ui-a11y': { script: P('ui-a11y/skills/interaction-a11y/scripts/lint-a11y.js'), json: true },
  'ui-copy': { script: P('ui-copy/skills/microcopy/scripts/lint-copy.js'), json: true },
  'ui-feel': { script: P('ui-feel/skills/feel-audit/scripts/feel-check.js'), json: true, browser: true },
};
const browser = process.argv.includes('--browser');

let failed = 0;
for (const [plugin, c] of Object.entries(CHECKERS)) {
  if (c.browser && !browser) { console.log(`- ${plugin}: skipped (run with --browser)`); continue; }
  const dir = join(ROOT, 'tests/fixtures', plugin);
  for (const f of readdirSync(dir)) {
    let out;
    const extra = c.browser && process.env.UXE_CHROME_NO_SANDBOX === '1' ? ['--no-sandbox'] : [];
    try { out = execFileSync('node', [c.script, '--json', ...extra, join(dir, f)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000 }); }
    catch (e) { out = e.stdout; if (!out) { console.log(`✗ ${plugin}/${f}: checker crashed\n${e.stderr}`); failed++; continue; } }
    const res = JSON.parse(out);
    if (plugin === 'ui-feel') {
      const expectFailure = f.startsWith('bad');
      const { score } = res;
      if (score?.version !== 'ui-feel/1' || score.measured !== 7 ||
          score.value !== Math.round(100 * score.earned / 7) ||
          (expectFailure ? score.value >= 100 && !res.supplemental?.some((c) => ['warn', 'fail'].includes(c.level)) : score.value !== 100)) {
        console.error('Unexpected browser score for', f, score);
        failed++;
      }
    }
    const findings = (Array.isArray(res) ? res : [...res.checks, ...(res.supplemental || [])]).filter((i) => ['warn', 'error', 'fail'].includes(i.level));
    const ok = f.startsWith('bad') ? findings.length > 0 : findings.length === 0;
    if (!ok) failed++;
    console.log(`${ok ? '✓' : '✗'} ${plugin}/${f}: ${findings.length} finding(s)${ok ? '' : f.startsWith('bad') ? ', expected some' : ', expected none:\n    ' + findings.map((i) => i.msg || i.detail).join('\n    ')}`);
  }
}
if (failed) { console.error(`\n${failed} fixture check(s) failed`); process.exit(1); }
console.log('\n✓ all checkers behave on their fixtures');
