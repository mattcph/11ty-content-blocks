import test from 'node:test';
import assert from 'node:assert/strict';
import { createMarkdown } from '../dist/rules/blocks.mjs';

const { blockGaps, render: renderMarkdown } = createMarkdown({ linkClasses: ['button button-cta'] });

const gluedFence = `[See Benefits](/about-oca-alliance/benefits/){class=button button-cta}
::: columns
1
::: column
2
:::`;

const separatedFence = `[See Benefits](/about-oca-alliance/benefits/){class=button button-cta}

::: columns
1
::: column
2
:::`;

function messages(source) {
  return blockGaps(source).map((gap) => `Line ${gap.line}: ${gap.message}`);
}

test('a fence glued to a paragraph is reported and not rendered', () => {
  assert.deepEqual(messages(gluedFence), ['Line 2: Leave a blank line before ::: columns.']);
  assert.throws(() => renderMarkdown(gluedFence), /Line 2: Leave a blank line before ::: columns\./);
});

test('a blank line lets the fence out of the paragraph', () => {
  assert.deepEqual(messages(separatedFence), []);
  assert.match(renderMarkdown(separatedFence), /<div class="grid-2">/);
});

test('markdown glued to a closed HTML block is reported', () => {
  const glued = '<div class="video">\n<iframe src="/clip"></iframe>\n</div>\n## Next\n';
  const separated = '<div class="video">\n<iframe src="/clip"></iframe>\n</div>\n\n## Next\n';
  const figure = '<figure>\n<img src="/photo.png" alt="">\n<figcaption>Hall</figcaption>\n</figure>\n';
  assert.deepEqual(messages(glued), ['Line 4: Leave a blank line after </div>.']);
  assert.deepEqual(messages(separated), []);
  assert.deepEqual(messages(figure), []);
  // The build tolerates it; only the editor's check reports it.
  assert.match(renderMarkdown(glued), /<h2>Next<\/h2>|## Next/);
  assert.match(renderMarkdown(separated), /<h2>Next<\/h2>/);
});

test('a styled link glued to a paragraph is reported and not rendered', () => {
  const glued = 'See benefits.\n[See Benefits](/about-oca-alliance/benefits/){class=button button-cta}\n';
  const separated = 'See benefits.\n\n[See Benefits](/about-oca-alliance/benefits/){class=button button-cta}\n';
  assert.deepEqual(messages(glued), ['Line 2: Leave a blank line before the styled link.']);
  assert.throws(() => renderMarkdown(glued), /Line 2: Leave a blank line before the styled link\./);
  assert.deepEqual(messages(separated), []);
  const html = renderMarkdown(separated);
  assert.match(html, /<a href="\/about-oca-alliance\/benefits\/" class="button button-cta">See Benefits<\/a>/);
  assert.doesNotMatch(html, /<p><a /);
});

test('a button glued inside a column cell is reported', () => {
  const source = '::: columns\n\n[Join](/join)\n::: button /join\nJoin\n:::\n\n:::\n';
  assert.deepEqual(messages(source), ['Line 4: Leave a blank line before ::: button /join.']);
  assert.throws(() => renderMarkdown(source), /Line 4: Leave a blank line before ::: button \/join\./);
});

test('a well-formed columns row has no block gaps', () => {
  assert.deepEqual(messages('::: columns\n1\n\n::: column\n2\n:::\n'), []);
});
