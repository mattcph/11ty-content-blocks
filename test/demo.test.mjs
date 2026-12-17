import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

test('the demo site builds with one CSS file and one JavaScript file, and shows every block and the navigation', () => {
  rmSync(join(root, 'demo', 'dist'), { recursive: true, force: true });
  const run = spawnSync(process.execPath, [join(root, 'scripts', 'demo.mjs')], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
  const out = join(root, 'demo', 'dist');
  const assets = readdirSync(join(out, 'assets'), { recursive: true }).filter((name) => /\.(css|js)$/.test(name)).sort();
  assert.deepEqual(assets, ['css/block-classes.css', 'css/link-classes.css', 'demo.css', 'demo.js']);
  const blocks = readFileSync(join(out, 'blocks', 'index.html'), 'utf8');
  for (const marker of ['class="grid-2"', 'class="grid-3"', 'class="grid-5"', 'class="band"', 'class="band highlight"', 'class="sand', 'class="data"', 'class="faqs"', 'button button-cta', 'target="_blank" rel="noopener noreferrer"']) {
    assert.ok(blocks.includes(marker), marker);
  }
  assert.match(blocks, /<nav class="nav-bar" id="site-nav"/);
  assert.match(blocks, /<nav class="eyebrow" aria-label="Breadcrumb">/);
  assert.doesNotMatch(readFileSync(join(out, 'assets', 'demo.css'), 'utf8'), /@import/);
  const cards = readFileSync(join(out, 'blocks', 'cards', 'index.html'), 'utf8');
  assert.equal(cards.split('<h3>A card</h3>').length - 1, 3);
});
