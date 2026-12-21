import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Image from '@tiptap/extension-image';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { richExtensions } from './extensions';
import { Callout } from './extensions/callout';
import { Question } from './extensions/question';
import { Video } from './extensions/video';
import CalloutView from './views/CalloutView';
import CodeBlockView from './views/CodeBlockView';
import ImageView from './views/ImageView';
import QuestionView from './views/QuestionView';
import VideoView from './views/VideoView';

const codeBlock = CodeBlockLowlight.extend({ addNodeView: () => ReactNodeViewRenderer(CodeBlockView) });
const callout = Callout.extend({ addNodeView: () => ReactNodeViewRenderer(CalloutView) });
const video = Video.extend({ addNodeView: () => ReactNodeViewRenderer(VideoView) });
const question = Question.extend({ addNodeView: () => ReactNodeViewRenderer(QuestionView) });
const image = Image.extend<{ resolve: (src: string) => string } & Record<string, unknown>>({
  addOptions() {
    return { ...this.parent?.(), resolve: (src: string) => src };
  },
  addNodeView: () => ReactNodeViewRenderer(ImageView),
});

/** The shared extensions, drawn with their React views. `resolveImage` turns a stored address into one to load. */
export function screenExtensions(placeholder?: string, resolveImage?: (src: string) => string, reading = false) {
  return richExtensions({
    placeholder,
    reading,
    codeBlock,
    callout,
    video,
    question,
    image: (resolveImage ? image.configure({ resolve: resolveImage }) : image) as unknown as typeof Image,
  });
}
