import { X } from '@/components/icons';
import { cn } from '@/lib/utils';

interface DismissButtonProps {
  onClick: () => void;
  /** What goes away, for someone who cannot see where the cross sits. */
  what: string;
  className?: string;
}

/** The cross of an announcement: it goes away for a few days, never for good. */
export function DismissButton({ onClick, what, className }: DismissButtonProps) {
  return (
    <button type="button" onClick={onClick} aria-label={`Masquer pour quelques jours : ${what}`} title="Masquer pour quelques jours"
      className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full text-t3 transition-colors hover:bg-tint/[0.08] hover:text-t1', className)}>
      <X className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
