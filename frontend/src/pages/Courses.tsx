import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { X } from '@/components/icons';

import CatalogFilterSheet from '@/components/catalog/CatalogFilterSheet';
import CatalogFilters from '@/components/catalog/CatalogFilters';
import ThemeChips from '@/components/catalog/ThemeChips';
import SEO from '@/components/common/SEO';
import CourseCard from '@/components/course/CourseCard';
import { Stagger, StaggerItem } from '@/components/motion/Stagger';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Pager } from '@/components/ui/pager';
import { PillTabs } from '@/components/ui/pill-tabs';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { SpaceHeader } from '@/components/ui/space-header';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { LIST_PAGE_SIZE } from '@/lib/filters';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import Formations from '@/pages/Formations';

type Progress = 'doing' | 'done';

function positive(value: string | null): number | undefined {
  if (!value || !/^[1-9]\d{0,9}$/.test(value)) return undefined;
  return Number(value);
}

/** The courses, filtered by theme and tag; a member can also narrow them to those under way or finished. Until one is published, the page says they are coming. */
export default function Courses() {
  const [params, setParams] = useSearchParams();
  const page = positive(params.get('page')) ?? 1;
  const tagId = positive(params.get('tag'));
  const themeSlug = params.get('theme') ?? undefined;
  const [progress, setProgress] = useState<Progress | undefined>();
  const { isSignedIn, isAdmin } = useSession();
  // A member with questions to review is offered the sitting; an administrator has no review.
  const review = useApi((signal) => (isSignedIn && !isAdmin ? api.review(signal) : Promise.resolve(null)), [isSignedIn, isAdmin]);
  const due = review.data?.due ?? 0;

  // The themes and tags are counted over every published course, so one cheap call gives them whatever the filters.
  const facets = useApi((signal) => api.courses({ size: 1 }, signal), [], 'course-facets');
  const themes = (facets.data?.themes ?? []).map((item) => ({ id: item.id, name: item.name, slug: item.slug ?? String(item.id), count: item.courses }));
  const tags = (facets.data?.tags ?? []).map((item) => ({ id: item.id, name: item.name }));
  const theme = themes.find((item) => item.slug === themeSlug);
  const tag = tags.find((item) => item.id === tagId);
  const waitingForTheme = Boolean(themeSlug) && !facets.data && !facets.error;
  const catalog = useApi(
    (signal) => (waitingForTheme ? new Promise<never>(() => undefined) : api.courses({ categoryId: theme?.id, tagId, page: page - 1, size: LIST_PAGE_SIZE }, signal)),
    [theme?.id, tagId, page, waitingForTheme],
    waitingForTheme ? undefined : `courses:${theme?.id ?? ''}:${tagId ?? ''}:${page}`,
  );

  const listed = catalog.data?.courses.content ?? [];
  const signedIn = listed.some((course) => course.done !== null);
  const courses = listed.filter((course) => progress === undefined || (progress === 'done' ? course.done !== null && course.done >= course.lessons && course.lessons > 0 : course.done !== null && course.done > 0 && course.done < course.lessons));
  const total = catalog.data?.courses.totalElements ?? 0;
  const filtered = Boolean(theme || tag);
  const nothingYet = !filtered && !facets.loading && !facets.error && facets.data?.courses.totalElements === 0;

  function update(changes: Record<string, string | undefined>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  }

  const chooseTheme = (slug: string | undefined) => update({ theme: slug });
  const chooseTag = (id: number | undefined) => update({ tag: id ? String(id) : undefined });
  const clearAll = () => { setProgress(undefined); setParams({}); };

  if (nothingYet) return <Formations />;

  return (
    <>
      <SEO title="Cours" description="Les cours LesCracks : des leçons à suivre dans l’ordre ou à la carte, avec des questions pour vérifier ce que tu retiens." url="/cours" />
      <SpaceHeader title="Cours" meta={!catalog.loading && !catalog.error ? `${total} cours` : undefined}
        lead="Des leçons à lire, à regarder et à pratiquer, avec des questions pour vérifier ce que tu retiens."
        action={due > 0 ? <Button asChild variant="secondary"><Link to="/cours/revision">Réviser · {due} question{due > 1 ? 's' : ''}</Link></Button> : undefined} />

      <Container className="grid gap-x-10 gap-y-5 pb-20 lg:grid-cols-[14rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <div className="sticky top-16 z-30 -mx-4 space-y-3 border-b border-line-soft bg-page/90 px-4 pb-3 pt-2 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:contents lg:space-y-0">
          <div className="flex min-w-0 gap-2 lg:col-start-2">
            {signedIn && <PillTabs<Progress> legend="Avancement" options={[['doing', 'En cours'], ['done', 'Terminés']]} value={progress} onChange={setProgress} allLabel="Tous" />}
            <CatalogFilterSheet noun="cours" themes={themes} tags={tags} theme={theme?.slug} tag={tagId} onTheme={chooseTheme} onTag={chooseTag}
              onClear={() => update({ theme: undefined, tag: undefined })} found={catalog.loading ? undefined : total} className="ml-auto lg:hidden" />
          </div>
          <ThemeChips themes={themes} theme={theme?.slug} onTheme={chooseTheme} className="lg:hidden" />
          <aside aria-label="Filtres" className="hidden min-w-0 lg:sticky lg:top-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:block lg:self-start">
            <CatalogFilters themes={themes} tags={tags} theme={theme?.slug} tag={tagId} onTheme={chooseTheme} onTag={chooseTag} />
          </aside>
        </div>

        <div className="min-w-0 lg:col-start-2">
          {filtered && (
            <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
              {theme && <span className="rounded-full bg-card px-3 py-1 text-t2">{theme.name}</span>}
              {tag && <span className="rounded-full bg-card px-3 py-1 text-t2">#{tag.name}</span>}
              <button type="button" onClick={clearAll} className="inline-flex items-center gap-1 px-2 text-t4 transition-colors hover:text-t1"><X className="h-3.5 w-3.5" aria-hidden="true" />Tout effacer</button>
            </div>
          )}

          <div role="region" aria-label="Cours" aria-live="polite" aria-busy={catalog.loading}>
            {catalog.loading && listed.length === 0 && (
              <Loading label="Chargement des cours…" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {[0, 1, 2].map((index) => <Skeleton key={index} className="h-72" />)}
              </Loading>
            )}
            {catalog.error && <ErrorState title="Les cours sont momentanément indisponibles." message={catalog.error.message} onRetry={catalog.reload} />}
            {!catalog.loading && !catalog.error && courses.length === 0 && (
              <EmptyState
                title={progress ? (progress === 'done' ? 'Tu n’as pas encore terminé de cours.' : 'Aucun cours en cours.') : 'Aucun cours ne correspond.'}
                description={progress ? 'Ouvre un cours et ses leçons s’y comptent au fil de tes réponses.' : 'Essaie une autre catégorie ou un autre tag.'}
                action={<Button type="button" variant="secondary" onClick={clearAll}>Voir tous les cours</Button>}
              />
            )}
            {courses.length > 0 && !catalog.error && (
              <div className={cn('transition-opacity', catalog.loading && 'opacity-60')}>
                <h2 className="sr-only">Liste des cours</h2>
                <Stagger key={`${theme?.id}:${tagId}:${page}:${progress}`} className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                  {courses.map((course) => <StaggerItem key={course.slug}><CourseCard course={course} /></StaggerItem>)}
                </Stagger>
                <Pager page={page} totalPages={catalog.data?.courses.totalPages ?? 0} onPageChange={(value) => update({ page: value > 1 ? String(value) : undefined })} />
              </div>
            )}
          </div>
        </div>
      </Container>
    </>
  );
}
