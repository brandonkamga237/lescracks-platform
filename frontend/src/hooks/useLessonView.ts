import { useEffect, useRef } from 'react';

import { useSession } from '@/hooks/useSession';
import { browserVisitorId } from '@/lib/visitor';
import { api } from '@/services/api';

/** Counts the reader of a lesson once; the team opening its own courses is not a reader. */
export function useLessonView(id: number | undefined) {
  const { isAdmin } = useSession();
  // The development double effect would otherwise post twice.
  const counted = useRef<number | null>(null);
  useEffect(() => {
    if (id === undefined || isAdmin || counted.current === id) return;
    counted.current = id;
    api.recordLessonView(id, browserVisitorId()).catch(() => undefined);
  }, [id, isAdmin]);
}
