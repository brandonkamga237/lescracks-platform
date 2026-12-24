import { Link } from 'react-router-dom';

import { AlertTriangle, Check } from '@/components/icons';
import { useTimeLeft, type SurpriseMoment } from '@/hooks/useSurprise';
import { fileSize, spokenTimeLeft } from '@/lib/surprise';
import { cn } from '@/lib/utils';
import type { PreparedSurpriseItem } from '@/services/types';

function State({ moment }: { moment: SurpriseMoment }) {
  const left = spokenTimeLeft(useTimeLeft(moment));
  if (moment.phase === 'BEFORE') return <>Ouverture dans {left}</>;
  return moment.phase === 'OPEN' ? <>Ouvert, encore {left}</> : <>C’est terminé</>;
}

interface EventPanelProps {
  moment: SurpriseMoment | null;
  items: PreparedSurpriseItem[];
  /** Resources whose file or cover is missing from the storage; null while it is being checked. */
  broken: number[] | null;
}

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

/** Where the event stands, and what still keeps it from being ready. */
export default function EventPanel({ moment, items, broken }: EventPanelProps) {
  const published = items.filter((item) => item.published);
  const hidden = items.length - published.length;
  const homeless = items.filter((item) => !item.domain).length;
  const silent = items.filter((item) => !item.description).length;
  const checks = [
    published.length > 0
      ? { ok: true, text: `${plural(published.length, 'ressource publiée', 'ressources publiées')}, ${fileSize(published.reduce((sum, item) => sum + item.size, 0))} au total` }
      : { ok: false, text: 'Aucune ressource publiée : la porte s’ouvrirait sur une pièce vide' },
    ...(hidden ? [{ ok: false, text: `${plural(hidden, 'ressource encore masquée', 'ressources encore masquées')}` }] : []),
    ...(homeless ? [{ ok: false, text: `${plural(homeless, 'ressource', 'ressources')} sans domaine` }] : []),
    ...(silent ? [{ ok: false, text: `${plural(silent, 'ressource', 'ressources')} sans description` }] : []),
    broken === null ? { ok: false, text: 'Vérification des fichiers…' }
      : broken.length ? { ok: false, text: `Fichier introuvable pour ${plural(broken.length, 'ressource', 'ressources')} : remplace-le` }
        : { ok: true, text: 'Tous les fichiers sont bien enregistrés' },
  ];
  return (
    <div className="mb-6 grid gap-x-10 gap-y-6 rounded-lg bg-card p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div>
        <p className="font-display text-xl font-bold tracking-tight text-t1">{moment ? <State moment={moment} /> : 'Lecture de l’heure du serveur…'}</p>
        <p className="mt-2 text-sm leading-relaxed text-t3">La journée du 25 décembre, de minuit à 23 h 59, heure de Douala. La porte s’ouvre et se referme toute seule.</p>
        <p className="mt-3 text-sm"><Link to="/admin/themes" className="link">Gérer les domaines</Link></p>
      </div>
      <ul className="space-y-2.5 text-sm">
        {checks.map((check) => (
          <li key={check.text} className="flex items-start gap-3">
            <span className={cn('mt-0.5 shrink-0', check.ok ? 'text-success-ink' : 'text-warning-ink')}>
              {check.ok ? <Check className="h-4 w-4" aria-hidden /> : <AlertTriangle className="h-4 w-4" aria-hidden />}
            </span>
            <span className={check.ok ? 'text-t2' : 'text-t1'}>{check.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
