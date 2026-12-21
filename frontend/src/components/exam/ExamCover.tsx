import { useState } from 'react';

import LineArt from '@/components/illustrations/LineArt';
import { cn } from '@/lib/utils';

interface ExamCoverProps {
  /** Address of the uploaded picture; empty, or broken, gives the drawn one. */
  src: string;
  className?: string;
}

/** The picture of an exam. Its ground is dark in both themes: text laid over it stays light. */
export default function ExamCover({ src, className }: ExamCoverProps) {
  const [failed, setFailed] = useState<string | null>(null);
  if (src && failed !== src) {
    return <img src={src} alt="" onError={() => setFailed(src)} className={cn('h-full w-full bg-noir-950 object-contain', className)} />;
  }
  return (
    <span aria-hidden="true" className={cn('dots flex h-full w-full items-start justify-end overflow-hidden bg-cover-amber', className)}>
      <LineArt motif="certificate" className="mr-[6%] mt-4 h-3/5 text-gold-400 opacity-80" />
    </span>
  );
}
