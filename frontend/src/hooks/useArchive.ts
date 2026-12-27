import { useEffect, useRef, useState } from 'react';

import { savePicker, saveWithBrowser, writeStream } from '@/lib/saveFile';
import type { SurpriseSource } from '@/lib/surpriseSource';
import { ApiError, http } from '@/services/http';

export type ArchiveState =
  | { step: 'idle' }
  | { step: 'asking' }
  | { step: 'saving'; share: number }
  /** The browser took over: it shows the progress itself. */
  | { step: 'handed' }
  | { step: 'done' }
  | { step: 'failed'; message: string };

const NAME = 'LesCracks-Noel-2026.zip';

/** Takes the whole collection at once, with its progress on the page wherever the browser allows it. */
export function useArchive(source: SurpriseSource, onTaken: () => void) {
  const [state, setState] = useState<ArchiveState>({ step: 'idle' });
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  async function take() {
    const pick = savePicker();
    const stop = new AbortController();
    running.current = stop;
    setState({ step: 'asking' });
    try {
      // The window that asks where to save only opens right after the click: before anything else.
      const target = pick && await pick({ suggestedName: NAME, types: [{ description: 'Archive ZIP', accept: { 'application/zip': ['.zip'] } }] });
      const archive = source.archive(await source.pass());
      if (!target) {
        saveWithBrowser(http.address(archive));
        setState({ step: 'handed' });
      } else {
        setState({ step: 'saving', share: 0 });
        await writeStream(archive, target, stop.signal, (share) => setState({ step: 'saving', share }));
        setState({ step: 'done' });
      }
      onTaken();
    } catch (failure) {
      if (failure instanceof DOMException && failure.name === 'AbortError') setState({ step: 'idle' });
      else setState({ step: 'failed', message: failure instanceof ApiError ? failure.message : 'Le téléchargement s’est interrompu. Vérifie ta connexion et réessaie.' });
    }
  }

  return { state, take: () => void take(), cancel: () => running.current?.abort() };
}
