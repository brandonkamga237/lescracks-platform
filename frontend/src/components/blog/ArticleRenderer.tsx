import { lazy, Suspense, useState } from 'react';
import { ArrowUpRight, Check, Copy } from '@/components/icons';

import { headingId } from '@/lib/articleMarkdown';
import { CALLOUTS } from '@/lib/callouts';
import type { ArticleBlock, ArticleSummary } from '@/services/types';

// Only an article that draws a diagram pays for the drawing library.
const Diagram = lazy(() => import('@/components/editor/views/Diagram'));

type ArticleBody = { html?: string } | unknown[];

function isBlock(candidate: unknown): candidate is ArticleBlock {
  return typeof candidate === 'object' && candidate !== null && 'type' in (candidate as Record<string, unknown>);
}

function hasHtml(body: unknown): body is { html: string } {
  return typeof body === 'object' && body !== null && !Array.isArray(body) && 'html' in (body as { html?: string }) && typeof (body as { html?: string }).html === 'string';
}

// A bare address ends before the punctuation that closes its sentence: « voir https://x.com. » links x.com.
const INLINE = /(\\[!-/:-@[-`{-~]|\*\*(?:\\.|[^*\\])+\*\*|\*(?:\\.|[^*\\])+\*|`[^`]+`|~~(?:\\.|[^~\\])+~~|==(?:\{(?:red|green|blue)\})?(?!\s)(?:(?!==).)+?(?<!\s)==|\[(?:\\.|[^\]\\])+\]\([^)\s]+\)|https?:\/\/[^\s<]*[^\s<.,;:!?)»"'])/g;
const HIGHLIGHT = /^==(?:\{(red|green|blue)\})?(.+)==$/;

const LINK = 'text-tone-note underline decoration-tone-note/40 underline-offset-4 transition-colors hover:decoration-tone-note';
const MARKED: Record<string, string> = { red: 'bg-tone-warning/25', green: 'bg-tone-tip/25', blue: 'bg-tone-note/25' };

/**
 * Renders the marks inside a block's text: **bold**, *italic*, ~~struck~~, `code`, ==highlight==,
 * [label](url), bare https:// addresses, and the `\*` that keeps a character literal.
 */
function InlineText({ text }: { text: string }) {
  return (
    <>
      {text.split(INLINE).map((part, i) => {
        // Splitting on a capturing pattern puts what matched at the odd places.
        if (i % 2 === 0) return part;
        if (part.startsWith('\\')) return part.slice(1);
        if (part.startsWith('**')) return <strong key={i} className="font-semibold text-t1"><InlineText text={part.slice(2, -2)} /></strong>;
        if (part.startsWith('*')) return <em key={i}><InlineText text={part.slice(1, -1)} /></em>;
        if (part.startsWith('~~')) return <del key={i} className="text-t3"><InlineText text={part.slice(2, -2)} /></del>;
        if (part.startsWith('`')) {
          return <code key={i} className="rounded bg-noir-700 px-1.5 py-0.5 font-mono text-[0.85em] text-t1 [overflow-wrap:anywhere]">{part.slice(1, -1)}</code>;
        }
        const marked = part.match(HIGHLIGHT);
        if (marked) return <mark key={i} className={`rounded-sm px-0.5 text-t1 ${marked[1] ? MARKED[marked[1]] : 'bg-gold-400/25'}`}><InlineText text={marked[2]} /></mark>;
        const link = part.match(/^\[((?:\\.|[^\]\\])+)\]\(([^)\s]+)\)$/);
        if (link) {
          return (
            <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer" className={LINK}>
              <InlineText text={link[1]} />
            </a>
          );
        }
        return <a key={i} href={part} target="_blank" rel="noopener noreferrer" className={`${LINK} break-all`}>{part.replace(/^https?:\/\//, '')}</a>;
      })}
    </>
  );
}

function CodeBlock({ text, language }: { text: string; language?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard can be refused (insecure context, permissions); the code stays selectable.
    }
  }

  return (
    <figure className="mt-8 overflow-hidden rounded-lg border border-line-soft bg-noir-900">
      <figcaption className="flex items-center justify-between border-b border-line-soft px-4 py-2">
        <span className="label">{language || 'Code'}</span>
        <button type="button" onClick={() => void copy()} className="inline-flex min-h-9 items-center gap-1.5 rounded px-2 text-xs text-t3 transition-colors hover:text-t1" aria-label={copied ? 'Code copié' : 'Copier le code'}>
          {copied ? <Check className="h-3.5 w-3.5 text-tone-tip" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
          {copied ? 'Copié' : 'Copier'}
        </button>
      </figcaption>
      <pre className="overflow-x-auto p-5 text-[0.875rem] leading-relaxed [tab-size:2]"><code className="font-mono text-t1">{text}</code></pre>
    </figure>
  );
}

/**
 * Renders a block document as a reading column — shared by the public article, the writing
 * studio's preview and the newsletter preview, so what the author sees is what ships.
 */
export function ArticleBlocks({ blocks }: { blocks: ArticleBlock[] }) {
  if (!blocks.length) return <p className="text-t3">Aucun contenu.</p>;
  return (
    // ~68 characters a line at 18px: the measure long-form reading is comfortable at.
    <div className="reading-text max-w-[42rem] text-t2 [overflow-wrap:anywhere] [&>*:first-child]:mt-0">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'paragraph':
            return <p key={index} className="mt-6 text-pretty"><InlineText text={block.text} /></p>;
          case 'heading':
            return block.level === 2
              ? <h2 key={index} id={headingId(block.text)} className="mt-14 scroll-mt-24 text-balance font-display text-[1.75rem] font-bold leading-[1.15] tracking-tight text-t1 sm:text-[2rem]"><InlineText text={block.text} /></h2>
              : <h3 key={index} id={headingId(block.text)} className="mt-10 scroll-mt-24 text-balance font-display text-xl font-semibold leading-snug tracking-tight text-t1 sm:text-[1.375rem]"><InlineText text={block.text} /></h3>;
          case 'quote':
            return (
              <blockquote key={index} className="mt-10 border-l-2 border-line-strong pl-6 font-display text-xl font-medium leading-snug text-t1 sm:text-2xl">
                <InlineText text={block.text} />
              </blockquote>
            );
          case 'table':
            return (
              <div key={index} className="mt-8 overflow-x-auto">
                <table className="w-full border-collapse text-[0.94em]">
                  <thead>
                    <tr>{block.rows[0]?.cells.map((cell, at) => <th key={at} scope="col" className="border border-line bg-noir-800 px-3 py-2 text-left font-semibold text-t1"><InlineText text={cell.text} /></th>)}</tr>
                  </thead>
                  <tbody>
                    {block.rows.slice(1).map((row, line) => (
                      <tr key={line}>{row.cells.map((cell, at) => <td key={at} className="border border-line px-3 py-2 align-top"><InlineText text={cell.text} /></td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'callout': {
            const { label, icon: Icon, frame, ink } = CALLOUTS[block.tone] ?? CALLOUTS.note;
            return (
              <aside key={index} className={`mt-8 rounded-r-lg border-l-[3px] p-4 sm:p-5 ${frame}`}>
                <p className={`label flex items-center gap-2 ${ink}`}><Icon className="h-4 w-4" aria-hidden />{label}</p>
                <p className="mt-2 whitespace-pre-line text-[0.94em] leading-relaxed text-t2"><InlineText text={block.text} /></p>
              </aside>
            );
          }
          case 'list': {
            const Tag = block.ordered ? 'ol' : 'ul';
            return (
              <Tag key={index} className={`mt-6 space-y-2.5 pl-6 marker:text-t4 ${block.ordered ? 'list-decimal marker:font-semibold' : 'list-disc'}`}>
                {block.items.map((item, j) => <li key={j} className="pl-1.5"><InlineText text={item.text} /></li>)}
              </Tag>
            );
          }
          case 'code':
            if (block.language === 'mermaid') {
              return (
                <div key={index} className="mt-8 rounded-lg border border-line-soft">
                  <Suspense fallback={<p role="status" className="px-4 py-3 text-sm text-t3">Dessin du schéma…</p>}><Diagram source={block.text} /></Suspense>
                </div>
              );
            }
            return <CodeBlock key={index} text={block.text} language={block.language} />;
          case 'image':
            return (
              <figure key={index} className="mt-10">
                {/* A diagram shrunk to a phone screen is only readable once it can be zoomed. */}
                {block.url && (
                  <a href={block.url} target="_blank" rel="noopener noreferrer" aria-label={`Agrandir l’image${block.alt ? ` : ${block.alt}` : ''}`} className="block cursor-zoom-in">
                    <img src={block.url} alt={block.alt ?? ''} loading="lazy" className="h-auto w-full max-w-full rounded-lg border border-line-soft" />
                  </a>
                )}
                {block.caption && <figcaption className="mt-3 text-center text-sm text-t4">{block.caption}</figcaption>}
              </figure>
            );
          case 'link': {
            let host = block.url;
            try { host = new URL(block.url).hostname.replace(/^www\./, ''); } catch { /* keep the raw url */ }
            return (
              <a key={index} href={block.url} target="_blank" rel="noopener noreferrer" className="group mt-6 flex items-center justify-between gap-4 rounded-lg border border-line p-4 transition-colors hover:border-tone-note/50">
                <span className="min-w-0"><span className="block truncate font-medium text-t1 group-hover:text-tone-note">{block.text || block.url}</span><span className="mt-0.5 block truncate text-sm text-t4">{host}</span></span>
                <ArrowUpRight className="h-5 w-5 shrink-0 text-t4 group-hover:text-tone-note" aria-hidden />
              </a>
            );
          }
          case 'divider':
            return <hr key={index} className="mx-auto mt-12 w-24 border-line" />;
          default:
            return null;
        }
      })}
    </div>
  );
}

interface ArticleRendererProps {
  article: Pick<ArticleSummary, 'body'>;
}

export default function ArticleRenderer({ article }: ArticleRendererProps) {
  const body = article.body as ArticleBody;

  if (hasHtml(body)) {
    return (
      <article
        className="article-body max-w-[42rem] [overflow-wrap:anywhere] [&_img]:h-auto [&_img]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto"
        dangerouslySetInnerHTML={{ __html: body.html }}
      />
    );
  }

  if (!Array.isArray(body)) return <p className="text-t3">Aucun contenu pour cet article.</p>;
  const blocks = body.filter(isBlock);
  if (blocks.length === 0) return <p className="text-t3">Aucun contenu pour cet article.</p>;

  return <ArticleBlocks blocks={blocks} />;
}
