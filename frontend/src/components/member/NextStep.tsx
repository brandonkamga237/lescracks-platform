import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Medal } from '@/components/icons';

import { Button } from '@/components/ui/button';
import { DismissButton } from '@/components/ui/dismiss-button';
import type { ExamStep } from '@/hooks/useLearning';
import { durationLabel } from '@/lib/examSession';
import { coursePath, examPath } from '@/lib/slugs';
import { cn } from '@/lib/utils';
import type { CourseCardItem, ExamCardItem } from '@/services/types';

/** What the top of the dashboard points at. */
export type NextStepItem =
  | { kind: 'sitting'; step: ExamStep; exam?: ExamCardItem }
  | { kind: 'course'; course: CourseCardItem }
  | { kind: 'exam'; exam: ExamCardItem };

interface Step {
  mark: ReactNode;
  caption: string;
  label: string;
  title: string;
  to: string;
  action: string;
  body: string;
}

const duration = (exam?: ExamCardItem) => (exam
  ? { mark: <span className="whitespace-nowrap text-lg sm:text-3xl">{durationLabel(exam.durationMinutes)}</span>, caption: 'pour réussir' }
  : { mark: <Medal className="h-9 w-9 sm:h-12 sm:w-12" aria-hidden="true" />, caption: 'Examen' });

function describe(item: NextStepItem): Step {
  if (item.kind === 'sitting') {
    const { step } = item;
    return { ...duration(item.exam), label: 'Ton examen', title: step.registration.examTitle, to: step.to, action: step.action, body: step.text };
  }
  if (item.kind === 'exam') {
    return { ...duration(item.exam), label: 'Un examen à tenter', title: item.exam.title, to: examPath(item.exam.slug), action: 'Voir l’examen', body: item.exam.summary };
  }
  const { course } = item;
  const done = course.done ?? 0;
  return {
    mark: done > 0 ? <>{done}<span className="text-lg sm:text-2xl">/{course.lessons}</span></> : course.lessons,
    caption: done > 0 ? 'leçons terminées' : course.lessons > 1 ? 'leçons' : 'leçon',
    label: done > 0 ? 'Là où tu t’es arrêté' : 'Un cours pour commencer',
    title: course.title,
    to: coursePath(course.slug),
    action: done > 0 ? 'Continuer' : 'Voir le cours',
    body: course.summary,
  };
}

/** The one thing to do next, first on the dashboard, in one low band: what follows stays in sight. */
export default function NextStep({ item, onHide }: { item: NextStepItem; onHide?: () => void }) {
  const { mark, caption, label, title, to, action, body } = describe(item);
  return (
    <section aria-label="Ta prochaine étape" className="relative grid grid-cols-[5.5rem_minmax(0,1fr)] overflow-hidden rounded-card bg-card sm:grid-cols-[9rem_minmax(0,1fr)]">
      <div className="flex flex-col justify-end bg-gold-400 p-3 text-black sm:p-5">
        <span className="font-display text-3xl font-bold leading-none tracking-tight tabular-nums sm:text-5xl">{mark}</span>
        <span className="mt-1.5 text-xs font-semibold leading-snug sm:text-sm">{caption}</span>
      </div>
      <div className={cn('flex min-w-0 flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-5', onHide && 'sm:pr-14')}>
        <div className="min-w-0">
          <p className={cn('text-[13px] text-t3', onHide && 'max-sm:pr-8')}>{label}</p>
          <h2 className="mt-0.5 text-lg font-semibold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-2xl">{title}</h2>
          <p className="mt-1.5 line-clamp-2 max-w-xl text-sm leading-relaxed text-t3 max-sm:hidden">{body}</p>
        </div>
        <Button asChild className="shrink-0"><Link to={to}>{action}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></Button>
      </div>
      {onHide && <DismissButton onClick={onHide} what={title} className="absolute right-1 top-1" />}
    </section>
  );
}
