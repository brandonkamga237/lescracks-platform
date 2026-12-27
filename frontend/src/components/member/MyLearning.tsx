import { Link } from 'react-router-dom';
import { ChevronRight, GraduationCap, Medal } from '@/components/icons';

import CourseProgress from '@/components/course/CourseProgress';
import DashSection from '@/components/member/DashSection';
import type { ExamStep } from '@/hooks/useLearning';
import { plural } from '@/lib/courseTime';
import { durationLabel } from '@/lib/examSession';
import { coursePath, examPath } from '@/lib/slugs';
import { cn } from '@/lib/utils';
import type { CourseCardItem, ExamCardItem } from '@/services/types';

interface MyLearningProps {
  /** Under way, besides what the top of the page already points at. */
  exams: ExamStep[];
  courses: CourseCardItem[];
  /** Not started: they only fill the places left. */
  newCourses: CourseCardItem[];
  newExams: ExamCardItem[];
}

const LINES = 4;

/** Courses and exams as short lines: what is under way first, then what could come next. */
export default function MyLearning({ exams, courses, newCourses, newExams }: MyLearningProps) {
  const lines = [
    ...exams.map((step) => ({ key: `exam-${step.registration.examSlug}`, to: step.to, Icon: Medal, title: step.registration.examTitle, body: step.text })),
    ...courses.map((course) => ({ key: `course-${course.slug}`, to: coursePath(course.slug), Icon: GraduationCap, title: course.title, body: <CourseProgress done={course.done as number} lessons={course.lessons} /> })),
    ...newCourses.map((course) => ({ key: `course-${course.slug}`, to: coursePath(course.slug), Icon: GraduationCap, title: course.title, body: `Cours à découvrir, ${plural(course.lessons, 'leçon')}` })),
    ...newExams.map((exam) => ({ key: `exam-${exam.slug}`, to: examPath(exam.slug), Icon: Medal, title: exam.title, body: `Examen à tenter, ${durationLabel(exam.durationMinutes)}` })),
  ].slice(0, LINES);
  if (lines.length === 0) return null;

  return (
    <DashSection id="learning-title" title="Cours et examens" more={{ to: '/cours', label: 'Tous les cours' }}>
      <ul className={cn('grid gap-3', lines.length > 1 && 'sm:grid-cols-2')}>
        {lines.map(({ key, to, Icon, title, body }) => (
          <li key={key} className="min-w-0">
            <Link to={to} className="flex h-full items-center gap-3 rounded-card bg-card p-4 transition-colors hover:bg-tint/[0.08]">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-gold-400/10 text-gold-ink"><Icon className="h-5 w-5" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[15px] font-medium leading-snug tracking-tight">{title}</span>
                <span className="mt-1 block text-[13px] text-t3">{body}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-t4" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </DashSection>
  );
}
