import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle } from '@/components/icons';

import ArticleCover from '@/components/blog/ArticleCover';
import ArticleOutline from '@/components/blog/ArticleOutline';
import ArticleRenderer from '@/components/blog/ArticleRenderer';
import ReadingProgress from '@/components/blog/ReadingProgress';
import ReadingSettings from '@/components/blog/ReadingSettings';
import RelatedCourses from '@/components/course/RelatedCourses';
import RelatedArticles from '@/components/blog/RelatedArticles';
import ArticleComments from '@/components/community/ArticleComments';
import ReadMarker from '@/components/common/ReadMarker';
import SEO from '@/components/common/SEO';
import ShareButton from '@/components/common/ShareButton';
import StickyActionBar from '@/components/common/StickyActionBar';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { useStoredChoice } from '@/hooks/useStoredChoice';
import { useTheme } from '@/hooks/useThemePreference';
import { PALETTES, TEXT_SIZES } from '@/lib/readingSettings';
import { articlePath } from '@/lib/slugs';
import { cn } from '@/lib/utils';
import { browserVisitorId } from '@/lib/visitor';
import { VIEWS_SHOWN_FROM } from '@/lib/socialProof';
import { api } from '@/services/api';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} className="h-5 w-5 shrink-0 text-gold-ink" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
    </svg>
  );
}

const COUNT = 'rounded-full bg-tint/10 px-2 py-0.5 text-xs tabular-nums text-t2';
// One of the three equal buttons of the phone bar: icon and short label on one line, never wider than its cell.
const BAR_BUTTON = 'flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-control border px-2 text-[13px] font-medium transition-colors disabled:opacity-50';

/** An article: title and reading time up front, the text in a reading column, reactions beside it. */
export default function BlogPost() {
  const { slug = '' } = useParams();
  const { isSignedIn, signIn } = useSession();
  const hasSlug = slug.trim().length > 0;
  const post = useApi((signal) => (hasSlug ? api.article(slug, signal) : Promise.resolve(null)), [slug, hasSlug], `article:${slug}`);
  const loaded = hasSlug && !post.loading && !post.error && post.data ? post.data : null;
  const likes = useApi((signal) => (loaded ? api.resourceLikes(loaded.id, signal) : Promise.resolve(null)), [loaded?.id, isSignedIn]);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const [liking, setLiking] = useState(false);
  const [mine, setMine] = useState<{ liked: boolean; count: number } | null>(null);
  const [views, setViews] = useState<{ id: number; count: number } | null>(null);
  const [commentCount, setCommentCount] = useState(0);
  // Until the reader picks a sheet, the article follows the theme of the site.
  const [palette, setPalette] = useStoredChoice('reading:palette', PALETTES, useTheme() === 'light' ? 'paper' : 'night');
  const [textSize, setTextSize] = useStoredChoice('reading:size', TEXT_SIZES, 'medium');
  // Once per article and page: the development double effect would otherwise post twice.
  const counted = useRef<number | null>(null);
  const actions = useRef<HTMLElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const missing = !hasSlug || post.error?.status === 404;
  const published = loaded ? loaded.publishedAt ?? loaded.createdAt : undefined;
  const liked = mine?.liked ?? likes.data?.liked ?? false;
  const likeCount = mine?.count ?? likes.data?.count ?? 0;

  useEffect(() => {
    if (!loaded || counted.current === loaded.id) return;
    counted.current = loaded.id;
    api.recordArticleView(loaded.id, browserVisitorId())
      .then(({ viewCount }) => setViews({ id: loaded.id, count: viewCount }))
      .catch(() => undefined);
  }, [loaded]);
  const viewCount = loaded ? (views?.id === loaded.id ? views.count : loaded.viewCount ?? 0) : 0;

  function goToDiscussion() {
    document.getElementById('discussion')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function toggleLike() {
    if (!loaded) return;
    if (!isSignedIn) { signIn(articlePath(loaded)); return; }
    if (liking) return;
    setLiking(true);
    try {
      const status = liked ? await api.unlikeResource(loaded.id) : await api.likeResource(loaded.id);
      setMine({ liked: status.liked, count: status.count });
    } finally { setLiking(false); }
  }

  return (
    <article>
      <SEO title={loaded?.title ?? (missing ? 'Article introuvable' : 'Article')} description={loaded?.description ?? 'Les articles du blog LesCracks.'} image={loaded?.coverImage || undefined} url={loaded ? articlePath(loaded) : '/blog'} />
      <Container className="pt-6 sm:pt-8">
        <div className="flex max-w-[46rem] flex-wrap items-center gap-3">
          <Link to="/blog" className="group inline-flex min-h-11 items-center gap-2 text-sm text-t3 transition-colors hover:text-t1">
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />Tous les articles
          </Link>
          {loaded && <ReadingSettings palette={palette} onPaletteChange={setPalette} size={textSize} onSizeChange={setTextSize} />}
        </div>

        {hasSlug && post.loading && (
          <Loading label="Chargement de l’article…" className="max-w-[46rem] space-y-4 py-6">
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="aspect-[16/9]" />
          </Loading>
        )}
        {missing && <div className="py-16"><EmptyState title="Cet article est introuvable." description="Il a peut-être été retiré, ou le lien est incomplet." action={<Button asChild variant="secondary"><Link to="/blog">Retour au blog</Link></Button>} /></div>}
        {!missing && post.error && <div className="py-16"><ErrorState title="Impossible de charger l’article." message={post.error.message} onRetry={post.reload} /></div>}
      </Container>

      {loaded && (
        <Container className="pb-24 pt-3">
          <ReadingProgress target={sheet} />
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-10">
            {/* Edge to edge on a phone: a margin around the sheet would narrow the line for nothing. */}
            <div ref={sheet} data-palette={palette} data-text-size={textSize} className="-mx-4 min-w-0 px-4 py-5 sm:mx-0 sm:max-w-[46rem] sm:rounded-card sm:border sm:border-line-soft sm:px-8 sm:py-8">
              <header className="pb-6">
                {loaded.categoryName && <p className="text-sm font-medium text-gold-ink">{loaded.categoryName}</p>}
                <h1 className="mt-2 break-words text-[1.75rem] font-bold leading-tight tracking-tight text-t1 sm:text-4xl">{loaded.title}</h1>
                <p className="mt-3 text-sm text-t4">
                  {published && <>Publié le <time dateTime={published}>{dateFormat.format(new Date(published))}</time> · </>}
                  {loaded.readingMinutes ?? 1} min de lecture
                  {viewCount >= VIEWS_SHOWN_FROM && <> · {viewCount.toLocaleString('fr-FR')} lectures</>}
                </p>
              </header>
              <div ref={cover} className="relative aspect-[16/9] overflow-hidden rounded-card bg-noir-900">
                {loaded.coverImage && failedImage !== loaded.coverImage
                  ? <img src={loaded.coverImage} alt={`Illustration de ${loaded.title}`} onError={() => setFailedImage(loaded.coverImage)} className="h-full w-full object-contain" />
                  : <ArticleCover size="spotlight" />}
              </div>
              <p className="mt-8 whitespace-pre-line break-words text-lg font-medium leading-relaxed text-t1">{loaded.description}</p>
              <hr className="my-8 border-line" />
              <ArticleOutline body={loaded.body} placement="column" />
              <ArticleRenderer article={loaded} />
              <ReadMarker event="Article lu en entier" data={{ article: loaded.slug ?? String(loaded.id) }} />
              {loaded.tags.length > 0 && (
                <ul aria-label="Sujets abordés" className="mt-12 flex flex-wrap gap-2">
                  {loaded.tags.map((tag) => <li key={tag} className="rounded-full border border-line px-3 py-1.5 text-sm text-t3">{tag}</li>)}
                </ul>
              )}
            </div>

            <div className="space-y-8 lg:sticky lg:top-6">
            <ArticleOutline body={loaded.body} placement="margin" />
            <aside ref={actions} aria-label="Réagir à l’article" className="rounded-card border border-line-soft bg-card p-5">
              <p className="text-sm leading-relaxed text-t3">Cet article t’a aidé ? Fais-le savoir, ou envoie-le à quelqu’un qui en a besoin.</p>
              <Button type="button" variant="secondary" onClick={() => void toggleLike()} disabled={liking} aria-pressed={liked} className={cn('mt-5 w-full', liked && 'border-gold-400/50 bg-gold-400/10 text-t1')}>
                <Heart filled={liked} />{liked ? 'Coup de cœur envoyé' : 'Coup de cœur'}{likeCount > 0 && <span className={COUNT}>{likeCount}</span>}
              </Button>
              <Button type="button" variant="secondary" onClick={goToDiscussion} className="mt-3 w-full">
                <MessageCircle className="h-5 w-5 shrink-0 text-gold-ink" aria-hidden="true" />Commenter{commentCount > 0 && <span className={COUNT}>{commentCount}</span>}
              </Button>
              <ShareButton title={loaded.title} path={articlePath(loaded)} label="Partager l’article" className="mt-3" />
            </aside>
            </div>
          </div>

          <ArticleComments resourceId={loaded.id} returnPath={articlePath(loaded)} articleSlug={loaded.slug ?? String(loaded.id)} onCountChange={setCommentCount} />

          <RelatedArticles article={loaded} />
          <RelatedCourses categoryId={loaded.categoryId} />

          {/* On a phone the reactions sit after the article: the bar keeps them in reach while reading. */}
          <StickyActionBar anchor={actions} startAfter={cover} label="Réagir à l’article" phoneOnly yieldsWhileReading>
            <div className="grid min-w-0 flex-1 grid-cols-3 gap-1.5">
              <button type="button" onClick={() => void toggleLike()} disabled={liking} aria-pressed={liked}
                className={cn(BAR_BUTTON, liked ? 'border-gold-400/40 bg-gold-400/15 text-t1' : 'border-line bg-tint/[0.04] text-t1 hover:text-t1')}>
                <Heart filled={liked} /><span className="truncate">{likeCount > 0 ? likeCount : 'J’aime'}</span><span className="sr-only"> coup de cœur</span>
              </button>
              <button type="button" onClick={goToDiscussion} className={cn(BAR_BUTTON, 'border-line bg-tint/[0.04] text-t1 hover:text-t1')}>
                <MessageCircle className="h-5 w-5 shrink-0 text-gold-ink" aria-hidden="true" /><span className="truncate">{commentCount > 0 ? commentCount : 'Avis'}</span><span className="sr-only">{commentCount > 0 ? ' commentaires' : ' : commenter'}</span>
              </button>
              <ShareButton title={loaded.title} path={articlePath(loaded)} label="Partager" variant="primary" className="min-w-0 [&>button]:min-h-11 [&>button]:px-2 [&>button]:text-[13px]" />
            </div>
          </StickyActionBar>
        </Container>
      )}
    </article>
  );
}
