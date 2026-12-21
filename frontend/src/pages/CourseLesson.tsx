import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from '@/components/icons';

import SEO from '@/components/common/SEO';
import ArticleComments from '@/components/community/ArticleComments';
import SameTheme from '@/components/course/SameTheme';
import QuestionCard from '@/components/course/QuestionCard';
import { QuestionRefContext } from '@/components/editor/questionRefContext';
import RichText from '@/components/editor/RichText';
import VideoPlayer from '@/components/media/VideoPlayer';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { TypeTag } from '@/components/ui/type-tag';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { kindLabel } from '@/lib/courseLessons';
import { coursePath } from '@/lib/slugs';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';

/** One lesson: its video or objective, its page with the questions in place, and the way on. */
export default function CourseLesson() {
  const { slug = '', lessonSlug = '' } = useParams();
  const navigate = useNavigate();
  const { isSignedIn } = useSession();
  const request = useApi((signal) => api.courseLesson(slug, lessonSlug, signal), [slug, lessonSlug]);
  const lesson = request.data && request.data.slug === lessonSlug && request.data.courseSlug === slug ? request.data : null;
  const missing = request.error?.status === 404;
  const [finishing, setFinishing] = useState(false);
  const [failure, setFailure] = useState('');

  const renderQuestion = useCallback((key: string) => {
    const question = lesson?.questions.find((item) => item.key === key);
    return question ? <QuestionCard question={question} onCorrect={request.reload} /> : null;
  }, [lesson, request.reload]);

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
      <Container className="pb-24 pt-8 sm:pt-10">
        <Link to={coursePath(slug)} className="inline-flex min-h-11 items-center gap-2 text-sm text-t3 transition-colors hover:text-t1"><ArrowLeft className="h-4 w-4" aria-hidden="true" />{lesson?.courseTitle ?? 'Le cours'}</Link>

        {request.loading && !lesson && <Loading label="Chargement de la leçon…" className="mt-6 space-y-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-64" /></Loading>}
        {missing && <div className="mt-6"><EmptyState title="Cette leçon n’existe pas." action={<Button asChild variant="secondary"><Link to={coursePath(slug)}>Voir le cours</Link></Button>} /></div>}
        {request.error && !missing && <div className="mt-6"><ErrorState title="Cette leçon est momentanément indisponible." message={request.error.message} onRetry={request.reload} /></div>}

        {lesson && (
          <div className="mx-auto mt-6 max-w-[46rem]">
            <p className="flex items-center gap-2"><TypeTag kind="course">{kindLabel(lesson.kind)}</TypeTag>{lesson.done && <span className="text-sm text-gold-ink">Terminée</span>}</p>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{lesson.title}</h1>

            {lesson.kind === 'VIDEO' && lesson.videoUrl && <div className="mt-6"><VideoPlayer url={lesson.videoUrl} title={lesson.title} /></div>}
            {lesson.kind === 'EXERCISE' && lesson.objective && <p className="mt-6 rounded-card border border-line px-4 py-3 text-t2"><strong className="text-t1">Objectif : </strong>{lesson.objective}</p>}

            <QuestionRefContext.Provider value={renderQuestion}>
              <RichText value={lesson.body} className="mt-6" />
            </QuestionRefContext.Provider>

            {failure && <p role="alert" className="mt-6 rounded-card border border-error/40 p-4 text-sm text-t1">{failure}</p>}

            <nav aria-label="Navigation du cours" className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
              {lesson.previous
                ? <Button asChild variant="quiet"><Link to={coursePath(slug, lesson.previous.slug)}><ArrowLeft className="h-4 w-4" aria-hidden="true" />{lesson.previous.title}</Link></Button>
                : <span />}
              {canFinish
                ? <Button type="button" disabled={finishing} onClick={() => void finish()}>{lesson.next ? 'Terminer et continuer' : 'Terminer la leçon'}</Button>
                : lesson.next
                  ? <Button asChild variant={lesson.done || lesson.questions.length === 0 ? 'primary' : 'secondary'}><Link to={coursePath(slug, lesson.next.slug)}>Leçon suivante<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></Button>
                  : <Button asChild variant="secondary"><Link to={coursePath(slug)}>Retour au cours</Link></Button>}
            </nav>

            <SameTheme categoryId={lesson.categoryId} />

            <ArticleComments kind="lesson" resourceId={lesson.id} returnPath={coursePath(slug, lessonSlug)} articleSlug={`${slug}/${lesson.slug}`} />
          </div>
        )}
      </Container>
    </article>
  );
}
