import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { HelpCircle, Plus, X } from '@/components/icons';
import { MAX_OPTIONS, type QuestionForm, type QuestionOption } from '../extensions/question';

const FIELD = 'w-full rounded border border-line bg-transparent px-2.5 py-1.5 text-sm text-t1 placeholder:text-t4 focus:border-gold-400 focus:outline-none';

export default function QuestionView({ node, updateAttributes, editor, getPos, deleteNode }: NodeViewProps) {
  const form = node.attrs.form as QuestionForm;
  const options = node.attrs.options as QuestionOption[];
  const explanation = node.attrs.explanation as string;
  const single = form === 'SINGLE';

  // Two edits can land before the screen redraws: each starts from what the document holds now.
  const held = (): QuestionOption[] => {
    const at = getPos();
    return (at === undefined ? undefined : (editor.state.doc.nodeAt(at)?.attrs.options as QuestionOption[] | undefined)) ?? options;
  };
  const setOptions = (next: QuestionOption[]) => updateAttributes({ options: next });
  const change = (index: number, patch: Partial<QuestionOption>) => setOptions(held().map((option, at) => (at === index ? { ...option, ...patch } : option)));
  const mark = (index: number) => setOptions(held().map((option, at) => (single ? { ...option, correct: at === index } : at === index ? { ...option, correct: !option.correct } : option)));
  const switchForm = (next: QuestionForm) => {
    if (next === form) return;
    // One right answer at most: keep the first marked one.
    const first = options.findIndex((option) => option.correct);
    updateAttributes({ form: next, options: next === 'SINGLE' ? options.map((option, at) => ({ ...option, correct: at === Math.max(first, 0) })) : options });
  };

  if (!editor.isEditable) {
    return (
      <NodeViewWrapper className="my-5 rounded-lg border border-line p-4">
        <NodeViewContent />
        <ul contentEditable={false} className="mt-3 grid gap-2">
          {options.map((option, index) => (
            <li key={index} className="flex items-center gap-2 rounded border border-line px-3 py-2 text-sm text-t2">
              <span aria-hidden className={`h-4 w-4 shrink-0 border border-line-strong ${single ? 'rounded-full' : 'rounded'}`} />{option.text}
            </li>
          ))}
        </ul>
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper className="my-5 rounded-lg border border-line bg-noir-800/40 p-4">
      <div contentEditable={false} className="mb-2 flex select-none items-center gap-2 text-sm text-gold-ink">
        <HelpCircle className="h-4 w-4" aria-hidden />
        <span>Question</span>
        <select value={form} onChange={(event) => switchForm(event.target.value as QuestionForm)} aria-label="Forme de la question"
          className="ml-2 cursor-pointer rounded border border-line bg-transparent px-2 py-1 text-xs text-t2 focus:border-gold-400 focus:outline-none">
          <option value="SINGLE" className="bg-noir-800 text-t1">Une seule bonne réponse</option>
          <option value="MULTIPLE" className="bg-noir-800 text-t1">Plusieurs bonnes réponses</option>
        </select>
        <button type="button" onClick={deleteNode} title="Supprimer la question" aria-label="Supprimer la question" className="ml-auto rounded p-1 text-t3 hover:text-t1">
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
      <div contentEditable={false} className="mb-1 select-none text-xs text-t3">Énoncé : la question doit se comprendre seule, elle revient en révision.</div>
      <NodeViewContent className="rounded border border-line px-3 py-2" />
      <ul contentEditable={false} className="mt-3 grid gap-2">
        {options.map((option, index) => (
          <li key={index} className="flex items-center gap-2">
            <input type={single ? 'radio' : 'checkbox'} checked={option.correct} onChange={() => mark(index)} aria-label={`Réponse ${index + 1} : bonne réponse`} className="h-4 w-4 shrink-0 accent-gold-400" />
            <input value={option.text} onChange={(event) => change(index, { text: event.target.value.replace(/\s*\n\s*/g, ' ') })} placeholder={`Réponse ${index + 1}`} aria-label={`Texte de la réponse ${index + 1}`} className={FIELD} />
            <button type="button" disabled={options.length <= 2} onClick={() => setOptions(held().filter((_, at) => at !== index))} aria-label={`Retirer la réponse ${index + 1}`} className="rounded p-1 text-t3 hover:text-t1 disabled:opacity-30">
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {options.length < MAX_OPTIONS && (
        <button type="button" contentEditable={false} onClick={() => setOptions([...held(), { text: '', correct: false }])} className="mt-2 inline-flex items-center gap-1.5 text-sm text-t3 hover:text-t1">
          <Plus className="h-3.5 w-3.5" aria-hidden />Ajouter une réponse
        </button>
      )}
      <textarea contentEditable={false} value={explanation} onChange={(event) => updateAttributes({ explanation: event.target.value })} rows={2}
        placeholder="Explication, montrée après la réponse : pourquoi celle-ci est la bonne (obligatoire)" aria-label="Explication" className={`${FIELD} mt-3`} />
    </NodeViewWrapper>
  );
}
