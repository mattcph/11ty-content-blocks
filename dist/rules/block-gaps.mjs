import htmlBlocks from 'markdown-it/lib/common/html_blocks.mjs';
const NAMES = new Set(['columns', 'band', 'sand', 'faqs', 'table', 'button']);
const blockTags = new Set(htmlBlocks);
const voidTags = new Set(['area', 'base', 'basefont', 'br', 'col', 'embed', 'frame', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const tagPattern = /<\/?([A-Za-z][\w:-]*)\b[^>]*>/g;
const fencePattern = /^:{3,}(?:\s+\S.*)?$/;
function fenceLine(line) {
    const trimmed = line.trim();
    if (!fencePattern.test(trimmed))
        return null;
    const match = trimmed.match(/^:{3,}(?:\s+(\S.*))?$/);
    const raw = (match?.[1] || '').trim();
    if (!raw)
        return { name: '', args: [], text: trimmed };
    const [name = '', ...args] = raw.split(/\s+/);
    return { name, args, text: trimmed };
}
function columnParts(content) {
    const lines = String(content || '').split('\n');
    const parts = [];
    let depth = 0;
    let current = [];
    let start = 0;
    const push = () => {
        if (current.some((line) => line.trim()))
            parts.push({ content: current.join('\n'), start });
        current = [];
    };
    lines.forEach((line, index) => {
        const token = fenceLine(line);
        if (token && depth === 0 && token.name === 'column') {
            push();
            start = index + 1;
            return;
        }
        if (current.length === 0)
            start = index;
        if (token && NAMES.has(token.name))
            depth += 1;
        else if (token && !token.name && depth > 0)
            depth -= 1;
        current.push(line);
    });
    push();
    return parts;
}
function markdownAfterHtml(content) {
    const lines = String(content || '').replace(/\n$/, '').split('\n');
    let depth = 0;
    let opened = false;
    let closedAt = -1;
    let closed = '';
    for (const [index, line] of lines.entries()) {
        tagPattern.lastIndex = 0;
        let match = tagPattern.exec(line);
        while (match) {
            const name = match[1]?.toLowerCase() ?? '';
            if (blockTags.has(name) || voidTags.has(name)) {
                const closing = match[0].startsWith('</');
                const selfClosing = match[0].endsWith('/>') || voidTags.has(name);
                if (closing)
                    depth = Math.max(0, depth - 1);
                else if (!selfClosing) {
                    depth += 1;
                    opened = true;
                }
                if (opened && depth === 0) {
                    closedAt = index;
                    closed = `</${name}>`;
                }
            }
            match = tagPattern.exec(line);
        }
        if (closedAt >= 0 && index > closedAt && line.trim()) {
            return { index, closed };
        }
    }
    return null;
}
function gapsInLayout(token, parse, offset) {
    const name = String(token.info || '').trim().split(/\s+/)[0];
    const base = (token.map ? token.map[0] : 0) + 1;
    if (name === 'button' || name === 'table')
        return [];
    if (name === 'columns') {
        return columnParts(token.content).flatMap((part) => gapsInTokens(parse(part.content), parse, offset + base + part.start));
    }
    return gapsInTokens(parse(token.content || ''), parse, offset + base);
}
function styledLinkGap(token, offset) {
    if (!token.map || !token.children)
        return null;
    const children = token.children.filter((child) => child.type !== 'text' || child.content.trim() !== '');
    const opens = children.filter((child) => child.type === 'link_open');
    const classed = opens.filter((child) => child.attrGet('class'));
    if (classed.length === 0)
        return null;
    const alone = children[0]?.type === 'link_open'
        && children.at(-1)?.type === 'link_close'
        && opens.length === 1
        && children.filter((child) => child.type === 'link_close').length === 1;
    if (alone)
        return null;
    const match = token.content.match(/\[[^\]\n]*\]\([^)\n]*\)\{class=[^}\n]+\}/);
    const lineOffset = match ? token.content.slice(0, match.index).split('\n').length - 1 : 0;
    return {
        line: offset + token.map[0] + lineOffset + 1,
        message: 'Leave a blank line before the styled link.'
    };
}
export function gapsInTokens(tokens, parse, offset = 0) {
    const gaps = [];
    for (const token of tokens || []) {
        if (token.type === 'inline' && token.map && token.content.includes(':::')) {
            const lines = token.content.split('\n');
            let unknown = false;
            let reportedFence = false;
            for (const [index, line] of lines.entries()) {
                const fence = fenceLine(line);
                if (!fence)
                    continue;
                if (fence.name && fence.name !== 'column' && !NAMES.has(fence.name)) {
                    unknown = true;
                    continue;
                }
                if (!fence.name && unknown)
                    continue;
                gaps.push({
                    line: offset + token.map[0] + index + 1,
                    message: `Leave a blank line before ${fence.text}.`
                });
                reportedFence = true;
                break;
            }
            if (reportedFence)
                continue;
        }
        if (token.type === 'inline' && token.map) {
            const linkGap = styledLinkGap(token, offset);
            if (linkGap)
                gaps.push(linkGap);
        }
        if (token.type === 'html_block') {
            const found = markdownAfterHtml(token.content);
            if (found) {
                gaps.push({
                    line: offset + (token.map ? token.map[0] : 0) + found.index + 1,
                    message: `Leave a blank line after ${found.closed}.`,
                    html: true
                });
            }
        }
        if (token.type === 'layout_block')
            gaps.push(...gapsInLayout(token, parse, offset));
    }
    return gaps;
}
export function blockGapText(gap) {
    return gap ? `Line ${gap.line}: ${gap.message}` : '';
}
// A fence or a styled link that touches the text above it is part of that paragraph. The fix is always the same: a blank line before
// it. Raw HTML glued to text still builds as it is (an adopted site may have it), so it is not touched. A fix can uncover another
// (a fence inside a fence), so this goes round again until nothing moves.
export function fixBlockGaps(source, parse) {
    let text = source;
    let fixed = [];
    for (let pass = 0; pass < 8; pass += 1) {
        const gaps = gapsInTokens(parse(text), parse).filter((gap) => !gap.html);
        const lines = text.split('\n');
        const at = [...new Set(gaps.map((gap) => gap.line))]
            .filter((line) => line > 1 && (lines[line - 2] ?? '').trim() !== '')
            .sort((first, second) => second - first);
        if (at.length === 0)
            return { text, fixed, left: gaps };
        if (pass === 0)
            fixed = gaps.filter((gap) => at.includes(gap.line));
        for (const line of at)
            lines.splice(line - 1, 0, '');
        text = lines.join('\n');
    }
    return { text, fixed, left: gapsInTokens(parse(text), parse).filter((gap) => !gap.html) };
}
