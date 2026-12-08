import { useEffect, useState, type ReactNode, type RefObject } from 'react';

import { useScrollingDown } from '@/hooks/useScrollingDown';

interface StickyActionBarProps {
  /** The in-page actions this bar stands in for: the bar shows only while they are off screen. */
  anchor: RefObject<Element | null>;
  children: ReactNode;
  /** Breakpoint classes, e.g. `lg:hidden` where a sticky sidebar already keeps the actions in view. */
  className?: string;
  label: string;
  /** For long reading: the bar leaves while the reader moves down and returns when they scroll back. */
  yieldsWhileReading?: boolean;
}

/**
 * The page's main actions, kept within reach: they sit in the page where they belong, and once
 * the reader scrolls past them they follow along, fixed at the bottom of the screen, just above
 * the phone tab bar.
 */
export default function StickyActionBar({ anchor, children, className = '', label, yieldsWhileReading = false }: StickyActionBarProps) {
  const [offScreen, setOffScreen] = useState(false);
  const scrollingDown = useScrollingDown();
  const visible = offScreen && !(yieldsWhileReading && scrollingDown);

  useEffect(() => {
    const element = anchor.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setOffScreen(!entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, [anchor]);

  return (
    <>
      {/* Room at the end of the page, so the bar never covers its last lines. */}
      <div aria-hidden className={`h-20 ${className}`} />
      <div role="region" aria-label={label} aria-hidden={!visible}
      className={`fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 px-3 pb-2 transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none lg:bottom-6 lg:px-0 lg:pb-0 ${visible ? 'translate-y-0 opacity-100' : 'pointer-events-none invisible translate-y-3 opacity-0'} ${className}`}>
        <div className="mx-auto flex max-w-2xl items-center gap-3 rounded-full border border-white/10 bg-black/90 p-2 pl-4 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl">
          {children}
        </div>
      </div>
    </>
  );
}
