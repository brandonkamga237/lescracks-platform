import { Node, mergeAttributes } from '@tiptap/core';

const LINE = /^::question\[([A-Za-z0-9_-]{1,40})\][ \t]*(?:\n|$)/;

/**
 * Where a question stands in a lesson being read: `::question[key]`. The server keeps only this in
 * the page, so no right answer travels with it; the screen draws the question from its own data.
 */
export const QuestionRef = Node.create({
  name: 'questionRef',
  group: 'block',
  atom: true,

  addAttributes() {
    return { key: { default: '', parseHTML: (element) => element.getAttribute('data-key') ?? '' } };
  },

  parseHTML() {
    return [{ tag: 'div[data-question-ref]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-question-ref': '', 'data-key': node.attrs.key })];
  },

  markdownTokenizer: {
    name: 'questionRef',
    level: 'block' as const,
    start: (src: string) => src.match(/^::question\[/m)?.index ?? -1,
    tokenize(src) {
      const match = LINE.exec(src);
      if (!match) return undefined;
      return { type: 'questionRef', raw: match[0], key: match[1] };
    },
  },

  parseMarkdown: (token, helpers) => helpers.createNode('questionRef', { key: token.key ?? '' }),

  renderMarkdown: (node) => `::question[${String(node.attrs?.key ?? '')}]`,
});
