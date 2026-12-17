import type { JSONContent } from '@tiptap/core';
import { Markdown } from '@tiptap/markdown';
import { Marked, type marked } from 'marked';

/**
 * Escapes only what would really be read back as formatting. The stored text is also read as it
 * is by the article renderer, search snapshots and emails, where a needless `\_` would show.
 */
export function escapeText(text: string, startsBlock = false): string {
  const twice = (mark: RegExp) => (text.match(mark)?.length ?? 0) > 1;
  let out = text
    .replace(/\\(?=[!-/:-@[-`{-~])/g, '\\\\')
    .replace(/[`*]/g, '\\$&')
    // snake_case is not emphasis: only an underscore at the edge of a word is.
    .replace(/(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, '\\_')
    .replace(/\[(?=[^\]]*\](?:\(|\[))/g, '\\[')
    .replace(/<(?=[A-Za-z!/?])/g, '\\<')
    .replace(/&(?=#?\w+;)/g, '\\&');
  if (twice(/~/g)) out = out.replace(/~/g, '\\~');
  if (twice(/==/g)) out = out.replace(/==(?=[^\s=])/g, '\\==');
  if (startsBlock) out = out.replace(/^(#{1,6} |>|[-+] )/, '\\$1').replace(/^(\d+)([.)] )/, '$1\\$2');
  return out;
}

interface TextEncoder {
  codeTypes: Set<string>;
  encodeTextForMarkdown: (text: string, node: JSONContent, parent?: JSONContent) => string;
}

/**
 * A reader of Markdown that knows no HTML: « <div> » in a sentence is text someone wrote, and
 * reading it as a tag would silently drop it. One per editor, so rules never pile up.
 */
function textOnlyParser(): typeof marked {
  const parser = new Marked();
  parser.use({ tokenizer: { html: () => undefined, tag: () => undefined } });
  return parser as unknown as typeof marked;
}

/** The library's Markdown bridge, with our escaping. The version is pinned and the tests cover it. */
export const RichMarkdown = Markdown.extend({
  onBeforeCreate(event) {
    this.options.marked = textOnlyParser();
    this.parent?.(event);
    const manager = this.editor.markdown as unknown as TextEncoder;
    manager.encodeTextForMarkdown = (text, node, parent) => {
      const code = (parent?.type && manager.codeTypes.has(parent.type))
        || (node.marks ?? []).some((mark) => manager.codeTypes.has(mark.type));
      if (code) return text;
      return escapeText(text, parent?.type === 'paragraph' && parent.content?.[0] === node);
    };
  },
});
