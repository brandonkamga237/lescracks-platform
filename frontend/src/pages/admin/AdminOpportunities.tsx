import { Link } from 'react-router-dom';

import { AdminSection, AdminState } from '@/components/admin/AdminTable';
import { useApi } from '@/hooks/useApi';
import { percent } from '@/lib/weekly';
import { adminApi } from '@/services/adminApi';

/** What to write next: the themes members ask for, the least covered first. */
export default function AdminOpportunities() {
  const opportunities = useApi((signal) => adminApi.opportunities(signal), []);
  const data = opportunities.data;

  return (
    <AdminSection title="Quoi écrire ensuite" description="Les thèmes que les membres suivent, ceux qui ont le moins d’articles en premier."
      action={<Link to="/admin/articles/nouveau" className="btn-secondary">Écrire un article</Link>}>
      <AdminState loading={opportunities.loading} error={opportunities.error} empty={!data?.themes.length}
        emptyMessage="Aucun membre n’a encore choisi de thème." onRetry={opportunities.reload}>
        {data && (
          <>
            <ol className="overflow-hidden rounded-lg border border-line-soft bg-card">
              {data.themes.map((theme, index) => (
                <li key={theme.theme} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line-soft px-4 py-3 last:border-0 sm:flex-nowrap">
                  <span className="w-6 shrink-0 text-xs tabular-nums text-t3">{index + 1}</span>
                  <span className="min-w-0 flex-1 basis-3/4 truncate text-sm font-medium text-t1 sm:basis-auto">{theme.theme}</span>
                  <span className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:gap-4">
                    {[
                      { label: 'Intéressés', value: theme.interested.toLocaleString('fr-FR') },
                      { label: theme.articles > 1 ? 'Articles' : 'Article', value: theme.articles.toLocaleString('fr-FR') },
                      { label: 'Vont au bout', value: theme.opened ? percent(theme.completed / theme.opened) : '—' },
                    ].map((figure) => (
                      <span key={figure.label} className="text-xs text-t3 sm:w-24 sm:text-right">
                        <span className="block text-sm font-semibold tabular-nums text-t2">{figure.value}</span>
                        {figure.label}
                      </span>
                    ))}
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-3 max-w-2xl text-xs leading-relaxed text-t3">
              L’ordre suit le nombre de membres intéressés par article existant, celui à écrire compris.
              {data.audienceAvailable ? ' La part qui va au bout porte sur les 90 derniers jours.' : ' La mesure d’audience ne répond pas : la lecture est inconnue.'}
            </p>
          </>
        )}
      </AdminState>
    </AdminSection>
  );
}
