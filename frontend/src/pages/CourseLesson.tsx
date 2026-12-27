import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronDown, Clock, HelpCircle } from '@/components/icons';

import SEO from '@/components/common/SEO';
import ArticleComments from '@/components/community/ArticleComments';
import CourseOutline from '@/components/course/CourseOutline';
import CourseProgress from '@/components/course/CourseProgress';
import QuestionCard from '@/components/course/QuestionCard';
import RateCourse from '@/components/course/RateCourse';
import SameTheme from '@/components/course/SameTheme';
import { QuestionRefContext } from '@/components/editor/questionRefContext';
import RichText from '@/components/editor/RichText';
import { BackLink } from '@/components/ui/back-link';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { useReadingSection } from '@/hooks/useReadingSection';
import { useSession } from '@/hooks/useSession';
import { useLessonView } from '@/hooks/useLessonView';
import { formatMinutes, plural } from '@/lib/courseTime';
import { lessonSections, levelHeadings } from '@/lib/lessonSections';
import { coursePath } from '@/lib/slugs';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';

/** One lesson: a page written like an article, with its questions in place, the course around it and the way on. */
export default function CourseLesson() {
  const { slug = '', lessonSlug = '' } = useParams();
  const navigate = useNavigate();
  const { isSignedIn } = useSession();
  const request = useApi((signal) => api.courseLesson(slug, lessonSlug, signal), [slug, lessonSlug]);
  // The same call as the course page, so the outline is there without a second wait when the reader comes from it.
  const outline = useApi((signal) => api.course(slug, signal), [slug], `course:${slug}`);
  const lesson = request.data && request.data.slug === lessonSlug && request.data.courseSlug === slug ? request.data : null;
  const missing = request.error?.status === 404;
  const [finishing, setFinishing] = useState(false);
  const [failure, setFailure] = useState('');

  const lines = !outline.loading && !outline.error ? outline.data?.lessons ?? [] : [];
  const position = lines.findIndex((line) => line.slug === lessonSlug);
  const line = position >= 0 ? lines[position] : null;
  const done = lines.filter((item) => item.done).length;

  const body = useMemo(() => levelHeadings(lesson?.body ?? ''), [lesson?.body]);
  const sections = useMemo(() => lessonSections(body), [body]);
  const section = useReadingSection(sections);

  const renderQuestion = useCallback((key: string) => {
    const question = lesson?.questions.find((item) => item.key === key);
    return question ? <QuestionCard question={question} onCorrect={() => { request.reload(); outline.reload(); }} /> : null;
  }, [lesson, request.reload, outline.reload]);

  useLessonView(lesson?.id);

  async function finish() {
    if (!lesson) return;
    setFinishing(true);
    setFailure('');
    try {
      await api.finishCourseLesson(slug, lessonSlug);
      navigate(lesson.next ? coursePath(slug, lesson.next.slug) : coursePath(slug));
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'La leçon n’a pas pu être terminée. Réessaie.');
    } finally {
      setFinishing(false);
    }
  }

  const canFinish = Boolean(lesson) && isSignedIn && lesson!.questions.length === 0 && !lesson!.done;

  return (
    <article>
      <SEO title={lesson ? `${lesson.title} · ${lesson.courseTitle}` : missing ? 'Leçon introuvable' : 'Leçon'} description={lesson?.objective || 'Une leçon des cours LesCracks.'} url={coursePath(slug, lessonSlug)} />
      <Container className="pb-24 pt-4 lg:pt-8">
        <BackLink to={coursePath(slug)}>{lesson?.courseTitle ?? 'Le cours'}</BackLink>

        {request.loading && !lesson && <Loading label="Chargement de la leçon…" className="mt-6 space-y-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-64" /></Loading>}
        {missing && <div className="mt-6"><EmptyState title="Cette leçon n’existe pas." action={<Button asChild variant="secondary"><Link to={coursePath(slug)}>Voir le cours</Link></Button>} /></div>}
        {request.error && !missing && <div className="mt-6"><ErrorState title="Cette leçon est momentanément indisponible." message={request.error.message} onRetry={request.reload} /></div>}

        {lesson && (
          <div className="grid gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
            {lines.length > 0 && (
              <details className="rounded-card bg-card lg:hidden">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm">
                  <span className="font-medium">Leçon {position + 1} sur {lines.length}</span>
                  <span className="flex items-center gap-2 text-t3">{done} terminée{done > 1 ? 's' : ''}<ChevronDown className="h-4 w-4" aria-hidden="true" /></span>
                </summary>
                <div className="p-2 pt-0"><CourseOutline courseSlug={slug} lessons={lines} current={lessonSlug} sections={sections} section={section} /></div>
              </details>
            )}

            <div className="min-w-0 max-w-[46rem]">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-t3">
                {position >= 0 && <span className="hidden font-medium text-gold-ink lg:inline">Leçon {position + 1} sur {lines.length}</span>}
                {line && <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden="true" />{formatMinutes(line.minutes)}</span>}
                {lesson.questions.length > 0 && <span className="flex items-center gap-1"><HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />{plural(lesson.questions.length, 'question')}</span>}
                {lesson.done && <span className="text-gold-ink">Terminée</span>}
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-4xl">{lesson.title}</h1>
              {lesson.objective && <p className="mt-4 text-lg leading-relaxed text-t2">{lesson.objective}</p>}

              <QuestionRefContext.Provider value={renderQuestion}>
                <RichText value={body} className="lesson-text mt-10" />
              </QuestionRefContext.Provider>

              {failure && <p role="alert" className="mt-6 rounded-card bg-error/10 p-4 text-sm text-t1">{failure}</p>}

              <nav aria-label="Navigation du cours" className="mt-16 grid gap-4 sm:grid-cols-2">
                {lesson.previous
                  ? (
                    <Link to={coursePath(slug, lesson.previous.slug)} className="group rounded-card bg-card p-4 transition-colors hover:bg-tint/[0.08]">
                      <span className="flex items-center gap-1.5 text-xs text-t4"><ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />Précédente</span>
                      <span className="mt-1 block font-medium leading-snug transition-colors group-hover:text-gold-ink">{lesson.previous.title}</span>
                    </Link>
                  )
                  : <span className="hidden sm:block" />}
                {canFinish
                  ? (
                    <div className="flex flex-col justify-center rounded-card bg-gold-400/10 p-4">
                      <Button type="button" size="lg" disabled={finishing} onClick={() => void finish()}>{lesson.next ? 'Terminer et continuer' : 'Terminer la leçon'}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Button>
                      {lesson.next && <span className="mt-2 text-center text-xs text-t3">Suivante : {lesson.next.title}</span>}
                    </div>
                  )
                  : lesson.next
                    ? (
                      <Link to={coursePath(slug, lesson.next.slug)} className={`group rounded-card p-4 text-right transition-colors ${lesson.done || lesson.questions.length === 0 ? 'bg-gold-400/10 hover:bg-gold-400/20' : 'bg-card hover:bg-tint/[0.08]'}`}>
                        <span className="flex items-center justify-end gap-1.5 text-xs text-t4">Suivante<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></span>
                        <span className="mt-1 block font-medium leading-snug transition-colors group-hover:text-gold-ink">{lesson.next.title}</span>
                      </Link>
                    )
                    : (
                      <Link to={coursePath(slug)} className="group rounded-card bg-card p-4 text-right transition-colors hover:bg-tint/[0.08]">
                        <span className="text-xs text-t4">Fin du cours</span>
                        <span className="mt-1 block font-medium leading-snug transition-colors group-hover:text-gold-ink">Retour au cours</span>
                      </Link>
                    )}
              </nav>

              {!lesson.next && <RateCourse key={String(lesson.done)} slug={slug} onRated={outline.reload} className="mt-10" />}

              <SameTheme categoryId={lesson.categoryId} />

              <ArticleComments kind="lesson" resourceId={lesson.id} returnPath={coursePath(slug, lessonSlug)} articleSlug={`${slug}/${lesson.slug}`} />
            </div>

            {lines.length > 0 && (
              <aside aria-label="Sommaire du cours" className="hidden lg:block">
                <div className="sticky top-6 max-h-[calc(100dvh-3rem)] overflow-y-auto [scrollbar-width:thin]">
                  <p className="px-2.5 text-sm font-semibold tracking-tight">{lesson.courseTitle}</p>
                  {isSignedIn && done > 0 && <div className="mt-3 px-2.5"><CourseProgress done={done} lessons={lines.length} /></div>}
                  <div className="mt-3"><CourseOutline courseSlug={slug} lessons={lines} current={lessonSlug} sections={sections} section={section} /></div>
                </div>
              </aside>
            )}
          </div>
        )}
      </Container>
    </article>
  );
}
