import { blockGapText, fixBlockGaps, gapsInTokens } from './block-gaps.mjs';
import type { BlockGap } from './block-gaps.mjs';
import type MarkdownIt from 'markdown-it';
import type Token from 'markdown-it/lib/token.mjs';
import type StateBlock from 'markdown-it/lib/rules_block/state_block.mjs';
import type StateCore from 'markdown-it/lib/rules_core/state_core.mjs';
import type StateInline from 'markdown-it/lib/rules_inline/state_inline.mjs';
import { isRecord } from './values.mjs';

const NAMES = new Set(["columns", "band", "sand", "faqs", "table", "button"]);

const ICONS: Readonly<Record<string, string>> = {
  file: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M7 3h7l5 5v13H7V3z"/><path fill="none" stroke="currentColor" stroke-width="1.5" d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
  list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M9 7h10M9 12h10M9 17h10M5 7h.01M5 12h.01M5 17h.01"/></svg>',
  image: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="9" cy="10" r="1.4" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" d="M4 16l4.2-3.2L11 15l3.2-3.6L20 16"/></svg>',
  archive: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" d="M4 7h16v3H4zM6 10v9h12v-9"/><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M10 14h4"/></svg>'
};

const lineText = (state: StateBlock, line: number) => state.src.slice((state.bMarks[line] ?? 0) + (state.tShift[line] ?? 0), state.eMarks[line]);

const fence = (line: string) => {
  const match = line.trim().match(/^:{3,}(?:\s+(\S.*))?$/);
  if (!match) return null;
  const raw = (match[1] || "").trim();
  if (!raw) return { name: "", args: [] };
  const [name = "", ...args] = raw.split(/\s+/);
  return { name, args };
};

// What follows a fence's name: an `#id`, `.class` names the site declares in its block classes, and the rest (a column count, an icon, a table's
// title). A `.word` the site does not declare is not a class: it stays in the rest, so a title such as `.NET versions` is still a title.
const parsedArgs = (args: readonly string[], classNames: ReadonlySet<string> = noClasses) => {
  let id = "";
  const classes: string[] = [];
  const rest = [];
  for (const arg of args) {
    if (!id && /^#[A-Za-z][\w:-]*$/.test(arg)) id = arg.slice(1);
    else if (arg.startsWith(".") && classNames.has(arg.slice(1))) { if (!classes.includes(arg.slice(1))) classes.push(arg.slice(1)); }
    else rest.push(arg);
  }
  return { id, classes, rest };
};

const noClasses: ReadonlySet<string> = new Set();
// A block's own class names first, then the classes the editor chose.
const classList = (own: string, classes: readonly string[]) => [own, ...classes].filter(Boolean).join(" ");

const attr = (name: string, value: string) => value ? ` ${name}="${value.replace(/[&"]/g, char => char === "&" ? "&amp;" : "&quot;")}"` : "";

const splitColumns = (content: string, classNames: ReadonlySet<string>) => {
  const parts: { klass: string; content: string }[] = [];
  let depth = 0;
  let current: string[] = [];
  let klass = "";
  const push = () => {
    if (current.join("\n").trim()) parts.push({ klass, content: current.join("\n") });
    current = [];
    klass = "";
  };
  for (const line of content.split("\n")) {
    const token = fence(line);
    if (token && depth === 0 && token.name === "column") {
      push();
      klass = classList(token.args.includes("sand") ? "sand" : "", parsedArgs(token.args, classNames).classes);
      continue;
    }
    if (token && NAMES.has(token.name)) depth += 1;
    else if (token && !token.name && depth > 0) depth -= 1;
    current.push(line);
  }
  push();
  return parts;
};

const labelEmptyImageLinks = (html: string) => {
  const heading = html.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/);
  if (!heading?.[1]) return html;
  const label = heading[1].replace(/<[^>]+>/g, "").trim();
  if (!label) return html;
  return html.replace(/<a href="([^"]*)"><img ([^>]*? alt=""[^>]*)><\/a>/g, (_match, href: string, image: string) =>
    `<a href="${href}"${attr("aria-label", label)}><img ${image}></a>`);
};

const renderColumns = (md: MarkdownIt, count: number, id: string, classes: readonly string[], content: string, classNames: ReadonlySet<string>) => {
  const tag = count > 2 ? "article" : "div";
  const cells = splitColumns(content, classNames).map(part => {
    const html = md.render(part.content).trim();
    return `<${tag}${attr("class", part.klass)}>${count === 3 ? labelEmptyImageLinks(html) : html}</${tag}>`;
  }).join("");
  return `<div${attr("class", classList(`grid-${count}`, classes))}${attr("id", id)}>${cells}</div>\n`;
};

// A row is cells split on `|`; `\|` is a literal bar. A second row of dashes (`--- | ---`) makes the first row a header.
const tableCells = (line: string) => line.split(/(?<!\\)\|/).map(cell => cell.replace(/\\\|/g, "|").trim());
const separatorRow = (cells: string[]) => cells.length > 0 && cells.every(cell => /^:?-{3,}:?$/.test(cell));

const renderTable = (md: MarkdownIt, title: string, id: string, classes: readonly string[], content: string) => {
  const rows = content.split("\n").map(line => line.trim()).filter(line => line.includes("|")).map(tableCells);
  const header = rows[1] && separatorRow(rows[1]) ? rows[0] : null;
  const body = header ? rows.slice(2) : rows;
  const width = Math.max(2, ...rows.map(row => row.length).filter((_, index) => !(header && index === 1)));
  const cell = (tag: string, text: string | undefined) => `<${tag}>${md.renderInline(text || "")}</${tag}>`;
  const line = (tag: string, cells: string[]) => `<tr>${Array.from({ length: width }, (_, index) => cell(tag, cells[index])).join("")}</tr>`;
  const head = `<tr><th colspan="${width}">${md.renderInline(title)}</th></tr>${header ? line("th", header) : ""}`;
  return `<table${attr("class", classList("data", classes))}${attr("id", id)}><thead>${head}</thead><tbody>${body.map(row => line("td", row)).join("")}</tbody></table>\n`;
};

const renderFaqs = (md: MarkdownIt, classes: readonly string[], content: string) => {
  const items = content.split(/^(?=###\s+)/m).map(part => part.trim()).filter(Boolean);
  const html = items.map(part => {
    const match = part.match(/^###\s+([^\n]+)\n([\s\S]*)$/);
    if (match?.[1] === undefined || match[2] === undefined) return md.render(part);
    return `<details><summary>${md.renderInline(match[1].trim())}</summary><div><div>${md.render(match[2])}</div></div></details>`;
  }).join("");
  return `<div${attr("class", classList("faqs", classes))}>${html}</div>\n`;
};

const safeUrl = (url: string) => /^(\/|https?:\/\/)/.test(url) && !/[\s"'<>]/.test(url) ? url : "";

const renderBlock = (md: MarkdownIt, info: string, content: string, classNames: ReadonlySet<string>) => {
  const [name, ...args] = info.trim().split(/\s+/);
  const { id, classes, rest } = parsedArgs(args, classNames);
  if (name === "columns") {
    const count = rest[0] === "5" ? 5 : rest[0] === "4" ? 4 : rest[0] === "3" ? 3 : 2;
    return renderColumns(md, count, id, classes, content, classNames);
  }
  if (name === "band") return `<section${attr("class", classList("band", classes))}${attr("id", id)}>${md.render(content)}</section>\n`;
  if (name === "sand") {
    const icon = rest[0] && Object.hasOwn(ICONS, rest[0]) ? ICONS[rest[0]] ?? "" : "";
    return `<article${attr("class", classList("grid-2 sand", classes))}>${icon}<div>${md.render(content)}</div></article>\n`;
  }
  if (name === "faqs") return renderFaqs(md, classes, content);
  if (name === "table") return renderTable(md, rest.join(" "), id, classes, content);
  if (name === "button") {
    const href = safeUrl(rest[0] || "");
    const label = md.renderInline(content.trim());
    return href ? `<a class="button button-cta"${attr("href", href)}>${label}</a>\n` : `<p>${label}</p>\n`;
  }
  return "";
};

const blankTarget = '{target=_blank}';
const classArgument = /^\{class=([A-Za-z_][\w-]*(?: [A-Za-z_][\w-]*)*)\}/;

function matchingLinkOpen(state: StateInline) {
  const close = state.tokens.at(-1);
  if (!close || close.type !== 'link_close') return null;
  let depth = 0;
  for (let index = state.tokens.length - 1; index >= 0; index -= 1) {
    const token = state.tokens[index];
    if (token?.type === 'link_close') depth += 1;
    else if (token?.type === 'link_open') {
      depth -= 1;
      if (depth === 0) return token;
    }
  }
  return null;
}

// `{class=name}` after a link sets that class, but only for a name the site's own stylesheet defines.
function linkClassRule(linkClassNames: ReadonlySet<string>) {
  return function markLinkClass(state: StateInline, silent: boolean) {
    const match = state.src.slice(state.pos).match(classArgument);
    if (!match?.[1] || !linkClassNames.has(match[1])) return false;
    const open = matchingLinkOpen(state);
    if (!open) return false;
    if (silent) return true;
    open.attrSet('class', match[1]);
    state.pos += match[0].length;
    return true;
  };
}

// `{class=name}` after an image sets that class (one name, or several separated by spaces), but only for names the site declares for its blocks.
function imageClassRule(blockClassNames: ReadonlySet<string>) {
  return function markImageClass(state: StateInline, silent: boolean) {
    const match = state.src.slice(state.pos).match(classArgument);
    if (!match?.[1]) return false;
    const names = match[1].split(" ");
    if (!names.every((name) => blockClassNames.has(name))) return false;
    const image = state.tokens.at(-1);
    if (image?.type !== 'image') return false;
    if (silent) return true;
    image.attrSet('class', names.join(" "));
    state.pos += match[0].length;
    return true;
  };
}

function loneClassedLink(token: Token | undefined) {
  if (!token || token.type !== 'inline' || !token.children) return false;
  const children = token.children.filter((child) => child.type !== 'text' || child.content.trim() !== '');
  if (children.length < 3 || children[0]?.type !== 'link_open' || children.at(-1)?.type !== 'link_close') return false;
  if (!children[0].attrGet('class')) return false;
  const opens = children.filter((child) => child.type === 'link_open').length;
  const closes = children.filter((child) => child.type === 'link_close').length;
  return opens === 1 && closes === 1;
}

function unwrapLoneClassedLinks(state: StateCore) {
  const tokens = state.tokens;
  for (let index = 0; index < tokens.length - 2; index += 1) {
    const open = tokens[index];
    const close = tokens[index + 2];
    if (open?.type !== 'paragraph_open') continue;
    if (tokens[index + 1]?.type !== 'inline' || close?.type !== 'paragraph_close') continue;
    if (!loneClassedLink(tokens[index + 1])) continue;
    open.hidden = true;
    close.hidden = true;
  }
}

function markBlankTarget(state: StateInline, silent: boolean) {
  if (!state.src.startsWith(blankTarget, state.pos)) return false;
  const open = matchingLinkOpen(state);
  if (!open) return false;
  if (silent) return true;
  open.attrSet('target', '_blank');
  open.attrSet('rel', 'noopener noreferrer');
  state.pos += blankTarget.length;
  return true;
}

// `linkClasses` are the styles a link may take (`{class=button button-cta}`); `blockClasses` are the class names a fence or an image may take
// (`::: band .hero`, `![alt](src){class=rounded}`). Both come from the site's own stylesheets, so a class the site does not declare is never written.
export interface LayoutMarkdownOptions {
  linkClasses?: readonly string[];
  blockClasses?: readonly string[];
  // Told when a blank line was missing and the text was built as if it were there. The default is a note on the console.
  onGapFixed?: (gaps: readonly BlockGap[], file: string) => void;
}

// The line counts from the start of the text, below the front matter, as the build's other messages do.
const noteGapsFixed = (gaps: readonly BlockGap[], file: string) => {
  for (const gap of gaps) {
    console.warn(`Note: ${file ? `${file}: ` : ''}${gap.message.replace(/^Leave a blank line/, 'a blank line is missing').replace(/\.$/, '')} (line ${gap.line} of the text, below the front matter). Built as if it were there; the editor adds it when the page is saved.`);
  }
};

export function layoutMarkdown(md: MarkdownIt, options: LayoutMarkdownOptions = {}) {
  const linkClassNames = new Set(options.linkClasses || []);
  const blockClassNames: ReadonlySet<string> = new Set(options.blockClasses || []);
  md.block.ruler.before("fence", "layout_block", (state, startLine, endLine, silent) => {
    if ((state.sCount[startLine] ?? 0) - state.blkIndent >= 4) return false;
    const opening = fence(lineText(state, startLine));
    if (!opening || !NAMES.has(opening.name)) return false;
    if (silent) return true;

    let next = startLine + 1;
    let depth = 1;
    for (; next < endLine; next += 1) {
      if ((state.sCount[next] ?? 0) - state.blkIndent >= 4) continue;
      const token = fence(lineText(state, next));
      if (!token) continue;
      if (!token.name) {
        depth -= 1;
        if (depth === 0) break;
      } else if (NAMES.has(token.name)) depth += 1;
    }

    const block = state.push("layout_block", "div", 0);
    block.block = true;
    block.info = lineText(state, startLine).trim().replace(/^:{3,}\s*/, "");
    block.content = state.getLines(startLine + 1, next, 0, false);
    block.map = [startLine, Math.min(next + 1, endLine)];
    state.line = Math.min(next + 1, endLine);
    return true;
  });

  md.renderer.rules.layout_block = (tokens, idx) => {
    const token = tokens[idx];
    return token ? renderBlock(md, token.info, token.content, blockClassNames) : '';
  };
  md.core.ruler.push('block_gaps', (state) => {
    const env: unknown = state.env;
    if (isRecord(env) && env.blockGapsQuiet) return;
    const parse = (source: string) => state.md.parse(source, { blockGapsQuiet: true });
    // Raw HTML glued to text still builds (an adopted site may have it); the editor warns when the page is edited.
    const gap = gapsInTokens(state.tokens, parse).find((found) => !found.html);
    if (gap) throw new Error(blockGapText(gap));
  });
  // A fence or styled link glued to the text above it is built as if a blank line were there, and the page says so in a note. A gap a
  // blank line does not fix still stops the build (above). A render inside a render (a band's text) is not looked at again.
  const render = md.render.bind(md);
  let inside = false;
  md.render = (source: string, env?: unknown) => {
    const quiet = isRecord(env) && env.blockGapsQuiet;
    if (inside || quiet || !(source.includes(':::') || source.includes('{class='))) return render(source, env);
    inside = true;
    try {
      const { text, fixed, left } = fixBlockGaps(source, (part) => md.parse(part, { blockGapsQuiet: true }));
      // Something a blank line does not fix: the text as it was written is built, and stops with the gap in the lines the writer sees.
      if (left.length) return render(source, env);
      if (fixed.length) {
        const page = isRecord(env) && isRecord(env.page) && typeof env.page.inputPath === 'string' ? env.page.inputPath : '';
        (options.onGapFixed ?? noteGapsFixed)(fixed, page);
      }
      return render(text, env);
    } finally {
      inside = false;
    }
  };
  md.core.ruler.after('inline', 'unwrap_classed_link', unwrapLoneClassedLinks);
  md.inline.ruler.after('link', 'link_class', linkClassRule(linkClassNames));
  md.inline.ruler.after('link_class', 'link_blank_target', markBlankTarget);
  md.inline.ruler.after('image', 'image_class', imageClassRule(blockClassNames));
}
