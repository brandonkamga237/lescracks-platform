import CourseCard from '@/components/course/CourseCard';
import { useApi } from '@/hooks/useApi';
import { api } from '@/services/api';

const SHOWN = 2;

interface RelatedCoursesProps {
  categoryId: number;
}

/** The courses filed under the theme of an article or a tutorial; nothing while there is none. */
export default function RelatedCourses({ categoryId }: RelatedCoursesProps) {
  const related = useApi((signal) => api.courses({ categoryId, size: SHOWN }, signal), [categoryId], `related-courses:${categoryId}`);

  const courses = related.data?.courses.content ?? [];
  if (courses.length === 0) return null;
  return (
    <section aria-labelledby="related-courses-title" className="mt-14 max-w-[46rem]">
      <h2 id="related-courses-title" className="text-xl font-semibold tracking-tight text-t1">Pour aller plus loin, en cours</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {courses.map((course) => <li key={course.slug}><CourseCard course={course} /></li>)}
      </ul>
    </section>
  );
}
