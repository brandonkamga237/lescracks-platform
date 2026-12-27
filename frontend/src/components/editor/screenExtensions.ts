import Image from '@tiptap/extension-image';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { richExtensions } from './extensions';
import { Callout } from './extensions/callout';
import { NamedCodeBlock } from './extensions/codeBlock';
import { LessonIcon } from './extensions/lessonIcon';
import { Panel, Panels } from './extensions/panels';
import { Question } from './extensions/question';
import { QuestionRef } from './extensions/questionRef';
import { Video } from './extensions/video';
import CalloutView from './views/CalloutView';
import CodeBlockView from './views/CodeBlockView';
import IconView from './views/IconView';
import ImageView from './views/ImageView';
import PanelsView from './views/PanelsView';
import PanelView from './views/PanelView';
import QuestionRefView from './views/QuestionRefView';
import QuestionView from './views/QuestionView';
import VideoView from './views/VideoView';

const codeBlock = NamedCodeBlock.extend({ addNodeView: () => ReactNodeViewRenderer(CodeBlockView) });
const callout = Callout.extend({ addNodeView: () => ReactNodeViewRenderer(CalloutView) });
const video = Video.extend({ addNodeView: () => ReactNodeViewRenderer(VideoView) });
const question = Question.extend({ addNodeView: () => ReactNodeViewRenderer(QuestionView) });
const questionRef = QuestionRef.extend({ addNodeView: () => ReactNodeViewRenderer(QuestionRefView) });
const icon = LessonIcon.extend({ addNodeView: () => ReactNodeViewRenderer(IconView, { as: 'span' }) });
const panel = Panel.extend({ addNodeView: () => ReactNodeViewRenderer(PanelView) });
const panels = Panels.extend({ addNodeView: () => ReactNodeViewRenderer(PanelsView) });
const image = Image.extend<{ resolve: (src: string) => string } & Record<string, unknown>>({
  addOptions() {
    return { ...this.parent?.(), resolve: (src: string) => src };
  },
  addNodeView: () => ReactNodeViewRenderer(ImageView),
});

/** The shared extensions, drawn with their React views. `resolveImage` turns a stored address into one to load; `lesson` offers the fields only a lesson keeps. */
export function screenExtensions(placeholder?: string, resolveImage?: (src: string) => string, reading = false, lesson = false) {
  return richExtensions({
    placeholder,
    reading,
    codeBlock: (lesson ? codeBlock.configure({ named: true } as object) : codeBlock),
    icon,
    panel,
    panels,
    callout,
    video,
    question,
    questionRef,
    image: (resolveImage ? image.configure({ resolve: resolveImage }) : image) as unknown as typeof Image,
  });
}
