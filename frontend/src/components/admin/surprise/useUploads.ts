import { useCallback, useRef, useState } from 'react';

import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';

export interface Upload {
  key: number;
  name: string;
  /** From 0 to 1. */
  share: number;
  failure?: string;
}

/** Sends the chosen files one after the other, each with its progress. A refused file does not stop the next. */
export function useUploads(onAdded: () => void) {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const next = useRef(1);

  const change = (key: number, patch: Partial<Upload>) => setUploads((all) => all.map((one) => (one.key === key ? { ...one, ...patch } : one)));
  const dismiss = useCallback((key: number) => setUploads((all) => all.filter((one) => one.key !== key)), []);

  function send(files: File[]) {
    const batch = files.map((file) => ({ file, key: next.current++ }));
    setUploads((all) => [...all, ...batch.map(({ file, key }) => ({ key, name: file.name, share: 0 }))]);
    batch.forEach(({ file, key }) => {
      queue.current = queue.current.then(async () => {
        try {
          await adminApi.addSurpriseItem(file, (share) => change(key, { share }));
          dismiss(key);
          onAdded();
        } catch (cause) {
          change(key, { failure: cause instanceof ApiError ? cause.message : 'L’envoi a échoué.' });
        }
      });
    });
  }

  return { uploads, send, dismiss };
}
