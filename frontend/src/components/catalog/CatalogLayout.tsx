import type { ReactNode } from 'react';
import { X } from '@/components/icons';

import CatalogFilterSheet from '@/components/catalog/CatalogFilterSheet';
import CatalogFilters from '@/components/catalog/CatalogFilters';
import ThemeChips from '@/components/catalog/ThemeChips';
import { Container } from '@/components/ui/container';
import type { FilterTheme } from '@/lib/filters';
import type { Tag } from '@/services/types';

interface CatalogLayoutProps {
  noun: string;
  plural: string;
  themes: FilterTheme[];
  tags: Tag[];
  /** The chosen theme, by its slug. */
  theme?: string;
  tag?: number;
  onTheme: (slug: string | undefined) => void;
  onTag: (id: number | undefined) => void;
  onClear: () => void;
  /** What matches the current filters, once known. */
  found?: number;
  /** A filter of the page's own, before the shared ones. */
  toolbar?: ReactNode;
  children: ReactNode;
}

/**
 * The frame of a catalogue: its filters, then its list. Filters appear only when they separate
 * something: a single theme and no tag is no choice, so the list takes the whole width instead.
 */
export default function CatalogLayout({ noun, plural, themes, tags, theme, tag, onTheme, onTag, onClear, found, toolbar, children }: CatalogLayoutProps) {
  const chosenTheme = themes.find((item) => item.slug === theme);
  const chosenTag = tags.find((item) => item.id === tag);
  const filters = themes.length > 1 || tags.length > 0 || Boolean(chosenTheme);
  const list = (
    <>
      {(chosenTheme || chosenTag) && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          {chosenTheme && <span className="rounded-full bg-card px-3 py-1 text-t2">{chosenTheme.name}</span>}
          {chosenTag && <span className="rounded-full bg-card px-3 py-1 text-t2">#{chosenTag.name}</span>}
          <button type="button" onClick={onClear} className="inline-flex min-h-9 items-center gap-1 px-2 text-t4 transition-colors hover:text-t1"><X className="h-3.5 w-3.5" aria-hidden="true" />Tout effacer</button>
        </div>
      )}
      {children}
    </>
  );

  if (!filters) return <Container className="max-w-[1320px] pb-16">{toolbar && <div className="mb-4">{toolbar}</div>}{list}</Container>;

  return (
    <Container className="grid gap-x-10 gap-y-5 pb-16 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <aside aria-label="Filtres" className="hidden min-w-0 lg:sticky lg:top-6 lg:block lg:self-start">
        <CatalogFilters themes={themes} tags={tags} theme={theme} tag={tag} onTheme={onTheme} onTag={onTag} />
      </aside>
      <div className="min-w-0">
        <div className="sticky top-16 z-30 -mx-4 space-y-3 border-b border-line-soft bg-page/90 px-4 pb-3 pt-2 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <div className="min-w-0 flex-1"><ThemeChips themes={themes} theme={theme} onTheme={onTheme} /></div>
            <CatalogFilterSheet noun={noun} plural={plural} themes={themes} tags={tags} theme={theme} tag={tag} onTheme={onTheme} onTag={onTag} onClear={onClear} found={found} />
          </div>
        </div>
        {toolbar && <div className="mt-4 lg:mb-4 lg:mt-0">{toolbar}</div>}
        <div className="max-lg:mt-4">{list}</div>
      </div>
    </Container>
  );
}
