import { Link, useSearchParams } from 'react-router-dom';

import { BadgeCheck, Sparkles, Target, X, type IconType } from '@/components/icons';

import CatalogFilterSheet from '@/components/catalog/CatalogFilterSheet';
import CatalogFilters from '@/components/catalog/CatalogFilters';
import ThemeChips from '@/components/catalog/ThemeChips';
import SEO from '@/components/common/SEO';
import ExamCard from '@/components/exam/ExamCard';
import { Stagger, StaggerItem } from '@/components/motion/Stagger';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Pager } from '@/components/ui/pager';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { SpaceHeader } from '@/components/ui/space-header';
import { useApi } from '@/hooks/useApi';
import { LIST_PAGE_SIZE } from '@/lib/filters';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';

const PRINCIPLES: Array<[IconType, string, string]> = [
  [Target, 'Un objectif précis', 'Chaque examen vise une seule chose et la dit d’avance : ce que tu vas prouver, ce qu’il faut savoir avant, comment préparer ton poste.'],
  [Sparkles, 'L’IA n’est pas interdite', 'Si tu t’en sers, dis où et comment. Certaines questions portent sur ce que tu as rendu, et là, seul ce que tu as compris compte.'],
  [BadgeCheck, 'Un certificat qui se vérifie', 'Il a son lien et son code. Un recruteur, un proche ou un ami l’ouvre, voit qu’il est authentique et lit aussi les preuves : ce que tu as trouvé, ce que tu as raté, les remarques du correcteur.'],
];

function positive(value: string | null): number | undefined {
  if (!value || !/^[1-9]\d{0,9}$/.test(value)) return undefined;
  return Number(value);
}

/** The exams that are open, filtered by theme and tag like the blog, under a short word on what an exam is. */
export default function Exams() {
  const [params, setParams] = useSearchParams();
  const page = positive(params.get('page')) ?? 1;
  const tagId = positive(params.get('tag'));
  const themeSlug = params.get('theme') ?? undefined;

  // The themes and tags are counted over every open exam, so one cheap call gives them whatever the filters.
  const facets = useApi((signal) => api.exams({ size: 1 }, signal), [], 'exam-facets');
  const themes = (facets.data?.themes ?? []).map((item) => ({ id: item.id, name: item.name, slug: item.slug ?? String(item.id), count: item.exams }));
  const tags = (facets.data?.tags ?? []).map((item) => ({ id: item.id, name: item.name }));
  const theme = themes.find((item) => item.slug === themeSlug);
  const tag = tags.find((item) => item.id === tagId);
  const waitingForTheme = Boolean(themeSlug) && !facets.data && !facets.error;
  const catalog = useApi(
    (signal) => (waitingForTheme ? new Promise<never>(() => undefined) : api.exams({ categoryId: theme?.id, tagId, page: page - 1, size: LIST_PAGE_SIZE }, signal)),
    [theme?.id, tagId, page, waitingForTheme],
    waitingForTheme ? undefined : `exams:${theme?.id ?? ''}:${tagId ?? ''}:${page}`,
  );

  const exams = catalog.data?.exams.content ?? [];
  const total = catalog.data?.exams.totalElements ?? 0;
  const filtered = Boolean(theme || tag);
  const nothingYet = !filtered && !facets.loading && !facets.error && facets.data?.exams.totalElements === 0;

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
  const clearAll = () => setParams({});

  return (
    <>
      <SEO title="Examens" description="Des examens en temps limité sur un travail réel, et un certificat que n’importe qui peut vérifier." url="/examens" />
      <SpaceHeader title="Examens" meta={!catalog.loading && !catalog.error && !nothingYet ? `${total} examen${total > 1 ? 's' : ''}` : undefined}
        lead="Un examen te demande de faire quelque chose de réel, en temps limité. Si tu réussis, tu reçois un certificat que n’importe qui peut vérifier." />

      <Container className="pb-4">
        <ul className="grid gap-x-8 gap-y-4 border-y border-line-soft py-5 md:grid-cols-3">
          {PRINCIPLES.map(([Icon, title, text]) => (
            <li key={title} className="flex gap-3">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-gold-ink" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-t1">{title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-t3">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>

      <Container className="grid gap-x-10 gap-y-5 pb-20 pt-4 lg:grid-cols-[14rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        {!nothingYet && (
          <div className="sticky top-16 z-30 -mx-4 space-y-3 border-b border-line-soft bg-page/90 px-4 pb-3 pt-2 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:contents lg:space-y-0">
            <div className="flex min-w-0 gap-2 lg:col-start-2">
              <CatalogFilterSheet noun="examens" themes={themes} tags={tags} theme={theme?.slug} tag={tagId} onTheme={chooseTheme} onTag={chooseTag}
                onClear={() => update({ theme: undefined, tag: undefined })} found={catalog.loading ? undefined : total} className="ml-auto lg:hidden" />
            </div>
            <ThemeChips themes={themes} theme={theme?.slug} onTheme={chooseTheme} className="lg:hidden" />
            <aside aria-label="Filtres" className="hidden min-w-0 lg:sticky lg:top-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:block lg:self-start">
              <CatalogFilters themes={themes} tags={tags} theme={theme?.slug} tag={tagId} onTheme={chooseTheme} onTag={chooseTag} />
            </aside>
          </div>
        )}

        <div className={cn('min-w-0', !nothingYet && 'lg:col-start-2', nothingYet && 'lg:col-span-2')}>
          {filtered && (
            <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
              {theme && <span className="rounded-full bg-card px-3 py-1 text-t2">{theme.name}</span>}
              {tag && <span className="rounded-full bg-card px-3 py-1 text-t2">#{tag.name}</span>}
              <button type="button" onClick={clearAll} className="inline-flex items-center gap-1 px-2 text-t4 transition-colors hover:text-t1"><X className="h-3.5 w-3.5" aria-hidden="true" />Tout effacer</button>
            </div>
          )}

          <div role="region" aria-label="Examens" aria-live="polite" aria-busy={catalog.loading}>
            {catalog.loading && exams.length === 0 && !nothingYet && (
              <Loading label="Chargement des examens…" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {[0, 1, 2].map((index) => <Skeleton key={index} className="h-72" />)}
              </Loading>
            )}
            {catalog.error && <ErrorState title="Les examens sont momentanément indisponibles." message={catalog.error.message} onRetry={catalog.reload} />}
            {nothingYet && (
              <EmptyState title="Aucun examen n’est ouvert pour le moment."
                description="Chaque examen publié apparaît ici, avec ce qu’il demande et comment s’y préparer."
                action={<Button asChild variant="secondary"><Link to="/cours">Voir les cours</Link></Button>} />
            )}
            {!catalog.loading && !catalog.error && !nothingYet && exams.length === 0 && (
              <EmptyState title="Aucun examen ne correspond." description="Essaie une autre catégorie ou un autre tag."
                action={<Button type="button" variant="secondary" onClick={clearAll}>Voir tous les examens</Button>} />
            )}
            {exams.length > 0 && !catalog.error && (
              <div className={cn('transition-opacity', catalog.loading && 'opacity-60')}>
                <h2 className="sr-only">Liste des examens</h2>
                <Stagger key={`${theme?.id}:${tagId}:${page}`} className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                  {exams.map((exam) => <StaggerItem key={exam.slug}><ExamCard exam={exam} /></StaggerItem>)}
                </Stagger>
                <Pager page={page} totalPages={catalog.data?.exams.totalPages ?? 0} onPageChange={(value) => update({ page: value > 1 ? String(value) : undefined })} />
              </div>
            )}
          </div>
        </div>
      </Container>
    </>
  );
}
