import { Link } from 'react-router-dom';

import CourseProgress from '@/components/course/CourseProgress';
import { Check } from '@/components/icons';
import type { LessonSection } from '@/lib/lessonSections';
import { coursePath } from '@/lib/slugs';
import { cn } from '@/lib/utils';

export interface OutlineLesson {
  slug: string;
  title: string;
  done: boolean;
}

interface CourseOutlineProps {
  courseSlug: string;
  lessons: OutlineLesson[];
  /** The lesson being read; null on the course page. */
  current?: string | null;
  /** The sections of the lesson being read, listed under its title. */
  sections?: LessonSection[];
  /** The section on screen. */
  section?: string | null;
  /** Show the member's progress above the list: false for a visitor, who has none. */
  progress?: boolean;
}

/** The lessons of a course as a list a reader can jump through: where they are, what they finished. */
export default function CourseOutline({ courseSlug, lessons, current = null, sections = [], section = null, progress = false }: CourseOutlineProps) {
  const done = lessons.filter((lesson) => lesson.done).length;
  return (
    <div>
      {progress && done > 0 && <div className="mb-4"><CourseProgress done={done} lessons={lessons.length} /></div>}
      <ol className="space-y-0.5">
        {lessons.map((lesson, index) => {
          const here = lesson.slug === current;
          return (
            <li key={lesson.slug}>
              <Link to={coursePath(courseSlug, lesson.slug)} aria-current={here ? 'page' : undefined}
                className={cn('flex min-h-11 items-center gap-3 rounded-control px-2.5 py-2 text-sm transition-colors', here ? 'bg-tint/[0.07] font-medium text-t1' : 'text-t2 hover:bg-tint/[0.05] hover:text-t1')}>
                <span aria-hidden="true" className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] tabular-nums', lesson.done ? 'bg-gold-400 text-black' : here ? 'bg-gold-400/20 text-gold-ink' : 'bg-tint/[0.07] text-t3')}>
                  {lesson.done ? <Check className="h-3.5 w-3.5" /> : index + 1}
                </span>
                <span className={cn('min-w-0 flex-1 leading-snug', here && 'font-medium')}>{lesson.title}</span>
                {lesson.done && <span className="sr-only">Terminée</span>}
              </Link>
              {here && sections.length > 1 && (
                <ul aria-label="Dans cette leçon" className="mb-2 ml-[2.875rem]">
                  {sections.map(({ id, title }) => (
                    <li key={id}>
                      <a href={`#${id}`} aria-current={id === section ? 'location' : undefined}
                        className={cn('block py-1.5 pr-2 text-[0.8125rem] leading-snug transition-colors', id === section ? 'font-medium text-gold-ink' : 'text-t3 hover:text-t1')}>{title}</a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
