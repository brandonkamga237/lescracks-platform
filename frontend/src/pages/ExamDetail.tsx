import { Link, useParams } from 'react-router-dom';

import SEO from '@/components/common/SEO';
import BeforeStart from '@/components/exam/BeforeStart';
import ExamRegistrationBar from '@/components/exam/ExamRegistrationBar';
import { ArrowLeft } from '@/components/icons';
import { Container } from '@/components/ui/container';
import { Skeleton } from '@/components/ui/skeleton';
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
    <Container className="pb-20 pt-6">
      <Link to="/examens" className="inline-flex min-h-11 items-center gap-2 text-sm text-t3 transition-colors hover:text-t1"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Tous les examens</Link>
      {exam.error && (missing
        ? <ErrorState title="Cet examen n’existe pas, ou n’est pas ouvert." message="Retourne à la liste pour voir ceux qui le sont." />
        : <ErrorState title="Cet examen est momentanément indisponible." message={exam.error.message} onRetry={exam.reload} />)}
      {!exam.error && !exam.data && <Skeleton className="mt-4 h-96" />}
      {exam.data && !exam.error && (
        <div className="mt-4">
          <ExamRegistrationBar slug={exam.data.slug} durationMinutes={exam.data.rules.durationMinutes} participants={exam.data.participants} />
          <SEO title={exam.data.title} description={exam.data.presentation.summary.slice(0, 160)} url={`/examens/${exam.data.slug}`} />
          <div className="mt-6"><BeforeStart title={exam.data.title} presentation={exam.data.presentation} rules={exam.data.rules} steps={exam.data.steps} resolveImage={(src) => src} /></div>
        </div>
      )}
    </Container>
  );
}
