import { api } from '@/services/api';
import { ApiError } from '@/services/http';
import type { SurpriseItem } from '@/services/types';

/** Where the collection comes from: the event itself, or its preview in the back office. */
export interface SurpriseSource {
  name: string;
  load: (signal: AbortSignal) => Promise<{ items: SurpriseItem[] }>;
  cover: (id: number) => string;
  file: (id: number) => string;
  archive: string;
  /** Fails with a sentence to show when nothing can be taken any more. */
  check: () => Promise<void>;
}

export const EVENT_SOURCE: SurpriseSource = {
  name: 'event',
  load: api.surpriseCollection,
  cover: api.surpriseCover,
  file: api.surpriseFile,
  archive: api.surpriseArchive,
  check: async () => {
    // A browser that saves a refused file only says « échec »: ask first, to say why.
    const { phase } = await api.surprise();
    if (phase !== 'OPEN') throw new ApiError(403, { message: 'La porte s’est refermée, on ne peut plus rien prendre.' });
  },
};
