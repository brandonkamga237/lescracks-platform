import { useEffect, useRef, useState } from 'react';

import PageTurner from '@/components/surprise/PageTurner';

const GAP = 24;

/** A text of any length in a room that does not grow: the browser cuts it into columns, shown one at a time. */
export default function PagedText({ text }: { text: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(0);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => {
      const width = element.clientWidth + GAP;
      const count = Math.max(1, Math.round((element.scrollWidth + GAP) / width));
      setStep(width);
      setPages(count);
      setPage((held) => Math.min(held, count - 1));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text]);

  return (
    <div>
      <div className="overflow-hidden">
        <div ref={box} className="max-h-[clamp(3rem,92dvh-26.5rem,13.5rem)] whitespace-pre-line text-[15px] leading-6 text-yule-snow/90 transition-transform duration-300 ease-out [column-fill:auto] [column-gap:24px] [column-width:100vw] motion-reduce:transition-none" style={{ transform: `translateX(${-page * step}px)` }}>{text}</div>
      </div>
      <PageTurner page={page} pages={pages} onTurn={setPage} what="Pages de la description" className="mt-2 short:mt-1" />
    </div>
  );
}
