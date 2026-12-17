import { useEffect, useId, useRef, useState } from 'react';

interface DiagramProps {
  source: string;
}

/** Draws a Mermaid description. The library is heavy, so it arrives only with the first diagram. */
export default function Diagram({ source }: DiagramProps) {
  const id = `diagram-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [drawing, setDrawing] = useState<{ source: string; svg: string } | null>(null);
  const [failed, setFailed] = useState('');
  const host = useRef<HTMLDivElement>(null);
  const [light, setLight] = useState(false);

  // A reader may pick light paper on a dark site: the drawing follows the sheet it is on.
  useEffect(() => {
    const sheet = host.current?.closest('[data-palette]');
    const read = () => setLight(sheet ? sheet.getAttribute('data-palette') !== 'night' : document.documentElement.dataset.theme === 'light');
    read();
    const observer = new MutationObserver(read);
    observer.observe(sheet ?? document.documentElement, { attributes: true, attributeFilter: ['data-palette', 'data-theme'] });
    return () => observer.disconnect();
  }, []);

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
          theme: light ? 'neutral' : 'dark',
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
  }, [source, id, light]);

  return (
    <div ref={host}>
      {failed === source ? <p role="status" className="px-4 py-3 text-sm text-error-ink">Ce schéma ne peut pas être dessiné : vérifie sa description.</p>
        : !drawing ? <p role="status" className="px-4 py-3 text-sm text-t3">Dessin du schéma…</p>
          // Mermaid sanitises what it produces in strict mode.
          : <div role="img" aria-label="Schéma" className="diagram flex justify-center overflow-x-auto p-4 [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: drawing.svg }} />}
    </div>
  );
}
