import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GraduationCap, Medal } from '@/components/icons';

import CourseProgress from '@/components/course/CourseProgress';
import DashSection from '@/components/member/DashSection';
import { RowsLoading } from '@/components/ui/skeleton';
import type { Learning } from '@/hooks/useLearning';

interface LearningLineProps {
  to: string;
  icon: ReactNode;
  title: string;
  children: ReactNode;
  action: string;
}

function LearningLine({ to, icon, title, children, action }: LearningLineProps) {
  return (
    <li className="border-b border-line">
      <Link to={to} className="group flex items-center gap-4 py-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-gold-400/10 text-gold-ink">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-medium tracking-tight group-hover:text-gold-ink">{title}</span>
          <span className="mt-1 block text-sm text-t3">{children}</span>
        </span>
        <span className="hidden shrink-0 items-center gap-1 text-sm font-medium text-gold-ink sm:inline-flex">{action}<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
        <ArrowRight className="h-5 w-5 shrink-0 text-t4 sm:hidden" aria-hidden="true" />
      </Link>
    </li>
  );
}

interface MyLearningProps {
  learning: Learning;
  /** How many lines the hero above already shows: they are not repeated here. */
  skip?: number;
  className?: string;
}

/** What else the member can resume once the hero has taken the first line; nothing at all when nothing is left. */
export default function MyLearning({ learning, skip = 0, className }: MyLearningProps) {
  const lines = [
    ...learning.exams.map((step) => ({ key: `exam-${step.registration.examSlug}`, step, course: null })),
    ...learning.courses.map((course) => ({ key: `course-${course.slug}`, step: null, course })),
  ].slice(skip, skip + 3);
  if (!learning.loading && lines.length === 0) return null;

  return (
    <DashSection id="learning-title" title="Aussi en cours" more={{ to: '/cours', label: 'Cours' }} className={className}>
      {learning.loading ? <RowsLoading rows={1} label="Chargement de ton parcours…" /> : (
        <ul className="border-t border-line">
          {lines.map(({ key, step, course }) => step ? (
            <LearningLine key={key} to={step.to} icon={<Medal className="h-5 w-5" aria-hidden="true" />} title={step.registration.examTitle} action={step.action}>{step.text}</LearningLine>
          ) : (
            <LearningLine key={key} to={`/cours/${course.slug}`} icon={<GraduationCap className="h-5 w-5" aria-hidden="true" />} title={course.title} action="Continuer">
              <CourseProgress done={course.done as number} lessons={course.lessons} />
            </LearningLine>
          ))}
        </ul>
      )}
    </DashSection>
  );
}
