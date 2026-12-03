// Markdown is editorial text, so template tags in it are text, with one exception: `{% include "file" %}`, which
// pulls a shared piece (a menu, a footer) into a page from the site's _includes folder. Eleventy renders that tag
// with the same data and filters as the site's templates. Every other tag, `{{ }}`, `{% %}` and `{# #}`, stays
// text.
const includeTag = /^\{%-?\s*include\s+(['"])[^'"\n{}%]+\1\s*-?%\}/;
const opening = /\{\{|\{%|\{#/g;
// Marks every tag that is not an include as literal text for Nunjucks, so the include is the only thing it renders.
export function escapeMarkdownTags(content) {
    return content.replace(opening, (match, offset) => (includeTag.test(content.slice(offset)) ? match : `{{ "${match}" }}`));
}
// What a Markdown file's tags are: the includes it uses, and whether it has any other tag.
export function markdownTags(content) {
    let includes = 0;
    let others = 0;
    for (const found of content.matchAll(opening)) {
        if (includeTag.test(content.slice(found.index)))
            includes += 1;
        else
            others += 1;
    }
    return { includes, others };
}
