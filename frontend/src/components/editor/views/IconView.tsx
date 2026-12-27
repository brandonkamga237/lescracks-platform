import { useState } from 'react';
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';

import { LESSON_ICONS, LESSON_ICON_NAMES } from '@/lib/lessonIcons';
import { cn } from '@/lib/utils';

export default function IconView({ node, updateAttributes, editor, selected }: NodeViewProps) {
  const [picking, setPicking] = useState(false);
  const held = LESSON_ICONS[node.attrs.name as string];
  if (!held) return <NodeViewWrapper as="span" />;
  const { icon: Icon, label, ink } = held;
  const drawing = <Icon className="h-[1.15em] w-[1.15em]" aria-hidden />;

  if (!editor.isEditable) {
    // Only a yes or a no is a word of its own; the others repeat what the text beside them says.
    return <NodeViewWrapper as="span" className={cn('lesson-icon', ink)} {...(ink ? { role: 'img', 'aria-label': label } : {})}>{drawing}</NodeViewWrapper>;
  }
  return (
    <NodeViewWrapper as="span" className={cn('lesson-icon relative', ink, selected && 'rounded ring-2 ring-gold-400')}>
      <button type="button" contentEditable={false} onClick={() => setPicking((open) => !open)} title={`Icône : ${label}`} aria-label={`Icône : ${label}. Changer`} aria-expanded={picking}>{drawing}</button>
      {picking && (
        <span contentEditable={false} className="absolute left-0 top-full z-30 mt-1 grid w-72 grid-cols-8 gap-0.5 rounded-lg border border-line bg-noir-800 p-1.5 text-base shadow-float">
          {LESSON_ICON_NAMES.map((name) => {
            const Choice = LESSON_ICONS[name].icon;
            return (
              <button key={name} type="button" title={LESSON_ICONS[name].label} aria-label={LESSON_ICONS[name].label} onClick={() => { updateAttributes({ name }); setPicking(false); }}
                className={cn('grid h-8 w-8 place-items-center rounded text-t2 hover:bg-noir-700 hover:text-t1', name === node.attrs.name && 'bg-noir-700 !text-gold-ink')}>
                <Choice className="h-4 w-4" aria-hidden />
              </button>
            );
          })}
        </span>
      )}
    </NodeViewWrapper>
  );
}
