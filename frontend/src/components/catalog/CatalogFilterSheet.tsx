import { useState } from 'react';
import { Check, SlidersHorizontal } from '@/components/icons';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { FilterTheme } from '@/lib/filters';
import type { Tag } from '@/services/types';

interface CatalogFilterSheetProps {
  themes: FilterTheme[];
  tags: Tag[];
  theme?: string;
  tag?: number;
  onTheme: (slug: string | undefined) => void;
  onTag: (id: number | undefined) => void;
  onClear: () => void;
  /** What matches the current filters, shown on the button that closes the sheet. */
  found?: number;
  /** What is being filtered, in the singular: "article", "examen". */
  noun: string;
  /** Its plural, when an « s » does not make it: "cours". */
  plural?: string;
  className?: string;
}

/**
 * Every filter of a catalogue on a phone, in a sheet that rises from the bottom: the whole list of
 * themes with their counts and every tag, where a sliding row would hide most of them.
 * A choice applies at once; the sheet stays open to combine a theme and a tag.
 */
export default function CatalogFilterSheet({ themes, tags, theme, tag, onTheme, onTag, onClear, found, noun, plural = `${noun}s`, className }: CatalogFilterSheetProps) {
  const [open, setOpen] = useState(false);
  const active = (theme ? 1 : 0) + (tag ? 1 : 0);
  const total = themes.reduce((sum, item) => sum + item.count, 0);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={active ? `Filtres, ${active} actif${active > 1 ? 's' : ''}` : 'Filtres'}
        className={cn('relative flex h-11 shrink-0 items-center gap-2 rounded-control border px-4 text-sm font-medium transition-colors active:scale-95 motion-reduce:active:scale-100', active ? 'border-gold-400/60 bg-gold-400/10 text-gold-ink' : 'border-line-strong bg-tint/[0.04] text-t1', className)}
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        Filtres
        {active > 0 && <span aria-hidden="true" className="grid h-5 min-w-5 place-items-center rounded-full bg-gold-400 px-1 text-[11px] font-semibold text-black">{active}</span>}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent position="bottom" className="gap-0 rounded-t-3xl border-line bg-noir-900 p-0">
          <div aria-hidden="true" className="mx-auto mt-3 h-1 w-10 rounded-full bg-tint/20" />
          <div className="px-5 pb-2 pt-4">
            <DialogTitle className="text-lg font-semibold">Filtrer les {plural}</DialogTitle>
            <DialogDescription className="mt-1 text-sm text-t3">Une catégorie, un tag, ou les deux.</DialogDescription>
          </div>

          <section aria-labelledby="sheet-themes" className="px-5 pt-4">
            <h3 id="sheet-themes" className="mb-2 text-xs font-medium uppercase tracking-wider text-t4">Catégories</h3>
            <ul role="radiogroup" aria-labelledby="sheet-themes" className="overflow-hidden rounded-2xl border border-line">
              {[{ slug: undefined, name: 'Toutes les catégories', count: total }, ...themes].map((item) => {
                const chosen = item.slug === theme;
                return (
                  <li key={item.slug ?? 'all'} role="none" className="border-b border-line last:border-b-0">
                    <button type="button" role="radio" aria-checked={chosen} onClick={() => onTheme(item.slug)}
                      className={cn('flex min-h-12 w-full items-center gap-3 px-4 text-left text-[15px] transition-colors active:bg-tint/[0.06]', chosen ? 'bg-gold-400/[0.08] text-t1' : 'text-t2')}>
                      <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full border', chosen ? 'border-gold-400 bg-gold-400 text-black' : 'border-line-strong')}>
                        {chosen && <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{item.name}</span>
                      <span className="tabular-nums text-sm text-t4">{item.count}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {tags.length > 0 && (
            <section aria-labelledby="sheet-tags" className="px-5 pt-6">
              <h3 id="sheet-tags" className="mb-2 text-xs font-medium uppercase tracking-wider text-t4">Tags</h3>
              <div className="flex flex-wrap gap-2">
                {tags.map((item) => {
                  const chosen = item.id === tag;
                  return (
                    <button key={item.id} type="button" aria-pressed={chosen} onClick={() => onTag(chosen ? undefined : item.id)}
                      className={cn('h-10 rounded-full border px-4 text-sm transition-colors active:scale-95 motion-reduce:active:scale-100', chosen ? 'border-gold-400 bg-gold-400 font-medium text-black' : 'border-line-strong text-t2')}>
                      #{item.name}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          <div className="sticky bottom-0 mt-6 flex gap-3 border-t border-line bg-noir-900 px-5 pb-1 pt-4">
            <Button type="button" variant="secondary" size="lg" disabled={active === 0} onClick={onClear} className="flex-1">Effacer</Button>
            <Button type="button" size="lg" onClick={() => setOpen(false)} className="flex-[2] font-semibold">
              {found === undefined ? `Voir les ${plural}` : `Voir ${found} ${found > 1 ? plural : noun}`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
