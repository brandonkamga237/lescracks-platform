import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import CatalogLayout from '@/components/catalog/CatalogLayout';
import SEO from '@/components/common/SEO';
import CourseRow from '@/components/course/CourseRow';
import { Stagger, StaggerItem } from '@/components/motion/Stagger';
import { Button } from '@/components/ui/button';
import { Pager } from '@/components/ui/pager';
import { PillTabs } from '@/components/ui/pill-tabs';
import { RowsLoading } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { SpaceHeader } from '@/components/ui/space-header';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { LIST_PAGE_SIZE } from '@/lib/filters';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import Formations from '@/pages/Formations';

type Progress = 'doing' | 'done';
type LeastStars = '5' | '4' | '3';
const LEAST_STARS: Array<[LeastStars, string]> = [['5', '5 étoiles'], ['4', '4 étoiles et plus'], ['3', '3 étoiles et plus']];

function positive(value: string | null): number | undefined {
  if (!value || !/^[1-9]\d{0,9}$/.test(value)) return undefined;
  return Number(value);
}

/** The courses, filtered by theme and tag; a member can also narrow them to those under way or finished. Until one is published, the page says they are coming. */
export default function Courses() {
  const [params, setParams] = useSearchParams();
  const page = positive(params.get('page')) ?? 1;
  const tagId = positive(params.get('tag'));
  const leastStars = LEAST_STARS.find(([value]) => value === params.get('etoiles'))?.[0];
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
    (signal) => (waitingForTheme ? new Promise<never>(() => undefined) : api.courses({ categoryId: theme?.id, tagId, stars: leastStars && Number(leastStars), page: page - 1, size: LIST_PAGE_SIZE }, signal)),
    [theme?.id, tagId, leastStars, page, waitingForTheme],
    waitingForTheme ? undefined : `courses:${theme?.id ?? ''}:${tagId ?? ''}:${leastStars ?? ''}:${page}`,
  );

  const listed = catalog.data?.courses.content ?? [];
  const signedIn = listed.some((course) => course.done !== null);
  const courses = listed.filter((course) => progress === undefined || (progress === 'done' ? course.done !== null && course.done >= course.lessons && course.lessons > 0 : course.done !== null && course.done > 0 && course.done < course.lessons));
  const total = catalog.data?.courses.totalElements ?? 0;
  const filtered = Boolean(theme || tag || leastStars);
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
  const chooseStars = (least: LeastStars | undefined) => update({ etoiles: least });
  const separable = (facets.data?.courses.totalElements ?? 0) > 1;
  const clearAll = () => { setProgress(undefined); setParams({}); };

  if (nothingYet) return <Formations />;

  return (
    <>
      <SEO title="Cours" description="Les cours LesCracks : des leçons à suivre dans l’ordre ou à la carte, avec des questions pour vérifier ce que tu retiens." url="/cours" />
      <SpaceHeader title="Cours" meta={!catalog.loading && !catalog.error ? `${total} cours` : undefined}
        lead="Des leçons à lire, à regarder et à pratiquer, avec des questions pour vérifier ce que tu retiens."
        action={due > 0 ? <Button asChild variant="secondary"><Link to="/cours/revision">Réviser · {due} question{due > 1 ? 's' : ''}</Link></Button> : undefined} />

      <CatalogLayout noun="cours" plural="cours" themes={themes} tags={tags} theme={theme?.slug} tag={tagId} onTheme={chooseTheme} onTag={chooseTag}
        onClear={clearAll} found={catalog.loading ? undefined : total}
        toolbar={separable || leastStars || progress ? (
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            {signedIn && (listed.length > 1 || progress) && <PillTabs<Progress> legend="Avancement" options={[['doing', 'En cours'], ['done', 'Terminés']]} value={progress} onChange={setProgress} allLabel="Tous" />}
            <PillTabs<LeastStars> legend="Note" options={LEAST_STARS} value={leastStars} onChange={chooseStars} allLabel="Toutes les notes" />
          </div>
        ) : undefined}>
        <div role="region" aria-label="Cours" aria-live="polite" aria-busy={catalog.loading}>
          {catalog.loading && listed.length === 0 && (
            <RowsLoading rows={3} label="Chargement des cours…" />
          )}
          {catalog.error && <ErrorState title="Les cours sont momentanément indisponibles." message={catalog.error.message} onRetry={catalog.reload} />}
          {!catalog.loading && !catalog.error && courses.length === 0 && (
            <EmptyState
              title={progress ? (progress === 'done' ? 'Tu n’as pas encore terminé de cours.' : 'Aucun cours en cours.') : 'Aucun cours ne correspond.'}
              description={progress ? 'Ouvre un cours et ses leçons s’y comptent au fil de tes réponses.' : leastStars ? 'Essaie avec moins d’étoiles, ou une autre catégorie.' : 'Essaie une autre catégorie ou un autre tag.'}
              action={<Button type="button" variant="secondary" onClick={clearAll}>Voir tous les cours</Button>}
            />
          )}
          {courses.length > 0 && !catalog.error && (
            <div className={cn('transition-opacity', catalog.loading && 'opacity-60')}>
              <h2 className="sr-only">Liste des cours</h2>
              <Stagger key={`${theme?.id}:${tagId}:${leastStars}:${page}:${progress}`} className="space-y-5">
                {courses.map((course) => <StaggerItem key={course.slug}><CourseRow course={course} /></StaggerItem>)}
              </Stagger>
              <Pager page={page} totalPages={catalog.data?.courses.totalPages ?? 0} onPageChange={(value) => update({ page: value > 1 ? String(value) : undefined })} />
            </div>
          )}
        </div>
      </CatalogLayout>
    </>
  );
}
