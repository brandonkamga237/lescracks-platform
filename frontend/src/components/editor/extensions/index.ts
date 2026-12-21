import type { Extensions } from '@tiptap/core';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Image from '@tiptap/extension-image';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { TableKit } from '@tiptap/extension-table';
import { Placeholder } from '@tiptap/extensions';
import StarterKit from '@tiptap/starter-kit';
import { common, createLowlight } from 'lowlight';
import { Callout } from './callout';
import { ColorHighlight } from './highlight';
import { RichMarkdown } from './markdown';
import { Question } from './question';
import { QuestionRef } from './questionRef';
import { Video } from './video';

const lowlight = createLowlight(common);
// A diagram's description is not code: without this its arrows are coloured by guesswork.
lowlight.registerAlias({ plaintext: ['mermaid'] });

export interface RichOptions {
  placeholder?: string;
  /** A text being read gets none of the writing aids. */
  reading?: boolean;
  /** The screens pass versions that draw with React; tests use the bare ones. */
  codeBlock?: typeof CodeBlockLowlight;
  image?: typeof Image;
  callout?: typeof Callout;
  video?: typeof Video;
  question?: typeof Question;
  questionRef?: typeof QuestionRef;
}

/** Everything a rich text can hold. The editor and the reading view share this one list. */
export function richExtensions({ placeholder, reading = false, codeBlock = CodeBlockLowlight, image = Image, callout = Callout, video = Video, question = Question, questionRef = QuestionRef }: RichOptions = {}): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3] },
      // Markdown has no underline, and it reads as a link on screen.
      underline: false,
      codeBlock: false,
      // The empty line kept after a list so one can write on would show as a gap to a reader.
      ...(reading ? { trailingNode: false as const } : {}),
      link: { openOnClick: false, HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' } },
    }),
    codeBlock.configure({ lowlight }),
    ColorHighlight,
    callout,
    video,
    question,
    questionRef,
    TaskList,
    TaskItem.configure({ nested: true }),
    TableKit.configure({ table: { resizable: false } }),
    image,
    Placeholder.configure({ placeholder: placeholder ?? '' }),
    RichMarkdown,
  ];
}
