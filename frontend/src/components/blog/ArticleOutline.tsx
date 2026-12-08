import { ChevronDown } from '@/components/icons';
import { headingId } from '@/lib/articleMarkdown';

interface ArticleOutlineProps {
  body: unknown;
}

function sections(body: unknown): string[] {
  if (!Array.isArray(body)) return [];
  return body.flatMap((block) => {
    const { type, level, text } = (block ?? {}) as { type?: string; level?: number; text?: string };
    return type === 'heading' && level === 2 && text ? [text] : [];
  });
}

/** The article's sections, folded until asked for: it says what is inside without delaying the text. */
export default function ArticleOutline({ body }: ArticleOutlineProps) {
  const titles = sections(body);
  // With one or two sections, scrolling is quicker than reading a table of contents.
  if (titles.length < 3) return null;

  return (
    <details className="group mb-8 rounded-lg border border-line">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-medium text-t1 [&::-webkit-details-marker]:hidden">
        Au sommaire ({titles.length} parties)
        <ChevronDown className="h-4 w-4 shrink-0 text-t4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      <ol className="border-t border-line-soft px-4 py-2">
        {titles.map((title) => (
          <li key={title}>
            <a href={`#${headingId(title)}`} className="block py-2 text-[15px] leading-snug text-t3 transition-colors hover:text-t1">
              {title.replace(/[*`]/g, '')}
            </a>
          </li>
        ))}
      </ol>
    </details>
  );
}
