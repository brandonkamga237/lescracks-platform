import { Link } from 'react-router-dom';

import Checklist from '@/components/admin/kit/Checklist';
import type { CheckItem } from '@/components/admin/kit/Checklist';
import { Panel } from '@/components/admin/viz';
import type { CourseStatistics } from '@/services/types';

interface CourseOverviewProps {
  base: string;
  checks: CheckItem[];
  online: boolean;
  statistics: CourseStatistics | null;
  busy: boolean;
  onUnpublish: () => void;
  onExport: () => void;
  onDelete: () => void;
}

/** Where a course stands: what is written, who reads it, and what can be decided about it. */
export default function CourseOverview({ base, checks, online, statistics, busy, onUnpublish, onExport, onDelete }: CourseOverviewProps) {
  const lessons = statistics?.lessons ?? [];
  const questions = statistics?.questions ?? [];
  const most = lessons.reduce((max, lesson) => Math.max(max, lesson.started), 0);
  const stops = [...lessons].sort((a, b) => b.dropped - a.dropped)[0];
  const reports = questions.reduce((sum, question) => sum + question.reports, 0);
  const figures = [
    { label: 'Membres sur la leçon la plus lue', value: String(most) },
    { label: 'Leçons terminées en tout', value: String(lessons.reduce((sum, lesson) => sum + lesson.finished, 0)) },
    { label: 'Là où on s’arrête le plus', value: stops && stops.dropped > 0 ? stops.title : 'Rien à signaler' },
    { label: 'Questions signalées', value: String(reports), todo: reports > 0 },
  ];
  const actions = [
    ...(online ? [{ text: 'Hors ligne, le cours disparaît du site. Les leçons et la progression des membres sont gardées.', label: 'Mettre hors ligne', run: onUnpublish }] : []),
    { text: 'Un fichier Markdown avec toutes les leçons et leurs questions, à garder ou à réimporter.', label: 'Télécharger une copie', run: onExport },
  ];

  return (
    <div className="space-y-4">
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="Contenu" subtitle={online ? 'Le cours est en ligne : ce que tu écris est visible tout de suite.' : 'Personne ne le voit avant la publication.'}><Checklist items={checks} /></Panel>
        <Panel title="Lecture">
          {statistics ? (
            <ul className="divide-y divide-line-soft">
              {figures.map((figure) => (
                <li key={figure.label}>
                  <Link to={`${base}/suivi`} className="flex min-h-12 items-center justify-between gap-4 py-2 text-sm text-t2 hover:text-t1">
                    {figure.label}<span className={`text-right font-semibold tabular-nums [overflow-wrap:anywhere] ${figure.todo ? 'text-gold-ink' : 'text-t1'}`}>{figure.value}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p role="status" className="text-sm text-t3">Chargement…</p>}
        </Panel>
      </div>
      <Panel title="Mise en ligne et suppression">
        <ul className="divide-y divide-line-soft">
          {actions.map((action) => (
            <li key={action.label} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0">
              <p className="min-w-0 flex-1 basis-72 text-sm text-t3">{action.text}</p>
              <button type="button" className="btn-secondary" disabled={busy} onClick={action.run}>{action.label}</button>
            </li>
          ))}
          <li className="flex flex-wrap items-center justify-between gap-3 pt-4">
            <p className="min-w-0 flex-1 basis-72 text-sm text-t3">Supprimer le cours emporte ses leçons, ses questions et la progression des membres.</p>
            <button type="button" className="btn-danger" disabled={busy} onClick={onDelete}>Supprimer le cours</button>
          </li>
        </ul>
      </Panel>
    </div>
  );
}
