import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { AdminConfirm, AdminPagination, AdminSection, AdminState, StatusBadge } from '@/components/admin/AdminTable';
import ListToolbar from '@/components/admin/kit/ListToolbar';
import RecordTable from '@/components/admin/kit/RecordTable';
import { Archive, ExternalLink, PenLine, Pencil, Send, Trash2 } from '@/components/icons';
import { useApi } from '@/hooks/useApi';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { articlePath } from '@/lib/slugs';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { AdminArticle, ResourceStatus } from '@/services/types';

const day = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

type Filter = 'ALL' | ResourceStatus;
const FILTERS: Array<{ key: Filter; label: string }> = [{ key: 'ALL', label: 'Tous' }, { key: 'PUBLISHED', label: 'En ligne' }, { key: 'DRAFT', label: 'Brouillons' }, { key: 'ARCHIVED', label: 'Archivés' }];

const DONE = { publish: 'est en ligne', archive: 'est archivé', delete: 'est supprimé' };
type Action = keyof typeof DONE;

/** Publishing is its own act, separate from editing: a half-written article saved by mistake must not go online. */
export default function AdminBlog() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const asked = params.get('etat');
  const filter = FILTERS.find((item) => item.key === asked)?.key ?? 'ALL';
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const words = useDebouncedValue(search.trim());
  const [pending, setPending] = useState<{ article: AdminArticle; action: 'delete' | 'archive' } | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const articles = useApi((signal) => adminApi.articles({ page, search: words || undefined, status: filter === 'ALL' ? undefined : filter }, signal), [page, words, filter]);
  const views = useApi((signal) => adminApi.contentViews(30, signal), []);
  const viewsBySlug = new Map((views.data?.resources ?? []).map((row) => [row.slug, row.views]));
  const list = articles.data?.content ?? [];

  async function act(article: AdminArticle, action: Action) {
    if (busy) return;
    setBusy(true);
    setFailure(null);
    setNotice('');
    try {
      if (action === 'delete') await adminApi.deleteArticle(article.id);
      else await adminApi.updateArticle(article.id, {
        title: article.title, description: article.description, coverImage: article.coverImage,
        categoryId: article.categoryId, body: article.body ?? [], status: action === 'publish' ? 'PUBLISHED' : 'ARCHIVED',
      });
      setPending(null);
      setNotice(`« ${article.title} » ${DONE[action]}.`);
      // The last line of a page is gone: the page before it still has some.
      if (list.length === 1 && page > 0 && (action === 'delete' || filter !== 'ALL')) setPage(page - 1);
      else articles.reload();
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');
    } finally {
      setBusy(false);
    }
  }

  const ask = (article: AdminArticle, action: 'delete' | 'archive') => { setFailure(null); setPending({ article, action }); };

  return (
    <AdminSection title="Articles" action={<Link to="/admin/articles/nouveau" className="btn-primary"><PenLine className="h-4 w-4" aria-hidden />Écrire un article</Link>}>
      <ListToolbar search={{ value: search, onChange: (value) => { setSearch(value); setPage(0); }, label: 'Chercher un article' }} filters={FILTERS} filter={filter}
        onFilter={(key) => { setPage(0); setParams(key === 'ALL' ? {} : { etat: key }, { replace: true }); }} />
      {notice && <p role="status" className="mb-3 text-sm text-success-ink">{notice}</p>}
      {failure && !pending && <p role="alert" className="mb-3 text-sm text-error-ink">{failure}</p>}

      <AdminState loading={articles.loading && !articles.data} error={articles.error} empty={!list.length} onRetry={articles.reload}
        emptyMessage={words || filter !== 'ALL' ? 'Aucun article ne correspond.' : 'Aucun article pour le moment.'}>
        <RecordTable label="Articles" nameHeader="Article" rows={list} rowKey={(article) => article.id} name={(article) => article.title}
          open={(article) => `/admin/articles/${article.id}`} linkState={(article) => ({ resource: article })}
          state={(article) => <StatusBadge status={article.status} scheduledAt={article.scheduledAt} />}
          columns={[
            { header: 'Thème', from: 'lg', cell: (article) => article.categoryName ?? <span className="text-t4">Aucun</span> },
            { header: 'Lu en 30 jours', from: 'lg', numeric: true, cell: (article) => (article.slug && viewsBySlug.get(article.slug)) || '—' },
            { header: 'J’aime', from: 'xl', numeric: true, cell: (article) => article.likeCount ?? 0 },
            { header: 'Créé', from: 'lg', cell: (article) => day.format(new Date(article.createdAt)) },
          ]}
          menu={(article) => [
            { label: 'Modifier', icon: Pencil, onSelect: () => navigate(`/admin/articles/${article.id}`, { state: { resource: article } }) },
            ...(article.status === 'PUBLISHED'
              ? [{ label: 'Voir sur le site', icon: ExternalLink, onSelect: () => void window.open(articlePath(article), '_blank', 'noopener') }]
              : [{ label: article.scheduledAt ? 'Publier maintenant' : 'Publier', icon: Send, disabled: busy, onSelect: () => void act(article, 'publish') }]),
            ...(article.status !== 'ARCHIVED' ? [{ label: 'Archiver', icon: Archive, disabled: busy, onSelect: () => ask(article, 'archive') }] : []),
            { label: 'Supprimer', icon: Trash2, danger: true, disabled: busy, onSelect: () => ask(article, 'delete') },
          ]} />
      </AdminState>
      {articles.data && articles.data.totalPages > 1 && <AdminPagination page={page} totalPages={articles.data.totalPages} totalElements={articles.data.totalElements} busy={articles.loading} onChange={setPage} />}

      <AdminConfirm open={pending !== null} busy={busy} error={failure} title={pending?.action === 'archive' ? 'Archiver cet article ?' : 'Supprimer cet article ?'} label={pending?.action === 'archive' ? 'Archiver' : undefined}
        description={pending ? (pending.action === 'archive' ? `« ${pending.article.title} » disparaît du blog. Tu pourras le republier.` : `« ${pending.article.title} » sera supprimé. C’est définitif.`) : ''}
        onCancel={() => { setPending(null); setFailure(null); }} onConfirm={() => { if (pending) void act(pending.article, pending.action); }} />
    </AdminSection>
  );
}
