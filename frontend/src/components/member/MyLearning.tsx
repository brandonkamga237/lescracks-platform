import { Link } from 'react-router-dom';
import { ChevronRight, GraduationCap, Medal } from '@/components/icons';

import CourseProgress from '@/components/course/CourseProgress';
import DashSection from '@/components/member/DashSection';
import type { ExamStep } from '@/hooks/useLearning';
import { coursePath } from '@/lib/slugs';
import type { CourseCardItem } from '@/services/types';

interface MyLearningProps {
  exams: ExamStep[];
  courses: CourseCardItem[];
}

/** What else the member can resume once the top card has taken the first thing under way. */
export default function MyLearning({ exams, courses }: MyLearningProps) {
  const lines = [
    ...exams.map((step) => ({ key: `exam-${step.registration.examSlug}`, to: step.to, Icon: Medal, title: step.registration.examTitle, body: step.text })),
    ...courses.map((course) => ({ key: `course-${course.slug}`, to: coursePath(course.slug), Icon: GraduationCap, title: course.title, body: <CourseProgress done={course.done as number} lessons={course.lessons} /> })),
  ].slice(0, 3);
  if (lines.length === 0) return null;

  return (
    <DashSection id="learning-title" title="Aussi en cours">
      <ul className="space-y-3">
        {lines.map(({ key, to, Icon, title, body }) => (
          <li key={key}>
            <Link to={to} className="group flex items-center gap-4 rounded-card bg-card p-4 transition-colors hover:bg-tint/[0.08] sm:p-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-gold-400/10 text-gold-ink"><Icon className="h-5 w-5" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium tracking-tight">{title}</span>
                <span className="mt-1.5 block max-w-md text-sm text-t3">{body}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-t4" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </DashSection>
  );
}
