import { useState } from 'react';

import { BookStack } from '@/components/icons';
import { cn } from '@/lib/utils';

interface CourseCoverProps {
  image: string | null;
  className?: string;
}

/** The picture of a course, or a calm anthracite ground with the courses' mark when it has none or fails to load. */
export default function CourseCover({ image, className }: CourseCoverProps) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={cn('relative overflow-hidden bg-noir-900', className)}>
      {image && !broken
        ? <img src={image} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} className="h-full w-full object-contain" />
        : (
          <div aria-hidden="true" className="dots absolute inset-0 grid place-items-center bg-gradient-to-br from-noir-800 to-noir-950">
            <BookStack className="h-10 w-10 text-gold-400/60" />
          </div>
        )}
    </div>
  );
}
