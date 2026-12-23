import CatalogRow from '@/components/catalog/CatalogRow';
import ExamCover from '@/components/exam/ExamCover';
import { Clock, Target, Users } from '@/components/icons';
import { durationLabel } from '@/lib/examSession';
import { participantsLabel } from '@/lib/participants';
import { examPath } from '@/lib/slugs';
import type { ExamCardItem } from '@/services/types';

interface ExamRowProps {
  exam: ExamCardItem;
  dense?: boolean;
  /** Says « Examen » above the title, for a list that mixes kinds. */
  mixed?: boolean;
}

const FACT = 'inline-flex items-center gap-1.5 tabular-nums';

/** An exam in a list: what it asks you to prove, how long it lasts, what passes it and who already sat it. */
export default function ExamRow({ exam, dense, mixed = false }: ExamRowProps) {
  const people = participantsLabel(exam.participants);
  return (
    <CatalogRow to={examPath(exam.slug)} title={exam.title} summary={exam.summary} dense={dense}
      label={mixed ? ['Examen', exam.theme].filter(Boolean).join(' · ') : exam.theme}
      cover={<ExamCover src={exam.cover} />}
      facts={(
        <>
          <span className={FACT}><Clock className="h-3.5 w-3.5" aria-hidden="true" />{durationLabel(exam.durationMinutes)}</span>
          <span className={FACT}><Target className="h-3.5 w-3.5" aria-hidden="true" />réussite à {exam.passPercent}&nbsp;%</span>
          {people && <span className={FACT}><Users className="h-3.5 w-3.5" aria-hidden="true" />{people}</span>}
        </>
      )} />
  );
}
