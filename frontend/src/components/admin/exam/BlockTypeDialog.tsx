import { AdminModal } from '@/components/admin/AdminTable';
import { BLOCK_KINDS } from '@/lib/exam';
import type { ExamBlockType } from '@/services/types';

const GROUPS: Array<{ label: string; types: ExamBlockType[] }> = [
  { label: 'La plateforme corrige', types: ['QUIZ', 'ORDER', 'SPOT', 'SHORT'] },
  { label: 'Tu corriges', types: ['WRITTEN', 'CODE', 'LINK', 'DEPOSIT'] },
  { label: 'Pour guider, sans réponse attendue', types: ['TEXT', 'RECALL', 'FILE'] },
];

const SAYS: Record<ExamBlockType, string> = {
  QUIZ: 'Des propositions, une ou plusieurs bonnes',
  ORDER: 'Des étapes mélangées à remettre dans l’ordre',
  SPOT: 'Un code où repérer les lignes fautives',
  SHORT: 'Un mot ou une valeur propre à chaque variante',
  WRITTEN: 'Une explication écrite par le candidat',
  CODE: 'Un ou plusieurs fichiers à écrire',
  LINK: 'L’adresse d’un travail en ligne',
  DEPOSIT: 'Un fichier à envoyer',
  TEXT: 'Une situation ou une consigne',
  RECALL: 'Une règle utile, sous les yeux du candidat',
  FILE: 'Le fichier de sa variante, à télécharger',
};

interface BlockTypeDialogProps {
  open: boolean;
  onClose: () => void;
  onPick: (type: ExamBlockType) => void;
}

/** The kinds of blocks, arranged by who grades them: the question one asks before choosing. */
export default function BlockTypeDialog({ open, onClose, onPick }: BlockTypeDialogProps) {
  return (
    <AdminModal open={open} onClose={onClose} wide title="Ajouter un bloc" description="Choisis ce que le candidat doit faire.">
      <div className="space-y-5">
        {GROUPS.map((group) => (
          <section key={group.label}>
            <h3 className="mb-2 text-xs font-medium text-t4">{group.label}</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {group.types.map((type) => (
                <button key={type} type="button" onClick={() => onPick(type)} className="rounded border border-line-soft px-4 py-3 text-left transition-colors hover:border-gold-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400">
                  <span className="block text-sm font-semibold text-t1">{BLOCK_KINDS[type].label}</span>
                  <span className="mt-0.5 block text-xs text-t3">{SAYS[type]}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </AdminModal>
  );
}
