import { Flag } from '@/components/icons';
import { asksAnswer, isAnswered, type Answers } from '@/lib/examSession';
import type { ExamStep } from '@/services/types';

interface ExamPlanProps {
  steps: ExamStep[];
  numbers: ReadonlyMap<string, number>;
  answers: Answers;
  flagged: ReadonlySet<string>;
  onSelect: (id: string) => void;
}

/** Where the candidate stands: what is answered, what is left, what they want to come back to. */
export default function ExamPlan({ steps, numbers, answers, flagged, onSelect }: ExamPlanProps) {
  const questions = steps.flatMap((step) => step.blocks.filter(asksAnswer));
  const done = questions.filter((block) => isAnswered(block, answers[block.id])).length;
  return (
    <nav aria-label="Plan de l’examen" className="space-y-5">
      <p className="text-sm text-t3"><strong className="font-display text-2xl text-t1">{done}</strong> / {questions.length} répondues</p>
      {steps.map((step, index) => (
        <div key={index}>
          <p className="text-sm font-semibold text-t1 [overflow-wrap:anywhere]">{index + 1}. {step.title}</p>
          <ol className="mt-2.5 flex flex-wrap gap-2">
            {step.blocks.filter(asksAnswer).map((block) => {
              const answered = isAnswered(block, answers[block.id]);
              const marked = flagged.has(block.id);
              return (
                <li key={block.id}>
                  <button type="button" onClick={() => onSelect(block.id)}
                    aria-label={`Question ${numbers.get(block.id)}${answered ? ', répondue' : ', sans réponse'}${marked ? ', à revoir' : ''}`}
                    className={`relative flex h-10 w-10 items-center justify-center rounded-full border font-mono text-xs ${answered ? 'border-gold-400 bg-gold-400 font-bold text-black' : 'border-control text-t2 hover:text-t1'}`}>
                    {numbers.get(block.id)}
                    {marked && <Flag className="absolute -right-1 -top-1 h-4 w-4 text-tone-warning" aria-hidden />}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </nav>
  );
}
