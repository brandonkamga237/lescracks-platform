import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookStack, Check, Clock, HelpCircle } from '@/components/icons';

import SEO from '@/components/common/SEO';
import CourseCover from '@/components/course/CourseCover';
import CourseProgress from '@/components/course/CourseProgress';
import SameTheme from '@/components/course/SameTheme';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { TypeTag } from '@/components/ui/type-tag';
import { useApi } from '@/hooks/useApi';
import { formatMinutes, plural } from '@/lib/courseTime';
import { coursePath } from '@/lib/slugs';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';

/** One course: what it promises and how long it takes, where the member stands, and its lessons in reading order, all open. */
export default function CourseDetail() {
  const { slug = '' } = useParams();
  const request = useApi((signal) => api.course(slug, signal), [slug], `course:${slug}`);
  const course = !request.loading && !request.error ? request.data : null;
  const missing = request.error?.status === 404;
  const done = course?.lessons.filter((lesson) => lesson.done).length ?? 0;
  const mine = course?.lessons.some((lesson) => lesson.done) ?? false;
  const start = course ? (course.resume ?? course.lessons[0]?.slug) : undefined;
  const minutes = course?.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0) ?? 0;
  const questions = course?.lessons.reduce((sum, lesson) => sum + lesson.questions, 0) ?? 0;

  return (
    <article>
      <SEO title={course?.title ?? (missing ? 'Cours introuvable' : 'Cours')} description={course?.summary ?? 'Les cours LesCracks.'} image={course?.coverImage || undefined} url={course ? coursePath(course.slug) : '/cours'} />
      <Container className="pb-24 pt-6 sm:pt-8">
        <Link to="/cours" className="inline-flex min-h-11 items-center gap-2 text-sm text-t3 transition-colors hover:text-t1"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Tous les cours</Link>

        {request.loading && <Loading label="Chargement du cours…" className="mt-6 space-y-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-24" /><Skeleton className="h-64" /></Loading>}
        {missing && <div className="mt-6"><EmptyState title="Ce cours n’existe pas ou n’est plus publié." action={<Button asChild variant="secondary"><Link to="/cours">Voir les cours</Link></Button>} /></div>}
        {request.error && !missing && <div className="mt-6"><ErrorState title="Ce cours est momentanément indisponible." message={request.error.message} onRetry={request.reload} /></div>}

        {course && (
          <>
            <header className="mt-4 grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
              <CourseCover image={course.coverImage} className="aspect-[16/8] rounded-card border border-line-soft lg:order-last lg:aspect-[4/3]" />
              <div className="min-w-0">
                <p className="flex items-center gap-2"><TypeTag kind="course">Cours</TypeTag>{course.theme && <span className="text-sm text-t3">{course.theme}</span>}</p>
                <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-4xl">{course.title}</h1>
                <p className="mt-3 max-w-2xl leading-relaxed text-t2">{course.summary}</p>

                <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-t3">
                  <li className="flex items-center gap-1.5"><BookStack className="h-4 w-4" aria-hidden="true" />{plural(course.lessons.length, 'leçon')}</li>
                  <li className="flex items-center gap-1.5"><Clock className="h-4 w-4" aria-hidden="true" />{formatMinutes(minutes)} de lecture</li>
                  {questions > 0 && <li className="flex items-center gap-1.5"><HelpCircle className="h-4 w-4" aria-hidden="true" />{plural(questions, 'question')}</li>}
                </ul>

                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                  {start && <Button asChild size="lg" className="w-full sm:w-auto"><Link to={coursePath(course.slug, start)}>{course.resume ? 'Reprendre' : 'Commencer'}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></Button>}
                  {mine && <div className="min-w-40 flex-1 sm:max-w-56"><CourseProgress done={done} lessons={course.lessons.length} /></div>}
                </div>
              </div>
            </header>

            <div className="mx-auto mt-10 max-w-[46rem] lg:mx-0">
              {course.prerequisites && (
                <p className="rounded-card border border-line-soft bg-card px-4 py-3 text-sm text-t2"><strong className="font-semibold text-t1">Avant de commencer : </strong>{course.prerequisites}</p>
              )}

              <h2 className="mt-8 text-lg font-semibold tracking-tight">Au programme</h2>
              <ol className="mt-3 border-t border-line">
                {course.lessons.map((lesson, index) => (
                  <li key={lesson.slug} className="border-b border-line">
                    <Link to={coursePath(course.slug, lesson.slug)} className="group flex min-h-16 items-center gap-4 py-3.5">
                      <span aria-hidden="true" className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full border text-sm tabular-nums', lesson.done ? 'border-gold-400 bg-gold-400 text-black' : 'border-line-strong text-t3')}>
                        {lesson.done ? <Check className="h-4 w-4" /> : index + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium tracking-tight transition-colors group-hover:text-gold-ink">{lesson.title}</span>
                        <span className="mt-0.5 block text-xs text-t4">
                          {formatMinutes(lesson.minutes)}{lesson.questions > 0 && ` · ${plural(lesson.questions, 'question')}`}{lesson.done && ' · terminée'}
                        </span>
                      </span>
                      {course.resume === lesson.slug
                        ? <span className="shrink-0 text-sm font-medium text-gold-ink">Reprendre</span>
                        : <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-t4 transition-transform group-hover:translate-x-0.5 group-hover:text-t1" />}
                    </Link>
                  </li>
                ))}
              </ol>

              {course.tags.length > 0 && <p className="mt-6 flex flex-wrap gap-2 text-xs text-t3">{course.tags.map((tag) => <span key={tag} className="rounded-full border border-line px-2.5 py-1">#{tag}</span>)}</p>}

              {course.next && (
                <p className="mt-8 rounded-card border border-line-soft bg-card p-4 text-sm text-t2">
                  La suite conseillée : <Link to={coursePath(course.next.slug)} className="font-medium text-gold-ink underline">{course.next.title}</Link>
                </p>
              )}

              <SameTheme categoryId={course.categoryId} />
            </div>
          </>
        )}
      </Container>
    </article>
  );
}
