import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GraduationCap, Medal } from '@/components/icons';

import CourseProgress from '@/components/course/CourseProgress';
import DashSection from '@/components/member/DashSection';
import { RowsLoading } from '@/components/ui/skeleton';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { api } from '@/services/api';
import type { ExamRegistration } from '@/services/types';

const COURSES_SHOWN = 2;
const dayFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });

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

/** What the member can resume: a sitting in progress or an open access first, then the courses they started. */
function examLine(registration: ExamRegistration, now: number) {
  const to = `/examens/${encodeURIComponent(registration.examSlug)}`;
  if (registration.status === 'SITTING') return { to: `${to}/epreuve`, text: 'Ton épreuve est commencée : le décompte continue.', action: 'Reprendre' };
  if (registration.status === 'OPEN') {
    if (registration.opensAt && now < Date.parse(registration.opensAt)) return { to, text: `Ta prochaine tentative s’ouvre le ${dayFormat.format(new Date(registration.opensAt))}.`, action: 'Voir' };
    return { to, text: 'Ton accès est ouvert. Démarre quand tu es prêt.', action: 'Ouvrir' };
  }
  if (registration.status === 'PENDING') return { to, text: 'Ton inscription est à l’examen de l’équipe.', action: 'Voir' };
  return null;
}

/** The dashboard's first block: where the member left off in the courses and the exams. Nothing at all when there is nothing to resume. */
interface MyLearningProps {
  className?: string;
}

export default function MyLearning({ className }: MyLearningProps) {
  const { user } = useSession();
  const [now] = useState(() => Date.now());
  const courses = useApi((signal) => api.courses({ size: 50 }, signal), [], `my-courses:${user?.id}`);
  const exams = useApi((signal) => api.myExamRegistrations(signal), [], `my-exams:${user?.id}`);

  const started = (courses.data?.courses.content ?? [])
    .filter((course) => course.done !== null && course.done > 0 && course.done < course.lessons)
    .slice(0, COURSES_SHOWN);
  const sittings = (exams.data ?? []).map((registration) => ({ registration, line: examLine(registration, now) }))
    .filter((entry): entry is { registration: ExamRegistration; line: NonNullable<ReturnType<typeof examLine>> } => entry.line !== null);

  const loading = (courses.loading && !courses.data) || (exams.loading && !exams.data);
  if (!loading && started.length === 0 && sittings.length === 0) return null;

  return (
    <DashSection id="learning-title" title="Reprendre" more={{ to: '/cours', label: 'Cours' }} className={className}>
      {loading ? <RowsLoading rows={1} label="Chargement de ton parcours…" /> : (
        <ul className="border-t border-line">
          {sittings.map(({ registration, line }) => (
            <LearningLine key={registration.examSlug} to={line.to} icon={<Medal className="h-5 w-5" aria-hidden="true" />} title={registration.examTitle} action={line.action}>
              {line.text}
            </LearningLine>
          ))}
          {started.map((course) => (
            <LearningLine key={course.slug} to={`/cours/${course.slug}`} icon={<GraduationCap className="h-5 w-5" aria-hidden="true" />} title={course.title} action="Continuer">
              <CourseProgress done={course.done as number} lessons={course.lessons} />
            </LearningLine>
          ))}
        </ul>
      )}
    </DashSection>
  );
}
