import { useContext } from 'react';
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { QuestionRefContext } from '../questionRefContext';

export default function QuestionRefView({ node }: NodeViewProps) {
  const render = useContext(QuestionRefContext);
  return <NodeViewWrapper className="my-6" contentEditable={false}>{render?.(node.attrs.key as string)}</NodeViewWrapper>;
}
