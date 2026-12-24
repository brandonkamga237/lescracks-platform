import type { ExamRules } from '@/services/types';

interface RulesFieldsProps {
  value: ExamRules;
  onChange: (value: ExamRules) => void;
}

const FIELDS: Array<[keyof ExamRules, string, string, string]> = [
  ['durationMinutes', 'Durée de l’épreuve', 'minutes', 'De 15 minutes à 12 heures. Le chrono part quand le candidat commence.'],
  ['passPercent', 'Réussite à partir de', '%', 'Sous ce score, le candidat n’a pas le certificat.'],
  ['distinctionPercent', 'Distinction à partir de', '%', 'Elle s’affiche sur le certificat.'],
  ['resultDelayDays', 'Résultat annoncé sous', 'jours', 'Le délai promis au candidat quand il rend sa copie.'],
];

/** How long the exam lasts, what passes it and when the result is promised. */
export default function RulesFields({ value, onChange }: RulesFieldsProps) {
  return (
    <div className="divide-y divide-line-soft">
      {FIELDS.map(([key, label, unit, help]) => (
        <label key={key} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4 first:pt-0 last:pb-0">
          <span className="min-w-0 flex-1 basis-56">
            <span className="block text-sm font-medium text-t1">{label}</span>
            <span className="block text-xs text-t3">{help}</span>
          </span>
          <span className="flex items-center gap-2 text-sm text-t3">
            <input type="number" min={0} value={value[key]} className="input w-24 text-right" onChange={(event) => onChange({ ...value, [key]: Math.max(0, Math.floor(Number(event.target.value) || 0)) })} />
            <span className="w-14">{unit}</span>
          </span>
        </label>
      ))}
    </div>
  );
}
