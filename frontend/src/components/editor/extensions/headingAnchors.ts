import { Extension } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

import { anchorNames } from '@/lib/lessonSections';

/** Gives every section title of a text being read the address its table of contents links to. */
export const HeadingAnchors = Extension.create({
  name: 'headingAnchors',

  addProseMirrorPlugins() {
    return [new Plugin({
      props: {
        decorations: ({ doc }) => {
          const name = anchorNames();
          const anchors: Decoration[] = [];
          doc.forEach((node, at) => {
            if (node.type.name === 'heading') anchors.push(Decoration.node(at, at + node.nodeSize, { id: name(node.textContent) }));
          });
          return DecorationSet.create(doc, anchors);
        },
      },
    })];
  },
});
