import { useEffect, useId, useState } from 'react';

interface DiagramProps {
  source: string;
}

/** Draws a Mermaid description. The library is heavy, so it arrives only with the first diagram. */
export default function Diagram({ source }: DiagramProps) {
  const id = `diagram-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [drawing, setDrawing] = useState<{ source: string; svg: string } | null>(null);
  const [failed, setFailed] = useState('');

  useEffect(() => {
    let current = true;
    // Typing redraws once the author pauses, not on every key.
    const timer = window.setTimeout(async () => {
      if (!source.trim()) return;
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: document.documentElement.dataset.theme === 'light' ? 'neutral' : 'dark',
          fontFamily: 'Inter, system-ui, sans-serif',
        });
        await mermaid.parse(source);
        const { svg } = await mermaid.render(id, source);
        if (current) { setDrawing({ source, svg }); setFailed(''); }
      } catch {
        if (current) setFailed(source);
      }
    }, 400);
    return () => { current = false; window.clearTimeout(timer); };
  }, [source, id]);

  if (failed === source) return <p role="status" className="px-4 py-3 text-sm text-error-ink">Ce schéma ne peut pas être dessiné : vérifiez sa description.</p>;
  if (!drawing) return <p role="status" className="px-4 py-3 text-sm text-t3">Dessin du schéma…</p>;
  // Mermaid sanitises what it produces in strict mode.
  return <div role="img" aria-label="Schéma" className="diagram flex justify-center overflow-x-auto p-4 [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: drawing.svg }} />;
}
