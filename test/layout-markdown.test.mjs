import test from 'node:test';
import assert from 'node:assert/strict';
import MarkdownIt from 'markdown-it';
import { layoutMarkdown } from '../dist/rules/layout-markdown.mjs';

// A site's own stylesheet decides which link classes exist; this one has the content button.
const md = MarkdownIt({ html: true }).use(layoutMarkdown, { linkClasses: ['button button-cta'] });
const render = source => md.render(source);

test('a link title and an image link keep their attributes', () => {
  const link = render('[Learn more](https://example.com "AES70"){target=_blank}');
  assert.match(link, /<a href="https:\/\/example.com" title="AES70" target="_blank" rel="noopener noreferrer">Learn more<\/a>/);
  const image = render('[![Hall](/assets/a.png "Hall")](https://example.com){target=_blank}');
  assert.match(image, /<a href="https:\/\/example.com" target="_blank" rel="noopener noreferrer"><img src="\/assets\/a.png" alt="Hall" title="Hall"><\/a>/);
});

test('a catalogue class styles the link and any other class stays text', () => {
  const styled = render('[Learn more about AES70](/what-is-aes70/){class=button button-cta}');
  assert.match(styled, /<a href="\/what-is-aes70\/" class="button button-cta">Learn more about AES70<\/a>/);
  const both = render('[Learn more](https://example.com){class=button button-cta}{target=_blank}');
  assert.match(both, /class="button button-cta" target="_blank" rel="noopener noreferrer"/);
  assert.match(render('See [Learn more](/about/){class=not-a-style}.'), /\{class=not-a-style\}/);
});

test('a lone classed link is the anchor alone', () => {
  const lone = render('[Learn more](/about/){class=button button-cta}');
  assert.match(lone, /<a href="\/about\/" class="button button-cta">Learn more<\/a>/);
  assert.doesNotMatch(lone, /<p>/);
  assert.throws(
    () => render('Read the [guide](/guide/){class=button button-cta}.'),
    /Line 1: Leave a blank line before the styled link\./
  );
  const plain = render('[guide](/guide/)');
  assert.match(plain, /<p><a href="\/guide\/">guide<\/a><\/p>/);
});

test('a blank target opens that link in a new tab', () => {
  const html = render('See [Learn more](https://example.com){target=_blank}.');
  assert.match(html, /<a href="https:\/\/example.com" target="_blank" rel="noopener noreferrer">Learn more<\/a>/);
  assert.doesNotMatch(render('[Learn more](/about/).'), /target=/);
  assert.match(render('See [Learn more](https://example.com){target=_self}.'), /\{target=_self\}/);
});

test('columns stay markdown and render two cells', () => {
  const html = render(`::: columns #intro
## Left

A [link](/membership/).

::: column
![Public Address](/photo.png)
:::`);
  assert.match(html, /^<div class="grid-2" id="intro">/);
  assert.match(html, /<h2>Left<\/h2>/);
  assert.match(html, /<a href="\/membership\/">link<\/a>/);
  assert.match(html, /<img src="\/photo.png" alt="Public Address">/);
  assert.equal(html.match(/<div>/g).length, 2);
});

test('a sand column keeps the list beside the paragraph', () => {
  const html = render(`::: columns
A conventional control system.

::: column sand
##### Why AES70 is Different:

- Create controls for each device
:::`);
  assert.match(html, /<div class="grid-2"><div><p>A conventional control system\.<\/p><\/div><div class="sand">/);
  assert.match(html, /<h5>Why AES70 is Different:<\/h5>\n<ul>\n<li>Create controls for each device<\/li>/);
});

test('three columns are cards and an empty image alt uses the heading', () => {
  const html = render(`::: columns 3
[![](/gui.png)](/video.mov)

### External GUI
:::`);
  assert.match(html, /<div class="grid-3">/);
  assert.match(html, /<article>/);
  assert.match(html, /aria-label="External GUI"/);
  assert.match(html, /alt=""/);
});

test('four columns are a row of their own', () => {
  const html = render(`::: columns 4
One

::: column
Two
:::`);
  assert.match(html, /<div class="grid-4">/);
  assert.equal(html.match(/<article>/g).length, 2);
});

test('five columns are a row of cards', () => {
  const html = render(`::: columns 5
![Control](/icons-01.png)

Not tied to any particular control system

::: column
![Networking](/icons-05.png)

Works alongside any audio and video networking protocol
:::`);
  assert.match(html, /<div class="grid-5">/);
  assert.equal(html.match(/<article>/g).length, 2);
});

test('a band can contain a table pair', () => {
  const html = render(`::: band #key-features
## Key Features

::: columns #aes70
::: table Core Standards
AES70-1 | Framework & mechanisms
:::
::: column
::: table Adaptations
AES70-21 | Streams
:::
:::
:::`);
  assert.match(html, /<section class="band" id="key-features">/);
  assert.match(html, /<div class="grid-2" id="aes70">/);
  assert.match(html, /<th colspan="2">Core Standards<\/th>/);
  assert.match(html, /<td>Framework &amp; mechanisms<\/td>/);
  assert.match(html, /<th colspan="2">Adaptations<\/th>/);
});

test('a table row can have any number of cells, short rows are padded, and a bar can be escaped', () => {
  const html = render(`::: table Ports
A | B | C
D | E
F \\| G | H | I
:::`);
  assert.match(html, /<th colspan="3">Ports<\/th>/);
  assert.match(html, /<tr><td>A<\/td><td>B<\/td><td>C<\/td><\/tr>/);
  assert.match(html, /<tr><td>D<\/td><td>E<\/td><td><\/td><\/tr>/);
  assert.match(html, /<td>F \| G<\/td><td>H<\/td><td>I<\/td>/);
});

test('a row of dashes under the first row makes it a header row', () => {
  const html = render(`::: table Standards
Standard | Description
--- | ---
AES70-1 | Framework
:::`);
  assert.match(html, /<thead><tr><th colspan="2">Standards<\/th><\/tr><tr><th>Standard<\/th><th>Description<\/th><\/tr><\/thead>/);
  assert.match(html, /<tbody><tr><td>AES70-1<\/td><td>Framework<\/td><\/tr><\/tbody>/);
  assert.doesNotMatch(html, /---/);
});

test('faqs are closed disclosures and sand rows keep their icon', () => {
  const html = render(`::: faqs
### What is AES70?

A standard.

### What can it control?

Anything.
:::

::: sand file
**Media files** – stored media
:::`);
  assert.match(html, /<div class="faqs"><details><summary>What is AES70\?<\/summary><div><div><p>A standard\.<\/p>/);
  assert.doesNotMatch(html, /<details open/);
  assert.doesNotMatch(html, /class="open"/);
  assert.match(html, /<summary>What can it control\?<\/summary><div><div><p>Anything\.<\/p>/);
  assert.match(html, /<article class="grid-2 sand"><svg/);
  assert.match(html, /<strong>Media files<\/strong>/);
});

test('a copy button keeps a safe address and unknown fences stay text', () => {
  const html = render(`::: button /assets/documents/notes.pptx
Download notes
:::

::: button javascript:alert(1)
Do not link
:::

A paragraph.

::: made-up
Still copy.
:::`);
  assert.match(html, /<a class="button button-cta" href="\/assets\/documents\/notes.pptx">Download notes<\/a>/);
  assert.doesNotMatch(html, /<p><a class="button button-cta"/);
  assert.match(html, /<p>Do not link<\/p>/);
  assert.match(html, /<p>A paragraph\.<\/p>/);
  assert.match(html, /Still copy\./);
});

// Block classes: the site's block-classes.css declares which names a fence or an image may take.
const withClasses = MarkdownIt({ html: true }).use(layoutMarkdown, { linkClasses: ['button button-cta'], blockClasses: ['hero', 'features', 'dark', 'rounded'] });
const renderWith = source => withClasses.render(source);

test('a band takes the classes the site declares, after its own, and an id as before', () => {
  assert.match(renderWith('::: band .hero\n## Hi\n:::'), /^<section class="band hero"><h2>Hi<\/h2>\n<\/section>/);
  assert.match(renderWith('::: band #top .hero .dark\nText\n:::'), /^<section class="band hero dark" id="top">/);
  assert.match(renderWith('::: band .dark #top\nText\n:::'), /^<section class="band dark" id="top">/);
  // a class the site does not declare is not written, and neither is one with no declaration at all
  assert.match(renderWith('::: band .unknown\nText\n:::'), /^<section class="band">/);
  assert.match(render('::: band .hero\nText\n:::'), /^<section class="band">/);
});

test('columns take classes whatever the order of the count, and each column can take its own', () => {
  assert.match(renderWith('::: columns 3 .features\nA\n\n::: column\nB\n\n::: column\nC\n:::'), /^<div class="grid-3 features">/);
  assert.match(renderWith('::: columns .features 4 #row\nA\n\n::: column\nB\n:::'), /^<div class="grid-4 features" id="row">/);
  const cells = renderWith('::: columns 3\nA\n\n::: column .dark\nB\n\n::: column sand .hero\nC\n:::');
  assert.match(cells, /<article>[\s\S]*<article class="dark">[\s\S]*<article class="sand hero">/);
  assert.doesNotMatch(renderWith('::: columns\nA\n\n::: column\nB\n:::'), /class="grid-2 /);
});

test('faqs, a table and a sand block take classes; a table title keeps a word that only looks like one', () => {
  assert.match(renderWith('::: faqs .dark\n### Q\nA\n:::'), /^<div class="faqs dark">/);
  assert.match(renderWith('::: table .features Versions\nA | B\n:::'), /^<table class="data features"><thead><tr><th colspan="2">Versions<\/th>/);
  assert.match(renderWith('::: table .NET versions\nA | B\n:::'), /<th colspan="2">\.NET versions<\/th>/);
  assert.match(renderWith('::: sand file .hero\nText\n:::'), /^<article class="grid-2 sand hero"><svg/);
});

test('an image takes classes the site declares, and any other class stays text', () => {
  assert.match(renderWith('![Hall](/a.png){class=rounded}'), /<p><img src="\/a.png" alt="Hall" class="rounded"><\/p>/);
  assert.match(renderWith('![Hall](/a.png){class=rounded dark}'), /<img src="\/a.png" alt="Hall" class="rounded dark">/);
  assert.match(renderWith('![Hall](/a.png){class=nothing}'), /<img src="\/a.png" alt="Hall">\{class=nothing\}/);
  assert.match(render('![Hall](/a.png){class=rounded}'), /\{class=rounded\}/);
  // inside a link the image keeps its class and the link its own
  const inLink = renderWith('[![Hall](/a.png){class=rounded}](/hall/){class=button button-cta}');
  assert.match(inLink, /<a href="\/hall\/" class="button button-cta"><img src="\/a.png" alt="Hall" class="rounded"><\/a>/);
});

test('an image link in a three column block is still labelled by the heading when the image has a class', () => {
  const html = renderWith('::: columns 3\n## Partner\n\n[![](/p.png){class=rounded}](https://example.com)\n\n::: column\nB\n\n::: column\nC\n:::');
  assert.match(html, /<a href="https:\/\/example.com" aria-label="Partner"><img src="\/p.png" alt="" class="rounded"><\/a>/);
});

test('the block classes are the class-only selectors of block-classes.css, one name each', async () => {
  const { blockClassOptions, readBlockClassOptions } = await import('../dist/rules/link-classes.mjs');
  assert.deepEqual(blockClassOptions('.hero {} .features, .logos {} .hero.dark {} /* .gone {} */ .logos div {} a.link {} #id {}'), ['hero', 'features', 'logos', 'dark']);
  assert.deepEqual(readBlockClassOptions('/nonexistent-folder'), []);
});
