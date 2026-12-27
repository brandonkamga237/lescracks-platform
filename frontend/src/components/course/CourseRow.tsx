import CatalogRow from '@/components/catalog/CatalogRow';
import CourseCover from '@/components/course/CourseCover';
import CourseProgress from '@/components/course/CourseProgress';
import Stars from '@/components/course/Stars';
import { plural } from '@/lib/courseTime';
import { coursePath } from '@/lib/slugs';
import type { CourseCardItem } from '@/services/types';

interface CourseRowProps {
  course: CourseCardItem;
  /** Says « Cours » above the title, for a list that mixes kinds. */
  mixed?: boolean;
}

/** A course in a list: what it teaches, how many lessons, and for a member how far they got. */
export default function CourseRow({ course, mixed = false }: CourseRowProps) {
  const started = course.done !== null && course.done > 0;
  return (
    <CatalogRow to={coursePath(course.slug)} title={course.title} summary={course.summary}
      label={mixed ? ['Cours', course.theme].filter(Boolean).join(' · ') : course.theme}
      cover={<CourseCover image={course.coverImage} className="h-full" />}
      progress={started && <CourseProgress done={course.done as number} lessons={course.lessons} />}
      facts={<><Stars rating={course.rating} />{!started && <span className="tabular-nums">{plural(course.lessons, 'leçon')}</span>}</>} />
  );
}
