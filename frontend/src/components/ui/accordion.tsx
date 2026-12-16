import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from '@/components/icons';

import { EASE } from '@/lib/motion';
import { cn } from '@/lib/utils';

export interface AccordionItem {
  title: string;
  content: React.ReactNode;
}

interface AccordionProps {
  items: AccordionItem[];
  /** Index open on arrival; null keeps every panel closed. */
  defaultOpen?: number | null;
  className?: string;
}

/** Questions and answers, one panel open at a time, the height animated. */
export function Accordion({ items, defaultOpen = 0, className }: AccordionProps) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  const base = useId();

  return (
    <div className={cn('border-t border-line', className)}>
      {items.map((item, index) => {
        const expanded = open === index;
        const buttonId = `${base}-question-${index}`;
        const panelId = `${base}-answer-${index}`;
        return (
          <div key={item.title} className="border-b border-line">
            <h3>
              <button
                type="button"
                id={buttonId}
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => setOpen(expanded ? null : index)}
                className="flex w-full items-center justify-between gap-6 py-4 text-left text-base font-medium tracking-tight sm:text-lg"
              >
                {item.title}
                <span aria-hidden="true" className={cn('grid h-9 w-9 shrink-0 place-items-center text-t3 transition-transform duration-200 ease-out', expanded && 'rotate-45')}>
                  <Plus className="h-4 w-4" />
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {expanded && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  initial={{ height: 0 }}
                  animate={{ height: 'auto' }}
                  exit={{ height: 0 }}
                  transition={{ duration: 0.25, ease: EASE }}
                  className="overflow-hidden"
                >
                  <div className="max-w-2xl pb-5 leading-relaxed text-t2">{item.content}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
