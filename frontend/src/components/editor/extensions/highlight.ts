import Highlight from '@tiptap/extension-highlight';

/** Each colour has one meaning, so a candidate learns it once. Gold is the unnamed default. */
export const HIGHLIGHTS = [
  { color: null, label: 'Important', swatch: 'bg-gold-400' },
  { color: 'red', label: 'Piège ou interdit', swatch: 'bg-tone-warning' },
  { color: 'green', label: 'Résultat attendu', swatch: 'bg-tone-tip' },
  { color: 'blue', label: 'Information', swatch: 'bg-tone-note' },
] as const;

const TOKEN = /^==(?:\{(red|green|blue)\})?(?!\s)((?:(?!==).)+?)(?<!\s)==/;

/** `==text==` for gold, `=={red}text==` for the others. */
export const ColorHighlight = Highlight.extend({
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute('data-color'),
        renderHTML: (attributes: { color?: string | null }) => (attributes.color ? { 'data-color': attributes.color } : {}),
      },
    };
  },

  markdownTokenizer: {
    name: 'highlight',
    level: 'inline' as const,
    start: (src: string) => src.indexOf('=='),
    tokenize(src, _tokens, lexer) {
      const match = TOKEN.exec(src);
      if (!match) return undefined;
      return { type: 'highlight', raw: match[0], color: match[1] ?? null, text: match[2], tokens: lexer.inlineTokens(match[2]) };
    },
  },

  parseMarkdown: (token, helpers) => helpers.applyMark('highlight', helpers.parseInline(token.tokens ?? []), { color: token.color ?? null }),

  renderMarkdown: (node, helpers) => `==${node.attrs?.color ? `{${node.attrs.color}}` : ''}${helpers.renderChildren(node)}==`,
});
