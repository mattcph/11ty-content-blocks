import { readFileSync, realpathSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { frontMatter } from './front-matter.mjs';

// A block (a card) is a Markdown file in a `_slots` folder under the site's `pages` folder. A template names it by the path a site spells
// it with, `src/pages/.../_slots/who.md`. This reads one and gives back its text without the front matter. It refuses a path that is not
// a block, and one that leaves the source folder, even through a link, so a page's front matter can not make a build read another file.
const name = '[A-Za-z0-9][A-Za-z0-9._-]*';

export function blockPattern(src: string) {
  const escaped = src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escaped}/pages/(?:${name}/)*_slots/(?:${name}/)*${name}\\.md$`);
}

export function requireBlockPath(src: string, blockPath: unknown): string {
  const fail = () => new Error('Block path must stay inside a page _slots directory.');
  if (typeof blockPath !== 'string') throw fail();
  const segments = blockPath.split('/');
  if (!blockPattern(src).test(blockPath) || segments.includes('..') || segments.at(-1) === 'index.md') throw fail();
  return blockPath;
}

export function readBlockSync({ src, srcDir }: { src: string; srcDir: string }, blockPath: unknown) {
  const path = requireBlockPath(src, blockPath);
  const full = resolve(srcDir, path.slice(src.length + 1));
  const real = realpathSync(full);
  const inside = relative(realpathSync(srcDir), real);
  if (inside === '' || inside.startsWith('..') || inside.split(sep).includes('..')) throw new Error('Block path must stay inside the source folder.');
  return frontMatter(readFileSync(join(real), 'utf8'));
}
