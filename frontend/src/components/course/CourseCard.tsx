import { Link } from 'react-router-dom';

import CourseCover from '@/components/course/CourseCover';
import CourseProgress from '@/components/course/CourseProgress';
import { ArrowRight } from '@/components/icons';
import { TypeTag } from '@/components/ui/type-tag';
import { plural } from '@/lib/courseTime';
import { coursePath } from '@/lib/slugs';
import type { CourseCardItem } from '@/services/types';

interface CourseCardProps {
  course: CourseCardItem;
}

/** A course in the catalogue: its cover, what it promises, how many lessons, and for a member how far they got. */
export default function CourseCard({ course }: CourseCardProps) {
  return (
    <Link to={coursePath(course.slug)} className="group flex h-full flex-col overflow-hidden rounded-card border border-line-soft bg-card transition-colors duration-200 hover:border-gold-400/40">
      <div className="relative">
        <CourseCover image={course.coverImage} className="aspect-[16/9] shrink-0" />
        <TypeTag kind="course" className="absolute left-3 top-3 bg-noir-950/80 backdrop-blur">Cours</TypeTag>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        {course.theme && <p className="text-xs text-t3">{course.theme}</p>}
        <h3 className="mt-1 line-clamp-2 text-[17px] font-semibold leading-snug tracking-tight transition-colors group-hover:text-gold-ink">{course.title}</h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-t3">{course.summary}</p>
        <div aria-hidden="true" className="min-h-4 flex-1" />
        {course.done !== null && course.done > 0 && <div className="mb-3"><CourseProgress done={course.done} lessons={course.lessons} /></div>}
        <p className="mt-auto flex items-center justify-between border-t border-line-soft pt-3 text-xs">
          <span className="tabular-nums text-t4">{plural(course.lessons, 'leçon')}</span>
          <span className="inline-flex items-center gap-1 font-medium text-gold-ink">{course.done ? 'Continuer' : 'Voir le cours'}<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
        </p>
      </div>
    </Link>
  );
}
