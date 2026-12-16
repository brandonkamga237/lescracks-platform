import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Clock3, Eye } from '@/components/icons';

import { TypeTag } from '@/components/ui/type-tag';
import { articlePath } from '@/lib/slugs';
import { VIEWS_SHOWN_FROM } from '@/lib/socialProof';
import type { ArticleSummary } from '@/services/types';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });

interface ArticleCardProps {
  article: ArticleSummary;
}

/** An article as a card, for the dashboard's rails: the cover, the title, then its facts at the foot. */
export default function ArticleCard({ article }: ArticleCardProps) {
  const [broken, setBroken] = useState(false);
  const published = article.publishedAt ?? article.createdAt;
  const views = article.viewCount ?? 0;
  const cover = article.coverImage && !broken;

  return (
    <Link
      to={articlePath(article)}
      className="group relative flex h-full flex-col overflow-hidden rounded-card border border-line-soft bg-card transition-colors duration-200 hover:border-gold-400/40"
    >
      <div className="relative aspect-[16/9] shrink-0 overflow-hidden bg-noir-900">
        {cover
          ? <img src={article.coverImage} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} className="h-full w-full object-cover" />
          : (
            // No cover: a typographic one stands in, so the card never opens on an empty block.
            <div aria-hidden="true" className="dots absolute inset-0 flex items-center justify-center bg-cover-sky font-mono text-4xl text-sky">
              {'</>'}
              <span className="label absolute left-3 top-3 max-w-[70%] truncate !text-sky/70">{article.categoryName}</span>
            </div>
          )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-4">
        <h3 className="line-clamp-2 text-[17px] font-semibold leading-snug tracking-tight transition-colors group-hover:text-gold-ink">{article.title}</h3>
        {article.description && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-t3">{article.description}</p>}
        <div aria-hidden="true" className="min-h-4 flex-1" />

        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line-soft pt-3">
          <p className="flex min-w-0 items-center gap-2">
            <TypeTag kind="article">Article</TypeTag>
            {article.categoryName && <span className="truncate text-xs text-t3">{article.categoryName}</span>}
          </p>
          <p className="flex items-center gap-3 text-xs text-t4">
            <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /><time dateTime={published}>{dateFormat.format(new Date(published))}</time></span>
            <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" aria-hidden="true" />{article.readingMinutes ?? 1} min</span>
            {views >= VIEWS_SHOWN_FROM && <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" aria-hidden="true" />{views.toLocaleString('fr-FR')}<span className="sr-only"> lectures</span></span>}
          </p>
        </div>
      </div>
    </Link>
  );
}
