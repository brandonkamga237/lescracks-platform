import { useState } from 'react';

import { Check } from '@/components/icons';
import { PALETTES, PALETTE_LABELS, TEXT_SIZES, type Palette, type TextSize } from '@/lib/readingSettings';
import { cn } from '@/lib/utils';

interface ReadingSettingsProps {
  palette: Palette;
  onPaletteChange: (palette: Palette) => void;
  size: TextSize;
  onSizeChange: (size: TextSize) => void;
}

const STEP = 'flex h-11 w-11 items-center justify-center rounded-control border border-line text-t2 transition-colors hover:text-t1 disabled:opacity-40';

/** The reading colours and the text size, behind one button: the title comes before the settings. */
export default function ReadingSettings({ palette, onPaletteChange, size, onSizeChange }: ReadingSettingsProps) {
  const [open, setOpen] = useState(false);
  const step = TEXT_SIZES.indexOf(size);

  return (
    <>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="reading-settings" aria-label="Réglages de lecture"
        className="ml-auto flex h-11 min-w-11 items-center justify-center rounded-control border border-line px-3 text-[15px] font-medium text-t2 transition-colors hover:text-t1">
        Aa
      </button>
      {open && (
        <div id="reading-settings" className="flex w-full flex-wrap items-center justify-between gap-3 rounded-card border border-line-soft bg-card p-3">
          <div role="group" aria-label="Couleur de lecture" className="flex gap-1.5">
            {/* Each button wears its own palette: it shows what it will do. */}
            {PALETTES.map((option) => (
              <button key={option} type="button" data-palette={option} onClick={() => onPaletteChange(option)} aria-pressed={option === palette}
                className={cn('flex h-11 items-center gap-1.5 rounded-control border px-3 text-[13px]',
                  option === palette ? 'border-t1 font-semibold' : 'border-line-strong')}>
                {option === palette && <Check className="h-3.5 w-3.5" aria-hidden />}
                {PALETTE_LABELS[option]}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Taille du texte" className="flex gap-1.5">
            <button type="button" className={cn(STEP, 'text-xs')} onClick={() => onSizeChange(TEXT_SIZES[step - 1])} disabled={step === 0} aria-label="Réduire le texte">A−</button>
            <button type="button" className={cn(STEP, 'text-base')} onClick={() => onSizeChange(TEXT_SIZES[step + 1])} disabled={step === TEXT_SIZES.length - 1} aria-label="Agrandir le texte">A+</button>
          </div>
        </div>
      )}
    </>
  );
}
