import type { SurpriseSource } from '@/lib/surpriseSource';
import { adminApi } from '@/services/adminApi';

/** The same collection through the admin endpoints: published items, whatever the date. */
export const PREVIEW_SOURCE: SurpriseSource = {
  name: 'preview',
  load: adminApi.surprisePreview,
  cover: adminApi.surpriseCover,
  file: adminApi.surpriseFile,
  archive: adminApi.surpriseArchive,
  check: async () => undefined,
};
