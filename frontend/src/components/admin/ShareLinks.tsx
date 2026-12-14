import { useState } from 'react';

import { Check, Link2 } from '@/components/icons';
import { SHARE_CHANNELS, taggedLink, type ShareSource } from '@/lib/arrival';

/** One link to copy per network, each carrying its name so the sign-ups it brings are told apart. */
export default function ShareLinks({ path }: { path: string }) {
  const [copied, setCopied] = useState<ShareSource | null>(null);
  const [refused, setRefused] = useState<string | null>(null);

  async function copy(source: ShareSource) {
    const link = taggedLink(path, source);
    try {
      await navigator.clipboard.writeText(link);
      setRefused(null);
      setCopied(source);
    } catch {
      setCopied(null);
      setRefused(link);
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {(Object.entries(SHARE_CHANNELS) as Array<[ShareSource, string]>).map(([source, name]) => (
          <button key={source} type="button" onClick={() => void copy(source)}
            className="inline-flex min-h-11 items-center gap-2 rounded border border-line px-3 text-sm text-t2 transition-colors hover:border-gold-400/40 hover:text-gold-ink">
            {copied === source ? <Check className="h-4 w-4" aria-hidden /> : <Link2 className="h-4 w-4" aria-hidden />}
            {copied === source ? 'Lien copié' : name}
          </button>
        ))}
      </div>
      {refused && <p role="alert" className="mt-3 break-all text-xs text-t2">Copie refusée par le navigateur : {refused}</p>}
    </>
  );
}
