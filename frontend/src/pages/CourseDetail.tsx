import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BookStack, Check, Clock } from '@/components/icons';

import SEO from '@/components/common/SEO';
import CourseCover from '@/components/course/CourseCover';
import CourseProgress from '@/components/course/CourseProgress';
import RateCourse from '@/components/course/RateCourse';
import SameTheme from '@/components/course/SameTheme';
import Stars from '@/components/course/Stars';
import DetailLayout from '@/components/layout/DetailLayout';
import { BackLink } from '@/components/ui/back-link';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { FactList } from '@/components/ui/fact-list';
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
      <Container className="pb-20 pt-4 lg:pt-8">
        <BackLink to="/cours">Tous les cours</BackLink>

        {request.loading && <Loading label="Chargement du cours…" className="space-y-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-24" /><Skeleton className="h-64" /></Loading>}
        {missing && <div><EmptyState title="Ce cours n’existe pas ou n’est plus publié." action={<Button asChild variant="secondary"><Link to="/cours">Voir les cours</Link></Button>} /></div>}
        {request.error && !missing && <div><ErrorState title="Ce cours est momentanément indisponible." message={request.error.message} onRetry={request.reload} /></div>}

        {course && (
          <DetailLayout asideLabel="Suivre ce cours"
            header={(
              <>
                <p className="flex items-center gap-2"><TypeTag kind="course">Cours</TypeTag>{course.theme && <span className="text-sm text-t3">{course.theme}</span>}</p>
                <h1 className="mt-3 text-2xl font-semibold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-4xl">{course.title}</h1>
                <p className="mt-3 max-w-2xl leading-relaxed text-t2">{course.summary}</p>
                <Stars rating={course.rating} className="mt-4 text-sm text-t2" />
              </>
            )}
            aside={(
              <>
                <CourseCover image={course.coverImage} className="aspect-video rounded-t-card" />
                <div className="space-y-5 p-5">
                  <FactList facts={[
                    { Icon: BookStack, label: 'Contenu', value: `${plural(course.lessons.length, 'leçon')}${questions > 0 ? ` et ${plural(questions, 'question')}` : ''}` },
                    { Icon: Clock, label: 'Durée', value: `${formatMinutes(minutes)} de lecture` },
                  ]} />
                  {mine && <CourseProgress done={done} lessons={course.lessons.length} />}
                  {start && <Button asChild className="w-full"><Link to={coursePath(course.slug, start)}>{course.resume ? 'Reprendre' : 'Commencer'}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></Button>}
                </div>
              </>
            )}>
              {course.prerequisites && (
                <p className="rounded-card bg-card mb-8 px-4 py-3 text-sm text-t2"><strong className="font-semibold text-t1">Avant de commencer : </strong>{course.prerequisites}</p>
              )}

              <h2 className="text-xl font-semibold tracking-tight">Au programme</h2>
              <ol className="-mx-3 mt-3 space-y-1">
                {course.lessons.map((lesson, index) => (
                  <li key={lesson.slug}>
                    <Link to={coursePath(course.slug, lesson.slug)} className="group flex min-h-16 items-center gap-4 rounded-card px-3 py-3 transition-colors hover:bg-tint/[0.05]">
                      <span aria-hidden="true" className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm tabular-nums', lesson.done ? 'bg-gold-400 text-black' : 'bg-tint/[0.07] text-t2')}>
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

              {course.tags.length > 0 && <p className="mt-6 flex flex-wrap gap-2 text-xs text-t3">{course.tags.map((tag) => <span key={tag} className="rounded-full bg-tint/[0.06] px-2.5 py-1">#{tag}</span>)}</p>}

              <RateCourse slug={course.slug} onRated={request.reload} className="mt-10" />

              {course.next && (
                <p className="mt-8 rounded-card bg-card p-4 text-sm text-t2">
                  La suite conseillée : <Link to={coursePath(course.next.slug)} className="font-medium text-gold-ink underline">{course.next.title}</Link>
                </p>
              )}

              <SameTheme categoryId={course.categoryId} />
          </DetailLayout>
        )}
      </Container>
    </article>
  );
}
