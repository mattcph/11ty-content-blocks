import test from 'node:test';
import assert from 'node:assert/strict';
import { linkClassLabels, linkClassOptions } from '../dist/rules/link-classes.mjs';

const css = `
/* An ordinary comment. */
.plain { color: red; }
/* scms: "Sponsor button" */
.myButton { color: blue; }
/*scms:"Call to action"*/ .button.cta, .other { color: green; }
/* scms: "Not a style" */
a.link { color: black; }
/* scms: "Second try" */
.myButton { color: pink; }
/* scms: "Second try" */
`;

test('a comment before a rule names its style, and only that comment form counts', () => {
  assert.deepEqual(linkClassLabels(css), { myButton: 'Sponsor button', 'button cta': 'Call to action' });
  assert.deepEqual(linkClassLabels(undefined), {});
});

test('the styles on offer are the same with or without labels', () => {
  assert.deepEqual(linkClassOptions(css), ['plain', 'myButton', 'button cta', 'other']);
});
