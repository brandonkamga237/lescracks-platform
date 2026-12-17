/**
 * A screen that saves on the way out is still saving when the next one loads. The next one waits
 * here, so it never reads, then overwrites, what was not written yet.
 */
let pending: Promise<unknown> = Promise.resolve();

export function trackSave(save: Promise<unknown>) {
  pending = save;
}

export async function afterSaves<T>(load: () => Promise<T>): Promise<T> {
  await pending;
  return load();
}
