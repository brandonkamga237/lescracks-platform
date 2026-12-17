import { useState } from 'react';

import BlockCard from '@/components/admin/exam/BlockCard';
import { ChevronDown, ChevronUp, Plus, Trash2 } from '@/components/icons';
import { BLOCK_KINDS, BLOCK_TYPES, copyBlock, moved, newBlock, stepPoints } from '@/lib/exam';
import { outlineText } from '@/lib/outlineText';
import type { ExamBlock, ExamBlockType, ExamStep } from '@/services/types';

const action = 'flex h-9 w-9 items-center justify-center rounded text-t3 transition-colors hover:bg-noir-700 hover:text-t1 disabled:opacity-30';

interface AddBlockProps {
  open: boolean;
  onToggle: () => void;
  onAdd: (type: ExamBlockType) => void;
}

/** The « + » between two blocks: a block lands where it was asked for. */
function AddBlock({ open, onToggle, onAdd }: AddBlockProps) {
  return (
    <div className="py-1">
      <div className="flex items-center gap-2">
        <span aria-hidden className="h-px flex-1 bg-line-soft" />
        <button type="button" onClick={onToggle} aria-expanded={open} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3 text-xs font-medium text-t3 transition-colors hover:border-gold-400 hover:text-t1">
          <Plus className="h-3.5 w-3.5" aria-hidden />{open ? 'Fermer' : 'Ajouter un bloc'}
        </button>
        <span aria-hidden className="h-px flex-1 bg-line-soft" />
      </div>
      {open && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {BLOCK_TYPES.map((type) => (
            <button key={type} type="button" onClick={() => onAdd(type)} className="rounded-card border border-line-soft bg-card p-3 text-left transition-colors hover:border-gold-400">
              <span className="block text-sm font-semibold text-t1">{BLOCK_KINDS[type].label}</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-t4">{BLOCK_KINDS[type].grading}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface ExamDocumentProps {
  steps: ExamStep[];
  onChange: (steps: ExamStep[]) => void;
  uploadImage: (file: File) => Promise<string>;
}

/** The exam as one document, in the order the candidate goes through it, with its outline beside. */
export default function ExamDocument({ steps, onChange, uploadImage }: ExamDocumentProps) {
  // « step:position » of the open menu.
  const [adding, setAdding] = useState<string | null>(null);
  const patch = (index: number, change: Partial<ExamStep>) => onChange(steps.map((step, position) => (position === index ? { ...step, ...change } : step)));

  function insert(index: number, at: number, block: ExamBlock) {
    patch(index, { blocks: [...steps[index].blocks.slice(0, at), block, ...steps[index].blocks.slice(at)] });
    setAdding(null);
  }

  const goTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const slot = (index: number, at: number) => {
    const key = `${index}:${at}`;
    return <AddBlock open={adding === key} onToggle={() => setAdding(adding === key ? null : key)} onAdd={(type) => insert(index, at, newBlock(type))} />;
  };

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[16rem_minmax(0,1fr)]">
      <nav aria-label="Sommaire de l’examen" className="hidden max-h-[calc(100dvh-7rem)] overflow-y-auto xl:sticky xl:top-20 xl:block">
        {steps.length === 0 && <p className="text-sm text-t4">Le sommaire apparaîtra ici.</p>}
        <ol className="space-y-4">
          {steps.map((step, index) => (
            <li key={index}>
              <button type="button" onClick={() => goTo(`step-${index}`)} className="w-full text-left text-sm font-semibold text-t1 hover:text-gold-ink">
                {index + 1}. {step.title || 'Étape sans titre'}
                <span className="ml-1.5 font-mono text-xs font-normal text-t4">{stepPoints(step)} pts</span>
              </button>
              <ol className="mt-1 border-l border-line-soft">
                {step.blocks.map((block) => (
                  <li key={block.id}>
                    <button type="button" onClick={() => goTo(`block-${block.id}`)} className="block w-full truncate py-1 pl-3 text-left text-xs text-t3 hover:text-t1">
                      {outlineText(block.prompt) || <span className="text-t4">{BLOCK_KINDS[block.type].label}</span>}
                    </button>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
      </nav>

      <div className="min-w-0 max-w-3xl space-y-8 [--editor-top:3.75rem]">
        {steps.map((step, index) => (
          <section key={index} id={`step-${index}`} aria-label={`Étape ${index + 1}`} className="scroll-mt-20">
            <div className="flex flex-wrap items-end gap-3 border-b border-line pb-3">
              <label className="min-w-48 flex-1 text-xs text-t4">Étape {index + 1} · {stepPoints(step)} points
                <input maxLength={200} placeholder="Titre de l’étape" value={step.title} className="mt-1 w-full border-0 bg-transparent p-0 font-display text-2xl font-bold tracking-tight text-t1 placeholder:text-t4 focus:outline-none focus:ring-0" onChange={(event) => patch(index, { title: event.target.value })} />
              </label>
              <label className="text-xs text-t4">Minimum pour réussir
                <input type="number" min={0} value={step.minimumPoints} className="input mt-1 block w-28" onChange={(event) => patch(index, { minimumPoints: Math.max(0, Math.floor(Number(event.target.value) || 0)) })} />
              </label>
              <div className="flex">
                <button type="button" className={action} disabled={index === 0} onClick={() => onChange(moved(steps, index, -1))} title="Monter l’étape" aria-label="Monter l’étape"><ChevronUp className="h-4 w-4" aria-hidden /></button>
                <button type="button" className={action} disabled={index === steps.length - 1} onClick={() => onChange(moved(steps, index, 1))} title="Descendre l’étape" aria-label="Descendre l’étape"><ChevronDown className="h-4 w-4" aria-hidden /></button>
                {/* A step with blocks is emptied first: one click must not throw away an hour of writing. */}
                <button type="button" className={action} disabled={step.blocks.length > 0} title={step.blocks.length > 0 ? 'Retirez d’abord ses blocs' : 'Retirer l’étape'} aria-label="Retirer l’étape" onClick={() => onChange(steps.filter((_, position) => position !== index))}><Trash2 className="h-4 w-4" aria-hidden /></button>
              </div>
            </div>
            {slot(index, 0)}
            {step.blocks.map((block, position) => (
              <div key={block.id}>
                <BlockCard
                  block={block}
                  number={position + 1}
                  canMoveUp={position > 0}
                  canMoveDown={position < step.blocks.length - 1}
                  uploadImage={uploadImage}
                  onChange={(next) => patch(index, { blocks: step.blocks.map((other) => (other.id === next.id ? next : other)) })}
                  onMove={(offset) => patch(index, { blocks: moved(step.blocks, position, offset) })}
                  onDuplicate={() => insert(index, position + 1, copyBlock(block))}
                  onRemove={() => {
                    // What holds text is not thrown away on one click.
                    if (!block.prompt || window.confirm('Retirer ce bloc et son énoncé ?')) patch(index, { blocks: step.blocks.filter((other) => other.id !== block.id) });
                  }}
                />
                {slot(index, position + 1)}
              </div>
            ))}
          </section>
        ))}
        <button type="button" className="btn-secondary w-full" disabled={steps.length >= 30} onClick={() => onChange([...steps, { title: '', minimumPoints: 0, blocks: [] }])}>Ajouter une étape</button>
      </div>
    </div>
  );
}
