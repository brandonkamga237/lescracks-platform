import { Choices, Inspection, Stages, StarterFiles } from '@/components/admin/exam/BlockParts';
import RowMenu from '@/components/admin/kit/RowMenu';
import RichEditor from '@/components/editor/RichEditor';
import { ChevronDown, ChevronUp, Copy, Plus, Trash2 } from '@/components/icons';
import { BLOCK_KINDS } from '@/lib/exam';
import { blockProblem } from '@/lib/examChecks';
import { adminExamImage } from '@/lib/examImages';
import { outlineText } from '@/lib/outlineText';
import { cn } from '@/lib/utils';
import type { ExamBlock } from '@/services/types';

interface BlockCardProps {
  block: ExamBlock;
  number: number;
  open: boolean;
  onToggle: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onChange: (block: ExamBlock) => void;
  onMove: (offset: number) => void;
  onInsertAfter: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
  uploadImage: (file: File) => Promise<string>;
}

/** One block: a line to recognise it by when closed, everything it needs when open. */
export default function BlockCard({ block, number, open, onToggle, canMoveUp, canMoveDown, onChange, onMove, onInsertAfter, onDuplicate, onRemove, uploadImage }: BlockCardProps) {
  const kind = BLOCK_KINDS[block.type];
  const problem = blockProblem(block);
  return (
    <article aria-label={`${kind.label} ${number}`} className={cn('rounded-lg border bg-card', open ? 'border-line' : 'border-line-soft')}>
      <header className="flex items-center gap-2 pr-2">
        <button type="button" aria-expanded={open} onClick={onToggle} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-lg py-2 pl-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold-400">
          <span className="w-5 shrink-0 text-sm tabular-nums text-t4">{number}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-t1">{outlineText(block.prompt) || 'Énoncé à écrire'}</span>
            <span className="block truncate text-xs text-t3">{kind.label}{problem && <span className="text-gold-ink"> · {problem}</span>}</span>
          </span>
          {kind.scored && block.points > 0 && !open && <span className="shrink-0 text-sm tabular-nums text-t2">{block.points} pt{block.points > 1 ? 's' : ''}</span>}
          <ChevronDown className={cn('h-4 w-4 shrink-0 text-t4 transition-transform', open && 'rotate-180')} aria-hidden />
        </button>
        <RowMenu label={`${kind.label} ${number}`} items={[
          { label: 'Monter', icon: ChevronUp, disabled: !canMoveUp, onSelect: () => onMove(-1) },
          { label: 'Descendre', icon: ChevronDown, disabled: !canMoveDown, onSelect: () => onMove(1) },
          { label: 'Ajouter un bloc après', icon: Plus, onSelect: onInsertAfter },
          { label: 'Dupliquer', icon: Copy, onSelect: onDuplicate },
          { label: 'Supprimer', icon: Trash2, danger: true, onSelect: onRemove },
        ]} />
      </header>

      {open && (
        <div className="space-y-4 border-t border-line-soft p-4">
          <RichEditor compact label={`Énoncé du bloc ${number}`} maxLength={20000} value={block.prompt} placeholder="La situation, ce que tu attends et ce que le candidat rend." uploadImage={uploadImage} resolveImage={adminExamImage}
            onChange={(prompt) => onChange({ ...block, prompt })} />

          {block.type === 'QUIZ' && <Choices block={block} onChange={onChange} />}
          {block.type === 'ORDER' && <Stages block={block} onChange={onChange} />}
          {block.type === 'SPOT' && <Inspection block={block} onChange={onChange} />}
          {block.type === 'CODE' && <StarterFiles block={block} onChange={onChange} />}
          {block.type === 'SHORT' && (
            <label className="block text-sm text-t2">Nom de la réponse dans le fichier de chaque variante
              <input maxLength={100} placeholder="ip_erreurs_500" value={block.answerKey} className="input mt-2 font-mono text-xs" onChange={(event) => onChange({ ...block, answerKey: event.target.value })} />
            </label>
          )}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line-soft pt-4">
            {kind.scored && (
              <label className="flex items-center gap-2 text-sm text-t2">Points
                <input type="number" min={0} max={1000} value={block.points} className="input h-10 w-20" onChange={(event) => onChange({ ...block, points: Math.max(0, Math.floor(Number(event.target.value) || 0)) })} />
              </label>
            )}
            {(block.type === 'WRITTEN' || block.type === 'CODE' || block.type === 'SHORT') && (
              <label className="flex min-h-9 items-center gap-3 text-sm text-t2">
                <input type="checkbox" className="h-4 w-4 shrink-0 accent-gold-400" checked={block.pasteBlocked} onChange={(event) => onChange({ ...block, pasteBlocked: event.target.checked })} />
                Interdire le collage
              </label>
            )}
            <p className="text-xs text-t4 sm:ml-auto">{kind.grading}</p>
          </div>
        </div>
      )}
    </article>
  );
}
