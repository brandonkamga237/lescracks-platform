import { useState } from 'react';

import { KIND_LABELS } from '@/lib/surprise';
import { cn } from '@/lib/utils';
import type { SurpriseItem } from '@/services/types';

const GROUNDS = ['bg-yule-shade', 'bg-yule-dusk', 'bg-cover-amber', 'bg-cover-lavender', 'bg-cover-sky'];

/** The same theme always gets the same ground, whatever is filtered. */
const groundOf = (domain: string) => GROUNDS[[...domain].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % GROUNDS.length];

interface GiftCoverProps {
  item: SurpriseItem;
  src: string;
  className?: string;
}

/** The uploaded cover, whole; without one, a cover set in type, so that no shelf has a hole. */
export default function GiftCover({ item, src, className }: GiftCoverProps) {
  const [failed, setFailed] = useState(false);
  if (item.cover && !failed) {
    return <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} className={cn('h-full w-full bg-yule-dusk object-contain', className)} />;
  }
  return (
    <span aria-hidden="true" className={cn('dots flex h-full w-full overflow-hidden text-left [container-type:inline-size]', groundOf(item.domain ?? ''), className)}>
      <span className="w-[7%] shrink-0 bg-gold-400" />
      <span className="flex min-w-0 flex-1 flex-col p-[9cqw]">
        <span className="text-[6.5cqw] font-medium text-yule-frost">{KIND_LABELS[item.kind]}</span>
        <span className="mt-[7cqw] line-clamp-6 font-display text-[11.5cqw] font-bold leading-[1.08] tracking-tight text-yule-snow [overflow-wrap:anywhere]">{item.title}</span>
        {item.author && <span className="mt-auto line-clamp-2 pr-[30cqw] pt-[5cqw] text-[6.5cqw] text-yule-frost">{item.author}</span>}
      </span>
    </span>
  );
}
