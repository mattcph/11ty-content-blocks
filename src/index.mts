import type MarkdownIt from 'markdown-it';
import { componentRenderer } from './components.mjs';
import { buildBreadcrumbs } from './rules/breadcrumbs.mjs';
import { createMarkdown, slotDirectories, slotGlob } from './rules/blocks.mjs';
import { escapeMarkdownTags } from './rules/include-tags.mjs';
import { layoutMarkdown } from './rules/layout-markdown.mjs';
import { readBlockClassOptions, readLinkClassOptions } from './rules/link-classes.mjs';
import { isList, isRecord } from './rules/values.mjs';

export { bundleAssets, leftoverImports } from './bundle.mjs';
export type { BundleOptions } from './bundle.mjs';
export { blockGapText, fixBlockGaps, gapsInTokens } from './rules/block-gaps.mjs';
export type { BlockGap, BlockGapFix } from './rules/block-gaps.mjs';
export { buildBreadcrumbs } from './rules/breadcrumbs.mjs';
export { createMarkdown, slotDirectories, slotGlob } from './rules/blocks.mjs';
export { layoutMarkdown } from './rules/layout-markdown.mjs';
export { blockClassOptions, linkClassLabels, readBlockClassOptions, readLinkClassLabels, readLinkClassOptions } from './rules/link-classes.mjs';
export { escapeMarkdownTags, markdownTags } from './rules/include-tags.mjs';

// The subset of Eleventy's configuration API the blocks use.
export interface ContentBlocksConfig {
  ignores: { add(pattern: string): unknown };
  addWatchTarget(path: string): unknown;
  addFilter<Args extends unknown[], Result>(name: string, filter: (...args: Args) => Result): unknown;
  amendLibrary(name: 'md', amend: (library: MarkdownIt) => unknown): unknown;
  addPreprocessor(name: string, extension: string, process: (data: unknown, content: string) => string): unknown;
  addPairedShortcode<Args extends unknown[]>(name: string, render: (...args: Args) => string): unknown;
  addShortcode<Args extends unknown[]>(name: string, render: (this: ShortcodeContext, ...args: Args) => string): unknown;
  addGlobalData(key: string, value: unknown): unknown;
}

// What Eleventy gives a shortcode as `this` in Nunjucks and Liquid: the data of the page being rendered.
export interface ShortcodeContext { ctx?: Record<string, unknown> }

export interface ContentBlocksOptions {
  // The folder Eleventy reads, as a path from the site (`src`), and its full path.
  src: string;
  srcDir: string;
  // An editor's draft prints the slot buttons and its script. A published build leaves both out.
  edit?: boolean;
  scriptTag?: string;
  // What `{% scmsSlot "file" %}` and `{% scmsScript %}` print. Without them they print what a published build prints, one line break.
  renderers?: { slot(file: unknown): string; script(): string };
}

// Bumped when a change needs a different call (an option renamed, an export gone), so a site can tell its config is out of step.
export const contentBlocksInterface = 1;

type CollectionEntry = { url: unknown; data: { title?: unknown } };
type SiteLabel = { url: unknown; title: unknown };

function navigationLabels(items: unknown): SiteLabel[] {
  return isList(items) ? items.flatMap((item) => isRecord(item) ? [
    { url: item.url, title: item.title }, ...navigationLabels(item.children)
  ] : []) : [];
}

// What `{% contentBlocksNavigation { … } %}` takes. `sectionOnly` shows a top-level item's own links only on the pages of its section (the page
// itself, or a page whose `navSection` is the item). `activeClass` is put on the link of the current page or section, and `activeItemClass` on its
// `li`, for a theme that styles its own names (`active`, `current-menu-item`); `aria-current` is always set.
export interface NavigationOptions { sectionOnly?: boolean; activeClass?: string; activeItemClass?: string }

// The navigation menu and the breadcrumb trail on their own, for a build that already has the Markdown rules from elsewhere (an editor that
// brings its own). Their markup is in templates/*.njk and is rendered with the page's own data, so a site calls `{% contentBlocksNavigation %}`
// where the menu goes and `{% contentBlocksBreadcrumbs %}` where the trail goes.
export function navigationComponents(config: Pick<ContentBlocksConfig, 'addShortcode'>) {
  const component = componentRenderer({ breadcrumbs: (collection: readonly CollectionEntry[], url: unknown, title: unknown, navigation: unknown) => buildBreadcrumbs({
    url, title, pages: collection.map((item) => ({ url: item.url, title: item.data.title })), labels: navigationLabels(navigation)
  }) });
  config.addShortcode('contentBlocksNavigation', function (options?: NavigationOptions) { return component('navigation.njk', { ...(this.ctx ?? {}), navOptions: options ?? {} }); });
  config.addShortcode('contentBlocksBreadcrumbs', function () { return component('breadcrumbs.njk', this.ctx ?? {}); });
}

// Adds the content blocks to a site's Eleventy config: the `:::` fences and link rules in Markdown, the `markdown` paired shortcode, the
// `renderMarkdownFile` filter for card files, the `breadcrumbs` filter, and the editor hooks (`scmsSlot`, `scmsScript`). It returns the
// Markdown renderer, which a site's own plugins can use. Call it from the config: `const { markdown } = contentBlocks(eleventyConfig, { src, srcDir })`.
export function contentBlocks(config: ContentBlocksConfig, options: ContentBlocksOptions) {
  const { src, srcDir } = options;
  const edit = options.edit ?? false;
  const scriptTag = options.scriptTag ?? '';
  const linkClasses = readLinkClassOptions(srcDir);
  const blockClasses = readBlockClassOptions(srcDir);
  const markdown = createMarkdown({ linkClasses, blockClasses });

  // Card files (`_slots`) are rendered into pages and are not pages.
  config.ignores.add(slotGlob(src));
  for (const dir of slotDirectories(srcDir)) config.addWatchTarget(dir);

  config.addFilter('breadcrumbs', (collection: readonly CollectionEntry[], url: unknown, title: unknown, navigation: unknown) => buildBreadcrumbs({
    url, title, pages: collection.map((item) => ({ url: item.url, title: item.data.title })),
    labels: navigationLabels(navigation)
  }));
  config.amendLibrary('md', (md) => md.use(layoutMarkdown, { linkClasses, blockClasses }));
  // A Markdown page may include a shared piece of the site (`{% include "layouts/nav.njk" %}`). Nunjucks renders that tag, and every other
  // tag is made literal text first, so Markdown stays editorial text.
  config.addPreprocessor('scmsMarkdownTags', 'md', (data, content) => escapeMarkdownTags(content));
  config.addPairedShortcode('markdown', (content: unknown) => markdown.render(content));
  config.addFilter('renderMarkdownFile', (filePath: unknown) => markdown.renderBlock({ src, srcDir }, filePath));

  navigationComponents(config);

  const renderers = options.renderers ?? { slot: () => '\n', script: () => '\n' };
  config.addShortcode('scmsSlot', (file: unknown) => renderers.slot(file));
  config.addShortcode('scmsScript', () => renderers.script());
  config.addGlobalData('scmsEdit', edit);
  config.addGlobalData('scmsScriptTag', scriptTag);
  return { markdown };
}

export default contentBlocks;
