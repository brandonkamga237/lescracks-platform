import { useEffect, useRef } from 'react';

/** A row of tabs that overflows on a phone: the open one is kept in view, also after a rotation. */
export function useCurrentInView<T extends HTMLElement>(current: string) {
  const row = useRef<T>(null);

  useEffect(() => {
    const list = row.current;
    if (!list) return;
    const observer = new ResizeObserver(() => {
      const active = list.querySelector('[aria-current="page"]');
      if (!active) return;
      const place = active.getBoundingClientRect();
      const frame = list.getBoundingClientRect();
      if (place.left < frame.left || place.right > frame.right) list.scrollLeft += place.left - frame.left - 16;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [current]);

  return row;
}
