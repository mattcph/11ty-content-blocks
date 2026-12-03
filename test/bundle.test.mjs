import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { leftoverImports } from '../dist/bundle.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const eleventy = join(root, 'node_modules', '@11ty', 'eleventy', 'cmd.cjs');
const write = (site, path, text) => { mkdirSync(dirname(join(site, path)), { recursive: true }); writeFileSync(join(site, path), text); };

// A site that bundles its own partials with the package's CSS and JS, and has a `*.11tydata.js` data file that must stay data.
function build(extra = {}) {
  const site = mkdtempSync(join(root, '.tmp-bundle-'));
  write(site, 'eleventy.config.mjs', [
    `import { bundleAssets } from '${pathToFileURL(join(root, 'dist', 'index.mjs')).href}';`,
    'export default function (config) {',
    "  bundleAssets(config, { root: process.cwd(), entries: { 'src/site.bundle.css': '/assets/site.css', 'src/site.bundle.js': '/assets/site.js' } });",
    "  return { dir: { input: 'src', output: 'dist' }, templateFormats: ['md'] };",
    '}', ''
  ].join('\n'));
  write(site, 'src/site.bundle.css', extra.css ?? '@import "11ty-content-blocks/css";\n@import "./own.css";\n');
  write(site, 'src/own.css', '.own { background: url("/assets/images/x.png"); color: var(--cb-accent) }\n');
  write(site, 'src/site.bundle.js', 'import "11ty-content-blocks/js";\nimport "./own.js";\n');
  write(site, 'src/own.js', 'window.ownLoaded = true;\n');
  write(site, 'src/index.md', '---\npermalink: /\n---\nHello\n');
  write(site, 'src/index.11tydata.js', "export default { title: 'x' };\n");
  // The site is a folder inside the package, so it finds the package by its own name, as an installed site would.
  const run = spawnSync(process.execPath, [eleventy, '--quiet'], { cwd: site, encoding: 'utf8' });
  return { site, run };
}

test('a site\'s partials and the package\'s CSS and JS become one file each, with no import left', () => {
  const { site, run } = build();
  try {
    assert.equal(run.status, 0, run.stdout + run.stderr);
    const files = readdirSync(join(site, 'dist', 'assets')).sort();
    assert.deepEqual(files, ['site.css', 'site.js']);
    const css = readFileSync(join(site, 'dist', 'assets', 'site.css'), 'utf8');
    assert.doesNotMatch(css, /@import/);
    assert.match(css, /\.nav-list/, 'the package\'s navigation CSS is inside');
    assert.match(css, /\.faqs/, 'the package\'s faq CSS is inside');
    assert.match(css, /url\(["']?\/assets\/images\/x\.png["']?\)/, 'an address under /assets/ is left for the server');
    const js = readFileSync(join(site, 'dist', 'assets', 'site.js'), 'utf8');
    assert.doesNotMatch(js, /^\s*import /m);
    assert.match(js, /ownLoaded/);
    assert.match(js, /nav-toggle/, 'the package\'s menu code is inside');
    assert.equal(existsSync(join(site, 'dist', 'index.11tydata')), false, 'a data file is not a page');
    assert.equal(existsSync(join(site, 'dist', 'own.css')), false, 'a partial makes no file of its own');
  } finally {
    rmSync(site, { recursive: true, force: true });
  }
});

test('an import the bundle could not put inside stops the build', () => {
  const { site, run } = build({ css: '@import url("https://fonts.example.invalid/x.css");\n' });
  try {
    assert.notEqual(run.status, 0);
    assert.match(run.stdout + run.stderr, /still has an import/);
  } finally {
    rmSync(site, { recursive: true, force: true });
  }
});

test('leftoverImports names an @import in CSS and an import in JavaScript, and nothing else', () => {
  assert.equal(leftoverImports('css', '.a{color:red}\n@import "x.css";'), '@import');
  assert.equal(leftoverImports('css', '.a{color:red}'), undefined);
  assert.ok(leftoverImports('js', 'import "./a.js";\n'));
  assert.ok(leftoverImports('js', 'import x from "y";'));
  assert.equal(leftoverImports('js', '(() => { const important = 1; })();'), undefined);
});
