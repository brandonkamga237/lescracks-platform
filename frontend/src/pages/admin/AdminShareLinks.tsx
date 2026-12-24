import { useState } from 'react';

import { AdminPagination, AdminSection, AdminState } from '@/components/admin/AdminTable';
import ListToolbar from '@/components/admin/kit/ListToolbar';
import ShareLinks from '@/components/admin/ShareLinks';
import { BarList, Panel } from '@/components/admin/viz';
import { useApi } from '@/hooks/useApi';
import { articlePath, eventPath } from '@/lib/slugs';
import { adminApi } from '@/services/adminApi';

const KINDS = [
  { key: 'articles', label: 'Articles' },
  { key: 'events', label: 'Rendez-vous' },
] as const;

type Kind = (typeof KINDS)[number]['key'];

// Only what is public can be shared: drafts would send people to a page that does not exist.
async function published(kind: Kind, page: number, signal: AbortSignal) {
  if (kind === 'articles') {
    const result = await adminApi.articles({ page, status: 'PUBLISHED' }, signal);
    return { ...result, content: result.content.map((article) => ({ key: article.id, title: article.title, path: articlePath(article) })) };
  }
  const result = await adminApi.events(page, 12, signal);
  return { ...result, content: result.content.filter((event) => event.status === 'PUBLISHED').map((event) => ({ key: event.id, title: event.title, path: eventPath(event) })) };
}

/** Every page worth sharing with its link for each network, and what those links bring back. */
export default function AdminShareLinks() {
  const [kind, setKind] = useState<Kind>('articles');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const list = useApi((signal) => published(kind, page, signal), [kind, page]);
  const conversions = useApi((signal) => adminApi.conversions(90, signal), []);

  return (
    <AdminSection title="Liens à partager" description="Prends le lien du réseau où tu publies pour savoir combien d’inscriptions il amène.">
      <ListToolbar filters={[...KINDS]} filter={kind} onFilter={(key) => { setKind(key); setPage(0); setOpen(null); }} />
      <AdminState loading={list.loading} error={list.error} empty={!list.data?.content.length} emptyMessage="Rien de publié à partager ici." onRetry={list.reload}>
        <ul className="overflow-hidden rounded-lg border border-line-soft bg-card">
          {list.data?.content.map((item) => (
            <li key={item.key} className="border-b border-line-soft last:border-0">
              <button type="button" aria-expanded={open === item.path} onClick={() => setOpen(open === item.path ? null : item.path)}
                className="flex w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-noir-800">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-t1">{item.title}</span>
                  <span className="block truncate text-xs text-t3">{item.path}</span>
                </span>
                <span className="shrink-0 text-xs font-medium text-gold-ink">{open === item.path ? 'Fermer' : 'Partager'}</span>
              </button>
              {open === item.path && <div className="px-4 pb-4"><ShareLinks path={item.path} /></div>}
            </li>
          ))}
        </ul>
      </AdminState>
      {list.data && list.data.totalPages > 1 && (
        <AdminPagination page={page} totalPages={list.data.totalPages} totalElements={list.data.totalElements} busy={list.loading} onChange={(next) => { setPage(next); setOpen(null); }} />
      )}
      {conversions.data && (conversions.data.signupsBySource.length > 0 || conversions.data.signupsByLandingPage.length > 0) && (
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <Panel title="Ce que chaque réseau ramène" subtitle="Inscriptions des 90 derniers jours">
            <BarList items={conversions.data.signupsBySource} />
          </Panel>
          <Panel title="Les pages qui font s’inscrire" subtitle="Inscriptions des 90 derniers jours">
            <BarList items={conversions.data.signupsByLandingPage} format={(path) => path === '/' ? 'Accueil' : path} />
          </Panel>
        </div>
      )}
    </AdminSection>
  );
}
