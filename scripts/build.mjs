#!/usr/bin/env node
// Validates every snippet and generates the catalog files the skill and the uxe.fyi gallery read.
//   node scripts/build.mjs          validate + write generated files
//   node scripts/build.mjs --check  validate + fail if generated files are out of date (CI)
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lintSource, keyframeBlocks } from '../plugins/ui-motion/skills/motion/scripts/lint-motion.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = join(ROOT, 'plugins/ui-motion/skills/motion');
const SNIPPETS = join(SKILL, 'snippets');
const CHECK = process.argv.includes('--check');

const CATEGORIES = {
  feedback: 'Feedback & delight: confirm that something happened',
  loading: 'Loading & progress: make waiting feel shorter and honest',
  entrance: 'Entrances & reveals: bring content in with intent',
  playful: 'Playful: games, gifting and character',
  surface: 'Surfaces & navigation: sheets, hints and overlays',
  ambient: 'Ambient & attention: loops that signal state without demanding focus',
};
const TRIGGERS = new Set(['on-event', 'on-mount', 'in-view', 'loop']);
const REQUIRED = ['id', 'name', 'category', 'summary', 'useWhen', 'avoidWhen', 'trigger', 'duration', 'easing', 'tags', 'credit', 'author', 'added'];

const errors = [];
// The catalog keeps growing, so public copy never states an exact count: 110 → "100+", 1234 → "1200+".
const roundedCount = (n) => (n >= 100 ? `${Math.floor(n / 100) * 100}+` : `${Math.floor(n / 10) * 10}+`);

// Hand-written copy must not hard-code the count either ("110 animations" goes stale the next day).
const COPY_FILES = ['README.md', '.claude-plugin/marketplace.json', 'plugins/ui-motion/.claude-plugin/plugin.json', 'plugins/ui-motion/README.md', 'plugins/ui-motion/skills/motion/SKILL.md'];
function checkCopy(root) {
  for (const f of COPY_FILES) {
    let text = read(join(root, f)) || '';
    text = text.replace(/<!-- catalog:start -->[\s\S]*?<!-- catalog:end -->/, '');
    for (const m of text.matchAll(/\b(\d{2,5})(?!\+)\s+(?:[\w-]+\s+){0,3}?(animations|snippets|micro-interactions)\b/gi))
      fail(f, `says "${m[0]}". Use a rounded count like "${roundedCount(Number(m[1]))} ${m[2]}"; the catalog keeps growing.`);
  }
}

const fail = (id, msg) => errors.push(`${id}: ${msg}`);
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null);

function checkScoping(id, css) {
  let rest = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const kf of keyframeBlocks(rest).reverse()) {
    if (!kf.name.startsWith(`ux-${id}`)) fail(id, `@keyframes "${kf.name}" must start with "ux-${id}"`);
    rest = rest.slice(0, kf.index) + rest.slice(kf.end);
  }
  for (const m of rest.matchAll(/([^{}]+)\{/g)) {
    const sel = m[1].trim();
    if (!sel || sel.startsWith('@')) continue;
    for (const s of sel.split(',')) {
      // View-transition pseudo-elements live on the document root; they're scoped by their transition name instead.
      const vt = s.trim().match(/^::view-transition-(?:group|image-pair|old|new)\(([^)]*)\)$/);
      if (vt ? !vt[1].startsWith(`ux-${id}`) : !s.trim().startsWith(`.ux-${id}`)) fail(id, `selector "${s.trim()}" must start with ".ux-${id}" so snippets never collide`);
    }
  }
}

const catalog = [];
for (const id of readdirSync(SNIPPETS).sort()) {
  const dir = join(SNIPPETS, id);
  const metaRaw = read(join(dir, 'meta.json'));
  if (!metaRaw) { fail(id, 'missing meta.json'); continue; }
  let meta;
  try { meta = JSON.parse(metaRaw); } catch (e) { fail(id, `meta.json is not valid JSON (${e.message})`); continue; }
  for (const k of REQUIRED) if (meta[k] === undefined || meta[k] === '') fail(id, `meta.json is missing "${k}"`);
  if (meta.id !== id) fail(id, `meta.id "${meta.id}" must equal the folder name`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) fail(id, 'id must be kebab-case');
  if (!CATEGORIES[meta.category]) fail(id, `unknown category "${meta.category}" (use: ${Object.keys(CATEGORIES).join(', ')})`);
  if (!TRIGGERS.has(meta.trigger)) fail(id, `unknown trigger "${meta.trigger}"`);
  if (!Array.isArray(meta.credit) || !meta.credit.length) fail(id, 'credit must list at least one source project');
  if (!Array.isArray(meta.tags) || meta.tags.length < 2) fail(id, 'add at least two tags');

  const html = read(join(dir, 'snippet.html'));
  const css = read(join(dir, 'snippet.css'));
  const js = read(join(dir, 'snippet.js'));
  const swift = read(join(dir, 'snippet.swift'));
  if (!html) fail(id, 'missing snippet.html');
  if (!css) { fail(id, 'missing snippet.css'); continue; }

  checkScoping(id, css);
  const { issues, animated } = lintSource(css, `${id}/snippet.css`);
  for (const i of issues) fail(id, `${i.level}: ${i.msg}`); // snippets must be clean, warnings included
  if (js) {
    if (!/function\s+mount\s*\(/.test(js)) fail(id, 'snippet.js must define function mount(root) so the gallery can run it');
    if (/\b(eval|Function\(|document\.cookie|fetch\(|XMLHttpRequest|import\()/.test(js)) fail(id, 'snippet.js must not use eval, network or cookies');
    for (const i of lintSource(js, `${id}/snippet.js`).issues.filter((i) => i.level === 'error')) fail(id, i.msg);
  }
  const bytes = Buffer.byteLength(css) + Buffer.byteLength(js || '');
  if (bytes > 6000) fail(id, `snippet is ${bytes} bytes; keep CSS+JS under 6 KB`);

  catalog.push({
    ...meta,
    properties: animated.sort(),
    badges: {
      compositorOnly: animated.every((p) => /^(transform|opacity|translate|scale|rotate|z-index|visibility|stroke-dashoffset|clip-path)$/.test(p)),
      reducedMotion: /prefers-reduced-motion/.test(css),
      zeroJs: !js,
    },
    bytes,
    code: { html, css, ...(js && { js }), ...(swift && { swift }) },
  });
}

checkCopy(ROOT);
if (errors.length) {
  console.error(`✗ ${errors.length} problem(s):\n` + errors.map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}

// catalog.json: everything, for the gallery and tools.
const catalogJson = JSON.stringify({ version: 1, generated: 'scripts/build.mjs', count: catalog.length, snippets: catalog }, null, 2) + '\n';

// references/catalog.md: compact index the agent reads (no code, keeps tokens low).
let md = `<!-- Generated by scripts/build.mjs. Do not edit by hand. -->\n# Snippet catalog (${roundedCount(catalog.length)})\n\nEach row links to \`snippets/<id>/\` (snippet.html, snippet.css, optional snippet.js / snippet.swift, meta.json).\n`;
for (const [cat, title] of Object.entries(CATEGORIES)) {
  const rows = catalog.filter((s) => s.category === cat);
  if (!rows.length) continue;
  md += `\n## ${title}\n\n| id | use when | avoid when | trigger · duration |\n|---|---|---|---|\n`;
  for (const s of rows) md += `| \`${s.id}\` | ${s.useWhen} | ${s.avoidWhen} | ${s.trigger} · ${s.duration}${s.code.js ? ' · JS' : ''}${s.code.swift ? ' · SwiftUI' : ''} |\n`;
}

// README catalog: one linked row per snippet, between the catalog markers.
// Links point at each animation's live page, which helps people and search engines find them.
const README = join(ROOT, 'README.md');
const readme = read(README) ?? '';
const LABEL = { feedback: 'Feedback & delight', loading: 'Loading & progress', entrance: 'Entrances & reveals', playful: 'Playful', surface: 'Surfaces & navigation', ambient: 'Ambient & attention' };
let table = `**${roundedCount(catalog.length)} animations**, each with a live demo and copyable code:\n\n| Category | Animation | Use it for |\n|---|---|---|\n`;
for (const cat of Object.keys(CATEGORIES)) {
  for (const s of catalog.filter((x) => x.category === cat)) {
    table += `| ${LABEL[cat]} | [${s.name}](https://www.uxe.fyi/skills/${s.id}) | ${s.useWhen.replace(/\|/g, '\\|')} |\n`;
  }
}
const START = '<!-- catalog:start -->', END = '<!-- catalog:end -->';
const readmeOut = readme.includes(START) && readme.includes(END)
  ? readme.slice(0, readme.indexOf(START) + START.length) + '\n' + table + readme.slice(readme.indexOf(END))
  : readme;

const outputs = [[join(SKILL, 'catalog.json'), catalogJson], [join(SKILL, 'references/catalog.md'), md], [README, readmeOut]];
if (CHECK) {
  const stale = outputs.filter(([p, c]) => read(p) !== c).map(([p]) => p.replace(ROOT + '/', ''));
  if (stale.length) { console.error(`✗ generated files are out of date: ${stale.join(', ')}\n  run: node scripts/build.mjs`); process.exit(1); }
} else {
  for (const [p, c] of outputs) writeFileSync(p, c);
}
console.log(`✓ ${catalog.length} snippets valid${CHECK ? ', generated files up to date' : ', catalog written'}`);
