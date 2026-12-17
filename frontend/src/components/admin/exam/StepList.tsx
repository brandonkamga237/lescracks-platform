import { useState } from 'react';

import { BLOCK_KINDS, BLOCK_TYPES, moved, newBlock, stepPoints } from '@/lib/exam';
import { cn } from '@/lib/utils';
import type { ExamBlockType, ExamStep } from '@/services/types';

const small = 'btn-secondary min-h-9 px-3 py-1 text-xs';

interface StepListProps {
  steps: ExamStep[];
  selected: string | null;
  onSelect: (id: string) => void;
  onChange: (steps: ExamStep[]) => void;
}

/** The exam as the candidate will go through it: its steps, and in each its blocks in order. */
export default function StepList({ steps, selected, onSelect, onChange }: StepListProps) {
  const [adding, setAdding] = useState<number | null>(null);
  const patch = (index: number, change: Partial<ExamStep>) => onChange(steps.map((step, position) => (position === index ? { ...step, ...change } : step)));

  function add(index: number, type: ExamBlockType) {
    const block = newBlock(type);
    patch(index, { blocks: [...steps[index].blocks, block] });
    onSelect(block.id);
    setAdding(null);
  }

  return (
    <div className="space-y-6">
      {steps.map((step, index) => (
        <section key={index} aria-label={`Étape ${index + 1}`} className="space-y-2 rounded-lg border border-line-soft p-3 sm:p-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-48 flex-1 text-xs text-t4">Étape {index + 1} · {stepPoints(step)} points
              <input maxLength={200} placeholder="Titre de l’étape" value={step.title} className="input mt-1" onChange={(event) => patch(index, { title: event.target.value })} />
            </label>
            <label className="text-xs text-t4">Minimum pour réussir
              <input type="number" min={0} value={step.minimumPoints} className="input mt-1 block w-28" onChange={(event) => patch(index, { minimumPoints: Math.max(0, Math.floor(Number(event.target.value) || 0)) })} />
            </label>
          </div>
          <ol className="space-y-1.5">
            {step.blocks.map((block) => (
              <li key={block.id}>
                <button type="button" aria-pressed={selected === block.id} onClick={() => onSelect(block.id)}
                  className={cn('flex min-h-11 w-full items-center gap-3 rounded border px-3 text-left text-sm transition-colors', selected === block.id ? 'border-gold-400 bg-noir-700' : 'border-line-soft bg-card hover:border-line')}>
                  <span className="w-28 shrink-0 text-xs text-t3">{BLOCK_KINDS[block.type].label}</span>
                  <span className="min-w-0 flex-1 truncate text-t1">{block.prompt || <span className="text-t4">Sans énoncé</span>}</span>
                  {block.points > 0 && <span className="shrink-0 font-mono text-xs text-t4">{block.points} pts</span>}
                </button>
              </li>
            ))}
          </ol>
          {adding === index && (
            <div className="flex flex-wrap gap-2 rounded bg-noir-700 p-3">
              {BLOCK_TYPES.map((type) => <button key={type} type="button" className={small} onClick={() => add(index, type)}>{BLOCK_KINDS[type].label}</button>)}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={small} aria-expanded={adding === index} disabled={step.blocks.length >= 100} onClick={() => setAdding(adding === index ? null : index)}>{adding === index ? 'Fermer' : 'Ajouter un bloc'}</button>
            <button type="button" className={small} disabled={index === 0} onClick={() => onChange(moved(steps, index, -1))}>Monter l’étape</button>
            <button type="button" className={small} disabled={index === steps.length - 1} onClick={() => onChange(moved(steps, index, 1))}>Descendre l’étape</button>
            {/* A step with blocks is emptied first: one click must not throw away an hour of writing. */}
            <button type="button" className={small} disabled={step.blocks.length > 0} title={step.blocks.length > 0 ? 'Retire d’abord ses blocs' : undefined} onClick={() => onChange(steps.filter((_, position) => position !== index))}>Retirer l’étape</button>
          </div>
        </section>
      ))}
      <button type="button" className="btn-secondary w-full" disabled={steps.length >= 30} onClick={() => onChange([...steps, { title: '', minimumPoints: 0, blocks: [] }])}>Ajouter une étape</button>
    </div>
  );
}
