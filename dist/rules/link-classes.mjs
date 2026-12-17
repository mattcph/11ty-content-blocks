import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const className = '[A-Za-z_][\\w-]*';
const optionSelector = new RegExp(`^\\.(${className})(?:\\.(${className}))*$`);
export function linkClassOptions(css) {
    const options = [];
    const seen = new Set();
    const source = String(css ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const rule of source.split('}')) {
        const selector = rule.split('{')[0] || '';
        for (const part of selector.split(',')) {
            const trimmed = part.trim();
            if (!optionSelector.test(trimmed))
                continue;
            const name = trimmed.slice(1).split('.').join(' ');
            if (seen.has(name))
                continue;
            seen.add(name);
            options.push(name);
        }
    }
    return options;
}
// A name an editor sees for a style, written in the CSS in a comment just before its rule: `/* scms: "Sponsor button" */ .myButton { … }`.
// The label goes with the first class-only selector of the rule that follows (`.a.b` is the style "a b"). Only that comment form counts, so an
// ordinary comment is never taken for a label.
export function linkClassLabels(css) {
    const labels = {};
    for (const match of String(css ?? '').matchAll(/\/\*\s*scms:\s*"([^"\n]+)"\s*\*\/\s*([^{}]*)\{/g)) {
        const [, label = '', selectors = ''] = match;
        const first = selectors.split(',').map((part) => part.trim()).find((part) => optionSelector.test(part));
        if (!first)
            continue;
        const name = first.slice(1).split('.').join(' ');
        if (!(name in labels) && label.trim())
            labels[name] = label.trim();
    }
    return labels;
}
export function readLinkClassLabels(sourceDir) {
    const file = join(sourceDir, 'assets', 'css', 'link-classes.css');
    return existsSync(file) ? linkClassLabels(readFileSync(file, 'utf8')) : {};
}
// The link styles a site offers are the class-only selectors in `<source>/assets/css/link-classes.css`.
// A site without that file offers none.
export function readLinkClassOptions(sourceDir) {
    const file = join(sourceDir, 'assets', 'css', 'link-classes.css');
    return existsSync(file) ? linkClassOptions(readFileSync(file, 'utf8')) : [];
}
// The class names a fence (`::: band .hero`) or an image (`{class=rounded}`) may take are the class-only selectors in
// `<source>/assets/css/block-classes.css`, one name each (`.hero.dark {}` declares both). A site without that file offers none.
export function blockClassOptions(css) {
    return [...new Set(linkClassOptions(css).flatMap((option) => option.split(' ')))];
}
export function readBlockClassOptions(sourceDir) {
    const file = join(sourceDir, 'assets', 'css', 'block-classes.css');
    return existsSync(file) ? blockClassOptions(readFileSync(file, 'utf8')) : [];
}
