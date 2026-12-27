import { api } from '@/services/api';
import type { SurpriseItem } from '@/services/types';

/** Where the collection comes from: the event itself, or its preview in the back office. */
export interface SurpriseSource {
  name: string;
  load: (signal: AbortSignal) => Promise<{ items: SurpriseItem[] }>;
  cover: (id: number) => string;
  /** Asked before each download. Fails with a sentence to show when nothing can be taken any more. */
  pass: () => Promise<string>;
  file: (id: number, pass: string) => string;
  archive: (pass: string) => string;
}

export const EVENT_SOURCE: SurpriseSource = {
  name: 'event',
  load: api.surpriseCollection,
  cover: api.surpriseCover,
  file: api.surpriseFile,
  archive: api.surpriseArchive,
  // A browser that saves a refused file only says « échec »; the refusal of a pass says why.
  pass: async () => (await api.surprisePass()).pass,
};
