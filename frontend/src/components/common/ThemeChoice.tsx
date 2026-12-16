import { useId } from 'react';

import { useThemePreference } from '@/hooks/useThemePreference';
import { THEME_LABELS, THEME_PREFERENCES } from '@/lib/theme';
import { cn } from '@/lib/utils';

/** The three themes as one row of choices: the device's, light, dark. */
export default function ThemeChoice({ className }: { className?: string }) {
  const [preference, choose] = useThemePreference();
  const name = useId();
  return (
    <fieldset className={cn('inline-flex rounded-control border border-line p-0.5', className)}>
      <legend className="sr-only">Thème</legend>
      {THEME_PREFERENCES.map((option) => (
        <label key={option} className="cursor-pointer">
          <input type="radio" name={name} value={option} checked={preference === option} onChange={() => choose(option)} className="peer sr-only" />
          <span className="flex min-h-10 items-center rounded-[4px] px-3 text-sm text-t3 transition-colors hover:text-t1 peer-checked:bg-tint/10 peer-checked:font-medium peer-checked:text-t1 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-gold [@media(pointer:fine)]:min-h-8">
            {THEME_LABELS[option]}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
