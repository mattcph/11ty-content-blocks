import { load } from 'js-yaml';
import { isRecord } from './values.mjs';

// Choose the parser here. A document may only identify declarative front matter.
const opening = /^\uFEFF?---([a-zA-Z][\w-]*)?[ \t]*\r?\n/;

function partsOf(source: string) {
  const first = opening.exec(source);
  if (!first) return null;
  const closing = /^---[ \t]*(?:\r?\n|$)/gm;
  closing.lastIndex = first[0].length;
  const last = closing.exec(source);
  if (!last) throw new Error('File has unclosed front matter.');
  const language = first[1]?.toLowerCase() ?? 'yaml';
  if (!['yaml', 'yml', 'json'].includes(language)) throw new Error('Front matter must be YAML or JSON data.');
  return {
    language,
    raw: source.slice(first[0].length, last.index),
    frontMatter: source.slice(0, closing.lastIndex),
    body: source.slice(closing.lastIndex)
  };
}

export function frontMatter(source: string): { data: Record<string, unknown>; body: string } {
  const parts = partsOf(source);
  if (!parts) return { data: {}, body: source };
  const data: unknown = parts.raw.trim() ? (parts.language === 'json' ? JSON.parse(parts.raw) : load(parts.raw)) : null;
  if (data != null && !isRecord(data)) {
    throw new Error('Front matter must be a mapping of keys to values.');
  }
  return { data: data ?? {}, body: parts.body };
}

export function splitFrontMatter(source: string) {
  const parts = partsOf(source);
  if (!parts) throw new Error('File is missing front matter.');
  return parts;
}
