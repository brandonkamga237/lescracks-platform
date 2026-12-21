import { Link, useParams } from 'react-router-dom';

import { AdminSection } from '@/components/admin/AdminTable';
import { ArrowLeft } from '@/components/icons';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/services/adminApi';

const head = 'px-3 py-2 text-left text-xs font-medium text-t4';
const cell = 'px-3 py-2.5 align-top text-sm text-t2';

/** Where members stop and which questions mislead them: what to rewrite first in a course. */
export default function AdminCourseStatistics() {
  const id = Number(useParams().id);
  const course = useApi((signal) => adminApi.course(id, signal), [id]);
  const statistics = useApi((signal) => adminApi.courseStatistics(id, signal), [id]);

  if (statistics.error) return <ErrorState title={statistics.error.message} onRetry={statistics.reload} />;
  if (!statistics.data) return <p role="status" className="rounded-lg border border-line-soft bg-card px-5 py-10 text-center text-sm text-t3">Chargement…</p>;
  const { lessons, questions } = statistics.data;
  const mostRead = [...lessons].sort((a, b) => b.started - a.started).filter((lesson) => lesson.started > 0).slice(0, 3);

  return (
    <div className="space-y-10">
      <Link to={`/admin/cours/${id}`} className="inline-flex min-h-11 items-center gap-2 text-sm text-t3 hover:text-t1"><ArrowLeft className="h-4 w-4" aria-hidden />Retour au cours</Link>
      <AdminSection title={course.data ? `Statistiques · ${course.data.title}` : 'Statistiques du cours'}
        description="Les chiffres comptent les membres connectés. Un taux de réussite n’apparaît qu’à partir de cinq membres, sur leur première tentative.">
        {mostRead.length > 0 && <p className="mb-5 text-sm text-t3">Leçons les plus lues : {mostRead.map((lesson) => `${lesson.title} (${lesson.started})`).join(', ')}.</p>}

        <h2 className="mb-2 text-lg font-semibold text-t1">Leçons</h2>
        <div className="overflow-x-auto rounded-lg border border-line-soft">
          <table className="w-full min-w-[32rem]">
            <thead className="border-b border-line-soft"><tr><th className={head}>Leçon</th><th className={`${head} text-right`}>Commencée</th><th className={`${head} text-right`}>Terminée</th><th className={`${head} text-right`}>Abandons</th></tr></thead>
            <tbody className="divide-y divide-line-soft">
              {lessons.map((lesson) => (
                <tr key={lesson.id}>
                  <td className={cell}><Link to={`/admin/cours/${id}/lecons/${lesson.id}`} className="text-t1 hover:underline">{lesson.title}</Link></td>
                  <td className={`${cell} text-right tabular-nums`}>{lesson.started}</td>
                  <td className={`${cell} text-right tabular-nums`}>{lesson.finished}</td>
                  <td className={`${cell} text-right tabular-nums`}>{lesson.dropped}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="mb-2 mt-10 text-lg font-semibold text-t1">Questions à revoir en premier</h2>
        {questions.length === 0
          ? <p className="text-sm text-t3">Aucun membre n’a encore répondu ni signalé de question.</p>
          : (
            <div className="overflow-x-auto rounded-lg border border-line-soft">
              <table className="w-full min-w-[40rem]">
                <thead className="border-b border-line-soft"><tr><th className={head}>Question</th><th className={`${head} text-right`}>Membres</th><th className={`${head} text-right`}>Réussite</th><th className={head}>Réponse la plus choisie à tort</th><th className={`${head} text-right`}>Signalements</th></tr></thead>
                <tbody className="divide-y divide-line-soft">
                  {questions.map((question) => (
                    <tr key={question.id}>
                      <td className={cell}>
                        <Link to={`/admin/cours/${id}/lecons/${question.lessonId}`} className="text-t1 hover:underline">{question.stem}</Link>
                        <span className="mt-0.5 block text-xs text-t4">{question.lessonTitle}{question.ambiguous && ' · ambiguë : une mauvaise réponse l’emporte'}</span>
                      </td>
                      <td className={`${cell} text-right tabular-nums`}>{question.members}</td>
                      <td className={`${cell} text-right tabular-nums`}>{question.successPercent === null ? '—' : `${question.successPercent} %`}</td>
                      <td className={cell}>{question.wrongOption ?? '—'}</td>
                      <td className={`${cell} text-right tabular-nums`}>{question.reports}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </AdminSection>
    </div>
  );
}
