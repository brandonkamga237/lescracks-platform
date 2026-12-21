import { useState } from 'react';
import { Link } from 'react-router-dom';

import CourseProgress from '@/components/course/CourseProgress';
import { TypeTag } from '@/components/ui/type-tag';
import { coursePath } from '@/lib/slugs';
import type { CourseCardItem } from '@/services/types';

interface CourseCardProps {
  course: CourseCardItem;
}

/** A course in the catalogue: its cover, what it promises, how many lessons, and for a member how far they got. */
export default function CourseCard({ course }: CourseCardProps) {
  const [broken, setBroken] = useState(false);
  return (
    <Link to={coursePath(course.slug)} className="group flex h-full flex-col overflow-hidden rounded-card border border-line-soft bg-card transition-colors duration-200 hover:border-gold-400/40">
      <div className="relative aspect-[16/9] shrink-0 overflow-hidden bg-noir-900">
        {course.coverImage && !broken
          ? <img src={course.coverImage} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} className="h-full w-full object-cover" />
          : <div aria-hidden="true" className="dots absolute inset-0 bg-cover-lavender" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <h3 className="line-clamp-2 text-[17px] font-semibold leading-snug tracking-tight transition-colors group-hover:text-gold-ink">{course.title}</h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-t3">{course.summary}</p>
        <div aria-hidden="true" className="min-h-4 flex-1" />
        {course.done !== null && course.done > 0 && <div className="mb-3"><CourseProgress done={course.done} lessons={course.lessons} /></div>}
        <p className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line-soft pt-3">
          <span className="flex min-w-0 items-center gap-2">
            <TypeTag kind="course">Cours</TypeTag>
            {course.theme && <span className="truncate text-xs text-t3">{course.theme}</span>}
          </span>
          <span className="text-xs tabular-nums text-t4">{course.lessons} leçon{course.lessons > 1 ? 's' : ''}</span>
        </p>
      </div>
    </Link>
  );
}
