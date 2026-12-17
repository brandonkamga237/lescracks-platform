import { stepPoints } from '@/lib/exam';
import { asksAnswer } from '@/lib/examSession';
import type { ExamStep } from '@/services/types';

const count = (value: number, word: string) => `${value} ${word}${value > 1 ? 's' : ''}`;

/** The steps in the order they are sat, so that nobody discovers the shape of the exam with the clock running. */
export default function ExamPath({ steps }: { steps: ExamStep[] }) {
  return (
    <ol>
      {steps.map((step, index) => {
        const questions = step.blocks.filter(asksAnswer).length;
        const points = stepPoints(step);
        return (
          <li key={index} className="relative flex gap-4 pb-6 last:pb-0">
            {index < steps.length - 1 && <span aria-hidden className="absolute bottom-0 left-[1.1875rem] top-10 w-px bg-line-strong" />}
            <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold-ink font-display text-base font-bold text-gold-ink">{index + 1}</span>
            <div className="min-w-0 pt-1.5">
              <p className="font-semibold text-t1 [overflow-wrap:anywhere]">{step.title}</p>
              <p className="mt-0.5 text-sm text-t3">
                {count(questions, 'question')} · {count(points, 'point')}
                {step.minimumPoints > 0 && ` · au moins ${count(step.minimumPoints, 'point')} ici pour réussir`}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
