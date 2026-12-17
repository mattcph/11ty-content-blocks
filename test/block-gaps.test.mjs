import test from 'node:test';
import assert from 'node:assert/strict';
import { createMarkdown } from '../dist/rules/blocks.mjs';

const notes = [];
const { blockGaps, blockGapFix, render: renderMarkdown } = createMarkdown({ linkClasses: ['button button-cta'], onGapFixed: (gaps, file) => notes.push(`${file}|${gaps.map((gap) => gap.line)}`) });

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

test('a fence glued to a paragraph is reported, and built as if the blank line were there', () => {
  assert.deepEqual(messages(gluedFence), ['Line 2: Leave a blank line before ::: columns.']);
  notes.length = 0;
  assert.equal(renderMarkdown(gluedFence), renderMarkdown(separatedFence));
  assert.deepEqual(notes, ['|2'], 'the build says so in a note');
  assert.equal(blockGapFix(gluedFence).text, separatedFence);
  assert.deepEqual(blockGapFix(gluedFence).fixed.map((gap) => gap.line), [2]);
  assert.deepEqual(blockGapFix(gluedFence).left, []);
  notes.length = 0;
  assert.equal(renderMarkdown(separatedFence).length > 0, true);
  assert.deepEqual(notes, [], 'a text that needs nothing says nothing');
});

test('a gap in a card or inside a band is fixed at every depth, and the page file is named in the note', () => {
  const source = 'Intro\n::: band\nText\n::: columns\n1\n::: column\n2\n:::\n:::\n';
  const fixed = blockGapFix(source);
  assert.deepEqual(blockGaps(fixed.text), []);
  assert.deepEqual(fixed.left, []);
  assert.ok(fixed.fixed.length >= 1);
  notes.length = 0;
  assert.equal(renderMarkdown(source, { page: { inputPath: './src/pages/a/index.md' } }), renderMarkdown(fixed.text));
  assert.deepEqual(notes.length, 1);
  assert.match(notes[0], /^\.\/src\/pages\/a\/index\.md\|/);
});

test('a blank line lets the fence out of the paragraph', () => {
  assert.deepEqual(messages(separatedFence), []);
  assert.match(renderMarkdown(separatedFence), /<div class="grid-2">/);
});

test('raw HTML glued to text is left as it is: the editor says so, nothing is changed for it', () => {
  const glued = '<div class="video">\n<iframe src="/clip"></iframe>\n</div>\n## Next\n';
  assert.equal(blockGapFix(glued).text, glued);
  assert.deepEqual(blockGapFix(glued).left, []);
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

test('a styled link glued to a paragraph is reported, and built as if the blank line were there', () => {
  const glued = 'See benefits.\n[See Benefits](/about-oca-alliance/benefits/){class=button button-cta}\n';
  const separated = 'See benefits.\n\n[See Benefits](/about-oca-alliance/benefits/){class=button button-cta}\n';
  assert.deepEqual(messages(glued), ['Line 2: Leave a blank line before the styled link.']);
  assert.equal(renderMarkdown(glued), renderMarkdown(separated));
  // a link in the middle of a sentence is not a blank line's to fix: that still stops the build
  assert.throws(() => renderMarkdown('Text\nRead the [guide](/g/){class=button button-cta} now.'), /Line 2: Leave a blank line before the styled link\./);
  assert.equal(blockGapFix('Text\nRead the [guide](/g/){class=button button-cta} now.').left.length, 1);
  assert.deepEqual(messages(separated), []);
  const html = renderMarkdown(separated);
  assert.match(html, /<a href="\/about-oca-alliance\/benefits\/" class="button button-cta">See Benefits<\/a>/);
  assert.doesNotMatch(html, /<p><a /);
});

test('a button glued inside a column cell is reported', () => {
  const source = '::: columns\n\n[Join](/join)\n::: button /join\nJoin\n:::\n\n:::\n';
  assert.deepEqual(messages(source), ['Line 4: Leave a blank line before ::: button /join.']);
  assert.equal(renderMarkdown(source), renderMarkdown(blockGapFix(source).text));
  assert.equal(blockGapFix(source).text, '::: columns\n\n[Join](/join)\n\n::: button /join\nJoin\n:::\n\n:::\n');
});

test('a well-formed columns row has no block gaps', () => {
  assert.deepEqual(messages('::: columns\n1\n\n::: column\n2\n:::\n'), []);
});
