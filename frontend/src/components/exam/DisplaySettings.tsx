import { useState } from 'react';

import ThemeChoice from '@/components/common/ThemeChoice';
import { TEXT_SIZES, type TextSize } from '@/lib/readingSettings';
import { cn } from '@/lib/utils';

interface DisplaySettingsProps {
  size: TextSize;
  onSizeChange: (size: TextSize) => void;
  className?: string;
}

const STEP = 'flex h-10 w-11 items-center justify-center rounded-control border border-line text-t2 transition-colors hover:text-t1 disabled:opacity-40';

/** Theme and text size behind one button. The open panel is a full-width row of the wrapping bar it sits in. */
export default function DisplaySettings({ size, onSizeChange, className }: DisplaySettingsProps) {
  const [open, setOpen] = useState(false);
  const step = TEXT_SIZES.indexOf(size);
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Affichage : thème et taille du texte"
        className={cn('flex h-11 min-w-11 items-center justify-center rounded-control border border-line text-sm font-medium text-t2 transition-colors hover:text-t1 [@media(pointer:fine)]:h-9 [@media(pointer:fine)]:min-w-9', className)}>
        Aa
      </button>
      {open && (
        <div className="flex w-full flex-wrap items-center justify-end gap-3 py-1.5">
          <ThemeChoice />
          <div role="group" aria-label="Taille du texte" className="flex gap-1.5">
            <button type="button" className={cn(STEP, 'text-xs')} onClick={() => onSizeChange(TEXT_SIZES[step - 1])} disabled={step === 0} aria-label="Réduire le texte">A−</button>
            <button type="button" className={cn(STEP, 'text-base')} onClick={() => onSizeChange(TEXT_SIZES[step + 1])} disabled={step === TEXT_SIZES.length - 1} aria-label="Agrandir le texte">A+</button>
          </div>
        </div>
      )}
    </>
  );
}
