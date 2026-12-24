import { useEffect, useState } from 'react';

/** The room an element is given, kept up to date. Zero until it is on the page. */
export function useBox() {
  const [element, ref] = useState<HTMLElement | null>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  useEffect(() => {
    if (!element) return;
    const observer = new ResizeObserver(() => setBox({ width: element.clientWidth, height: element.clientHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [ref, box] as const;
}
