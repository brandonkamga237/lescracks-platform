import { describe, expect, it } from 'vitest';
import { blocksToMarkdown, markdownToBlocks } from './articleMarkdown';

const stable = (markdown: string) => blocksToMarkdown(markdownToBlocks(markdown));

describe('articles written in the visual editor', () => {
  it('reads a table, whatever the padding, with a pipe in a cell', () => {
    const [table] = markdownToBlocks('| Droit   | Commande |\n| ------- | -------- |\n| lecture | ls \\| wc |');
    expect(table).toEqual({
      type: 'table',
      rows: [{ cells: [{ text: 'Droit' }, { text: 'Commande' }] }, { cells: [{ text: 'lecture' }, { text: 'ls | wc' }] }],
    });
  });

  it('leaves a lone piped line as text', () => {
    expect(markdownToBlocks('| pas un tableau |')).toEqual([{ type: 'paragraph', text: '| pas un tableau |' }]);
  });

  it('keeps the paragraphs and list lines of a frame', () => {
    const markdown = '> [!REMINDER]\n> Premier\n> suite.\n>\n> - un\n> - deux';
    expect(markdownToBlocks(markdown)).toEqual([{ type: 'callout', tone: 'reminder', text: 'Premier suite.\n\n- un\n- deux' }]);
    expect(stable(stable(markdown))).toBe(stable(markdown));
  });

  it.each([
    '| a | b |\n| --- | --- |\n| c | d |',
    '```mermaid\ngraph LR\n  A --> B\n```',
    '> [!WARNING]\n> Un ==surlignage== et =={red}un autre==.',
  ])('gives back %j unchanged', (markdown) => {
    expect(stable(markdown)).toBe(markdown);
  });
});
