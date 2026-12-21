import SameTheme from '@/components/course/SameTheme';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check } from '@/components/icons';

import SEO from '@/components/common/SEO';
import CourseProgress from '@/components/course/CourseProgress';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { TypeTag } from '@/components/ui/type-tag';
import { useApi } from '@/hooks/useApi';
import { kindLabel } from '@/lib/courseLessons';
import { coursePath } from '@/lib/slugs';
import { api } from '@/services/api';

/** One course: what it promises, where the member stands, and its lessons in reading order, all open. */
export default function CourseDetail() {
  const { slug = '' } = useParams();
  const request = useApi((signal) => api.course(slug, signal), [slug], `course:${slug}`);
  const course = !request.loading && !request.error ? request.data : null;
  const missing = request.error?.status === 404;
  const done = course?.lessons.filter((lesson) => lesson.done).length ?? 0;
  const mine = course?.lessons.some((lesson) => lesson.done) ?? false;
  const start = course ? (course.resume ?? course.lessons[0]?.slug) : undefined;

  return (
    <article>
      <SEO title={course?.title ?? (missing ? 'Cours introuvable' : 'Cours')} description={course?.summary ?? 'Les cours LesCracks.'} image={course?.coverImage || undefined} url={course ? coursePath(course.slug) : '/cours'} />
      <Container className="pb-24 pt-8 sm:pt-10">
        <Link to="/cours" className="inline-flex min-h-11 items-center gap-2 text-sm text-t3 transition-colors hover:text-t1"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Tous les cours</Link>

        {request.loading && <Loading label="Chargement du cours…" className="mt-6 space-y-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-24" /><Skeleton className="h-64" /></Loading>}
        {missing && <div className="mt-6"><EmptyState title="Ce cours n’existe pas ou n’est plus publié." action={<Button asChild variant="secondary"><Link to="/cours">Voir les cours</Link></Button>} /></div>}
        {request.error && !missing && <div className="mt-6"><ErrorState title="Ce cours est momentanément indisponible." message={request.error.message} onRetry={request.reload} /></div>}

        {course && (
          <div className="mx-auto mt-6 max-w-[46rem]">
            <p className="flex items-center gap-2"><TypeTag kind="course">Cours</TypeTag>{course.theme && <span className="text-sm text-t3">{course.theme}</span>}</p>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{course.title}</h1>
            <p className="mt-3 leading-relaxed text-t2">{course.summary}</p>
            {course.prerequisites && <p className="mt-3 text-sm text-t3"><strong className="font-semibold text-t2">Avant de commencer : </strong>{course.prerequisites}</p>}
            {course.tags.length > 0 && <p className="mt-3 flex flex-wrap gap-2 text-xs text-t3">{course.tags.map((tag) => <span key={tag} className="rounded-full border border-line px-2.5 py-1">#{tag}</span>)}</p>}

            {mine && <div className="mt-6"><CourseProgress done={done} lessons={course.lessons.length} /></div>}
            {start && <Button asChild size="lg" className="mt-6 w-full sm:w-auto"><Link to={coursePath(course.slug, start)}>{course.resume ? 'Reprendre' : 'Commencer'}</Link></Button>}

            <h2 className="mt-10 text-sm font-semibold text-t3">Les leçons</h2>
            <ol className="mt-3 border-t border-line">
              {course.lessons.map((lesson, index) => (
                <li key={lesson.slug} className="border-b border-line">
                  <Link to={coursePath(course.slug, lesson.slug)} className="group flex min-h-14 items-center gap-4 py-3">
                    <span aria-hidden="true" className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs tabular-nums ${lesson.done ? 'border-gold-400 bg-gold-400 text-black' : 'border-line-strong text-t3'}`}>
                      {lesson.done ? <Check className="h-4 w-4" /> : index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium tracking-tight transition-colors group-hover:text-gold-ink">{lesson.title}</span>
                      <span className="block text-xs text-t4">{kindLabel(lesson.kind)}{lesson.done && ' · terminée'}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>

            {course.next && (
              <p className="mt-10 rounded-card border border-line-soft bg-card p-4 text-sm text-t2">
                La suite conseillée : <Link to={coursePath(course.next.slug)} className="font-medium text-gold-ink underline">{course.next.title}</Link>
              </p>
            )}

            <SameTheme categoryId={course.categoryId} />
          </div>
        )}
      </Container>
    </article>
  );
}
