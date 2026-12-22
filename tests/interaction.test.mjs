import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, copyFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

test('drawer, early motion, mobile reflow, semantics and wrapper focus', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ui-feel-tests-'));
  try {
    for (const file of ['page.html', 'broken.html']) {
      const path = join(dir, file);
      copyFileSync(new URL('./interaction/page.html', import.meta.url), path);
      const result = spawnSync(process.execPath, [
        'plugins/ui-feel/skills/feel-audit/scripts/feel-check.js', path,
        '--json', '--narrow', '--drawer', '#toggle', '--panel', 'dialog',
        '--selection', '#mode', '--disclosure', '#toggle', '--tabs', '8',
      ], { encoding: 'utf8', timeout: 90000 });
      const { checks, supplemental, score } = JSON.parse(result.stdout || assert.fail(result.stderr));
      assert.equal(score.version, 'ui-feel/1');
      const status = name => [...checks, ...supplemental].find(c => c.check === name)?.level;
      const broken = file === 'broken.html';
      assert.equal(result.status, broken ? 1 : 0, result.stdout);
      for (const name of ['Focus visible', 'Names', 'Drawer', 'Narrow layout']) assert.equal(status(name), broken ? 'fail' : 'pass', name);
      for (const name of ['Selection', 'Disclosure']) assert.equal(status(name), broken ? 'warn' : 'pass', name);
      assert.equal(status('Early motion'), broken ? 'warn' : undefined);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
