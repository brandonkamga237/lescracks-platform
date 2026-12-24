import { AdminState } from '@/components/admin/AdminTable';
import RecordTable from '@/components/admin/kit/RecordTable';
import type { ApiError } from '@/services/http';
import type { CourseStatistics } from '@/services/types';

interface CourseReadingProps {
  base: string;
  statistics: CourseStatistics | null;
  error: ApiError | null;
  onRetry: () => void;
}

/** Where members stop and which questions mislead them: what to rewrite first. */
export default function CourseReading({ base, statistics, error, onRetry }: CourseReadingProps) {
  const lessons = statistics?.lessons ?? [];
  const questions = statistics?.questions ?? [];
  return (
    <AdminState loading={!statistics && !error} error={error} empty={lessons.length === 0} emptyMessage="Les chiffres viendront avec les premières leçons." onRetry={onRetry}>
      <div className="space-y-8">
        <section>
          <h2 className="mb-3 text-base font-semibold text-t1">Leçons</h2>
          <RecordTable label="Lecture des leçons" nameHeader="Leçon" rows={lessons} rowKey={(lesson) => lesson.id} name={(lesson) => lesson.title} open={(lesson) => `${base}/lecons/${lesson.id}`}
            brief={(lesson) => <span className="text-xs text-t3">{lesson.started} commencée{lesson.started > 1 ? 's' : ''}, {lesson.finished} terminée{lesson.finished > 1 ? 's' : ''}, {lesson.dropped} abandon{lesson.dropped > 1 ? 's' : ''}</span>}
            columns={[
              { header: 'Commencée', numeric: true, cell: (lesson) => lesson.started },
              { header: 'Terminée', numeric: true, cell: (lesson) => lesson.finished },
              { header: 'Abandons', numeric: true, cell: (lesson) => lesson.dropped },
            ]} />
          <p className="mt-2 text-xs text-t4">Seuls les membres connectés sont comptés.</p>
        </section>
        <section>
          <h2 className="mb-3 text-base font-semibold text-t1">Questions à revoir en premier</h2>
          {questions.length === 0 ? <p className="text-sm text-t3">Aucun membre n’a encore répondu ni signalé de question.</p> : (
            <>
              <RecordTable label="Questions" nameHeader="Question" rows={questions} rowKey={(question) => question.id} name={(question) => question.stem} open={(question) => `${base}/lecons/${question.lessonId}`}
                detail={(question) => `${question.lessonTitle}${question.ambiguous ? ', une mauvaise réponse est la plus choisie' : ''}`}
                brief={(question) => <span className="text-xs text-t3">{question.successPercent !== null && `${question.successPercent} % de réussite, `}{question.reports} signalement{question.reports > 1 ? 's' : ''}</span>}
                columns={[
                  { header: 'Membres', from: 'lg', numeric: true, cell: (question) => question.members },
                  { header: 'Réussite', numeric: true, cell: (question) => (question.successPercent === null ? '—' : `${question.successPercent} %`) },
                  { header: 'Erreur la plus fréquente', from: 'xl', className: 'max-w-64', cell: (question) => question.wrongOption ?? '—' },
                  { header: 'Signalements', numeric: true, cell: (question) => question.reports },
                ]} />
              <p className="mt-2 text-xs text-t4">La réussite compte la première tentative, à partir de cinq membres.</p>
            </>
          )}
        </section>
      </div>
    </AdminState>
  );
}
