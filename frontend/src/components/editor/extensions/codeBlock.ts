import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';

import { readCodeInfo, writeCodeInfo } from './panelText';

/** A block of code that may carry the name of its file and the lines to look at: ```java Caisse.java {4-6} */
export const NamedCodeBlock = CodeBlockLowlight.extend<{ named: boolean } & Record<string, unknown>>({
  addOptions() {
    // Articles are stored as blocks that hold neither: only a lesson offers the fields.
    return { ...this.parent?.(), named: false };
  },

  addAttributes() {
    return {
      ...this.parent?.(),
      title: { default: '', rendered: false },
      marked: { default: '', rendered: false },
    };
  },

  parseMarkdown: (token, helpers) => {
    if (token.codeBlockStyle !== 'indented' && !/^ {0,3}(```|~~~)/.test(token.raw ?? '')) return [];
    return helpers.createNode('codeBlock', { ...readCodeInfo(String(token.lang ?? '')) }, token.text ? [helpers.createTextNode(token.text)] : []);
  },

  renderMarkdown: (node, helpers) => {
    const attrs = node.attrs ?? {};
    const info = writeCodeInfo({ language: (attrs.language as string) || null, title: String(attrs.title ?? ''), marked: String(attrs.marked ?? '') });
    return [`\`\`\`${info}`, node.content ? helpers.renderChildren(node.content) : '', '```'].join('\n');
  },
}) as unknown as typeof CodeBlockLowlight;
