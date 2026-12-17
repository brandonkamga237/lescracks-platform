import { Node, mergeAttributes } from '@tiptap/core';
import { CALLOUTS, MARK_TO_TONE } from '@/lib/callouts';
import type { CalloutTone } from '@/services/types';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    callout: {
      /** Frames the selected paragraphs, or changes the tone of the frame the cursor is in. */
      setCallout: (tone: CalloutTone) => ReturnType;
      unsetCallout: () => ReturnType;
    };
  }
}

const BLOCK = /^>[ \t]?\[!([A-Za-zÀ-ÿ]+)\][^\n]*(?:\n>[^\n]*)*(?:\n|$)/;

/** A framed passage, kept as a Markdown quote that opens with `[!MARK]`. */
export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      tone: {
        default: 'note',
        parseHTML: (element) => element.getAttribute('data-callout'),
        renderHTML: (attributes) => ({ 'data-callout': attributes.tone }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-callout]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes), 0];
  },

  addCommands() {
    return {
      setCallout: (tone) => ({ commands, editor }) => (editor.isActive(this.name)
        ? commands.updateAttributes(this.name, { tone })
        : commands.wrapIn(this.name, { tone })),
      unsetCallout: () => ({ commands }) => commands.lift(this.name),
    };
  },

  markdownTokenizer: {
    name: 'callout',
    level: 'block' as const,
    start: (src: string) => src.match(/^>[ \t]?\[!/m)?.index ?? -1,
    tokenize(src, _tokens, lexer) {
      const match = BLOCK.exec(src);
      const tone = match ? MARK_TO_TONE[match[1].toUpperCase()] : undefined;
      if (!match || !tone) return undefined;
      const lines = match[0].replace(/\n$/, '').split('\n').map((line) => line.replace(/^>[ \t]?/, ''));
      // Text typed on the marker's own line belongs to the frame too.
      lines[0] = lines[0].replace(/^\[![^\]]+\]\s*/, '');
      return { type: 'callout', raw: match[0], tone, tokens: lexer.blockTokens(lines.join('\n').trim()) };
    },
  },

  parseMarkdown: (token, helpers) => {
    const content = helpers.parseChildren(token.tokens ?? []);
    return helpers.createNode('callout', { tone: token.tone }, content.length ? content : [helpers.createNode('paragraph')]);
  },

  renderMarkdown: (node, helpers) => {
    const mark = CALLOUTS[(node.attrs?.tone as CalloutTone) ?? 'note'].mark;
    const body = helpers.renderChildren(node.content ?? [], '\n\n').split('\n').map((line) => (line ? `> ${line}` : '>'));
    return [`> [!${mark}]`, ...body].join('\n');
  },
});
