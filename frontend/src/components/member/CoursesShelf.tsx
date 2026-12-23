import CourseCard from '@/components/course/CourseCard';
import PromoShelf from '@/components/member/PromoShelf';
import type { CourseCardItem } from '@/services/types';

interface CoursesShelfProps {
  courses: CourseCardItem[];
  className?: string;
}

/** The courses the member has not started: where to learn next, finished and started ones left out. */
export default function CoursesShelf({ courses, className }: CoursesShelfProps) {
  const fresh = courses.filter((course) => !course.done).slice(0, 4);
  return (
    <PromoShelf id="courses-shelf-title" title="Apprends pas à pas" more={{ to: '/cours', label: 'Cours' }} className={className}>
      {fresh.map((course) => <CourseCard key={course.slug} course={course} />)}
    </PromoShelf>
  );
}
