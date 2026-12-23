import { Link } from 'react-router-dom';

import ExamCover from '@/components/exam/ExamCover';
import { ArrowRight, Clock, Users } from '@/components/icons';
import { TypeTag } from '@/components/ui/type-tag';
import { durationLabel } from '@/lib/examSession';
import { participantsLabel } from '@/lib/participants';
import { examPath } from '@/lib/slugs';
import type { ExamCardItem } from '@/services/types';

interface ExamCardProps {
  exam: ExamCardItem;
}

/** An exam in the list: its picture, what it asks you to prove, how long it lasts and what passes it. */
export default function ExamCard({ exam }: ExamCardProps) {
  return (
    <Link to={examPath(exam.slug)} className="group flex h-full flex-col overflow-hidden rounded-card border border-line-soft bg-card transition-colors duration-200 hover:border-gold-400/40">
      <div className="relative aspect-[16/9] shrink-0 overflow-hidden bg-noir-950">
        <ExamCover src={exam.cover} />
        <TypeTag kind="exam" className="absolute left-3 top-3 bg-noir-950/80 backdrop-blur">Examen</TypeTag>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        {exam.theme && <p className="text-xs text-t3">{exam.theme}</p>}
        <h3 className="mt-1 line-clamp-2 text-[17px] font-semibold leading-snug tracking-tight transition-colors group-hover:text-gold-ink">{exam.title}</h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-t3">{exam.summary}</p>
        <div aria-hidden="true" className="min-h-4 flex-1" />
        {participantsLabel(exam.participants) && <p className="mb-3 flex items-center gap-1.5 text-xs font-medium text-t2"><Users className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />{participantsLabel(exam.participants)}</p>}
        <p className="mt-auto flex items-center justify-between border-t border-line-soft pt-3 text-xs">
          <span className="inline-flex items-center gap-1.5 tabular-nums text-t4"><Clock className="h-3.5 w-3.5" aria-hidden="true" />{durationLabel(exam.durationMinutes)} · réussite à {exam.passPercent}&nbsp;%</span>
          <span className="inline-flex items-center gap-1 font-medium text-gold-ink">Voir l’examen<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
        </p>
      </div>
    </Link>
  );
}
