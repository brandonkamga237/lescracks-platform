import { Link } from 'react-router-dom';

import CourseProgress from '@/components/course/CourseProgress';
import { Check } from '@/components/icons';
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
  /** Show the member's progress above the list: false for a visitor, who has none. */
  progress?: boolean;
}

/** The lessons of a course as a list a reader can jump through: where they are, what they finished. */
export default function CourseOutline({ courseSlug, lessons, current = null, progress = false }: CourseOutlineProps) {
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
                className={cn('flex min-h-11 items-center gap-3 rounded-control px-2.5 py-2 text-sm transition-colors', here ? 'bg-gold-400/[0.1] text-t1' : 'text-t2 hover:bg-tint/[0.05] hover:text-t1')}>
                <span aria-hidden="true" className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[11px] tabular-nums', lesson.done ? 'border-gold-400 bg-gold-400 text-black' : here ? 'border-gold-400 text-gold-ink' : 'border-line-strong text-t3')}>
                  {lesson.done ? <Check className="h-3.5 w-3.5" /> : index + 1}
                </span>
                <span className={cn('min-w-0 flex-1 leading-snug', here && 'font-medium')}>{lesson.title}</span>
                {lesson.done && <span className="sr-only">Terminée</span>}
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
