import { useState } from 'react';
import { Link } from 'react-router-dom';

import SEO from '@/components/common/SEO';
import QuestionCard from '@/components/course/QuestionCard';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { SpaceHeader } from '@/components/ui/space-header';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { coursePath } from '@/lib/slugs';
import { api } from '@/services/api';

/** The review: the questions a member answered come back one by one, at growing intervals, in short sittings. */
export default function CourseReview() {
  const { isSignedIn, signIn } = useSession();
  const session = useApi((signal) => (isSignedIn ? api.review(signal) : Promise.resolve(null)), [isSignedIn]);
  const [at, setAt] = useState(0);
  const [right, setRight] = useState(0);
  const [settled, setSettled] = useState(false);
  const questions = session.data?.questions ?? [];
  const current = questions[at];
  const finished = Boolean(session.data) && at >= questions.length;

  function next() {
    setAt((value) => value + 1);
    setSettled(false);
  }

  function again() {
    setAt(0);
    setRight(0);
    setSettled(false);
    session.reload();
  }

  return (
    <>
      <SEO title="Révision" description="Revois les questions des cours à intervalles réguliers pour les retenir." url="/cours/revision" />
      <SpaceHeader title="Révision" meta={session.data && !finished ? `${at + 1} sur ${questions.length}` : undefined}
        lead="Les questions auxquelles tu as répondu reviennent au bout de 1, 3, 7 puis 21 jours." />
      <Container className="pb-24">
        <div className="mx-auto max-w-[46rem]">
          {!isSignedIn && <EmptyState title="La révision suit ce que tu as appris." description="Connecte-toi pour retrouver les questions auxquelles tu as répondu." action={<Button type="button" variant="secondary" onClick={() => signIn('/cours/revision')}>Se connecter</Button>} />}
          {isSignedIn && session.loading && !session.data && <Loading label="Chargement de la révision…" className="space-y-4"><Skeleton className="h-64" /></Loading>}
          {isSignedIn && session.error && <ErrorState title="La révision est momentanément indisponible." message={session.error.message} onRetry={session.reload} />}

          {isSignedIn && session.data && questions.length === 0 && (
            <EmptyState title="Rien à réviser pour le moment." description="Réponds aux questions d’une leçon : elles reviendront ici quand il sera temps."
              action={<Button asChild variant="secondary"><Link to="/cours">Voir les cours</Link></Button>} />
          )}

          {current && (
            <div>
              <p className="mb-3 text-sm text-t3">
                <Link to={coursePath(current.courseSlug, current.lessonSlug)} className="underline-offset-2 hover:underline">{current.courseTitle} · {current.lessonTitle}</Link>
              </p>
              <QuestionCard key={current.id} question={{ ...current, key: String(current.id), solved: false }} check={api.answerReview}
                onSettled={(answer, tries) => { setSettled(true); if (answer.correct && tries === 1) setRight((value) => value + 1); }} />
              {settled && <div className="mt-5 flex justify-end"><Button type="button" onClick={next}>{at + 1 < questions.length ? 'Question suivante' : 'Terminer'}</Button></div>}
            </div>
          )}

          {finished && questions.length > 0 && (
            <div className="rounded-card border border-line-soft bg-card px-6 py-10 text-center">
              <p className="text-lg font-semibold tracking-tight">Séance terminée.</p>
              <p className="mt-2 text-sm text-t3">{right} réponse{right > 1 ? 's' : ''} juste{right > 1 ? 's' : ''} du premier coup sur {questions.length}.</p>
              {(session.data?.due ?? 0) > questions.length && <p className="mt-2 text-sm text-t3">Il en reste {(session.data?.due ?? 0) - questions.length} pour une autre séance.</p>}
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {(session.data?.due ?? 0) > questions.length && <Button type="button" onClick={again}>Continuer</Button>}
                <Button asChild variant="secondary"><Link to="/cours">Retour aux cours</Link></Button>
              </div>
            </div>
          )}
        </div>
      </Container>
    </>
  );
}
