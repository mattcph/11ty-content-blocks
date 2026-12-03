---
title: Guide
description: How a site uses the content blocks.
permalink: /guide/
layout: layout.njk
---

# Guide

A site adds the package, calls it from its Eleventy config, and links one stylesheet and one script. [Install it](/guide/install/).

::: table What the package gives a site
Markdown rules | The `:::` blocks and link styles
Menu | `{% raw %}{% contentBlocksNavigation %}{% endraw %}` prints the navigation from the site's navigation data
Breadcrumbs | `{% raw %}{% contentBlocksBreadcrumbs %}{% endraw %}` prints the trail
CSS | `11ty-content-blocks/css`, to import into the site's stylesheet
JavaScript | `11ty-content-blocks/js`, to import into the site's script
:::
