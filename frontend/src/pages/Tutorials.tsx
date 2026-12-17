import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { X } from '@/components/icons';

import CatalogFilterSheet from '@/components/catalog/CatalogFilterSheet';
import CatalogFilters from '@/components/catalog/CatalogFilters';
import ThemeChips from '@/components/catalog/ThemeChips';
import SEO from '@/components/common/SEO';
import { YouTubeIcon } from '@/components/icons/BrandIcons';
import { Stagger, StaggerItem } from '@/components/motion/Stagger';
import TutorialCard from '@/components/tutorials/TutorialCard';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Pager } from '@/components/ui/pager';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { SearchField } from '@/components/ui/search-field';
import { SpaceHeader } from '@/components/ui/space-header';
import { YOUTUBE_CHANNEL_URL } from '@/config/site';
import { useApi } from '@/hooks/useApi';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { LIST_PAGE_SIZE } from '@/lib/filters';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';

function positive(value: string | null): number | undefined {
  if (!value || !/^[1-9]\d{0,9}$/.test(value)) return undefined;
  return Number(value);
}

const FOLLOW = <Button asChild variant="secondary"><a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer"><YouTubeIcon className="h-4 w-4" />Suivre la chaîne</a></Button>;

/** The tutorials, browsed like the blog: a search, the themes and tags beside it, the videos as cards. */
export default function Tutorials() {
  const [params, setParams] = useSearchParams();
  const page = positive(params.get('page')) ?? 1;
  const tagId = positive(params.get('tag'));
  const themeSlug = params.get('theme') ?? undefined;
  const search = params.get('q') ?? '';
  const [typed, setTyped] = useState(search);
  const settled = useDebouncedValue(typed.trim(), 350);

  const themes = useApi((signal) => api.tutorialThemes(signal), [], 'tutorial-themes');
  const tags = useApi((signal) => api.tags(signal), [], 'tags');
  const theme = themes.data?.find((item) => item.slug === themeSlug);
  const filterThemes = (themes.data ?? []).map((item) => ({ ...item, count: item.tutorialCount }));
  const tag = tags.data?.find((item) => item.id === tagId);
  const waitingForTheme = Boolean(themeSlug) && !themes.data && !themes.error;
  const catalog = useApi(
    (signal) => (waitingForTheme ? new Promise<never>(() => undefined) : api.tutorials({ search: search || undefined, categoryId: theme?.id, tagId, page: page - 1, size: LIST_PAGE_SIZE }, signal)),
    [search, theme?.id, tagId, page, waitingForTheme],
    waitingForTheme ? undefined : `tutorials:${search}:${theme?.id ?? ''}:${tagId ?? ''}:${page}`,
  );
  const tutorials = catalog.data?.content ?? [];
  const total = catalog.data?.totalElements ?? 0;
  const filtered = Boolean(search || theme || tagId);
  // No tutorial at all yet: a search and filters would have nothing to choose from.
  const nothingYet = !filtered && !catalog.loading && !catalog.error && total === 0;

  function update(changes: Record<string, string | undefined>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!('page' in changes)) next.delete('page');
    setParams(next, { replace: 'q' in changes });
  }

  useEffect(() => {
    if (settled !== search) update({ q: settled || undefined });
  }, [settled]); // eslint-disable-line react-hooks/exhaustive-deps

  function clearAll() {
    setTyped('');
    setParams({});
  }

  const chooseTheme = (slug: string | undefined) => update({ theme: slug });
  const chooseTag = (id: number | undefined) => update({ tag: id ? String(id) : undefined });

  return (
    <>
      <SEO title="Tutoriels" description="Les tutoriels vidéo LesCracks, classés par catégorie et par tag, pour apprendre la tech en pratiquant." url="/tutoriels" />
      <SpaceHeader title="Tutoriels" meta={!catalog.loading && !catalog.error && !nothingYet ? `${total} tutoriel${total > 1 ? 's' : ''}${filtered ? ' trouvé' + (total > 1 ? 's' : '') : ''}` : undefined} action={FOLLOW} />

      <Container className="grid gap-x-10 gap-y-5 pb-20 lg:grid-cols-[14rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        {!nothingYet && <div className="sticky top-16 z-30 -mx-4 space-y-3 border-b border-line-soft bg-page/90 px-4 pb-3 pt-2 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:contents lg:space-y-0">
          <div className="flex min-w-0 gap-2 lg:col-start-2">
            <SearchField value={typed} onChange={setTyped} label="Rechercher un tutoriel" className="min-w-0 flex-1" />
            <CatalogFilterSheet noun="tutoriel" themes={filterThemes} tags={tags.data ?? []} theme={theme?.slug} tag={tagId}
              onTheme={chooseTheme} onTag={chooseTag} onClear={() => update({ theme: undefined, tag: undefined })}
              found={catalog.loading ? undefined : total} className="lg:hidden" />
          </div>
          <ThemeChips themes={filterThemes} theme={theme?.slug} onTheme={chooseTheme} className="lg:hidden" />

          <aside aria-label="Filtres" className="hidden min-w-0 lg:sticky lg:top-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:block lg:self-start">
            <CatalogFilters themes={filterThemes} tags={tags.data ?? []} theme={theme?.slug} tag={tagId} onTheme={chooseTheme} onTag={chooseTag} />
          </aside>
        </div>}

        <div className={cn('min-w-0', nothingYet ? 'lg:col-span-2' : 'lg:col-start-2')}>
          {filtered && (
            <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
              {search && <span className="rounded-full bg-card px-3 py-1 text-t2">« {search} »</span>}
              {theme && <span className="rounded-full bg-card px-3 py-1 text-t2">{theme.name}</span>}
              {tag && <span className="rounded-full bg-card px-3 py-1 text-t2">#{tag.name}</span>}
              <button type="button" onClick={clearAll} className="inline-flex items-center gap-1 px-2 text-t4 transition-colors hover:text-t1"><X className="h-3.5 w-3.5" aria-hidden="true" />Tout effacer</button>
            </div>
          )}

          <div role="region" aria-label="Tutoriels" aria-live="polite" aria-busy={catalog.loading}>
            {catalog.loading && tutorials.length === 0 && (
              <Loading label="Chargement des tutoriels…" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {[0, 1, 2].map((index) => <Skeleton key={index} className="h-72" />)}
              </Loading>
            )}
            {catalog.error && <ErrorState title="Les tutoriels sont momentanément indisponibles." message={catalog.error.message} onRetry={catalog.reload} />}
            {!catalog.loading && !catalog.error && tutorials.length === 0 && (
              <EmptyState
                title={filtered ? 'Aucun tutoriel ne correspond.' : 'Les premiers tutoriels arrivent.'}
                description={filtered ? 'Essaie d’autres mots, une autre catégorie ou un autre tag.' : 'Ils apparaîtront ici dès leur publication.'}
                action={filtered
                  ? <Button type="button" variant="secondary" onClick={clearAll}>Voir tous les tutoriels</Button>
                  : <Button asChild variant="secondary"><Link to="/blog">Lire le blog en attendant</Link></Button>}
              />
            )}
            {tutorials.length > 0 && !catalog.error && (
              <div className={cn('transition-opacity', catalog.loading && 'opacity-60')}>
                {/* The cards are h3: this is the h2 a screen reader expects between them and the page title. */}
                <h2 className="sr-only">Liste des tutoriels</h2>
                <Stagger key={`${search}:${theme?.id}:${tagId}:${page}`} className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                  {tutorials.map((tutorial) => <StaggerItem key={tutorial.id}><TutorialCard tutorial={tutorial} /></StaggerItem>)}
                </Stagger>
                <Pager page={page} totalPages={catalog.data?.totalPages ?? 0} onPageChange={(value) => update({ page: value > 1 ? String(value) : undefined })} />
              </div>
            )}
          </div>
        </div>
      </Container>
    </>
  );
}
