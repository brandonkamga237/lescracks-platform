import { BLOCK_KINDS, CODE_LANGUAGES, moved, withLines, withoutOption } from '@/lib/exam';
import type { ExamBlock, ExamCodeFile } from '@/services/types';

const field = 'input mt-2';
const small = 'btn-secondary min-h-9 px-3 py-1 text-xs';
const check = 'h-4 w-4 shrink-0 accent-gold-400';

interface PartProps {
  block: ExamBlock;
  onChange: (block: ExamBlock) => void;
}

function Choices({ block, onChange }: PartProps) {
  const toggle = (index: number) => onChange({
    ...block,
    correct: block.correct.includes(index) ? block.correct.filter((position) => position !== index) : [...block.correct, index].sort((a, b) => a - b),
  });
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm text-t2">Propositions (coche la ou les bonnes)</legend>
      {block.options.map((option, index) => (
        <div key={index} className="flex items-center gap-2">
          <input type="checkbox" className={check} aria-label={`Proposition ${index + 1} correcte`} checked={block.correct.includes(index)} onChange={() => toggle(index)} />
          <input aria-label={`Proposition ${index + 1}`} maxLength={2000} value={option} className="input min-w-0 flex-1" onChange={(event) => onChange({ ...block, options: block.options.map((other, position) => (position === index ? event.target.value : other)) })} />
          <button type="button" className={small} onClick={() => onChange(withoutOption(block, index))}>Retirer</button>
        </div>
      ))}
      <button type="button" className={small} disabled={block.options.length >= 100} onClick={() => onChange({ ...block, options: [...block.options, ''] })}>Ajouter une proposition</button>
    </fieldset>
  );
}

function Stages({ block, onChange }: PartProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm text-t2">Étapes, dans le bon ordre (le candidat les reçoit mélangées)</legend>
      {block.options.map((option, index) => (
        <div key={index} className="flex flex-wrap items-center gap-2">
          <input aria-label={`Étape à ordonner ${index + 1}`} maxLength={2000} value={option} className="input min-w-40 flex-1" onChange={(event) => onChange({ ...block, options: block.options.map((other, position) => (position === index ? event.target.value : other)) })} />
          <button type="button" className={small} disabled={index === 0} onClick={() => onChange({ ...block, options: moved(block.options, index, -1) })}>Monter</button>
          <button type="button" className={small} disabled={index === block.options.length - 1} onClick={() => onChange({ ...block, options: moved(block.options, index, 1) })}>Descendre</button>
          <button type="button" className={small} onClick={() => onChange(withoutOption(block, index))}>Retirer</button>
        </div>
      ))}
      <button type="button" className={small} disabled={block.options.length >= 100} onClick={() => onChange({ ...block, options: [...block.options, ''] })}>Ajouter une étape</button>
    </fieldset>
  );
}

function Inspection({ block, onChange }: PartProps) {
  const toggle = (index: number) => onChange({
    ...block,
    correct: block.correct.includes(index) ? block.correct.filter((position) => position !== index) : [...block.correct, index].sort((a, b) => a - b),
  });
  return (
    <div className="space-y-3">
      <label className="block text-sm text-t2">Code, configuration ou journal à examiner
        <textarea rows={8} spellCheck={false} wrap="off" value={block.options.join('\n')} className={`${field} font-mono text-xs`} onChange={(event) => onChange(withLines(block, event.target.value))} />
      </label>
      {block.options.length > 0 && (
        <fieldset className="max-h-72 overflow-auto rounded border border-line p-2">
          <legend className="px-1 text-sm text-t2">Lignes fautives</legend>
          {block.options.map((line, index) => (
            <label key={index} className="flex min-h-8 items-center gap-3 font-mono text-xs text-t2">
              <input type="checkbox" className={check} checked={block.correct.includes(index)} onChange={() => toggle(index)} />
              <span className="w-6 shrink-0 text-right text-t4">{index + 1}</span>
              <span className="whitespace-pre">{line}</span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}

function StarterFiles({ block, onChange }: PartProps) {
  const patch = (index: number, change: Partial<ExamCodeFile>) => onChange({ ...block, files: block.files.map((file, position) => (position === index ? { ...file, ...change } : file)) });
  return (
    <div className="space-y-3">
      <label className="block text-sm text-t2">Langage
        <select value={block.language} className={field} onChange={(event) => onChange({ ...block, language: event.target.value })}>
          {CODE_LANGUAGES.map((language) => <option key={language} value={language}>{language}</option>)}
        </select>
      </label>
      <fieldset className="space-y-3">
        <legend className="text-sm text-t2">Fichiers de départ (facultatif)</legend>
        {block.files.map((file, index) => (
          <div key={index} className="space-y-2 rounded border border-line p-3">
            <div className="flex items-center gap-2">
              <input aria-label={`Nom du fichier ${index + 1}`} maxLength={100} placeholder="main.py" value={file.name} className="input min-w-0 flex-1 font-mono text-xs" onChange={(event) => patch(index, { name: event.target.value })} />
              <button type="button" className={small} onClick={() => onChange({ ...block, files: block.files.filter((_, position) => position !== index) })}>Retirer</button>
            </div>
            <textarea aria-label={`Contenu du fichier ${index + 1}`} rows={6} maxLength={20000} spellCheck={false} wrap="off" value={file.content} className="input font-mono text-xs" onChange={(event) => patch(index, { content: event.target.value })} />
          </div>
        ))}
        <button type="button" className={small} disabled={block.files.length >= 10} onClick={() => onChange({ ...block, files: [...block.files, { name: '', content: '' }] })}>Ajouter un fichier</button>
      </fieldset>
    </div>
  );
}

interface BlockSettingsProps extends PartProps {
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMove: (offset: number) => void;
  onRemove: () => void;
}

/** Everything about the selected block, shown according to what it asks of the candidate. */
export default function BlockSettings({ block, onChange, canMoveUp, canMoveDown, onMove, onRemove }: BlockSettingsProps) {
  const kind = BLOCK_KINDS[block.type];
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-semibold text-t1">{kind.label}</h2>
        <p className="mt-1 text-xs leading-relaxed text-t4">{kind.grading}</p>
      </div>
      <label className="block text-sm text-t2">Énoncé
        <textarea rows={5} maxLength={10000} value={block.prompt} className={field} onChange={(event) => onChange({ ...block, prompt: event.target.value })} />
      </label>
      {kind.scored && (
        <label className="block text-sm text-t2">Points
          <input type="number" min={0} max={1000} value={block.points} className={`${field} block w-28`} onChange={(event) => onChange({ ...block, points: Math.max(0, Math.floor(Number(event.target.value) || 0)) })} />
        </label>
      )}
      {block.type === 'QUIZ' && <Choices block={block} onChange={onChange} />}
      {block.type === 'ORDER' && <Stages block={block} onChange={onChange} />}
      {block.type === 'SPOT' && <Inspection block={block} onChange={onChange} />}
      {block.type === 'CODE' && <StarterFiles block={block} onChange={onChange} />}
      {block.type === 'SHORT' && (
        <label className="block text-sm text-t2">Clé de la réponse attendue
          <input maxLength={100} placeholder="ip_erreurs_500" value={block.answerKey} className={`${field} font-mono text-xs`} onChange={(event) => onChange({ ...block, answerKey: event.target.value })} />
          <span className="mt-1 block text-xs leading-relaxed text-t4">La réponse change avec chaque variante : elle sera lue sous ce nom dans son fichier de réponses.</span>
        </label>
      )}
      {(block.type === 'WRITTEN' || block.type === 'CODE' || block.type === 'SHORT') && (
        <label className="flex min-h-9 items-center gap-3 text-sm text-t2">
          <input type="checkbox" className={check} checked={block.pasteBlocked} onChange={(event) => onChange({ ...block, pasteBlocked: event.target.checked })} />
          Interdire le collage
        </label>
      )}
      <div className="flex flex-wrap gap-2 border-t border-line-soft pt-4">
        <button type="button" className={small} disabled={!canMoveUp} onClick={() => onMove(-1)}>Monter</button>
        <button type="button" className={small} disabled={!canMoveDown} onClick={() => onMove(1)}>Descendre</button>
        <button type="button" className={`${small} text-error-ink`} onClick={onRemove}>Retirer le bloc</button>
      </div>
    </div>
  );
}
