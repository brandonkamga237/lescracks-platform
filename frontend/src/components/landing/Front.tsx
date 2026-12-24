import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from '@/components/icons';

import EventRow from '@/components/events/EventRow';
import Figures from '@/components/landing/Figures';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useBootDone } from '@/hooks/useBootDone';
import { articlePath } from '@/lib/slugs';
import { cn } from '@/lib/utils';
import type { ArticleSummary, EventSummary, PublicFigures } from '@/services/types';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

interface FrontProps {
  /** The article of the moment: the newest one. */
  article?: ArticleSummary;
  loading: boolean;
  nextEvent?: EventSummary;
  figures?: PublicFigures;
  figuresFailed: boolean;
  isSignedIn: boolean;
}

/** The gold line over the article draws itself once, when the boot screen leaves. */
function FeaturedArticle({ article }: { article: ArticleSummary }) {
  const ready = useBootDone();
  const [broken, setBroken] = useState(false);
  const published = article.publishedAt ?? article.createdAt;
  return (
    <article>
      <span aria-hidden="true" className={cn('block h-0.5 origin-left bg-gold-400', ready ? 'motion-safe:animate-draw-line' : 'motion-safe:scale-x-0')} />
      <Link to={articlePath(article)} className="group mt-4 block">
        <p className="text-sm text-gold-ink">À la une</p>
        {article.coverImage && !broken && (
          <img src={article.coverImage} alt="" decoding="async" onError={() => setBroken(true)} className="mt-3 aspect-video w-full rounded-card border border-line-soft bg-noir-900 object-contain" />
        )}
        <h2 className="mt-4 text-balance text-xl font-semibold leading-snug tracking-tight group-hover:text-gold-ink sm:text-2xl">{article.title}</h2>
        <p className="mt-2 text-sm text-t4">
          {article.categoryName && <>{article.categoryName} · </>}
          <time dateTime={published}>{dateFormat.format(new Date(published))}</time> · {article.readingMinutes ?? 1} min
        </p>
      </Link>
    </article>
  );
}

/** The front page: what LesCracks is in a few words, beside what can be read and attended now. */
export default function Front({ article, loading, nextEvent, figures, figuresFailed, isSignedIn }: FrontProps) {
  return (
    <section aria-labelledby="front-title" className="mx-auto grid w-full max-w-[1320px] gap-10 px-4 pb-10 pt-24 sm:px-8 sm:pt-28 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16 lg:pb-20 lg:pt-32">
      <div className="lg:pt-4">
        <h1 id="front-title" className="text-[clamp(2.25rem,5vw,3.5rem)] font-semibold leading-[1.05] tracking-tight">
          The School of <span className="block text-gold-ink">AI-Driven <span className="whitespace-nowrap">Engineering</span></span>
        </h1>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-t3 sm:text-lg">
          Articles, cours, examens et rendez-vous pour devenir un ingénieur solide sur ses fondamentaux, qui travaille avec l’IA et construit avec elle.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link to={isSignedIn ? '/profil' : '/inscription'}>
              {isSignedIn ? 'Mon espace' : 'Créer mon compte'}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="secondary"><Link to="/blog">Lire le blog</Link></Button>
        </div>
        {!figuresFailed && <div className="mt-8 lg:mt-12"><Figures figures={figures} /></div>}
      </div>

      <div className="min-w-0 space-y-6">
        {article ? <FeaturedArticle article={article} /> : loading && <Skeleton className="aspect-video w-full" />}
        {nextEvent && (
          <div>
            <p className="mb-1 text-sm text-t3">Prochain rendez-vous</p>
            <EventRow event={nextEvent} />
          </div>
        )}
      </div>
    </section>
  );
}
