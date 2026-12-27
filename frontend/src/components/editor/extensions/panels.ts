import { Node, mergeAttributes } from '@tiptap/core';

import { readPanels, type PanelKind } from './panelText';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    panels: {
      /** Adds a block of panels of this kind, ready to be written. */
      insertPanels: (kind: PanelKind) => ReturnType;
    };
  }
}

const code = (language: string) => ({ type: 'codeBlock', attrs: { language } });
const panel = (title: string, content: object = { type: 'paragraph' }) => ({ type: 'panel', attrs: { title }, content: [content] });

const BLANK: Record<PanelKind, object[]> = {
  files: [panel('Main.java', code('java')), panel('Autre.java', code('java'))],
  compare: [panel('Avant', code('java')), panel('Après', code('java'))],
  steps: [panel('Première étape'), panel('Deuxième étape')],
  reveal: [panel('Voir la réponse')],
  trace: [code('java'), panel('1 | x = 0')],
};

/** One part of a block of panels: a file, a side, a step, an answer. */
export const Panel = Node.create({
  name: 'panel',
  content: 'block+',
  defining: true,
  isolating: true,

  addAttributes() {
    return { title: { default: '', parseHTML: (element) => element.getAttribute('data-title') ?? '', renderHTML: (attributes) => ({ 'data-title': attributes.title }) } };
  },

  parseHTML() {
    return [{ tag: 'div[data-panel]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-panel': '' }), 0];
  },
});

/**
 * Panels read one at a time or one after the other: files in tabs, a before and an after, steps, a
 * hidden answer, and the run of a code. One node, since they only differ by the way they are drawn.
 */
export const Panels = Node.create({
  name: 'panels',
  group: 'block',
  content: 'codeBlock? panel+',
  defining: true,
  isolating: true,

  addAttributes() {
    return { kind: { default: 'files', parseHTML: (element) => element.getAttribute('data-panels') ?? 'files', renderHTML: (attributes) => ({ 'data-panels': attributes.kind }) } };
  },

  parseHTML() {
    return [{ tag: 'div[data-panels]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes), 0];
  },

  addCommands() {
    return {
      insertPanels: (kind) => ({ commands }) => commands.insertContent({ type: this.name, attrs: { kind }, content: BLANK[kind] }),
    };
  },

  markdownTokenizer: {
    name: 'panels',
    level: 'block' as const,
    start: (src: string) => src.match(/^:::(?:files|compare|steps|reveal|trace)[ \t]*$/m)?.index ?? -1,
    tokenize(src, _tokens, lexer) {
      const block = readPanels(src);
      if (!block || !block.panels.length) return undefined;
      return {
        type: 'panels',
        raw: block.raw,
        kind: block.kind,
        tokens: block.kind === 'trace' ? lexer.blockTokens(block.lead) : [],
        panels: block.panels.map((item) => ({ title: item.title, tokens: lexer.blockTokens(item.body) })),
      };
    },
  },

  parseMarkdown: (token, helpers) => {
    const lead = helpers.parseChildren(token.tokens ?? []).filter((node) => node.type === 'codeBlock').slice(0, 1);
    const panels = (token.panels as { title: string; tokens: typeof token.tokens }[]).map((item) => {
      const content = helpers.parseChildren(item.tokens ?? []);
      return helpers.createNode('panel', { title: item.title }, content.length ? content : [helpers.createNode('paragraph')]);
    });
    return helpers.createNode('panels', { kind: token.kind }, [...lead, ...panels]);
  },

  renderMarkdown: (node, helpers) => {
    const parts = (node.content ?? []).map((child) => {
      if (child.type !== 'panel') return helpers.renderChildren([child]).trim();
      const title = String(child.attrs?.title ?? '').replace(/\s+/g, ' ').trim();
      return `${`+++ ${title}`.trim()}\n${helpers.renderChildren(child.content ?? [], '\n\n').trim()}`.trim();
    });
    return [`:::${String(node.attrs?.kind ?? 'files')}`, ...parts, ':::'].join('\n');
  },
});
