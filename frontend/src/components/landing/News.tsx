import { Link } from 'react-router-dom';

import ArticleRow from '@/components/blog/ArticleRow';
import EventRow from '@/components/events/EventRow';
import { SectionHeading } from '@/components/ui/section-heading';
import type { ArticleSummary, BlogTheme, EventSummary } from '@/services/types';

interface NewsProps {
  /** The articles after the one the front page already shows. */
  articles: ArticleSummary[];
  themes: BlogTheme[];
  /** The rendez-vous after the one the front page already shows. */
  events: EventSummary[];
  eventsLoading: boolean;
  /** Whether the front page announces a rendez-vous. */
  hasNextEvent: boolean;
}

/** What is there now: the latest articles and their themes, beside the rest of the agenda. */
export default function News({ articles, themes, events, eventsLoading, hasNextEvent }: NewsProps) {
  const written = themes.filter((theme) => theme.articleCount > 0);
  return (
    <div className="mx-auto grid w-full max-w-[1320px] gap-10 border-t border-line px-4 py-10 sm:px-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16 lg:py-20">
      <section id="blog" aria-labelledby="articles-title" className="min-w-0 scroll-mt-24">
        <SectionHeading id="articles-title" title="À lire" action={{ to: '/blog', label: 'Tous les articles' }} />
        {articles.length > 0 && <ul className="mt-4 border-t border-line">{articles.map((article) => <li key={article.id}><ArticleRow article={article} dense /></li>)}</ul>}
        {written.length > 0 && (
          <ul aria-label="Thèmes" className="mt-5 flex flex-wrap gap-2">
            {written.map((theme) => (
              <li key={theme.id}>
                <Link to={`/blog?theme=${theme.slug}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-sm text-t2 transition-colors hover:border-line-strong hover:text-t1 [@media(pointer:fine)]:min-h-9">
                  {theme.name}<span className="tabular-nums text-t4">{theme.articleCount}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="rendez-vous" aria-labelledby="events-title" className="min-w-0 scroll-mt-24">
        <SectionHeading id="events-title" title="Agenda" action={{ to: '/rendez-vous', label: 'Tout l’agenda' }} />
        {events.length > 0
          ? <ul className="mt-4 border-t border-line">{events.map((event) => <li key={event.id}><EventRow event={event} dense /></li>)}</ul>
          : !eventsLoading && <p className="mt-4 border-t border-line pt-4 text-sm text-t3">{hasNextEvent ? 'Pas d’autre rendez-vous annoncé pour l’instant.' : 'Aucun rendez-vous annoncé pour l’instant.'}</p>}
      </section>
    </div>
  );
}
