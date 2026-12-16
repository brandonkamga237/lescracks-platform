import { ChevronDown } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { FilterTheme } from '@/lib/filters';
import type { Tag } from '@/services/types';

interface CatalogFiltersProps {
  themes: FilterTheme[];
  tags: Tag[];
  theme?: string;
  tag?: number;
  onTheme: (slug: string | undefined) => void;
  onTag: (id: number | undefined) => void;
}

const HEADING = 'mb-2 px-4 text-sm font-medium text-t4';

/** A catalogue's filters in their own column on a wide screen: themes as a list with their counts, tags folded away. */
export default function CatalogFilters({ themes, tags, theme, tag, onTheme, onTag }: CatalogFiltersProps) {
  const total = themes.reduce((sum, item) => sum + item.count, 0);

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
                <span className={cn('tabular-nums text-xs', active ? 'text-gold-ink' : 'text-t4')}>{item.count}</span>
              </button>
            );
          })}
        </div>
      </div>}

      {tags.length > 0 && (
        // Folded: a wall of tags is a choice nobody asked for yet. A chosen tag stays in sight.
        <details className="group" open={tag !== undefined || undefined}>
          <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-medium text-t4 transition-colors hover:text-t1 [&::-webkit-details-marker]:hidden">
            Tags ({tags.length})
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
          </summary>
          <div role="group" aria-label="Tags" className="mt-2 flex flex-wrap gap-2 px-4">
            {tags.map((item) => {
              const active = item.id === tag;
              return (
                <button key={item.id} type="button" aria-pressed={active} onClick={() => onTag(active ? undefined : item.id)}
                  className={cn('h-8 rounded-full border px-3 text-xs transition-colors', active ? 'border-gold-400 bg-gold-400/15 font-medium text-gold-ink' : 'border-line text-t3 hover:border-t4 hover:text-t1')}>
                  #{item.name}
                </button>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}
