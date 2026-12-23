import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from '@/components/icons';

import CourseCover from '@/components/course/CourseCover';
import CourseProgress from '@/components/course/CourseProgress';
import ExamCover from '@/components/exam/ExamCover';
import { Button } from '@/components/ui/button';
import type { ExamStep } from '@/hooks/useLearning';
import { coursePath, examPath } from '@/lib/slugs';
import type { CourseCardItem, ExamCardItem } from '@/services/types';

/** What the top of the dashboard points at. */
export type NextStepItem =
  | { kind: 'sitting'; step: ExamStep; cover: string }
  | { kind: 'course'; course: CourseCardItem }
  | { kind: 'exam'; exam: ExamCardItem };

function describe(item: NextStepItem): { label: string; title: string; to: string; action: string; body: ReactNode; cover: ReactNode } {
  if (item.kind === 'sitting') {
    const { step } = item;
    return { label: 'Ton examen', title: step.registration.examTitle, to: step.to, action: step.action, body: step.text, cover: <ExamCover src={item.cover} /> };
  }
  if (item.kind === 'exam') {
    return { label: 'Un examen à tenter', title: item.exam.title, to: examPath(item.exam.slug), action: 'Voir l’examen', body: item.exam.summary, cover: <ExamCover src={item.exam.cover} /> };
  }
  const { course } = item;
  const started = Boolean(course.done);
  return {
    label: started ? 'Là où tu t’es arrêté' : 'Un cours pour commencer',
    title: course.title,
    to: coursePath(course.slug),
    action: started ? 'Continuer' : 'Voir le cours',
    body: started ? <CourseProgress done={course.done as number} lessons={course.lessons} /> : course.summary,
    cover: <CourseCover image={course.coverImage} className="h-full" />,
  };
}

/** The one thing to do next, first on the dashboard: a single card, its action always in the same place. */
export default function NextStep({ item }: { item: NextStepItem }) {
  const { label, title, to, action, body, cover } = describe(item);
  return (
    <section aria-label="Ta prochaine étape" className="flex min-w-0 flex-col gap-4 rounded-card border border-gold-400/40 bg-gold-400/[0.07] p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
      <div aria-hidden="true" className="hidden aspect-video w-44 shrink-0 overflow-hidden rounded-control bg-noir-900 sm:block xl:w-52">{cover}</div>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-gold-ink">{label}</p>
        <h2 className="mt-1 text-lg font-semibold leading-snug tracking-tight [overflow-wrap:anywhere] sm:text-xl">{title}</h2>
        <div className="mt-1.5 line-clamp-2 max-w-xl text-sm leading-relaxed text-t2">{body}</div>
      </div>
      <Button asChild className="w-full sm:w-auto"><Link to={to}>{action}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></Button>
    </section>
  );
}
