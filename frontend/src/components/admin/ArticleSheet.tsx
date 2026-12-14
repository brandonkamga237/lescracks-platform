import { useState } from 'react';
import { Link } from 'react-router-dom';

import { AdminModal } from '@/components/admin/AdminTable';
import { Check, Link2 } from '@/components/icons';
import { SHARE_CHANNELS, taggedLink, type ShareSource } from '@/lib/arrival';
import { percent } from '@/lib/dashboardNotes';
import type { ArticlePerformance } from '@/services/types';

interface ArticleSheetProps {
  article: ArticlePerformance | null;
  onClose: () => void;
}

/** Everything about one article on one sheet, with a link to copy for each network. */
export default function ArticleSheet({ article, onClose }: ArticleSheetProps) {
  const [copied, setCopied] = useState<ShareSource | null>(null);
  const [refused, setRefused] = useState<string | null>(null);

  if (!article) return null;
  const path = `/blog/${article.slug}`;
  const figures = [
    { label: 'Lecteurs', value: article.opened.toLocaleString('fr-FR') },
    { label: 'Allés au bout', value: article.completed.toLocaleString('fr-FR'), detail: article.opened ? percent(article.completed / article.opened) : undefined },
    { label: 'Inscriptions amenées', value: article.signups.toLocaleString('fr-FR') },
  ];

  async function copy(source: ShareSource) {
    const link = taggedLink(path, source);
    try {
      await navigator.clipboard.writeText(link);
      setRefused(null);
      setCopied(source);
    } catch {
      setCopied(null);
      setRefused(link);
    }
  }

  return (
    <AdminModal open onClose={onClose} title={article.title} description="Sur les 90 derniers jours." wide>
      <dl className="grid gap-3 sm:grid-cols-3">
        {figures.map((figure) => (
          <div key={figure.label} className="rounded-lg border border-line-soft bg-noir-800 p-4">
            <dt className="text-xs text-t3">{figure.label}</dt>
            <dd className="mt-1 font-display text-2xl font-bold text-t1">{figure.value}
              {figure.detail && <span className="ml-2 text-sm font-medium text-t3">{figure.detail}</span>}
            </dd>
          </div>
        ))}
      </dl>
      <h3 className="mb-1 mt-6 text-sm font-semibold text-t1">Partager</h3>
      <p className="mb-3 text-xs text-t3">Chaque lien porte le nom de son réseau : l’inscription qu’il amène lui est attribuée.</p>
      <div className="flex flex-wrap gap-2">
        {(Object.entries(SHARE_CHANNELS) as Array<[ShareSource, string]>).map(([source, name]) => (
          <button key={source} type="button" onClick={() => void copy(source)}
            className="inline-flex min-h-11 items-center gap-2 rounded border border-line px-3 text-sm text-t2 transition-colors hover:border-gold-400/40 hover:text-gold-ink">
            {copied === source ? <Check className="h-4 w-4" aria-hidden /> : <Link2 className="h-4 w-4" aria-hidden />}
            {copied === source ? 'Lien copié' : name}
          </button>
        ))}
      </div>
      {refused && <p role="alert" className="mt-3 break-all text-xs text-t2">Copie refusée par le navigateur : {refused}</p>}
      <Link to={path} target="_blank" className="mt-6 inline-block text-sm font-medium text-gold-ink hover:underline">Lire l’article</Link>
    </AdminModal>
  );
}
