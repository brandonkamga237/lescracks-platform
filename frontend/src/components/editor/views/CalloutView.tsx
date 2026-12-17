import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { X } from '@/components/icons';
import { CALLOUTS, CALLOUT_TONES } from '@/lib/callouts';
import type { CalloutTone } from '@/services/types';

export default function CalloutView({ node, updateAttributes, editor, getPos }: NodeViewProps) {
  const tone = (node.attrs.tone as CalloutTone) in CALLOUTS ? (node.attrs.tone as CalloutTone) : 'note';
  const { label, icon: Icon, frame, ink } = CALLOUTS[tone];

  function unframe() {
    const at = getPos();
    if (at !== undefined) editor.chain().focus().setTextSelection(at + 2).unsetCallout().run();
  }

  return (
    <NodeViewWrapper className={`callout my-5 rounded-r-lg border-l-[3px] p-4 ${frame}`}>
      <div contentEditable={false} className={`label mb-1 flex select-none items-center gap-2 ${ink}`}>
        <Icon className="h-4 w-4" aria-hidden />
        {editor.isEditable ? (
          <>
            <select value={tone} onChange={(event) => updateAttributes({ tone: event.target.value })} aria-label="Type d’encadré"
              className="cursor-pointer rounded border-0 bg-transparent py-0 pl-0 text-inherit focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">
              {CALLOUT_TONES.map((option) => <option key={option} value={option} className="bg-noir-800 text-t1">{CALLOUTS[option].label}</option>)}
            </select>
            <button type="button" onClick={unframe} title="Retirer le cadre" aria-label="Retirer le cadre" className="ml-auto rounded p-1 text-t3 hover:text-t1">
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </>
        ) : <span>{label}</span>}
      </div>
      <NodeViewContent />
    </NodeViewWrapper>
  );
}
