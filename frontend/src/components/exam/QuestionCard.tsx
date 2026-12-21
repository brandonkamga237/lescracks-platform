import RichText from '@/components/editor/RichText';
import AnswerField, { type DepositLink } from '@/components/exam/AnswerField';
import { Check, Flag } from '@/components/icons';
import type { Answer } from '@/lib/examSession';
import type { ExamBlock, ExamBlockType } from '@/services/types';

/** What each question asks, said to the candidate. */
const ASKS: Partial<Record<ExamBlockType, string>> = {
  QUIZ: 'Coche ta réponse',
  SHORT: 'En quelques mots',
  WRITTEN: 'Explique avec tes mots',
  CODE: 'Écris ton code',
  SPOT: 'Cherche l’erreur',
  ORDER: 'Remets dans l’ordre',
  LINK: 'Partage ton lien',
  DEPOSIT: 'Dépose ton travail',
};

interface QuestionCardProps {
  id: string;
  block: ExamBlock;
  number: number;
  answer: Answer | undefined;
  answered: boolean;
  flagged: boolean;
  /** The clock has run out: the question stays readable, nothing can be changed. */
  closed: boolean;
  resolveImage: (src: string) => string;
  onAnswer: (answer: Answer) => void;
  onToggleFlag: () => void;
  onPasteRefused?: () => void;
  /** A deposit question can still take its file after the clock, within the grace. */
  deposit?: DepositLink;
}

/** One question in its own card: what it asks, what it is worth, then the place to answer. */
export default function QuestionCard({ id, block, number, answer, answered, flagged, closed, resolveImage, onAnswer, onToggleFlag, onPasteRefused, deposit }: QuestionCardProps) {
  return (
    <article id={id} aria-label={`Question ${number}`} className={`scroll-mt-20 rounded-card border bg-card p-4 transition-colors sm:p-7 ${answered ? 'border-gold-400/60' : 'border-line-soft'}`}>
      <header className="flex items-center gap-3">
        <span aria-hidden className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-base font-bold ${answered ? 'bg-gold-400 text-black' : 'border border-line-strong text-t1'}`}>
          {answered ? <Check className="h-5 w-5" /> : number}
        </span>
        <p className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-t1">{ASKS[block.type]}</span>
          <span className="block text-xs text-t3">Question {number}{block.points > 0 && ` · ${block.points} point${block.points > 1 ? 's' : ''}`}</span>
        </p>
        <button type="button" onClick={onToggleFlag} aria-pressed={flagged}
          className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-control px-2.5 text-xs font-medium ${flagged ? 'bg-tone-warning/15 text-tone-warning' : 'text-t3 hover:text-t1'}`}>
          <Flag className="h-4 w-4" aria-hidden /><span className="max-sm:sr-only">{flagged ? 'À revoir' : 'Marquer à revoir'}</span>
        </button>
      </header>
      <div className="mt-4 text-t1"><RichText value={block.prompt} resolveImage={resolveImage} /></div>
      {(!closed || (deposit && block.type === 'DEPOSIT')) && (
        <div className="mt-5 border-t border-line-soft pt-5">
          <AnswerField block={block} answer={answer} onChange={onAnswer} onPasteRefused={onPasteRefused} deposit={deposit} />
        </div>
      )}
    </article>
  );
}
