import { componentRenderer } from './components.mjs';
import { buildBreadcrumbs } from './rules/breadcrumbs.mjs';
import { createMarkdown, slotDirectories, slotGlob } from './rules/blocks.mjs';
import { escapeMarkdownTags } from './rules/include-tags.mjs';
import { layoutMarkdown } from './rules/layout-markdown.mjs';
import { readBlockClassOptions, readLinkClassOptions } from './rules/link-classes.mjs';
import { isList, isRecord } from './rules/values.mjs';
export { bundleAssets, leftoverImports } from './bundle.mjs';
export { blockGapText, fixBlockGaps, gapsInTokens } from './rules/block-gaps.mjs';
export { buildBreadcrumbs } from './rules/breadcrumbs.mjs';
export { createMarkdown, slotDirectories, slotGlob } from './rules/blocks.mjs';
export { layoutMarkdown } from './rules/layout-markdown.mjs';
export { blockClassOptions, linkClassLabels, readBlockClassOptions, readLinkClassLabels, readLinkClassOptions } from './rules/link-classes.mjs';
export { escapeMarkdownTags, markdownTags } from './rules/include-tags.mjs';
// Bumped when a change needs a different call (an option renamed, an export gone), so a site can tell its config is out of step.
export const contentBlocksInterface = 1;
function navigationLabels(items) {
    return isList(items) ? items.flatMap((item) => isRecord(item) ? [
        { url: item.url, title: item.title }, ...navigationLabels(item.children)
    ] : []) : [];
}
// The navigation menu and the breadcrumb trail on their own, for a build that already has the Markdown rules from elsewhere (an editor that
// brings its own). Their markup is in templates/*.njk and is rendered with the page's own data, so a site calls `{% contentBlocksNavigation %}`
// where the menu goes and `{% contentBlocksBreadcrumbs %}` where the trail goes.
export function navigationComponents(config) {
    const component = componentRenderer({ breadcrumbs: (collection, url, title, navigation) => buildBreadcrumbs({
            url, title, pages: collection.map((item) => ({ url: item.url, title: item.data.title })), labels: navigationLabels(navigation)
        }) });
    config.addShortcode('contentBlocksNavigation', function (options) { return component('navigation.njk', { ...(this.ctx ?? {}), navOptions: options ?? {} }); });
    config.addShortcode('contentBlocksBreadcrumbs', function () { return component('breadcrumbs.njk', this.ctx ?? {}); });
}
// Adds the content blocks to a site's Eleventy config: the `:::` fences and link rules in Markdown, the `markdown` paired shortcode, the
// `renderMarkdownFile` filter for card files, the `breadcrumbs` filter, and the editor hooks (`scmsSlot`, `scmsScript`). It returns the
// Markdown renderer, which a site's own plugins can use. Call it from the config: `const { markdown } = contentBlocks(eleventyConfig, { src, srcDir })`.
export function contentBlocks(config, options) {
    const { src, srcDir } = options;
    const edit = options.edit ?? false;
    const scriptTag = options.scriptTag ?? '';
    const linkClasses = readLinkClassOptions(srcDir);
    const blockClasses = readBlockClassOptions(srcDir);
    const markdown = createMarkdown({ linkClasses, blockClasses });
    // Card files (`_slots`) are rendered into pages and are not pages.
    config.ignores.add(slotGlob(src));
    for (const dir of slotDirectories(srcDir))
        config.addWatchTarget(dir);
    config.addFilter('breadcrumbs', (collection, url, title, navigation) => buildBreadcrumbs({
        url, title, pages: collection.map((item) => ({ url: item.url, title: item.data.title })),
        labels: navigationLabels(navigation)
    }));
    config.amendLibrary('md', (md) => md.use(layoutMarkdown, { linkClasses, blockClasses }));
    // A Markdown page may include a shared piece of the site (`{% include "layouts/nav.njk" %}`). Nunjucks renders that tag, and every other
    // tag is made literal text first, so Markdown stays editorial text.
    config.addPreprocessor('scmsMarkdownTags', 'md', (data, content) => escapeMarkdownTags(content));
    config.addPairedShortcode('markdown', (content) => markdown.render(content));
    config.addFilter('renderMarkdownFile', (filePath) => markdown.renderBlock({ src, srcDir }, filePath));
    navigationComponents(config);
    const renderers = options.renderers ?? { slot: () => '\n', script: () => '\n' };
    config.addShortcode('scmsSlot', (file) => renderers.slot(file));
    config.addShortcode('scmsScript', () => renderers.script());
    config.addGlobalData('scmsEdit', edit);
    config.addGlobalData('scmsScriptTag', scriptTag);
    return { markdown };
}
export default contentBlocks;
