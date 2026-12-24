import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
