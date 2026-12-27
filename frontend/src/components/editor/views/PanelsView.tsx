import { useState, type CSSProperties, type KeyboardEvent } from 'react';
import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from '@tiptap/react';

import { ArrowLeft, ArrowRight, Columns2, Eye, EyeOff, Files, ListOrdered, Play, Plus, X, type IconType } from '@/components/icons';
import { cn } from '@/lib/utils';
import { readTraceStep, type PanelKind } from '../extensions/panelText';
import TraceState from './TraceState';

const KINDS: Record<PanelKind, { label: string; icon: IconType }> = {
  files: { label: 'Fichiers', icon: Files },
  compare: { label: 'Avant / après', icon: Columns2 },
  steps: { label: 'Étapes', icon: ListOrdered },
  reveal: { label: 'Réponse à dévoiler', icon: Eye },
  trace: { label: 'Exécution pas à pas', icon: Play },
};

export default function PanelsView({ node, editor, getPos, deleteNode }: NodeViewProps) {
  const kind = (node.attrs.kind as PanelKind) in KINDS ? (node.attrs.kind as PanelKind) : 'files';
  const { label, icon: Icon } = KINDS[kind];
  const [open, setOpen] = useState(0);
  const [shown, setShown] = useState(false);
  const titles: string[] = [];
  node.forEach((child) => { if (child.type.name === 'panel') titles.push(child.attrs.title as string); });
  const current = Math.min(open, titles.length - 1);
  const body = <NodeViewContent className="panels-body" />;

  function add() {
    const at = getPos();
    if (at === undefined) return;
    editor.chain().insertContentAt(at + node.nodeSize - 1, { type: 'panel', attrs: { title: '' }, content: [kind === 'files' ? { type: 'codeBlock', attrs: { language: 'java' } } : { type: 'paragraph' }] }).run();
  }

  if (editor.isEditable) {
    return (
      <NodeViewWrapper className="my-5 rounded-lg border border-line p-4">
        <div contentEditable={false} className="flex select-none items-center gap-2 text-sm text-gold-ink">
          <Icon className="h-4 w-4" aria-hidden /><span>{label}</span>
          <button type="button" onClick={deleteNode} title="Supprimer le bloc" aria-label="Supprimer le bloc" className="ml-auto rounded p-1 text-t3 hover:text-t1"><X className="h-3.5 w-3.5" aria-hidden /></button>
        </div>
        {body}
        {kind !== 'reveal' && (
          <button type="button" contentEditable={false} onClick={add} className="mt-3 inline-flex items-center gap-1.5 text-sm text-t3 hover:text-t1"><Plus className="h-3.5 w-3.5" aria-hidden />Ajouter {kind === 'files' ? 'un fichier' : kind === 'compare' ? 'une version' : 'une étape'}</button>
        )}
      </NodeViewWrapper>
    );
  }

  if (kind === 'steps') return <NodeViewWrapper className="panels panels-steps">{body}</NodeViewWrapper>;

  if (kind === 'reveal') {
    return (
      <NodeViewWrapper className="panels panels-reveal" data-shown={shown}>
        <button type="button" aria-expanded={shown} onClick={() => setShown((now) => !now)} className="flex min-h-12 w-full items-center gap-3 px-4 py-3 text-left font-medium text-t1 sm:px-5">
          {shown ? <EyeOff className="h-5 w-5 shrink-0 text-gold-ink" aria-hidden /> : <Eye className="h-5 w-5 shrink-0 text-gold-ink" aria-hidden />}
          {titles[0] || 'Voir la réponse'}
        </button>
        {body}
      </NodeViewWrapper>
    );
  }

  if (kind === 'trace') {
    const steps = titles.map(readTraceStep);
    const step = steps[current];
    const move = (by: number) => setOpen(Math.min(Math.max(current + by, 0), steps.length - 1));
    const arrows = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') move(1);
      if (event.key === 'ArrowLeft') move(-1);
    };
    const button = 'inline-flex h-11 items-center gap-2 rounded-control px-4 text-sm font-medium transition-colors disabled:opacity-35';
    return (
      <NodeViewWrapper className="panels panels-trace" data-open={current + 1} style={{ '--from': step?.from || 1, '--lines': step?.from ? step.to - step.from + 1 : 0 } as CSSProperties}>
        {body}
        <TraceState steps={steps} current={current} />
        <div role="group" aria-label="Avancer dans le code" onKeyDown={arrows} className="flex items-center gap-2 px-4 pb-4 sm:px-5">
          <button type="button" onClick={() => move(-1)} disabled={current === 0} className={cn(button, 'bg-tint/[0.07] text-t1 hover:bg-tint/[0.12]')}><ArrowLeft className="h-4 w-4" aria-hidden /><span className="sr-only sm:not-sr-only">Précédent</span></button>
          <button type="button" onClick={() => move(1)} disabled={current === steps.length - 1} className={cn(button, 'bg-gold-400 text-black hover:bg-gold-300')}>Suivant<ArrowRight className="h-4 w-4" aria-hidden /></button>
          <span role="status" className="ml-auto text-sm tabular-nums text-t3">{current + 1} sur {steps.length}</span>
        </div>
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper className={`panels panels-tabs panels-${kind}`} data-open={current + 1}>
      <div role="group" aria-label={label} className="panels-bar">
        {titles.map((title, index) => (
          <button key={index} type="button" aria-pressed={index === current} onClick={(event) => { setOpen(index); event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' }); }}
            className={cn('h-10 shrink-0 rounded-control px-3.5 text-sm transition-colors', kind === 'files' && 'font-mono text-[0.8125rem]',
              index === current ? 'bg-gold-400 font-medium text-black' : 'text-t3 hover:bg-tint/[0.08] hover:text-t1')}>{title || index + 1}</button>
        ))}
      </div>
      {body}
    </NodeViewWrapper>
  );
}
