#!/usr/bin/env node
// Find the right snippet by intent. Usage: node search.mjs "success after payment" [--limit 5] [--category feedback]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'snippets');
const args = process.argv.slice(2);
const flag = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : def; };
const limit = Number(flag('--limit', 5));
const category = flag('--category');
const query = args.join(' ').toLowerCase();

const STOP = new Set(['a', 'an', 'the', 'for', 'to', 'of', 'on', 'in', 'and', 'or', 'my', 'with', 'when', 'some', 'add', 'make', 'animation', 'animate']);
const terms = query.split(/[^a-z0-9-]+/).filter((t) => t && !STOP.has(t));

const rows = readdirSync(DIR)
  .filter((d) => existsSync(join(DIR, d, 'meta.json')))
  .map((d) => JSON.parse(readFileSync(join(DIR, d, 'meta.json'), 'utf8')))
  .filter((m) => !category || m.category === category)
  .map((m) => {
    const fields = [
      [m.id + ' ' + m.name, 4], [m.tags.join(' '), 3], [m.useWhen, 2], [m.summary, 1], [m.category, 1],
    ];
    let score = 0;
    for (const t of terms) for (const [text, w] of fields) {
      const hay = text.toLowerCase();
      if (hay.includes(t)) score += w;
      else if (t.length > 4 && hay.includes(t.slice(0, -1))) score += w / 2; // crude plural/stem match
    }
    return { m, score };
  })
  .filter((r) => !terms.length || r.score > 0)
  .sort((a, b) => b.score - a.score)
  .slice(0, limit);

if (!rows.length) { console.log('No match. Browse references/catalog.md instead.'); process.exit(0); }
for (const { m } of rows) {
  console.log(`${m.id}  [${m.category}, ${m.trigger}, ${m.duration}]\n  ${m.summary}\n  use: ${m.useWhen}\n  avoid: ${m.avoidWhen}\n  files: snippets/${m.id}/\n`);
}
