import { cn } from '@/lib/utils';

export type StateTone = 'online' | 'draft' | 'off' | 'todo';

const DOT: Record<StateTone, string> = {
  online: 'bg-success',
  draft: 'border border-t4',
  off: 'bg-t4',
  todo: 'bg-gold-400',
};

interface StateDotProps {
  tone: StateTone;
  children: React.ReactNode;
  className?: string;
}

/** Where something stands, always a dot and a word: never the colour alone. */
export default function StateDot({ tone, children, className }: StateDotProps) {
  return (
    <span className={cn('inline-flex items-center gap-2 whitespace-nowrap text-sm', tone === 'online' ? 'text-t1' : tone === 'todo' ? 'text-gold-ink' : 'text-t3', className)}>
      <span aria-hidden className={cn('h-2 w-2 shrink-0 rounded-full', DOT[tone])} />{children}
    </span>
  );
}
