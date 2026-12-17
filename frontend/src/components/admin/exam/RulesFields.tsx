import type { ExamRules } from '@/services/types';

interface RulesFieldsProps {
  value: ExamRules;
  onChange: (value: ExamRules) => void;
}

const FIELDS: Array<[keyof ExamRules, string, string]> = [
  ['durationMinutes', 'Durée de l’épreuve', 'minutes'],
  ['passPercent', 'Seuil de réussite', '%'],
  ['distinctionPercent', 'Distinction à partir de', '%'],
  ['resultDelayDays', 'Résultat annoncé sous', 'jours'],
];

/** How long the exam lasts, what passes it and when the result is promised. */
export default function RulesFields({ value, onChange }: RulesFieldsProps) {
  return (
    <div className="max-w-md">
      {FIELDS.map(([key, label, unit]) => (
        <label key={key} className="flex flex-wrap items-center justify-between gap-3 border-b border-line-soft py-3 text-sm text-t2">
          {label}
          <span className="flex items-center gap-2">
            <input type="number" min={0} value={value[key]} className="input w-28" onChange={(event) => onChange({ ...value, [key]: Math.max(0, Math.floor(Number(event.target.value) || 0)) })} />
            <span className="w-16 text-t4">{unit}</span>
          </span>
        </label>
      ))}
    </div>
  );
}
