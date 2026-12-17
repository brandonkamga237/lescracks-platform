import { ENV } from '@/config/env';

// A subject keeps the picture's key, not an address: who may load it depends on who is reading.
const PREFIX = 'exam-image:';

export const examImageSrc = (key: string) => `${PREFIX}${key}`;

/** Where the back office loads a picture of a subject from. */
export function adminExamImage(src: string): string {
  return src.startsWith(PREFIX) ? `${ENV.API_BASE_URL}/exams/admin/images/${src.slice(PREFIX.length)}` : src;
}
