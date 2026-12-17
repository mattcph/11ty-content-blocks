import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import MarkdownIt from 'markdown-it';
import { fixBlockGaps, gapsInTokens } from './block-gaps.mjs';
import { layoutMarkdown } from './layout-markdown.mjs';
import { readBlockSync } from './block-reader.mjs';
// The Eleventy glob for card files (`_slots`), which are rendered into pages and are not pages.
export const slotGlob = (input) => (input === '.' ? 'pages/**/_slots/**' : `${input}/pages/**/_slots/**`);
// `sourceDir` is the website source, the folder that holds `pages/`.
export function slotDirectories(sourceDir) {
    const found = [];
    function walk(dir) {
        let entries;
        try {
            entries = readdirSync(dir, { withFileTypes: true });
        }
        catch {
            return;
        }
        for (const entry of entries) {
            if (!entry.isDirectory() || entry.name.startsWith('.'))
                continue;
            const full = join(dir, entry.name);
            if (entry.name === '_slots')
                found.push(full);
            else
                walk(full);
        }
    }
    walk(join(sourceDir, 'pages'));
    return found;
}
// One renderer per site: the class names a link, a fence or an image may carry come from that site's own stylesheets.
export function createMarkdown({ linkClasses = [], blockClasses = [], onGapFixed } = {}) {
    const markdown = MarkdownIt({ html: true }).use(layoutMarkdown, { linkClasses, blockClasses, ...(onGapFixed ? { onGapFixed } : {}) });
    return {
        markdown,
        render: (source, env) => markdown.render(String(source ?? ''), env),
        blockGaps(source) {
            const parse = (text) => markdown.parse(text, { blockGapsQuiet: true });
            return gapsInTokens(parse(String(source ?? '')), parse);
        },
        // The text with the blank lines a fence or styled link needs put in (what the build does as well), and what could not be fixed.
        blockGapFix(source) {
            return fixBlockGaps(String(source ?? ''), (text) => markdown.parse(text, { blockGapsQuiet: true }));
        },
        renderBlock: (site, filePath) => markdown.render(readBlockSync(site, filePath).body, { page: { inputPath: String(filePath ?? '') } })
    };
}
