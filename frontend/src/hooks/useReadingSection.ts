import { useEffect, useState } from 'react';

import type { LessonSection } from '@/lib/lessonSections';

/** The section being read: the last title that went past the top third of the screen. */
export function useReadingSection(sections: LessonSection[]): string | null {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const passed = sections.filter(({ id }) => {
        const title = document.getElementById(id);
        return title && title.getBoundingClientRect().top < window.innerHeight / 3;
      });
      setCurrent(passed[passed.length - 1]?.id ?? null);
    };
    const later = () => { frame ||= window.requestAnimationFrame(read); };
    later();
    window.addEventListener('scroll', later, { passive: true });
    window.addEventListener('resize', later);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', later);
      window.removeEventListener('resize', later);
    };
  }, [sections]);

  return current;
}
