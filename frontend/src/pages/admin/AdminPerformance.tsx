import { useState } from 'react';

import ArticleSheet from '@/components/admin/ArticleSheet';
import { AdminSection, AdminState } from '@/components/admin/AdminTable';
import { useApi } from '@/hooks/useApi';
import { percent } from '@/lib/dashboardNotes';
import { adminApi } from '@/services/adminApi';
import type { ArticlePerformance } from '@/services/types';

const COLUMNS = [
  { key: 'estimate', label: 'Score', value: (article: ArticlePerformance) => article.estimate },
  { key: 'opened', label: 'Lecteurs', value: (article: ArticlePerformance) => article.opened },
  { key: 'completed', label: 'Allés au bout', value: (article: ArticlePerformance) => article.completed },
  { key: 'signups', label: 'Inscriptions', value: (article: ArticlePerformance) => article.signups },
] as const;

type SortKey = (typeof COLUMNS)[number]['key'];

/** Which articles hold their readers, fair to those that only a few have opened so far. */
export default function AdminPerformance() {
  const performance = useApi((signal) => adminApi.contentPerformance(signal), []);
  const [sort, setSort] = useState<SortKey>('estimate');
  const [open, setOpen] = useState<ArticlePerformance | null>(null);
  const data = performance.data;
  const column = COLUMNS.find((item) => item.key === sort)!;
  // The list arrives ranked by score, and a stable sort keeps that order between equals.
  const articles = [...(data?.articles ?? [])].sort((a, b) => column.value(b) - column.value(a));

  return (
    <AdminSection title="Performance" description="Les articles selon leur capacité à être lus jusqu’au bout, sur les 90 derniers jours.">
      <AdminState loading={performance.loading} error={performance.error} empty={!data || (data.audienceAvailable && !data.articles.length)}
        emptyMessage="Aucun article publié." onRetry={performance.reload}>
        {data && !data.audienceAvailable && (
          <p className="rounded-lg border border-line-soft bg-card px-5 py-10 text-center text-sm text-t3">La mesure d’audience ne répond pas : les lectures sont inconnues pour le moment.</p>
        )}
        {data?.audienceAvailable && (
          <>
            <p className="mb-4 text-sm text-t3">Sur l’ensemble du blog, {percent(data.share)} des lecteurs vont au bout.</p>
            <div role="group" aria-label="Trier par" className="mb-3 flex flex-wrap gap-2">
              {COLUMNS.map((item) => (
                <button key={item.key} type="button" aria-pressed={sort === item.key} onClick={() => setSort(item.key)}
                  className={`min-h-9 rounded border px-3 text-xs font-medium transition-colors ${sort === item.key ? 'border-gold-400/40 bg-gold-400/10 text-gold-ink' : 'border-line text-t3 hover:text-t1'}`}>
                  {item.label}
                </button>
              ))}
            </div>
            <ol className="overflow-hidden rounded-lg border border-line-soft bg-card">
              {articles.map((article, index) => (
                <li key={article.slug} className="border-b border-line-soft last:border-0">
                  <button type="button" onClick={() => setOpen(article)}
                    className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-left transition-colors hover:bg-noir-800 sm:flex-nowrap">
                    <span className="w-6 shrink-0 text-xs tabular-nums text-t3">{index + 1}</span>
                    <span className="min-w-0 flex-1 basis-3/4 truncate text-sm font-medium text-t1 sm:basis-auto">{article.title}</span>
                    {/* One line of four on a phone too: a row per figure would make the list unreadable. */}
                    <span className="grid w-full grid-cols-4 gap-2 sm:flex sm:w-auto sm:gap-4">
                      {COLUMNS.map((item) => (
                        <span key={item.key} className="text-xs text-t3 sm:w-24 sm:text-right">
                          <span className={`block text-sm font-semibold tabular-nums ${sort === item.key ? 'text-t1' : 'text-t2'}`}>
                            {item.key === 'estimate' ? percent(article.estimate) : item.value(article).toLocaleString('fr-FR')}
                          </span>
                          {item.label}
                        </span>
                      ))}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <p className="mt-3 max-w-2xl text-xs leading-relaxed text-t3">
              Le score est la part de lecteurs attendue jusqu’au bout. Avec peu de lecteurs, il reste proche de la moyenne du blog,
              puis suit l’article à mesure qu’ils arrivent : deux lecteurs sur deux ne passent pas devant quarante sur cinquante.
            </p>
          </>
        )}
      </AdminState>
      <ArticleSheet key={open?.slug ?? ''} article={open} onClose={() => setOpen(null)} />
    </AdminSection>
  );
}
