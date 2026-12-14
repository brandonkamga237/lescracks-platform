import { Link } from 'react-router-dom';

import { AdminModal } from '@/components/admin/AdminTable';
import ShareLinks from '@/components/admin/ShareLinks';
import { percent } from '@/lib/dashboardNotes';
import type { ArticlePerformance } from '@/services/types';

interface ArticleSheetProps {
  article: ArticlePerformance | null;
  onClose: () => void;
}

/** Everything about one article on one sheet, with a link to copy for each network. */
export default function ArticleSheet({ article, onClose }: ArticleSheetProps) {
  if (!article) return null;
  const path = `/blog/${article.slug}`;
  const figures = [
    { label: 'Lecteurs', value: article.opened.toLocaleString('fr-FR') },
    { label: 'Allés au bout', value: article.completed.toLocaleString('fr-FR'), detail: article.opened ? percent(article.completed / article.opened) : undefined },
    { label: 'Inscriptions amenées', value: article.signups.toLocaleString('fr-FR') },
  ];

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
      <ShareLinks path={path} />
      <Link to={path} target="_blank" className="mt-6 inline-block text-sm font-medium text-gold-ink hover:underline">Lire l’article</Link>
    </AdminModal>
  );
}
