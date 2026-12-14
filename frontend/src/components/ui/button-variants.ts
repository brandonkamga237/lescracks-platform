import { cva } from 'class-variance-authority';

// The one button of the public pages; `.btn-primary` and `.btn-secondary` are the back office's.
export const buttonVariants = cva(
  'group inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:pointer-events-none disabled:opacity-60 motion-reduce:active:scale-100',
  {
    variants: {
      variant: {
        primary: 'bg-gold-400 text-black hover:bg-gold-300 active:bg-gold-500',
        secondary: 'border border-control text-t1 hover:border-t3',
        quiet: 'text-t2 hover:text-t1',
      },
      // 44px under a finger; a mouse is precise enough for 36px. `lg` is for forms and the showcase.
      size: {
        sm: 'h-11 px-4 text-sm [@media(pointer:fine)]:h-9',
        md: 'h-11 px-5 text-[15px] [@media(pointer:fine)]:h-9',
        lg: 'h-12 px-7 text-base',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);
