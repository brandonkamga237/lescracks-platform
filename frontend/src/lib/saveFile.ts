import { http } from '@/services/http';

/** Hands a file over to the browser, which shows its own progress. */
export function saveWithBrowser(url: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = '';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

type SavePicker = (options: { suggestedName: string; types: Array<{ description: string; accept: Record<string, string[]> }> }) => Promise<FileSystemFileHandle>;

export const savePicker = (): SavePicker | undefined => (window as unknown as { showSaveFilePicker?: SavePicker }).showSaveFilePicker?.bind(window) as SavePicker | undefined;

/** Writes an answer straight to the chosen file, piece by piece: it never sits in memory. */
export async function writeStream(path: string, target: FileSystemFileHandle, signal: AbortSignal, onProgress: (share: number) => void): Promise<void> {
  const { body, size } = await http.stream(path, signal);
  const writable = await target.createWritable();
  let written = 0;
  let shown = 0;
  try {
    const reader = body.getReader();
    for (let piece = await reader.read(); !piece.done; piece = await reader.read()) {
      await writable.write(piece.value as Uint8Array<ArrayBuffer>);
      written += piece.value.length;
      const share = size ? written / size : 0;
      // One hundred updates are enough for a bar.
      if (share - shown >= 0.01 || share === 1) { shown = share; onProgress(share); }
    }
    if (size && written !== size) throw new Error('interrupted');
    await writable.close();
  } catch (failure) {
    // Drops what was written: half an archive opens on nothing.
    await writable.abort().catch(() => undefined);
    throw failure;
  }
}
