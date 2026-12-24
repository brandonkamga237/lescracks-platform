import { Search, X } from '@/components/icons';

import { cn } from '@/lib/utils';

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** Read aloud, and shown inside the empty field. */
  label: string;
  className?: string;
}

/** A search box with its magnifier and a button to clear it. */
export function SearchField({ value, onChange, label, className }: SearchFieldProps) {
  return (
    <div role="search" className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-t4" aria-hidden="true" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-control border border-transparent bg-tint/[0.06] pl-11 pr-12 text-base sm:h-12 [@media(pointer:fine)]:text-[15px] text-t1 placeholder:text-t4 transition-colors focus:border-gold-400/60 focus:outline-none focus:ring-2 focus:ring-gold-400/20 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="Effacer la recherche" className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-t4 transition-colors hover:text-t1">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
