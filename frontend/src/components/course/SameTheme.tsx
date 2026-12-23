import ArticleRow from '@/components/blog/ArticleRow';
import { useApi } from '@/hooks/useApi';
import { api } from '@/services/api';

const SHOWN = 2;

interface SameThemeProps {
  /** The theme of the course; a course without one has nothing to suggest. */
  categoryId: number | null;
}

/** Where to go on after a course or a lesson: the latest articles filed under the same theme. */
export default function SameTheme({ categoryId }: SameThemeProps) {
  const related = useApi(async (signal) => {
    if (categoryId === null) return [];
    return (await api.searchArticles({ categoryId, size: SHOWN }, signal)).content;
  }, [categoryId], `course-theme:${categoryId}`);

  const articles = related.data ?? [];
  if (articles.length === 0) return null;
  return (
    <section aria-labelledby="same-theme-title" className="mt-14">
      <h2 id="same-theme-title" className="text-xl font-semibold tracking-tight text-t1">Dans le même thème</h2>
      <ul className="mt-2">{articles.map((article) => <li key={article.id}><ArticleRow article={article} dense /></li>)}</ul>
    </section>
  );
}
