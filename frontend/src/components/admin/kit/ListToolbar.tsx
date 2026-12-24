import { Search, X } from '@/components/icons';
import { cn } from '@/lib/utils';

export interface ListFilter<K extends string> {
  key: K;
  label: string;
  count?: number;
}

interface ListToolbarProps<K extends string> {
  search?: { value: string; onChange: (value: string) => void; label: string };
  filters?: Array<ListFilter<K>>;
  filter?: K;
  onFilter?: (key: K) => void;
  children?: React.ReactNode;
}

/** Above every list, always in the same order: which ones, then a word to find one. */
export default function ListToolbar<K extends string>({ search, filters = [], filter, onFilter, children }: ListToolbarProps<K>) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-3">
      {filters.length > 0 && (
        <div role="group" aria-label="Filtrer" className="-mx-4 flex max-w-[100vw] gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:max-w-full sm:px-0">
          {filters.map((item) => (
            <button key={item.key} type="button" aria-pressed={filter === item.key} onClick={() => onFilter?.(item.key)}
              className={cn('inline-flex min-h-10 shrink-0 items-center gap-2 rounded px-3 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400',
                filter === item.key ? 'bg-noir-700 font-semibold text-t1' : 'text-t3 hover:bg-noir-800 hover:text-t1')}>
              {item.label}
              {item.count !== undefined && <span className={cn('text-xs tabular-nums', filter === item.key ? 'text-t2' : 'text-t4')}>{item.count}</span>}
            </button>
          ))}
        </div>
      )}
      <div className="flex w-full min-w-0 flex-wrap items-center gap-2 md:ml-auto md:w-auto">
        {children}
        {search && (
          <div role="search" className="relative min-w-0 flex-1 md:w-72 md:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-t4" aria-hidden />
            <input type="search" aria-label={search.label} placeholder={search.label} value={search.value} onChange={(event) => search.onChange(event.target.value)}
              className="input h-11 pl-9 pr-10 [&::-webkit-search-cancel-button]:hidden" />
            {search.value && (
              <button type="button" onClick={() => search.onChange('')} aria-label="Effacer la recherche" className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded text-t4 hover:text-t1">
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
