import { Node, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    lessonIcon: {
      /** Puts an icon in the line; it is chosen afterwards. */
      insertIcon: (name: string) => ReturnType;
    };
  }
}

const MARK = /^:icon\[([a-z-]{1,20})\]/;

/** An icon in a title, a sentence or a table, kept as `:icon[name]`. */
export const LessonIcon = Node.create({
  name: 'lessonIcon',
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes() {
    return { name: { default: 'idea', parseHTML: (element) => element.getAttribute('data-icon') ?? 'idea', renderHTML: (attributes) => ({ 'data-icon': attributes.name }) } };
  },

  parseHTML() {
    return [{ tag: 'span[data-icon]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes)];
  },

  addCommands() {
    return { insertIcon: (name) => ({ commands }) => commands.insertContent({ type: this.name, attrs: { name } }) };
  },

  markdownTokenizer: {
    name: 'lessonIcon',
    level: 'inline' as const,
    start: (src: string) => src.indexOf(':icon['),
    tokenize(src) {
      const match = MARK.exec(src);
      return match ? { type: 'lessonIcon', raw: match[0], icon: match[1] } : undefined;
    },
  },

  parseMarkdown: (token, helpers) => helpers.createNode('lessonIcon', { name: token.icon }),

  renderMarkdown: (node) => `:icon[${String(node.attrs?.name ?? 'idea')}]`,
});
