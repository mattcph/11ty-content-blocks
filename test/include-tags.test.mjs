import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeMarkdownTags, markdownTags } from '../dist/rules/include-tags.mjs';

test('only includes are left for Nunjucks to render, every other tag becomes literal text', () => {
  const text = 'A {% include "layouts/nav.njk" %} B {{ name }} C {% if x %} D {# note #} E {%- include \'a/b.njk\' -%}';
  const escaped = escapeMarkdownTags(text);
  assert.ok(escaped.includes('{% include "layouts/nav.njk" %}'));
  assert.ok(escaped.includes("{%- include 'a/b.njk' -%}"));
  assert.ok(escaped.includes('{{ "{{" }} name }}'));
  assert.ok(escaped.includes('{{ "{%" }} if x %}'));
  assert.ok(escaped.includes('{{ "{#" }} note #}'));
  assert.deepEqual(markdownTags(text), { includes: 2, others: 3 });
  assert.deepEqual(markdownTags('Plain text, a { brace } and 100%.'), { includes: 0, others: 0 });
  // An include that names a variable, or carries other logic, is not an include for this purpose.
  assert.equal(markdownTags('{% include layout %}').others, 1);
  assert.equal(markdownTags('{% include "a.njk" with x %}').others, 1);
});

