import { useState } from 'react';

import { cn } from '@/lib/utils';
import type { FilterTheme } from '@/lib/filters';
import type { Tag } from '@/services/types';

const TAGS_SHOWN = 12;

interface CatalogFiltersProps {
  themes: FilterTheme[];
  tags: Tag[];
  theme?: string;
  tag?: number;
  onTheme: (slug: string | undefined) => void;
  onTag: (id: number | undefined) => void;
}

const HEADING = 'mb-2 px-4 text-sm font-medium text-t4';

/** A catalogue's filters in their own column on a wide screen: themes as a list with their counts, tags as chips. */
export default function CatalogFilters({ themes, tags, theme, tag, onTheme, onTag }: CatalogFiltersProps) {
  const [allTags, setAllTags] = useState(false);
  const total = themes.reduce((sum, item) => sum + item.count, 0);
  const shownTags = allTags ? tags : tags.slice(0, TAGS_SHOWN);

  return (
    <div className="space-y-6">
      {/* Nothing until the themes arrive: a count of zero would say the catalogue is empty. */}
      {themes.length > 0 && <div role="group" aria-labelledby="catalog-themes">
        <p id="catalog-themes" className={HEADING}>Catégories</p>
        <div className="space-y-0.5">
          {[{ slug: undefined, name: 'Toutes', count: total }, ...themes].map((item) => {
            const active = item.slug === theme;
            return (
              <button key={item.slug ?? 'all'} type="button" aria-pressed={active} onClick={() => onTheme(item.slug)}
                className={cn('flex w-full items-center justify-between gap-3 rounded-control px-4 py-2 text-left text-sm transition-colors', active ? 'bg-line-soft font-medium text-t1' : 'text-t2 hover:text-t1')}>
                <span className="truncate">{item.name}</span>
                <span className={cn('tabular-nums text-xs', active ? 'text-gold-400' : 'text-t4')}>{item.count}</span>
              </button>
            );
          })}
        </div>
      </div>}

      {tags.length > 0 && (
        <div role="group" aria-labelledby="catalog-tags">
          <p id="catalog-tags" className={HEADING}>Tags</p>
          <div className="flex flex-wrap gap-2 px-4">
            {shownTags.map((item) => {
              const active = item.id === tag;
              return (
                <button key={item.id} type="button" aria-pressed={active} onClick={() => onTag(active ? undefined : item.id)}
                  className={cn('h-8 rounded-full border px-3 text-xs transition-colors', active ? 'border-gold-400 bg-gold-400/15 font-medium text-gold-400' : 'border-white/12 text-t3 hover:border-white/30 hover:text-white')}>
                  #{item.name}
                </button>
              );
            })}
            {tags.length > TAGS_SHOWN && (
              <button type="button" onClick={() => setAllTags(!allTags)} className="h-8 px-2 text-xs text-t4 underline-offset-4 hover:text-white hover:underline">
                {allTags ? 'Moins' : `+ ${tags.length - TAGS_SHOWN}`}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
