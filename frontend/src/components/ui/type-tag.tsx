import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

// One hue per kind of content; the label always says the kind too, so colour is never the only clue.
const typeTagVariants = cva('inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-semibold', {
  variants: {
    kind: {
      article: 'bg-sky/[0.12] text-sky',
      tutorial: 'bg-lavender/[0.12] text-lavender',
      course: 'bg-gold-400/[0.12] text-gold-ink',
      event: 'bg-gold-400/[0.12] text-gold-ink',
      exam: 'bg-gold-400/[0.12] text-gold-ink',
      community: 'bg-mint/[0.12] text-mint',
    },
  },
  defaultVariants: { kind: 'article' },
});

interface TypeTagProps extends VariantProps<typeof typeTagVariants> {
  children: string;
  className?: string;
}

/** The kind of a piece of content (Article, Tutoriel, Cours, Rendez-vous, Examen) as a tinted pill. */
export function TypeTag({ kind, children, className }: TypeTagProps) {
  return <span className={cn(typeTagVariants({ kind }), className)}>{children}</span>;
}
