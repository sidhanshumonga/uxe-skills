import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const { plugins } = JSON.parse(read('.claude-plugin/marketplace.json'));
const icons = new Set();
for (const { name, source } of plugins) {
  test(name + ' has a distinct directory icon and privacy link', () => {
    const manifest = JSON.parse(read(source + '/.claude-plugin/plugin.json'));
    assert.equal(manifest.name, name);
    assert.equal(manifest.icon, './.claude-plugin/icon.png');
    const image = read(source + '/' + manifest.icon);
    assert.ok(image.length < 2_000_000);
    assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(image.toString('ascii', 12, 16), 'IHDR');
    const width = image.readUInt32BE(16);
    assert.equal(width, image.readUInt32BE(20));
    assert.ok(width >= 512 && width <= 2048);
    const key = image.toString('base64');
    assert.ok(!icons.has(key));
    icons.add(key);
    assert.ok(read(source + '/README.md').toString().includes('https://www.uxe.fyi/agent-skills/privacy'));
  });
}

for (const name of ['ui-motion', 'ui-forms', 'ui-a11y']) {
  test(name + ' hook reports issues and skips invalid input and symlinks', t => {
    const root = fileURLToPath(new URL('../plugins/' + name, import.meta.url));
    const config = JSON.parse(read('plugins/' + name + '/hooks/hooks.json'));
    const [hook] = config.hooks.PostToolUse[0].hooks;
    const [, script] = /^node "\$\{CLAUDE_PLUGIN_ROOT\}\/(.+)" --hook$/.exec(hook.command);
    const dir = mkdtempSync(join(tmpdir(), 'hook test '));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const motion = name === 'ui-motion';
    const file = join(dir, motion ? 'input.css' : 'input.tsx');
    const source = motion ? '.x { transition: all 1s; }' : read('tests/fixtures/' + name + '/bad.tsx').toString();
    writeFileSync(file, source);
    const run = file_path => {
      const result = spawnSync(process.execPath, [join(root, script), '--hook'], {
        input: JSON.stringify({ tool_input: { file_path } }), encoding: 'utf8', timeout: 5000,
      });
      assert.equal(result.status, 0, result.stderr);
      return result.stdout + result.stderr;
    };
    assert.ok(run(file).includes(file));
    assert.equal(readFileSync(file, 'utf8'), source);
    const link = join(dir, motion ? 'link.css' : 'link.tsx');
    symlinkSync(file, link);
    for (const value of [link, {}, null]) assert.equal(run(value), '');
    writeFileSync(file, '');
    assert.equal(run(file), '');
  });
}

test('motion gallery export stays outside the installable plugin', () => {
  assert.ok(read('catalog.json').length);
  assert.equal(existsSync(new URL('../plugins/ui-motion/skills/motion/catalog.json', import.meta.url)), false);
  assert.ok(!('network' in JSON.parse(read('plugins/ui-motion/.claude-plugin/plugin.json'))));
});
