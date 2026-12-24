import { Link, Navigate, useParams } from 'react-router-dom';

import { PageParts } from '@/components/admin/AdminTable';
import { useCurrentInView } from '@/hooks/useCurrentInView';
import { cn } from '@/lib/utils';
import AdminAcquisition from '@/pages/admin/AdminAcquisition';
import AdminActivation from '@/pages/admin/AdminActivation';
import AdminAudience from '@/pages/admin/AdminAudience';
import AdminMemberPortrait from '@/pages/admin/AdminMemberPortrait';
import AdminOpportunities from '@/pages/admin/AdminOpportunities';
import AdminParticipation from '@/pages/admin/AdminParticipation';
import AdminPerformance from '@/pages/admin/AdminPerformance';
import AdminQuality from '@/pages/admin/AdminQuality';
import AdminRetention from '@/pages/admin/AdminRetention';
import AdminSegments from '@/pages/admin/AdminSegments';
import AdminWeek from '@/pages/admin/AdminWeek';

interface View {
  path: string;
  label: string;
  parts: React.ComponentType[];
}

const VIEWS: View[] = [
  { path: '', label: 'Cette semaine', parts: [AdminWeek] },
  { path: 'visites', label: 'Visites', parts: [AdminAudience] },
  { path: 'inscriptions', label: 'Inscriptions', parts: [AdminAcquisition, AdminActivation] },
  { path: 'fidelite', label: 'Fidélité', parts: [AdminSegments, AdminRetention] },
  { path: 'articles', label: 'Articles', parts: [AdminPerformance, AdminOpportunities] },
  { path: 'rendez-vous', label: 'Rendez-vous', parts: [AdminParticipation] },
  { path: 'profils', label: 'Profils', parts: [AdminMemberPortrait] },
  { path: 'fiabilite', label: 'Fiabilité', parts: [AdminQuality] },
];

/** Every figure of the platform, one question per tab. */
export default function AdminStatistics() {
  const { view: path = '' } = useParams();
  const row = useCurrentInView<HTMLUListElement>(path);
  const view = VIEWS.find((item) => item.path === path);

  if (!view) return <Navigate to="/admin/statistiques" replace />;
  return (
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-t1">Statistiques</h1>
      <nav aria-label="Statistiques" className="mb-6 mt-3 border-b border-line-soft">
        <ul ref={row} className="-mx-4 flex overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {VIEWS.map((item) => (
            <li key={item.path} className="shrink-0">
              <Link to={`/admin/statistiques${item.path && `/${item.path}`}`} aria-current={item === view ? 'page' : undefined}
                className={cn('inline-flex min-h-11 items-center border-b-2 px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-400',
                  item === view ? 'border-gold-400 font-semibold text-t1' : 'border-transparent text-t3 hover:text-t1')}>{item.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <PageParts key={view.path}>{view.parts.map((Part, index) => <Part key={index} />)}</PageParts>
    </div>
  );
}
