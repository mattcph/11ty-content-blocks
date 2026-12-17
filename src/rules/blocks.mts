import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import MarkdownIt from 'markdown-it';
import { gapsInTokens } from './block-gaps.mjs';
import { layoutMarkdown } from './layout-markdown.mjs';
import { readBlockSync } from './block-reader.mjs';

// The Eleventy glob for card files (`_slots`), which are rendered into pages and are not pages.
export const slotGlob = (input: string) => (input === '.' ? 'pages/**/_slots/**' : `${input}/pages/**/_slots/**`);

// `sourceDir` is the website source, the folder that holds `pages/`.
export function slotDirectories(sourceDir: string) {
  const found: string[] = [];
  function walk(dir: string) {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
      const full = join(dir, entry.name);
      if (entry.name === '_slots') found.push(full);
      else walk(full);
    }
  }
  walk(join(sourceDir, 'pages'));
  return found;
}

// One renderer per site: the class names a link, a fence or an image may carry come from that site's own stylesheets.
export function createMarkdown({ linkClasses = [], blockClasses = [] }: { linkClasses?: readonly string[]; blockClasses?: readonly string[] } = {}) {
  const markdown = MarkdownIt({ html: true }).use(layoutMarkdown, { linkClasses, blockClasses });
  return {
    markdown,
    render: (source: unknown) => markdown.render(String(source ?? '')),
    blockGaps(source: unknown) {
      const parse = (text: string) => markdown.parse(text, { blockGapsQuiet: true });
      return gapsInTokens(parse(String(source ?? '')), parse);
    },
    renderBlock: (site: { src: string; srcDir: string }, filePath: unknown) => markdown.render(readBlockSync(site, filePath).body)
  };
}
