import type { ExamPresentation } from '@/services/types';

const field = 'input mt-2';

interface PresentationFieldsProps {
  value: ExamPresentation;
  onChange: (value: ExamPresentation) => void;
}

/** What is read before deciding to sit the exam. */
export default function PresentationFields({ value, onChange }: PresentationFieldsProps) {
  const text = (key: Exclude<keyof ExamPresentation, 'skills'>, label: string, rows: number, max: number, mono = false) => (
    <label className="block text-sm text-t2">{label}
      <textarea rows={rows} maxLength={max} value={value[key]} className={mono ? `${field} font-mono text-xs` : field} onChange={(event) => onChange({ ...value, [key]: event.target.value })} />
    </label>
  );
  return (
    <div className="max-w-2xl space-y-4">
      {text('summary', 'Résumé', 3, 2000)}
      <label className="block text-sm text-t2">Compétences testées, une par ligne (elles figureront sur le certificat)
        {/* Blank lines are kept while typing; the server drops them. */}
        <textarea rows={5} maxLength={4000} value={value.skills.join('\n')} className={field} onChange={(event) => onChange({ ...value, skills: event.target.value === '' ? [] : event.target.value.split('\n') })} />
      </label>
      {text('prerequisites', 'Prérequis', 3, 4000)}
      {text('references', 'À lire avant (articles, tutoriels, liens)', 3, 4000)}
      {text('environment', 'Environnement de travail', 2, 2000)}
      {text('setupCheck', 'Vérification du poste', 2, 2000, true)}
    </div>
  );
}
