import { useState } from 'react';
import { Link } from 'react-router-dom';

import { articlePath } from '@/lib/slugs';
import { cn } from '@/lib/utils';
import type { ArticleSummary } from '@/services/types';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

/** An article as one line of a list: the title and its facts, the cover small on the right. */
export default function ArticleRow({ article, dense = false }: { article: ArticleSummary; dense?: boolean }) {
  const [broken, setBroken] = useState(false);
  const published = article.publishedAt ?? article.createdAt;
  return (
    <Link to={articlePath(article)} className={cn('group flex items-start gap-4 border-b border-line-soft sm:gap-6', dense ? 'py-4' : 'py-4 sm:py-5')}>
      <span className="min-w-0 flex-1">
        <span className={cn('block font-semibold leading-snug tracking-tight text-t1 transition-colors group-hover:text-gold-ink', dense ? 'line-clamp-2 text-base' : 'line-clamp-3 text-[17px] sm:line-clamp-2 sm:text-xl')}>{article.title}</span>
        {!dense && article.description && <span className="mt-1.5 hidden text-sm leading-relaxed text-t3 sm:line-clamp-2">{article.description}</span>}
        <span className="mt-2 block text-[13px] text-t4">
          {article.categoryName && <>{article.categoryName} · </>}
          <time dateTime={published}>{dateFormat.format(new Date(published))}</time> · {article.readingMinutes ?? 1} min
        </span>
      </span>
      {article.coverImage && !broken && (
        <img src={article.coverImage} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)}
          className={cn('shrink-0 rounded-card border border-line-soft object-cover', dense ? 'h-16 w-16' : 'h-20 w-20 sm:h-24 sm:w-40')} />
      )}
    </Link>
  );
}
