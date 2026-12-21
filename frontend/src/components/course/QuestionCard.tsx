import { useId, useState } from 'react';

import InlineCode from '@/components/course/InlineCode';
import ReportQuestion from '@/components/course/ReportQuestion';
import RichText from '@/components/editor/RichText';
import { Button } from '@/components/ui/button';
import { useSession } from '@/hooks/useSession';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';
import type { QuestionAnswer, ReaderQuestion } from '@/services/types';

const shuffled = (count: number) => {
  const order = Array.from({ length: count }, (_, index) => index);
  for (let at = order.length - 1; at > 0; at -= 1) {
    const other = Math.floor(Math.random() * (at + 1));
    [order[at], order[other]] = [order[other], order[at]];
  }
  return order;
};

interface QuestionCardProps {
  question: ReaderQuestion;
  /** Called when the reader got it right, so the page can refresh what the member has done. */
  onCorrect?: () => void;
  /** Called once the answer is shown, with the number of tries it took. */
  onSettled?: (answer: QuestionAnswer, tries: number) => void;
  /** How a try is sent: the lessons and the review keep different things. */
  check?: (id: number, choices: number[], attempt: number) => Promise<QuestionAnswer>;
}

/**
 * A multiple-choice question of a lesson. The right answer comes from the server after a try, never
 * before: a wrong try can be redone, the second shows it with the explanation.
 */
export default function QuestionCard({ question, onCorrect, onSettled, check: send = api.answerQuestion }: QuestionCardProps) {
  const name = useId();
  const { isSignedIn, isAdmin } = useSession();
  const [order, setOrder] = useState(() => shuffled(question.options.length));
  const [chosen, setChosen] = useState<number[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [answer, setAnswer] = useState<QuestionAnswer | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const multiple = question.form === 'MULTIPLE';
  const closed = answer?.revealed ?? false;
  const right = answer?.rightChoices ?? [];

  function toggle(index: number) {
    if (closed) return;
    setAnswer(null);
    setChosen((current) => (multiple ? (current.includes(index) ? current.filter((at) => at !== index) : [...current, index]) : [index]));
  }

  async function check() {
    setBusy(true);
    setFailure('');
    try {
      const result = await send(question.id, [...chosen].sort((a, b) => a - b), attempts + 1);
      setAttempts((count) => count + 1);
      setAnswer(result);
      if (result.correct) onCorrect?.();
      if (result.revealed) onSettled?.(result, attempts + 1);
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'La vérification a échoué. Réessaie.');
    } finally {
      setBusy(false);
    }
  }

  function again() {
    setOrder(shuffled(question.options.length));
    setChosen([]);
    setAttempts(0);
    setAnswer(null);
  }

  return (
    <section aria-label="Question" className="rounded-card border border-line bg-card p-4 sm:p-5">
      <RichText value={question.stem} className="font-medium text-t1" />
      <p className="mt-2 text-xs text-t4">
        {multiple ? 'Plusieurs réponses sont possibles.' : 'Une seule réponse est bonne.'}
        {question.solved && !answer && ' Tu l’as déjà réussie.'}
      </p>

      <div role={multiple ? 'group' : 'radiogroup'} aria-label="Réponses" className="mt-4 space-y-2">
        {order.map((index) => {
          const picked = chosen.includes(index);
          const isRight = closed && right.includes(index);
          const isMiss = closed && picked && !right.includes(index);
          return (
            <label key={index} className={cn('flex min-h-11 cursor-pointer items-start gap-3 rounded-control border px-3 py-2.5 text-sm transition-colors',
              isRight ? 'border-gold-400 bg-gold-400/10 text-t1' : isMiss ? 'border-error/50 text-t2' : picked ? 'border-gold-400/70 text-t1' : 'border-line-soft text-t2 hover:border-t4',
              closed && 'cursor-default')}>
              <input type={multiple ? 'checkbox' : 'radio'} name={name} checked={picked} disabled={closed || busy} onChange={() => toggle(index)} className="mt-0.5 h-4 w-4 shrink-0 accent-gold-400" />
              <span className="min-w-0 flex-1 break-words"><InlineCode text={question.options[index]} /></span>
              {isRight && <span className="shrink-0 text-xs font-semibold text-gold-ink">Bonne réponse</span>}
              {isMiss && <span className="shrink-0 text-xs text-t4">Pas celle-ci</span>}
            </label>
          );
        })}
      </div>

      <div role="status" aria-live="polite" className="mt-4 text-sm">
        {answer?.correct && <p className="font-semibold text-gold-ink">Bien vu.</p>}
        {answer && !answer.correct && !answer.revealed && <p className="text-t2">Pas tout à fait. Change ta réponse et réessaie.</p>}
        {answer && !answer.correct && answer.revealed && <p className="text-t2">Voici la bonne réponse.</p>}
        {failure && <p className="text-t1">{failure}</p>}
      </div>

      {closed && answer?.explanation && <RichText value={answer.explanation} className="mt-3 border-t border-line-soft pt-3 text-sm text-t2" />}

      <div className="mt-4 flex flex-wrap gap-3">
        {!closed && <Button type="button" variant="secondary" disabled={busy || chosen.length === 0} onClick={() => void check()}>{busy ? 'Vérification…' : 'Vérifier'}</Button>}
        {closed && <Button type="button" variant="quiet" onClick={again}>Refaire cette question</Button>}
      </div>
      {closed && isSignedIn && !isAdmin && <ReportQuestion questionId={question.id} />}
    </section>
  );
}
