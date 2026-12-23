import { useParams } from 'react-router-dom';

import SEO from '@/components/common/SEO';
import BeforeStart from '@/components/exam/BeforeStart';
import ExamAccess from '@/components/exam/ExamAccess';
import { BackLink } from '@/components/ui/back-link';
import { Container } from '@/components/ui/container';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { ApiError } from '@/services/http';
import { api } from '@/services/api';

/** What anyone reads about an exam before signing up: what it proves, how it goes, how to prepare. */
export default function ExamDetail() {
  const { slug = '' } = useParams();
  const exam = useApi((signal) => api.examPage(slug, signal), [slug], `exam:${slug}`);
  const missing = exam.error instanceof ApiError && exam.error.status === 404;

  return (
    <Container className="pb-20 pt-4 lg:pt-8">
      <BackLink to="/examens">Tous les examens</BackLink>
      {exam.error && (missing
        ? <ErrorState title="Cet examen n’existe pas, ou n’est pas ouvert." message="Retourne à la liste pour voir ceux qui le sont." />
        : <ErrorState title="Cet examen est momentanément indisponible." message={exam.error.message} onRetry={exam.reload} />)}
      {!exam.error && !exam.data && <Loading label="Chargement de l’examen…" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-12"><Skeleton className="h-72" /><Skeleton className="h-72" /></Loading>}
      {exam.data && !exam.error && (
        <>
          <SEO title={exam.data.title} description={exam.data.presentation.summary.slice(0, 160)} url={`/examens/${exam.data.slug}`} />
          <BeforeStart title={exam.data.title} presentation={exam.data.presentation} rules={exam.data.rules} steps={exam.data.steps} resolveImage={(src) => src}
            access={<ExamAccess slug={exam.data.slug} title={exam.data.title} durationMinutes={exam.data.rules.durationMinutes} participants={exam.data.participants} />} />
        </>
      )}
    </Container>
  );
}
