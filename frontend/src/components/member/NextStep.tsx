import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Medal } from '@/components/icons';

import CourseCover from '@/components/course/CourseCover';
import ExamCover from '@/components/exam/ExamCover';
import { Button } from '@/components/ui/button';
import { LeadPanel } from '@/components/ui/lead-panel';
import type { ExamStep } from '@/hooks/useLearning';
import { durationLabel } from '@/lib/examSession';
import { coursePath, examPath } from '@/lib/slugs';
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
  cover?: ReactNode;
}

const duration = (exam?: ExamCardItem) => (exam
  ? { mark: <span className="whitespace-nowrap text-xl sm:text-4xl">{durationLabel(exam.durationMinutes)}</span>, caption: 'pour réussir', cover: exam.cover && <ExamCover src={exam.cover} /> }
  : { mark: <Medal className="h-10 w-10 sm:h-14 sm:w-14" aria-hidden="true" />, caption: 'Examen' });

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
    mark: done > 0 ? <>{done}<span className="text-xl sm:text-3xl">/{course.lessons}</span></> : course.lessons,
    caption: done > 0 ? 'leçons terminées' : course.lessons > 1 ? 'leçons' : 'leçon',
    label: done > 0 ? 'Là où tu t’es arrêté' : 'Un cours pour commencer',
    title: course.title,
    to: coursePath(course.slug),
    action: done > 0 ? 'Continuer' : 'Voir le cours',
    body: course.summary,
    cover: course.coverImage && <CourseCover image={course.coverImage} className="aspect-video w-full" />,
  };
}

/** The one thing to do next, first on the dashboard, its action always in the same place. */
export default function NextStep({ item, onHide }: { item: NextStepItem; onHide?: () => void }) {
  const { to, action, body, ...panel } = describe(item);
  return (
    <section aria-label="Ta prochaine étape">
      <LeadPanel {...panel} onHide={onHide} action={<Button asChild><Link to={to}>{action}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></Button>}>{body}</LeadPanel>
    </section>
  );
}
