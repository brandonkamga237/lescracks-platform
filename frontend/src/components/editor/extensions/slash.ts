import { Extension } from '@tiptap/core';
import Suggestion, { type SuggestionProps } from '@tiptap/suggestion';
import { findInserts, type Insert } from '../inserts';

export type SlashState = SuggestionProps<Insert, Insert> | null;

interface SlashOptions {
  onState: (state: SlashState) => void;
  /** Returns true when the menu used the key. */
  onKey: (event: KeyboardEvent) => boolean;
  pickImage: () => void;
  /** Inserts this text cannot hold. */
  exclude: string[];
}

/** Typing « / » at the start of a line opens the list of what can be inserted there. */
export const SlashMenuExtension = Extension.create<SlashOptions>({
  name: 'slashMenu',

  addOptions() {
    return { onState: () => {}, onKey: () => false, pickImage: () => {}, exclude: [] };
  },

  addProseMirrorPlugins() {
    const { onState, onKey, pickImage, exclude } = this.options;
    return [
      Suggestion<Insert, Insert>({
        editor: this.editor,
        char: '/',
        startOfLine: true,
        items: ({ query }) => findInserts(query).filter((insert) => !exclude.includes(insert.id)),
        allow: ({ editor }) => !editor.isActive('codeBlock'),
        command: ({ editor, range, props }) => {
          editor.chain().focus().deleteRange(range).run();
          props.run(editor, pickImage);
        },
        render: () => ({
          onStart: (props) => onState(props),
          onUpdate: (props) => onState(props),
          onExit: () => onState(null),
          onKeyDown: ({ event }) => onKey(event),
        }),
      }),
    ];
  },
});
