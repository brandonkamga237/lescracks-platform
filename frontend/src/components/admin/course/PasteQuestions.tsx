import { useState } from 'react';

import { AdminModal } from '@/components/admin/AdminTable';

const EXAMPLE = `? Que fait git stash ?
- Supprime les modifications
+ Les met de côté, sans commit
- Crée une branche
> Le travail n’est pas perdu : git stash pop le rend.`;

interface PasteQuestionsProps {
  open: boolean;
  onClose: () => void;
  onAdd: (text: string) => Promise<void>;
}

export default function PasteQuestions({ open, onClose, onAdd }: PasteQuestionsProps) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function add() {
    setBusy(true);
    setFailure(null);
    try {
      await onAdd(text);
      setText('');
      onClose();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'L’ajout a échoué. Réessaie.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminModal open={open} onClose={onClose} busy={busy} wide title="Coller des questions"
      description="Une ligne « ? » pose la question, « - » donne une mauvaise réponse, « + » une bonne, « > » l’explication. Plusieurs « + » font une question à choix multiples.">
      <pre className="mb-4 overflow-x-auto rounded-lg border border-line-soft bg-noir-900 p-3 text-xs leading-relaxed text-t2">{EXAMPLE}</pre>
      <label className="block text-sm font-semibold text-t1" htmlFor="pasted-questions">Tes questions</label>
      <textarea id="pasted-questions" value={text} onChange={(event) => setText(event.target.value)} rows={12} spellCheck={false}
        className="input mt-2 w-full font-mono text-sm" placeholder="? Ma première question…" />
      <p className="mt-2 text-xs text-t4">Elles s’ajoutent à la fin de la leçon. Une question dont l’énoncé existe déjà est mise à jour sur place.</p>
      {failure && <p role="alert" className="mt-4 rounded-lg border border-error/30 bg-error/10 p-4 text-sm text-t1">{failure}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button type="button" className="btn-secondary" disabled={busy} onClick={onClose}>Annuler</button>
        <button type="button" className="btn-primary" disabled={busy || !text.trim()} onClick={() => void add()}>{busy ? 'Ajout…' : 'Ajouter à la leçon'}</button>
      </div>
    </AdminModal>
  );
}
