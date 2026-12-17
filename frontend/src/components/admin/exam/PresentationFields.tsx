import RichEditor from '@/components/editor/RichEditor';
import { adminExamImage } from '@/lib/examImages';
import type { ExamPresentation } from '@/services/types';

const field = 'input mt-2';

interface PresentationFieldsProps {
  value: ExamPresentation;
  onChange: (value: ExamPresentation) => void;
  uploadImage: (file: File) => Promise<string>;
}

/** What is read before deciding to sit the exam. */
export default function PresentationFields({ value, onChange, uploadImage }: PresentationFieldsProps) {
  const rich = (key: Exclude<keyof ExamPresentation, 'skills' | 'setupCheck'>, label: string, max: number) => (
    <div>
      <p className="mb-2 text-sm text-t2">{label}</p>
      <RichEditor compact label={label} maxLength={max} value={value[key]} uploadImage={uploadImage} resolveImage={adminExamImage}
        onChange={(text) => onChange({ ...value, [key]: text })} />
    </div>
  );
  return (
    <div className="max-w-3xl space-y-5 [--editor-top:3.75rem]">
      {rich('summary', 'Résumé', 4000)}
      <label className="block text-sm text-t2">Compétences testées, une par ligne (elles figureront sur le certificat)
        {/* Blank lines are kept while typing; the server drops them. */}
        <textarea rows={5} maxLength={4000} value={value.skills.join('\n')} className={field} onChange={(event) => onChange({ ...value, skills: event.target.value === '' ? [] : event.target.value.split('\n') })} />
      </label>
      {rich('prerequisites', 'Prérequis', 8000)}
      {rich('references', 'À lire avant (articles, tutoriels, liens)', 8000)}
      {rich('environment', 'Environnement de travail', 4000)}
      <label className="block text-sm text-t2">Vérification du poste (commandes à lancer avant de commencer)
        <textarea rows={3} maxLength={2000} spellCheck={false} value={value.setupCheck} className={`${field} font-mono text-xs`} onChange={(event) => onChange({ ...value, setupCheck: event.target.value })} />
      </label>
    </div>
  );
}
