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
