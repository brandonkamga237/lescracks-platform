import ArticleRow from '@/components/blog/ArticleRow';
import { DrawLine } from '@/components/motion/DrawLine';
import { Drift } from '@/components/motion/Drift';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import type { ArticleSummary } from '@/services/types';

/** The latest articles of the blog; each row slides in with the scroll. */
export default function LatestArticles({ articles }: { articles: ArticleSummary[] }) {
  return (
    <section id="blog" aria-labelledby="articles-title">
      <Container className="pb-28 pt-16 sm:pt-20">
        <SectionHeading id="articles-title" eyebrow="Blog" title={['À lire.', { text: 'Les derniers articles du blog.', className: 'text-white/40' }]} action={{ to: '/blog', label: 'Tous les articles' }} />
        <div className="relative mt-14">
          <DrawLine className="top-0 bg-gold-400/50" />
          <ul className="overflow-hidden">
            {articles.map((article) => (
              <li key={article.id}>
                <Drift x={[-96, 0]} opacity={[0, 1]} offset={['start end', 'start 0.8']}><ArticleRow article={article} /></Drift>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
