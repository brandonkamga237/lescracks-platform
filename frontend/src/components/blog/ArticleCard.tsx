import { useState } from 'react';
import { Link } from 'react-router-dom';

import ArticleCover from '@/components/blog/ArticleCover';
import { articlePath } from '@/lib/slugs';
import { cn } from '@/lib/utils';
import type { ArticleSummary } from '@/services/types';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

interface ArticleCardProps {
  article: ArticleSummary;
  /** The first of a list: its cover takes the width, its title the size of a headline. */
  lead?: boolean;
}

/** An article recognised by its cover: shown whole and large, the title under it. */
export default function ArticleCard({ article, lead = false }: ArticleCardProps) {
  const [broken, setBroken] = useState(false);
  const published = article.publishedAt ?? article.createdAt;
  return (
    <Link to={articlePath(article)} className={cn('group grid content-start gap-4', lead && 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-center lg:gap-10')}>
      <span className="block aspect-video overflow-hidden rounded-card bg-noir-900">
        {article.coverImage && !broken
          ? <img src={article.coverImage} alt="" loading={lead ? 'eager' : 'lazy'} decoding="async" onError={() => setBroken(true)} className="h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.02] motion-reduce:transition-none" />
          : <ArticleCover />}
      </span>
      <span className="min-w-0">
        {article.categoryName && <span className="block text-[13px] text-t3">{article.categoryName}</span>}
        <span className={cn('mt-1.5 block font-semibold leading-snug tracking-tight text-t1 transition-colors [overflow-wrap:anywhere] group-hover:text-gold-ink', lead ? 'text-xl sm:text-3xl sm:leading-tight' : 'line-clamp-3 text-lg')}>{article.title}</span>
        {lead && article.description && <span className="mt-3 line-clamp-3 text-base leading-relaxed text-t3">{article.description}</span>}
        <span className="mt-2.5 block text-[13px] text-t4"><time dateTime={published}>{dateFormat.format(new Date(published))}</time>, {article.readingMinutes ?? 1} min de lecture</span>
      </span>
    </Link>
  );
}
