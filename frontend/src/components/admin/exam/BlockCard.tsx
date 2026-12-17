import { Choices, Inspection, Stages, StarterFiles } from '@/components/admin/exam/BlockParts';
import RichEditor from '@/components/editor/RichEditor';
import { ChevronDown, ChevronUp, Copy, Trash2 } from '@/components/icons';
import { BLOCK_KINDS } from '@/lib/exam';
import { adminExamImage } from '@/lib/examImages';
import type { ExamBlock } from '@/services/types';

const check = 'h-4 w-4 shrink-0 accent-gold-400';
const action = 'flex h-9 w-9 items-center justify-center rounded text-t3 transition-colors hover:bg-noir-700 hover:text-t1 disabled:opacity-30';

interface BlockCardProps {
  block: ExamBlock;
  number: number;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onChange: (block: ExamBlock) => void;
  onMove: (offset: number) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  uploadImage: (file: File) => Promise<string>;
}

/** One block, written where it stands: its text first, then what its kind needs. */
export default function BlockCard({ block, number, canMoveUp, canMoveDown, onChange, onMove, onDuplicate, onRemove, uploadImage }: BlockCardProps) {
  const kind = BLOCK_KINDS[block.type];
  return (
    <article id={`block-${block.id}`} aria-label={`${kind.label} ${number}`} className="scroll-mt-20 space-y-4 rounded-card border border-line-soft bg-card p-4 sm:p-5">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="min-w-0 flex-1">
          <span className="font-display text-base font-semibold text-t1">{number}. {kind.label}</span>
          <span className="block text-xs text-t4">{kind.grading}</span>
        </p>
        {kind.scored && (
          <label className="flex items-center gap-2 text-xs text-t3">Points
            <input type="number" min={0} max={1000} value={block.points} className="input w-20" onChange={(event) => onChange({ ...block, points: Math.max(0, Math.floor(Number(event.target.value) || 0)) })} />
          </label>
        )}
        <div className="flex">
          <button type="button" className={action} disabled={!canMoveUp} onClick={() => onMove(-1)} title="Monter" aria-label="Monter le bloc"><ChevronUp className="h-4 w-4" aria-hidden /></button>
          <button type="button" className={action} disabled={!canMoveDown} onClick={() => onMove(1)} title="Descendre" aria-label="Descendre le bloc"><ChevronDown className="h-4 w-4" aria-hidden /></button>
          <button type="button" className={action} onClick={onDuplicate} title="Dupliquer" aria-label="Dupliquer le bloc"><Copy className="h-4 w-4" aria-hidden /></button>
          <button type="button" className={`${action} hover:!text-error-ink`} onClick={onRemove} title="Retirer" aria-label="Retirer le bloc"><Trash2 className="h-4 w-4" aria-hidden /></button>
        </div>
      </header>

      <RichEditor compact label={`Énoncé du bloc ${number}`} maxLength={20000} value={block.prompt} placeholder="Explique comme à la personne en face de toi : la situation, ce que tu attends d’elle, ce qu’elle rend." uploadImage={uploadImage} resolveImage={adminExamImage}
        onChange={(prompt) => onChange({ ...block, prompt })} />

      {block.type === 'QUIZ' && <Choices block={block} onChange={onChange} />}
      {block.type === 'ORDER' && <Stages block={block} onChange={onChange} />}
      {block.type === 'SPOT' && <Inspection block={block} onChange={onChange} />}
      {block.type === 'CODE' && <StarterFiles block={block} onChange={onChange} />}
      {block.type === 'SHORT' && (
        <label className="block text-sm text-t2">Clé de la réponse attendue
          <input maxLength={100} placeholder="ip_erreurs_500" value={block.answerKey} className="input mt-2 font-mono text-xs" onChange={(event) => onChange({ ...block, answerKey: event.target.value })} />
          <span className="mt-1 block text-xs leading-relaxed text-t4">La réponse change avec chaque variante : elle sera lue sous ce nom dans son fichier de réponses.</span>
        </label>
      )}
      {(block.type === 'WRITTEN' || block.type === 'CODE' || block.type === 'SHORT') && (
        <label className="flex min-h-9 items-center gap-3 text-sm text-t2">
          <input type="checkbox" className={check} checked={block.pasteBlocked} onChange={(event) => onChange({ ...block, pasteBlocked: event.target.checked })} />
          Interdire le collage
        </label>
      )}
    </article>
  );
}
