import { CALLOUTS, MARK_TO_TONE } from '@/lib/callouts';
import type { ArticleBlock } from '@/services/types';

/**
 * Markdown is how the studio is written; blocks are how articles are stored and rendered.
 * Inline marks (**bold**, *italic*, `code`, [label](url)) are already Markdown inside a
 * block's text, so only the block structure is converted here.
 */

const FENCE = /^```\s*([\w+#.-]*)\s*$/;
const HEADING = /^(#{1,3})\s+(.+)$/;
const RULE = /^(-{3,}|\*{3,}|_{3,})$/;
const IMAGE = /^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)$/;
const LINK_ONLY = /^\[([^\]]+)\]\((\S+?)\)$/;
const BULLET = /^\s*[-*+]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const CALLOUT = /^\[!([A-Za-zÀ-ÿ]+)\]\s*(.*)$/;
const TABLE_ROW = /^\|.*\|$/;
const TABLE_RULE = /^\|[\s:|-]+\|$/;

/** The cells of a table line; a pipe written `\|` belongs to its cell. */
const cells = (line: string) => line.trim().slice(1, -1).split(/(?<!\\)\|/).map((cell) => ({ text: cell.trim().replace(/\\\|/g, '|') }));

/** A frame keeps its paragraphs and its list lines; a line merely wrapped is joined back. */
function frameText(lines: string[]): string {
  return lines.reduce((text, raw) => {
    const line = raw.trim();
    if (!line) return text && !text.endsWith('\n\n') ? `${text}\n\n` : text;
    if (!text || text.endsWith('\n')) return `${text}${line}`;
    return `${text}${BULLET.test(line) || NUMBERED.test(line) ? '\n' : ' '}${line}`;
  }, '').trim();
}

function startsBlock(line: string): boolean {
  const trimmed = line.trim();
  return FENCE.test(trimmed) || HEADING.test(trimmed) || RULE.test(trimmed) || IMAGE.test(trimmed)
    || trimmed.startsWith('>') || TABLE_ROW.test(trimmed) || BULLET.test(line) || NUMBERED.test(line);
}

const joinLines = (lines: string[]) => lines.map((line) => line.trim()).filter(Boolean).join(' ');

export function markdownToBlocks(markdown: string): ArticleBlock[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: ArticleBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) { i += 1; continue; }

    const fence = trimmed.match(FENCE);
    if (fence) {
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) { body.push(lines[i]); i += 1; }
      i += 1;
      blocks.push(fence[1] ? { type: 'code', language: fence[1], text: body.join('\n') } : { type: 'code', text: body.join('\n') });
      continue;
    }

    const heading = trimmed.match(HEADING);
    if (heading) {
      // A single # is the article title's level; inside the body it becomes a section.
      blocks.push({ type: 'heading', level: heading[1].length === 3 ? 3 : 2, text: heading[2].trim() });
      i += 1;
      continue;
    }

    if (RULE.test(trimmed)) { blocks.push({ type: 'divider' }); i += 1; continue; }

    const image = trimmed.match(IMAGE);
    if (image) {
      blocks.push({ type: 'image', url: image[2], ...(image[1] ? { alt: image[1] } : {}), ...(image[3] ? { caption: image[3] } : {}) });
      i += 1;
      continue;
    }

    const link = trimmed.match(LINK_ONLY);
    if (link) { blocks.push({ type: 'link', text: link[1], url: link[2] }); i += 1; continue; }

    if (trimmed.startsWith('>')) {
      const body: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) { body.push(lines[i].trim().replace(/^>\s?/, '')); i += 1; }
      const callout = body[0]?.match(CALLOUT);
      const tone = callout ? MARK_TO_TONE[callout[1].toUpperCase()] : undefined;
      if (callout && tone) blocks.push({ type: 'callout', tone, text: frameText([callout[2], ...body.slice(1)].filter((part, at) => at > 0 || part)) });
      else blocks.push({ type: 'quote', text: joinLines(body) });
      continue;
    }

    // A table needs its rule line under the header: a lone « |…| » stays text.
    if (TABLE_ROW.test(trimmed) && TABLE_RULE.test(lines[i + 1]?.trim() ?? '')) {
      const rows = [{ cells: cells(trimmed) }];
      i += 2;
      while (i < lines.length && TABLE_ROW.test(lines[i].trim())) { rows.push({ cells: cells(lines[i]) }); i += 1; }
      blocks.push({ type: 'table', rows });
      continue;
    }

    if (BULLET.test(line) || NUMBERED.test(line)) {
      const ordered = NUMBERED.test(line);
      const marker = ordered ? NUMBERED : BULLET;
      const items: { text: string }[] = [];
      while (i < lines.length) {
        const item = lines[i].match(marker);
        if (item) { items.push({ text: item[1].trim() }); i += 1; continue; }
        // An indented line continues the previous item instead of ending the list.
        if (items.length && lines[i].trim() && /^\s{2,}/.test(lines[i])) { items[items.length - 1].text += ` ${lines[i].trim()}`; i += 1; continue; }
        break;
      }
      blocks.push(ordered ? { type: 'list', ordered: true, items } : { type: 'list', items });
      continue;
    }

    const body: string[] = [];
    // A « | » line that opened no table is prose like any other.
    while (i < lines.length && lines[i].trim() && (body.length === 0 || !startsBlock(lines[i]))) { body.push(lines[i]); i += 1; }
    blocks.push({ type: 'paragraph', text: joinLines(body) });
  }

  return blocks;
}

export function blocksToMarkdown(blocks: ArticleBlock[]): string {
  return blocks.map((block) => {
    switch (block.type) {
      case 'heading': return `${'#'.repeat(block.level)} ${block.text}`;
      case 'quote': return `> ${block.text}`;
      case 'callout': return `> [!${CALLOUTS[block.tone].mark}]\n${block.text.split('\n').map((line) => (line ? `> ${line}` : '>')).join('\n')}`;
      case 'table': return block.rows.map((row, index) => {
        const line = `| ${row.cells.map((cell) => cell.text.replace(/\|/g, '\\|')).join(' | ')} |`;
        return index === 0 ? `${line}\n|${row.cells.map(() => ' --- ').join('|')}|` : line;
      }).join('\n');
      case 'list': return block.items.map((item, index) => `${block.ordered ? `${index + 1}.` : '-'} ${item.text}`).join('\n');
      case 'code': return `\`\`\`${block.language ?? ''}\n${block.text}\n\`\`\``;
      case 'image': return `![${block.alt ?? ''}](${block.url}${block.caption ? ` "${block.caption.replace(/"/g, '’')}"` : ''})`;
      case 'link': return `[${block.text || block.url}](${block.url})`;
      case 'divider': return '---';
      default: return block.text;
    }
  }).join('\n\n');
}

/** Anchor for a heading, shared by the outline and the rendered article. */
export function headingId(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/==\{\w+\}|[*`[\]()=~\\]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
}

/** The same count the backend derives on save (text, caption and alt, 200 words a minute). */
export function articleStats(blocks: ArticleBlock[]) {
  const prose: string[] = [];
  blocks.forEach((block) => {
    if ('text' in block && block.text) prose.push(block.text);
    if (block.type === 'list') block.items.forEach((item) => prose.push(item.text));
    if (block.type === 'table') block.rows.forEach((row) => row.cells.forEach((cell) => prose.push(cell.text)));
    if (block.type === 'image') prose.push(block.alt ?? '', block.caption ?? '');
  });
  const words = prose.join(' ').trim().split(/\s+/).filter(Boolean).length;
  return { words, minutes: Math.max(1, Math.ceil(words / 200)) };
}
