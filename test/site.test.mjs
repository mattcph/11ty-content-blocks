import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const eleventy = join(root, 'node_modules', '@11ty', 'eleventy', 'cmd.cjs');

function write(site, path, text) {
  mkdirSync(dirname(join(site, path)), { recursive: true });
  writeFileSync(join(site, path), text);
}

// A small site that uses the blocks the way a site does: from its own Eleventy config, with a card file, an include and a fence page.
function build() {
  const site = mkdtempSync(join(tmpdir(), 'content-blocks-site-'));
  write(site, 'eleventy.config.mjs', [
    `import { join } from 'node:path';`,
    `import { contentBlocks } from '${pathToFileURL(join(root, 'dist', 'index.mjs')).href}';`,
    'export default function (config) {',
    "  const srcDir = join(process.cwd(), 'src');",
    "  contentBlocks(config, { src: 'src', srcDir });",
    "  return { dir: { input: 'src', output: 'dist' }, templateFormats: ['md', 'njk'], markdownTemplateEngine: 'njk', htmlTemplateEngine: 'njk' };",
    '}',
    ''
  ].join('\n'));
  write(site, 'src/_includes/layout.njk', '<main>{{ content | safe }}<aside>{{ "src/pages/_slots/card.md" | renderMarkdownFile | safe }}{% scmsSlot "x" %}</aside></main>\n');
  write(site, 'src/_includes/nav.njk', '<nav>menu of {{ page.url }}</nav>\n');
  write(site, 'src/pages/_slots/card.md', '---\n---\n\n### Card\n\nBody of the card.\n');
  write(site, 'src/pages/index.md', [
    '---', 'title: Home', 'permalink: /', 'layout: layout.njk', '---', '',
    '{% include "nav.njk" %}', '',
    'Text with {{ not_run }} and {% if x %} here.', '',
    '::: columns 3 #cards', 'One', '', '::: column', 'Two [out](https://example.invalid/){target=_blank}', '', '::: column', 'Three', ':::', '',
    '::: faqs', '### Why?', '', 'Because.', ':::', ''
  ].join('\n'));
  const run = spawnSync(process.execPath, [eleventy, '--quiet'], { cwd: site, encoding: 'utf8' });
  return { site, run };
}

test('a site that calls contentBlocks gets the fences, the link rules, the include, the card file and the hooks', () => {
  const { site, run } = build();
  try {
    assert.equal(run.status, 0, run.stdout + run.stderr);
    const html = readFileSync(join(site, 'dist', 'index.html'), 'utf8');
    assert.match(html, /<nav>menu of \/<\/nav>/);
    assert.match(html, /Text with \{\{ not_run \}\} and \{% if x %\} here\./);
    assert.match(html, /<div class="grid-3" id="cards">/);
    assert.match(html, /target="_blank" rel="noopener noreferrer"/);
    assert.match(html, /<details/);
    assert.match(html, /<h3>Card<\/h3>\s*<p>Body of the card\.<\/p>/);
    assert.doesNotMatch(html, /<hr>/, 'a card file\'s front matter is not rendered');
    assert.doesNotMatch(html, /data-scms/, 'a published build has no editor hooks');
  } finally {
    rmSync(site, { recursive: true, force: true });
  }
});

test('the card files are not pages', () => {
  const { site } = build();
  try {
    assert.throws(() => readFileSync(join(site, 'dist', 'pages', '_slots', 'card', 'index.html')));
  } finally {
    rmSync(site, { recursive: true, force: true });
  }
});

test('a card path outside a _slots folder, or leaving the source, is refused', () => {
  const { site } = build();
  try {
    write(site, 'src/pages/bad.md', '---\npermalink: /bad/\nlayout: bad.njk\n---\n');
    write(site, 'src/_includes/bad.njk', '{{ "src/pages/_slots/../../secret.md" | renderMarkdownFile }}');
    const run = spawnSync(process.execPath, [eleventy, '--quiet'], { cwd: site, encoding: 'utf8' });
    assert.notEqual(run.status, 0);
    assert.match(run.stdout + run.stderr, /Block path must stay inside a page _slots directory/);
  } finally {
    rmSync(site, { recursive: true, force: true });
  }
});
