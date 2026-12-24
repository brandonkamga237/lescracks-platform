import { useState } from 'react';
import { Link } from 'react-router-dom';

import { articlePath } from '@/lib/slugs';
import type { ArticleSummary } from '@/services/types';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

/** An article as one line of a short list: its cover, then the title and its facts. */
export default function ArticleRow({ article }: { article: ArticleSummary }) {
  const [broken, setBroken] = useState(false);
  const published = article.publishedAt ?? article.createdAt;
  return (
    <Link to={articlePath(article)} className="group flex items-center gap-4 py-3 sm:gap-5">
      {article.coverImage && !broken && (
        <img src={article.coverImage} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} className="aspect-video w-28 shrink-0 rounded-control bg-noir-900 object-contain sm:w-36" />
      )}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-3 font-semibold leading-snug tracking-tight text-t1 transition-colors [overflow-wrap:anywhere] group-hover:text-gold-ink sm:line-clamp-2">{article.title}</span>
        <span className="mt-1.5 block text-[13px] text-t4"><time dateTime={published}>{dateFormat.format(new Date(published))}</time>, {article.readingMinutes ?? 1} min</span>
      </span>
    </Link>
  );
}
