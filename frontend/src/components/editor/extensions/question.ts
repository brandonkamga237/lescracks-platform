import { Node, mergeAttributes } from '@tiptap/core';

export type QuestionForm = 'SINGLE' | 'MULTIPLE';

export interface QuestionOption {
  text: string;
  correct: boolean;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    question: {
      /** Adds a question after the cursor, ready to be written. */
      insertQuestion: () => ReturnType;
    };
  }
}

export const MAX_OPTIONS = 6;
const OPEN = /^:::question[ \t]+([A-Za-z0-9_-]{1,40})[ \t]*$/;
const RADIO = /^\(([xX ])\)[ \t]+(\S.*)$/;
const BOX = /^\[([xX ])\][ \t]+(\S.*)$/;
const FENCE = /^ {0,3}(```|~~~)/;

export const newQuestionKey = () => `q${Math.random().toString(36).slice(2, 10)}`;
export const blankOptions = (): QuestionOption[] => [{ text: '', correct: true }, { text: '', correct: false }];

interface Written {
  stem: string;
  form: QuestionForm;
  options: QuestionOption[];
  explanation: string;
}

/**
 * What a question block holds, read from its lines: the explanation is the `>` lines at the end,
 * the answers the marked lines just above, and everything before is the statement.
 */
export function readQuestion(block: string[]): Written {
  const lines = [...block];
  const trimEnd = () => { while (lines.length && !lines[lines.length - 1].trim()) lines.pop(); };
  const explanation: string[] = [];
  trimEnd();
  while (lines.length && lines[lines.length - 1].startsWith('>')) explanation.unshift(lines.pop()!.replace(/^> ?/, ''));
  trimEnd();
  const options: QuestionOption[] = [];
  let form: QuestionForm | null = null;
  while (lines.length) {
    const radio = RADIO.exec(lines[lines.length - 1]);
    const box = radio ? null : BOX.exec(lines[lines.length - 1]);
    const found = radio ? 'SINGLE' : box ? 'MULTIPLE' : null;
    if (!found || (form && form !== found)) break;
    form = found;
    const match = (radio ?? box)!;
    options.unshift({ text: match[2].trim(), correct: match[1] !== ' ' });
    lines.pop();
  }
  return { stem: lines.join('\n').trim(), form: form ?? 'SINGLE', options: options.length ? options : blankOptions(), explanation: explanation.join('\n') };
}

/** The lines of a block that open at `src`, with the nested code fences skipped; null when never closed. */
function blockAt(src: string): { key: string; lines: string[]; raw: string } | null {
  const all = src.split('\n');
  const open = OPEN.exec(all[0]);
  if (!open) return null;
  const inside: string[] = [];
  let fenced = false;
  for (let at = 1; at < all.length; at += 1) {
    if (FENCE.test(all[at])) fenced = !fenced;
    if (!fenced && all[at].trim() === ':::') {
      const raw = all.slice(0, at + 1).join('\n') + (at + 1 < all.length ? '\n' : '');
      return { key: open[1], lines: inside, raw };
    }
    inside.push(all[at]);
  }
  return null;
}

/** A multiple-choice question inside a lesson: its statement is rich text, its answers and explanation are fields. */
export const Question = Node.create({
  name: 'question',
  group: 'block',
  content: '(paragraph | codeBlock | bulletList | orderedList | image | table)+',
  defining: true,
  isolating: true,

  addAttributes() {
    return {
      key: { default: '', parseHTML: (element) => element.getAttribute('data-key') ?? '' },
      form: { default: 'SINGLE', parseHTML: (element) => element.getAttribute('data-form') ?? 'SINGLE' },
      options: { default: blankOptions(), parseHTML: () => blankOptions() },
      explanation: { default: '', parseHTML: (element) => element.getAttribute('data-explanation') ?? '' },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-question]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ 'data-question': '' }, { 'data-key': HTMLAttributes.key, 'data-form': HTMLAttributes.form }), 0];
  },

  addCommands() {
    return {
      insertQuestion: () => ({ commands }) => commands.insertContent({
        type: this.name,
        attrs: { key: newQuestionKey(), form: 'SINGLE', options: blankOptions(), explanation: '' },
        content: [{ type: 'paragraph' }],
      }),
    };
  },

  markdownTokenizer: {
    name: 'question',
    level: 'block' as const,
    start: (src: string) => src.match(/^:::question[ \t]/m)?.index ?? -1,
    tokenize(src, _tokens, lexer) {
      const block = blockAt(src);
      if (!block) return undefined;
      const written = readQuestion(block.lines);
      return { type: 'question', raw: block.raw, key: block.key, ...written, tokens: lexer.blockTokens(written.stem) };
    },
  },

  parseMarkdown: (token, helpers) => {
    const content = helpers.parseChildren(token.tokens ?? []);
    return helpers.createNode('question', {
      key: token.key, form: token.form, options: token.options, explanation: token.explanation,
    }, content.length ? content : [helpers.createNode('paragraph')]);
  },

  renderMarkdown: (node, helpers) => {
    const attrs = node.attrs as { key: string; form: QuestionForm; options: QuestionOption[]; explanation: string };
    const single = attrs.form === 'SINGLE';
    const answers = attrs.options.map((option) => {
      const mark = option.correct ? 'x' : ' ';
      return `${single ? `(${mark})` : `[${mark}]`} ${option.text.replace(/\s*\n\s*/g, ' ').trim()}`;
    });
    const explanation = attrs.explanation.trim() ? attrs.explanation.trim().split('\n').map((line) => (line ? `> ${line}` : '>')) : [];
    return [`:::question ${attrs.key}`, helpers.renderChildren(node.content ?? [], '\n\n').trim(), '', ...answers, ...explanation, ':::'].join('\n');
  },
});
