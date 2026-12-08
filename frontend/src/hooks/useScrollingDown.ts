import { useState } from 'react';
import { useMotionValueEvent, useScroll } from 'framer-motion';

/** True while the last scroll went down the page, false once it turns back up. */
export function useScrollingDown(): boolean {
  const [down, setDown] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (y) => {
    const previous = scrollY.getPrevious() ?? 0;
    // A pixel or two of finger tremor must not flip the answer.
    if (Math.abs(y - previous) > 2) setDown(y > previous);
  });
  return down;
}
