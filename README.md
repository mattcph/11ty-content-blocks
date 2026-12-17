# 11ty-content-blocks

Content blocks for [Eleventy](https://www.11ty.dev/) sites. An editor writes a page in Markdown and sets out the layout with `:::` fences. The package turns the fences into HTML, and it brings the CSS and JavaScript the blocks need, a navigation menu and a breadcrumb trail.

It works with Eleventy 3 and Node 22 or later. It does not need any other service.

## What is in it

| Part | What it does |
| --- | --- |
| Markdown rules | `::: columns`, `::: column`, `::: band`, `::: sand`, `::: faqs`, `::: table`, `::: button`, links that open in a new tab (`{target=_blank}`), link styles and block classes named in the site's own CSS, and a check that a fence or a styled link is set off by blank lines: one that touches the text above it is built as if the blank line were there, with a note (`fixBlockGaps` gives the fixed text), and a gap a blank line does not fix stops the build. |
| Card files | A Markdown file in a `_slots` folder that a template renders into a page with the `renderMarkdownFile` filter. |
| Navigation | `{% contentBlocksNavigation %}` prints the menu from the site's `navigation` data, and `{% contentBlocksBreadcrumbs %}` prints the trail. |
| CSS | `11ty-content-blocks/css`: the blocks, the menu and the trail, themed with `--cb-*` custom properties. |
| JavaScript | `11ty-content-blocks/js`: the menu and the faq disclosures. Each part does nothing on a page that has no such markup. |
| One-file bundling | `bundleAssets` makes one CSS file and one JavaScript file of the site's own partials together with the package's. |

## See it

```sh
npm ci
npm run demo
```

This builds `demo/dist`, a small site with a page that shows every block next to the Markdown that makes it, a cards page, the menu and the breadcrumbs. `npm run demo -- --serve` serves it and rebuilds on a change. The demo is built the same way a real site builds, so it is also the best example of how to use the package.

## Use it in a site

```sh
npm install 11ty-content-blocks
```

In `eleventy.config.js`:

```js
import { bundleAssets, contentBlocks } from '11ty-content-blocks';

export default function (eleventyConfig) {
  const root = process.cwd();
  const { markdown } = contentBlocks(eleventyConfig, { src: 'src', srcDir: `${root}/src` });
  bundleAssets(eleventyConfig, {
    root,
    entries: {
      'src/styles/site.bundle.css': '/assets/site.css',
      'src/scripts/site.bundle.js': '/assets/site.js'
    },
    minify: process.env.NODE_ENV === 'production'
  });
}
```

`contentBlocks` returns the Markdown renderer, which a site's own plugins can use. A build that already has its own Markdown rules (an editor's, for example) can register only the menu and breadcrumb shortcodes with `navigationComponents(eleventyConfig)`.

### One CSS file and one JavaScript file

The entry files are named `*.bundle.css` and `*.bundle.js`. Eleventy treats only those as templates, so a site's `*.11tydata.js` data files are not read as pages.

`src/styles/site.bundle.css`:

```css
@import "11ty-content-blocks/css";
@import "./layout.css";
```

`src/scripts/site.bundle.js`:

```js
import "11ty-content-blocks/js";
import "./search.js";
```

The build follows every `@import` and `import` and writes one file of each, so the browser makes one request for each. A file the entries import makes no output of its own. If an import cannot be put inside (a remote URL, for example), the build stops and says so, so a file with an `@import` left in it is never published. Addresses under `/assets/`, such as a font named in `url()`, are left for the server. Change that with the `external` option.

### Colours and sizes

Set the custom properties after importing the package CSS, in the site's own stylesheet:

```css
:root { --cb-accent: #7a2d8a; --cb-width: 1200px; }
```

The properties are `--cb-ink`, `--cb-muted`, `--cb-accent`, `--cb-action`, `--cb-action-hover`, `--cb-paper`, `--cb-wash`, `--cb-line`, `--cb-radius` and `--cb-width`.

The CSS has no `@layer`, so it behaves as ordinary rules. A site that wants its own CSS to always win can import it into a layer: `@import "11ty-content-blocks/css" layer(content-blocks);`.

### What the site provides

- A `header` element with the class `site-header` that holds the menu button (`.nav-menu`) and `{% contentBlocksNavigation %}`. The menu script finds the menu through that header. The demo's `src/_includes/layout.njk` shows the markup.
- A `.container` for the page width, and the page's own type and spacing.
- `navigation` data: a list of `{ title, url, summary?, image?, children: [{ title, url, summary?, icon? }] }`.
- For a link style such as `button button-cta`, a file `src/assets/css/link-classes.css` that declares it, as a selector made only of classes. The Markdown rules accept only the link classes that file declares. A comment just before a rule gives its style a name for editors, in place of the CSS name: `/* scms: "Sponsor button" */ .myButton { … }` (`readLinkClassLabels(srcDir)` reads them; a rule without one shows its class names).
- The menu takes options for a theme that already has its own behaviour and names: `{% contentBlocksNavigation { sectionOnly: true, activeClass: "active", activeItemClass: "current-menu-item" } %}`. `sectionOnly` shows a top-level item's own links (and its toggle button) only on the pages of its section: the item's own page, or a page whose `navSection` is the item. `activeClass` goes on the link of the current page and of the current section, `activeItemClass` on its `li`; `aria-current="page"` is always set. With no options the menu is as before.

### Block classes

A fence or an image can take a class the site declares: `::: band .hero`, `::: columns 3 .features`, `::: column sand .highlight`, `::: faqs .dark`, `::: table .wide Title`, `::: sand file .hero`, and `![alt](/a.png){class=rounded}` (several names are separated by spaces). The block keeps its own class (`band`, `grid-3`, `faqs`, `data`) first and the chosen classes after it: `<section class="band hero">`. An `#id` and a column count can stand anywhere among them.

A class counts only if `src/assets/css/block-classes.css` declares it as a selector made only of classes (`.hero {}`; `.hero.dark {}` declares both names). A fence class the file does not declare is not written, and a word that looks like one stays where it was (a table title `.NET versions` is still a title). An image class the file does not declare stays in the text as `{class=name}`, as an undeclared link class does. A site without the file offers none. `readBlockClassOptions(sourceDir)` gives a site's list for an editor, and `createMarkdown` and `layoutMarkdown` take it as `blockClasses`.

### Card files

A card is a Markdown file under `src/pages/**/_slots/`. A template renders it with `{{ "src/pages/_slots/card.md" | renderMarkdownFile | safe }}`. Card files are not pages. The path must name a file inside a `_slots` folder of the site's `pages` folder, and a path that leaves it is refused.

### Editors

`contentBlocks` accepts `edit`, `scriptTag` and `renderers` options for a page editor that needs to put buttons next to the cards. The `{% scmsSlot %}` and `{% scmsScript %}` shortcodes print one line break unless a `renderers` option replaces them, so a published page has no editor markup.

## Develop

```sh
npm ci
npm test       # builds dist/, typechecks, runs the tests and builds the demo
npm run build  # tsc: src/**/*.mts to dist/
```

The source is TypeScript in `src/`. The built JavaScript in `dist/` is committed so that a site can install the package straight from Git with no build step. Run `npm run build` and commit `dist/` with any change to `src/`.

