import { Link, useSearchParams } from 'react-router-dom';


import CatalogLayout from '@/components/catalog/CatalogLayout';
import SEO from '@/components/common/SEO';
import ExamPrinciples from '@/components/exam/ExamPrinciples';
import ExamRow from '@/components/exam/ExamRow';
import { Stagger, StaggerItem } from '@/components/motion/Stagger';
import { Button } from '@/components/ui/button';
import { Pager } from '@/components/ui/pager';
import { RowsLoading } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { SpaceHeader } from '@/components/ui/space-header';
import { useApi } from '@/hooks/useApi';
import { LIST_PAGE_SIZE } from '@/lib/filters';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';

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
      <SpaceHeader title="Examens" meta={!catalog.loading && !catalog.error && !nothingYet ? `${total} examen${total > 1 ? 's' : ''}` : undefined} />

      <ExamPrinciples />

      <CatalogLayout noun="examen" plural="examens" themes={themes} tags={tags} theme={theme?.slug} tag={tagId} onTheme={chooseTheme} onTag={chooseTag}
        onClear={clearAll} found={catalog.loading ? undefined : total}>
        <div role="region" aria-label="Examens" aria-live="polite" aria-busy={catalog.loading}>
          {catalog.loading && exams.length === 0 && !nothingYet && (
            <RowsLoading rows={3} label="Chargement des examens…" />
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
              <Stagger key={`${theme?.id}:${tagId}:${page}`} className="border-t border-line-soft">
                {exams.map((exam) => <StaggerItem key={exam.slug}><ExamRow exam={exam} /></StaggerItem>)}
              </Stagger>
              <Pager page={page} totalPages={catalog.data?.exams.totalPages ?? 0} onPageChange={(value) => update({ page: value > 1 ? String(value) : undefined })} />
            </div>
          )}
        </div>
      </CatalogLayout>
    </>
  );
}
