import { Node, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    video: {
      /** Puts a video on its own line; the address is filled in afterwards. */
      insertVideo: (url?: string, title?: string) => ReturnType;
    };
  }
}

const LINE = /^::video\[([^\]\n]*)\]\((https?:\/\/[^\s)]*)?\)[ \t]*(?:\n|$)/;

/** A video on its own line, kept as `::video[title](address)`. */
export const Video = Node.create({
  name: 'video',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      url: { default: '', parseHTML: (element) => element.getAttribute('data-url') ?? '' },
      title: { default: '', parseHTML: (element) => element.getAttribute('data-title') ?? '' },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-video]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-video': '', 'data-url': node.attrs.url, 'data-title': node.attrs.title })];
  },

  addCommands() {
    return {
      insertVideo: (url = '', title = '') => ({ commands }) => commands.insertContent({ type: this.name, attrs: { url, title } }),
    };
  },

  markdownTokenizer: {
    name: 'video',
    level: 'block' as const,
    start: (src: string) => src.match(/^::video\[/m)?.index ?? -1,
    tokenize(src) {
      const match = LINE.exec(src);
      if (!match) return undefined;
      return { type: 'video', raw: match[0], title: match[1].trim(), url: match[2] ?? '' };
    },
  },

  parseMarkdown: (token, helpers) => helpers.createNode('video', { url: token.url ?? '', title: token.title ?? '' }),

  renderMarkdown: (node) => {
    // A bracket or a line break in the title would end the line early when read back.
    const title = String(node.attrs?.title ?? '').replace(/[[\]\n]/g, ' ').trim();
    const url = String(node.attrs?.url ?? '').replace(/[\s()]/g, '');
    return `::video[${title}](${url})`;
  },
});
