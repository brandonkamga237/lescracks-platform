import { ChevronDown } from '@/components/icons';
import { headingId } from '@/lib/articleMarkdown';

interface ArticleOutlineProps {
  body: unknown;
  /** In the margin of a wide screen the list stands open; in the column it is folded. */
  placement: 'column' | 'margin';
}

function sections(body: unknown): string[] {
  if (!Array.isArray(body)) return [];
  return body.flatMap((block) => {
    const { type, level, text } = (block ?? {}) as { type?: string; level?: number; text?: string };
    return type === 'heading' && level === 2 && text ? [text] : [];
  });
}

function SectionLinks({ titles, className }: { titles: string[]; className?: string }) {
  return (
    <ol className={className}>
      {titles.map((title) => (
        <li key={title}>
          <a href={`#${headingId(title)}`} className="block py-2 text-sm leading-snug [@media(pointer:coarse)]:py-3 text-t3 transition-colors hover:text-t1">
            {title.replace(/[*`]/g, '')}
          </a>
        </li>
      ))}
    </ol>
  );
}

/** The article's sections: what is inside, without delaying the text. */
export default function ArticleOutline({ body, placement }: ArticleOutlineProps) {
  const titles = sections(body);
  // With one or two sections, scrolling is quicker than reading a table of contents.
  if (titles.length < 3) return null;

  if (placement === 'margin') {
    return (
      <nav aria-label="Sommaire" className="hidden xl:block">
        <p className="text-sm font-medium text-t1">Au sommaire</p>
        <SectionLinks titles={titles} className="mt-1" />
      </nav>
    );
  }

  return (
    <details className="group mb-8 rounded-card border border-line xl:hidden">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-medium text-t1 [&::-webkit-details-marker]:hidden">
        Au sommaire ({titles.length} parties)
        <ChevronDown className="h-4 w-4 shrink-0 text-t4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      <SectionLinks titles={titles} className="border-t border-line-soft px-4 py-2" />
    </details>
  );
}
