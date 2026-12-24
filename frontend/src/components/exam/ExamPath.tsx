import type { ExamOutline } from '@/services/types';

const count = (value: number, word: string) => `${value} ${word}${value > 1 ? 's' : ''}`;

/** The steps in the order they are sat, so that nobody discovers the shape of the exam with the clock running. */
export default function ExamPath({ steps }: { steps: ExamOutline[] }) {
  return (
    <ol className="space-y-6">
      {steps.map((step, index) => {
        return (
          <li key={index} className="flex gap-4">
            <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-gold-400 font-display text-base font-bold text-black">{index + 1}</span>
            <div className="min-w-0 pt-1.5">
              <p className="font-semibold text-t1 [overflow-wrap:anywhere]">{step.title}</p>
              <p className="mt-0.5 text-sm text-t3">
                {count(step.questions, 'question')} · {count(step.points, 'point')}
                {step.minimumPoints > 0 && ` · au moins ${count(step.minimumPoints, 'point')} ici pour réussir`}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
