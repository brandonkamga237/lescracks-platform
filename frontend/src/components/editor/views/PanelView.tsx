import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from '@tiptap/react';

import { X } from '@/components/icons';

/** One part of a block of panels. Which one is on screen is the business of the block around it. */
export default function PanelView({ node, updateAttributes, editor, deleteNode, getPos }: NodeViewProps) {
  const title = node.attrs.title as string;
  if (!editor.isEditable) {
    return (
      <NodeViewWrapper className="panel">
        {title && <p className="panel-title">{title}</p>}
        <NodeViewContent className="panel-body" />
      </NodeViewWrapper>
    );
  }

  const at = getPos();
  const around = at === undefined ? null : editor.state.doc.resolve(at).parent;
  const trace = around?.attrs.kind === 'trace';
  // The block needs one panel at least.
  const alone = !around || around.childCount - (around.firstChild?.type.name === 'codeBlock' ? 1 : 0) < 2;
  return (
    <NodeViewWrapper className="mt-3 rounded-lg bg-tint/[0.05] p-3">
      <div contentEditable={false} className="mb-2 flex items-center gap-2">
        <input value={title} onChange={(event) => updateAttributes({ title: event.target.value.replace(/\n/g, ' ') })}
          placeholder={trace ? 'Lignes | variable = valeur ; autre = valeur | ce qui s’affiche' : 'Titre'} aria-label={trace ? 'Lignes, valeurs et affichage' : 'Titre'}
          className="w-full rounded border border-line bg-transparent px-2.5 py-1.5 text-sm font-medium text-t1 placeholder:font-normal placeholder:text-t4 focus:border-gold-400 focus:outline-none" />
        <button type="button" onClick={deleteNode} disabled={alone} title="Retirer" aria-label={`Retirer ${title || 'cette partie'}`} className="rounded p-1 text-t3 hover:text-t1 disabled:opacity-30"><X className="h-3.5 w-3.5" aria-hidden /></button>
      </div>
      <NodeViewContent className="panel-body" />
    </NodeViewWrapper>
  );
}
