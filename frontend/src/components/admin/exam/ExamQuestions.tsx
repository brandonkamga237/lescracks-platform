import { useState } from 'react';

import { AdminConfirm } from '@/components/admin/AdminTable';
import BlockCard from '@/components/admin/exam/BlockCard';
import BlockTypeDialog from '@/components/admin/exam/BlockTypeDialog';
import RowMenu from '@/components/admin/kit/RowMenu';
import { ChevronDown, ChevronUp, Plus, Trash2 } from '@/components/icons';
import { copyBlock, moved, newBlock, stepPoints, totalPoints } from '@/lib/exam';
import { stepProblem } from '@/lib/examChecks';
import { cn } from '@/lib/utils';
import type { ExamBlock, ExamStep } from '@/services/types';

const MAX_STEPS = 30;

interface ExamQuestionsProps {
  steps: ExamStep[];
  onChange: (steps: ExamStep[]) => void;
  uploadImage: (file: File) => Promise<string>;
}

type Removal = { kind: 'step'; index: number } | { kind: 'block'; id: string };

/** The exam step by step: the steps on the left, the blocks of the chosen one on the right, one open at a time. */
export default function ExamQuestions({ steps, onChange, uploadImage }: ExamQuestionsProps) {
  const [chosen, setChosen] = useState(0);
  const [openBlock, setOpenBlock] = useState<string | null>(null);
  // Where the next block lands in the current step; null while nothing is being added.
  const [addingAt, setAddingAt] = useState<number | null>(null);
  const [removal, setRemoval] = useState<Removal | null>(null);
  const current = Math.min(chosen, steps.length - 1);
  const step = steps[current];

  const patch = (change: Partial<ExamStep>) => onChange(steps.map((other, index) => (index === current ? { ...other, ...change } : other)));

  function addStep() {
    onChange([...steps, { title: '', minimumPoints: 0, blocks: [] }]);
    setChosen(steps.length);
    setOpenBlock(null);
  }

  function insert(at: number, block: ExamBlock) {
    patch({ blocks: [...step.blocks.slice(0, at), block, ...step.blocks.slice(at)] });
    setOpenBlock(block.id);
    setAddingAt(null);
  }

  function moveStep(offset: number) {
    onChange(moved(steps, current, offset));
    setChosen(current + offset);
  }

  function remove() {
    if (removal?.kind === 'step') {
      onChange(steps.filter((_, index) => index !== removal.index));
      setChosen(Math.max(0, removal.index - 1));
    }
    if (removal?.kind === 'block') patch({ blocks: step.blocks.filter((block) => block.id !== removal.id) });
    setRemoval(null);
  }

  if (!step) {
    return (
      <div className="rounded-lg border border-dashed border-line px-6 py-14 text-center">
        <p className="font-medium text-t1">L’examen se découpe en étapes</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-t3">Une étape regroupe les questions d’un même travail. Le candidat les fait dans l’ordre.</p>
        <button type="button" className="btn-primary mt-5" onClick={addStep}><Plus className="h-4 w-4" aria-hidden />Créer la première étape</button>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <nav aria-label="Étapes" className="lg:sticky lg:top-32">
        <ol className="overflow-hidden rounded-lg border border-line-soft bg-card">
          {steps.map((other, index) => {
            const problem = stepProblem(other);
            return (
              <li key={index} className="border-b border-line-soft last:border-0">
                <button type="button" aria-current={index === current ? 'step' : undefined} onClick={() => { setChosen(index); setOpenBlock(null); }}
                  className={cn('flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold-400', index === current ? 'bg-noir-700' : 'hover:bg-noir-800')}>
                  <span className="w-4 shrink-0 text-sm tabular-nums text-t4">{index + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-sm [overflow-wrap:anywhere]', index === current ? 'font-semibold text-t1' : 'text-t2')}>{other.title || `Étape ${index + 1}`}</span>
                    <span className={cn('block text-xs', problem ? 'text-gold-ink' : 'text-t4')}>{problem ?? `${other.blocks.length} bloc${other.blocks.length > 1 ? 's' : ''}, ${stepPoints(other)} pts`}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-2 flex items-center justify-between gap-2">
          <button type="button" disabled={steps.length >= MAX_STEPS} onClick={addStep} className="inline-flex min-h-10 items-center gap-2 rounded px-2 text-sm font-medium text-gold-ink hover:underline disabled:opacity-40"><Plus className="h-4 w-4" aria-hidden />Ajouter une étape</button>
          <span className="text-xs tabular-nums text-t3">{totalPoints(steps)} points</span>
        </div>
      </nav>

      <section aria-label={`Étape ${current + 1}`} className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-end gap-3 pb-2">
          <label className="min-w-0 flex-1 basis-full text-xs text-t3 sm:basis-0">Titre de l’étape {current + 1}
            <input maxLength={200} placeholder="Ex. Retrouver le commit fautif" value={step.title} className="input mt-1.5 font-semibold" onChange={(event) => patch({ title: event.target.value })} />
          </label>
          <label className="shrink-0 text-xs text-t3">Points minimum
            <input type="number" min={0} value={step.minimumPoints} className="input mt-1.5 block w-24" title="Sous ce total, l’examen n’est pas réussi" onChange={(event) => patch({ minimumPoints: Math.max(0, Math.floor(Number(event.target.value) || 0)) })} />
          </label>
          <RowMenu label={`Étape ${current + 1}`} className="mb-1 ml-auto" items={[
            { label: 'Monter l’étape', icon: ChevronUp, disabled: current === 0, onSelect: () => moveStep(-1) },
            { label: 'Descendre l’étape', icon: ChevronDown, disabled: current === steps.length - 1, onSelect: () => moveStep(1) },
            { label: 'Supprimer l’étape', icon: Trash2, danger: true, onSelect: () => setRemoval({ kind: 'step', index: current }) },
          ]} />
        </div>

        {step.blocks.map((block, position) => (
          <BlockCard key={block.id} block={block} number={position + 1} open={openBlock === block.id} onToggle={() => setOpenBlock(openBlock === block.id ? null : block.id)}
            canMoveUp={position > 0} canMoveDown={position < step.blocks.length - 1} uploadImage={uploadImage}
            onChange={(next) => patch({ blocks: step.blocks.map((other) => (other.id === next.id ? next : other)) })}
            onMove={(offset) => patch({ blocks: moved(step.blocks, position, offset) })}
            onInsertAfter={() => setAddingAt(position + 1)}
            onDuplicate={() => insert(position + 1, copyBlock(block))}
            onRemove={() => setRemoval({ kind: 'block', id: block.id })} />
        ))}
        <button type="button" onClick={() => setAddingAt(step.blocks.length)} className="flex min-h-14 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-line text-sm font-medium text-gold-ink transition-colors hover:border-gold-400 hover:bg-gold-400/5">
          <Plus className="h-4 w-4" aria-hidden />Ajouter un bloc
        </button>
      </section>

      <BlockTypeDialog open={addingAt !== null} onClose={() => setAddingAt(null)} onPick={(type) => insert(addingAt ?? step.blocks.length, newBlock(type))} />
      <AdminConfirm open={removal !== null} busy={false} error={null} label="Supprimer" danger
        title={removal?.kind === 'step' ? 'Supprimer cette étape ?' : 'Supprimer ce bloc ?'}
        description={removal?.kind === 'step' ? `« ${steps[removal.index]?.title || 'Sans titre'} » part avec tous ses blocs.` : 'Son énoncé et ses réponses sont perdus.'}
        onCancel={() => setRemoval(null)} onConfirm={remove} />
    </div>
  );
}
