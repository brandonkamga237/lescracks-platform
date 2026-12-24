import { Link } from 'react-router-dom';

import Checklist from '@/components/admin/kit/Checklist';
import type { CheckItem } from '@/components/admin/kit/Checklist';
import { Panel } from '@/components/admin/viz';
import type { ExamActivity } from '@/services/types';

interface ExamOverviewProps {
  base: string;
  checks: CheckItem[];
  /** One sentence on what visitors see right now. */
  situation: string;
  activity: ExamActivity | undefined;
  online: boolean;
  retired: boolean;
  busy: boolean;
  onRetire: () => void;
  onReopen: () => void;
  onDelete: () => void;
}

/** Where an exam stands: what is written, who is on it, and what can be decided about it. */
export default function ExamOverview({ base, checks, situation, activity, online, retired, busy, onRetire, onReopen, onDelete }: ExamOverviewProps) {
  const graded = activity ? activity.passed + activity.failed : 0;
  const figures: Array<{ label: string; value: string; to: string; todo?: boolean }> = activity ? [
    { label: 'Copies à corriger', value: String(activity.toGrade), to: `${base}/copies`, todo: activity.toGrade > 0 },
    { label: 'Inscriptions en attente', value: String(activity.waiting), to: `${base}/candidats`, todo: activity.waiting > 0 },
    { label: 'Accès ouverts, pas encore commencés', value: String(activity.open), to: `${base}/candidats` },
    { label: 'Épreuves en cours', value: String(activity.sitting), to: `${base}/copies` },
    { label: 'Réussites', value: graded === 0 ? 'Aucun résultat' : `${activity.passed} sur ${graded}`, to: `${base}/copies` },
    { label: 'Variantes libres', value: activity.variants === 0 ? 'Aucune variante' : `${activity.freeVariants} sur ${activity.variants}`, to: `${base}/variantes`, todo: online && activity.variants > 0 && activity.freeVariants === 0 },
  ] : [];

  return (
    <div className="space-y-4">
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="Contenu" subtitle={situation}><Checklist items={checks} /></Panel>
        <Panel title="Candidats">
          {activity ? (
            <ul className="divide-y divide-line-soft">
              {figures.map((figure) => (
                <li key={figure.label}>
                  <Link to={figure.to} className="flex min-h-12 items-center justify-between gap-4 py-2 text-sm text-t2 hover:text-t1">
                    {figure.label}<span className={`shrink-0 font-semibold tabular-nums ${figure.todo ? 'text-gold-ink' : 'text-t1'}`}>{figure.value}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p role="status" className="text-sm text-t3">Chargement…</p>}
        </Panel>
      </div>

      <Panel title="Mise en ligne et suppression">
        <ul className="divide-y divide-line-soft">
          {(online || retired) && (
            <li className="flex flex-wrap items-center justify-between gap-3 pb-4">
              <p className="min-w-0 flex-1 basis-72 text-sm text-t3">
                {retired ? 'L’examen est hors ligne : il n’apparaît plus sur le site et personne ne peut le commencer.' : 'Hors ligne, il disparaît du site sans rien perdre. Les épreuves en cours se terminent et les copies restent à corriger.'}
              </p>
              <button type="button" className="btn-secondary" disabled={busy} onClick={retired ? onReopen : onRetire}>{retired ? 'Remettre en ligne' : 'Mettre hors ligne'}</button>
            </li>
          )}
          <li className={`flex flex-wrap items-center justify-between gap-3 ${online || retired ? 'pt-4' : ''}`}>
            <p className="min-w-0 flex-1 basis-72 text-sm text-t3">Supprimer l’examen emporte ses questions, ses variantes, ses inscriptions et ses copies.</p>
            <button type="button" className="btn-danger" disabled={busy} onClick={onDelete}>Supprimer l’examen</button>
          </li>
        </ul>
      </Panel>
    </div>
  );
}
