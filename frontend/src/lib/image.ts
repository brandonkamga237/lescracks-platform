interface PrepareOptions {
  /** Widest side kept, in pixels. */
  maxWidth?: number;
  quality?: number;
  /** Covers become JPEG: it is the one format every link-preview fetcher accepts. */
  jpeg?: boolean;
}

/** Below this, an image already at the right width is sent untouched. */
const LIGHT_ENOUGH = 350 * 1024;

/**
 * Resizes and recompresses an image in the browser before upload.
 *
 * Nothing on the server resizes, and a phone photo of several megabytes is what a shared link
 * would then point to: WhatsApp drops preview images that heavy, and readers on mobile data
 * pay for every byte. Any failure returns the original file — a big upload beats a lost one.
 */
export async function prepareImage(file: File, { maxWidth = 1600, quality = 0.82, jpeg = false }: PrepareOptions = {}): Promise<File> {
  if (!file.type.startsWith('image/') || /gif|svg/.test(file.type) || typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxWidth / bitmap.width);
    if (scale === 1 && file.size <= LIGHT_ENOUGH && (!jpeg || file.type === 'image/jpeg')) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    if (!context) return file;
    const type = jpeg || file.type !== 'image/png' ? 'image/jpeg' : 'image/png';
    if (type === 'image/jpeg') {
      // JPEG has no transparency: fill with the site's black first so transparent areas stay dark.
      context.fillStyle = '#000000';
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    if (!blob || blob.size >= file.size) return file;
    const name = file.name.replace(/\.[^.]+$/, '') + (type === 'image/jpeg' ? '.jpg' : '.png');
    return new File([blob], name, { type, lastModified: Date.now() });
  } catch {
    return file;
  }
}

/** The size link previews and the cards of the site are drawn for (1.91:1). */
export const COVER_WIDTH = 1200;
export const COVER_HEIGHT = 630;
/**
 * Cards show the cover at 16:9, which trims about 3.5 % off each side of a 1.91:1 image, and some
 * apps crop previews to a square-ish box. Keeping the picture inside this share of the width
 * means nothing that matters is ever cut.
 */
const SAFE_WIDTH = 0.86;

/**
 * Turns any picture into a 1200×630 cover without cutting it: the whole picture is scaled down to
 * fit inside the safe area, and the space around it is filled with a blurred, darkened copy of the
 * same picture, so a portrait poster or a wide screenshot keeps all its content and still looks
 * finished. A picture that already has the cover's proportions simply fills it.
 *
 * It runs in the browser because nothing on the server resizes. Any failure returns the original
 * file: a badly framed upload beats a lost one.
 */
export async function fitCoverImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || /gif|svg/.test(file.type) || typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file);
    // Already framed (the studio frames it for the preview, the API client frames it again): leave it alone.
    if (bitmap.width === COVER_WIDTH && bitmap.height === COVER_HEIGHT && file.type === 'image/jpeg') {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = COVER_WIDTH;
    canvas.height = COVER_HEIGHT;
    const context = canvas.getContext('2d');
    if (!context) {
      bitmap.close();
      return file;
    }

    const ratio = bitmap.width / bitmap.height;
    const target = COVER_WIDTH / COVER_HEIGHT;
    if (Math.abs(ratio - target) / target < 0.03) {
      context.drawImage(bitmap, 0, 0, COVER_WIDTH, COVER_HEIGHT);
    } else {
      // Background: a tiny copy scaled up is a blur every browser can draw (ctx.filter is not one of them).
      const tiny = document.createElement('canvas');
      tiny.width = 32;
      tiny.height = Math.max(1, Math.round(32 / target));
      tiny.getContext('2d')?.drawImage(bitmap, 0, 0, tiny.width, tiny.height);
      context.imageSmoothingQuality = 'high';
      context.drawImage(tiny, 0, 0, COVER_WIDTH, COVER_HEIGHT);
      context.fillStyle = 'rgba(21, 23, 28, 0.55)';
      context.fillRect(0, 0, COVER_WIDTH, COVER_HEIGHT);

      // Foreground: the whole picture, never enlarged beyond its own pixels.
      const scale = Math.min(1, (COVER_WIDTH * SAFE_WIDTH) / bitmap.width, COVER_HEIGHT / bitmap.height);
      const width = Math.round(bitmap.width * scale);
      const height = Math.round(bitmap.height * scale);
      context.drawImage(bitmap, Math.round((COVER_WIDTH - width) / 2), Math.round((COVER_HEIGHT - height) / 2), width, height);
    }
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86));
    if (!blob) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg', lastModified: Date.now() });
  } catch {
    return file;
  }
}
