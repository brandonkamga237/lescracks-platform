import { useEffect, useState } from 'react';

import { api } from '@/services/api';

const REFERENCE = /exam-image:([0-9a-f-]{36}\.(?:png|jpg|gif|webp))/g;

/**
 * The pictures of a subject sit behind the member's sign-in, which an image tag cannot present
 * when the member signed in with Google or GitHub; so they are fetched and handed over as local addresses.
 */
export function useExamImages(slug: string, texts: string[]): (src: string) => string {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const keys = [...new Set(texts.flatMap((text) => [...text.matchAll(REFERENCE)].map((match) => match[1])))].sort().join(',');

  useEffect(() => {
    let cancelled = false;
    const made: string[] = [];
    (async () => {
      for (const key of keys ? keys.split(',') : []) {
        try {
          const url = URL.createObjectURL(await api.examSittingImage(slug, key));
          made.push(url);
          if (cancelled) { URL.revokeObjectURL(url); return; }
          setUrls((current) => ({ ...current, [key]: url }));
        } catch {
          // The picture stays blank; the question can still be read.
        }
      }
    })();
    return () => { cancelled = true; made.forEach((url) => URL.revokeObjectURL(url)); };
  }, [slug, keys]);

  return (src) => (src.startsWith('exam-image:') ? urls[src.slice('exam-image:'.length)] ?? '' : src);
}
