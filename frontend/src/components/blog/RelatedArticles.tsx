import { Link } from 'react-router-dom';
import { ArrowUpRight } from '@/components/icons';

import ArticleRow from '@/components/blog/ArticleRow';
import { useApi } from '@/hooks/useApi';
import { api } from '@/services/api';
import type { ArticleSummary } from '@/services/types';

const SHOWN = 2;

/** What to read after this one: its category first, the latest articles when it is alone there. */
export default function RelatedArticles({ article }: { article: ArticleSummary }) {
  const related = useApi(async (signal) => {
    const others = async (categoryId?: number) => {
      const page = await api.searchArticles({ categoryId, size: SHOWN + 1 }, signal);
      return page.content.filter((item) => item.id !== article.id).slice(0, SHOWN);
    };
    const same = await others(article.categoryId);
    return same.length > 0 ? { title: 'Dans la même catégorie', items: same } : { title: 'Derniers articles', items: await others() };
  }, [article.id, article.categoryId], `related:${article.id}`);

  return (
    <section aria-labelledby="related-title" className="mt-16 max-w-[46rem]">
      {related.data && related.data.items.length > 0 && (
        <>
          <h2 id="related-title" className="text-xl font-semibold tracking-tight text-t1">{related.data.title}</h2>
          <ul className="mt-2">
            {related.data.items.map((item) => <li key={item.id}><ArticleRow article={item} dense /></li>)}
          </ul>
        </>
      )}
      <Link to="/blog" className="group mt-4 inline-flex min-h-11 items-center gap-2 text-sm text-t2 transition-colors hover:text-t1">
        Tous les articles<ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    </section>
  );
}
