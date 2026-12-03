---
title: Install
description: Add the package and call it from the Eleventy config.
permalink: /guide/install/
layout: layout.njk
---

# Install

```
npm install 11ty-content-blocks
```

In the Eleventy config:

```js
import { bundleAssets, contentBlocks } from '11ty-content-blocks';

export default function (eleventyConfig) {
  contentBlocks(eleventyConfig, { src: 'src', srcDir: 'full/path/to/src' });
  bundleAssets(eleventyConfig, {
    root: process.cwd(),
    entries: { 'src/styles/site.bundle.css': '/assets/site.css', 'src/scripts/site.bundle.js': '/assets/site.js' }
  });
}
```

In `src/styles/site.bundle.css`, import the blocks, then write the site's own rules. Set the `--cb-*` variables to change the colours.

```css
@import "11ty-content-blocks/css";
:root { --cb-accent: #7a2d8a; }
```

In `src/scripts/site.bundle.js`:

```js
import "11ty-content-blocks/js";
```
