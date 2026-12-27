import { useState } from 'react';
import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { Check, Copy } from '@/components/icons';
import { markedLines } from '../extensions/panelText';
import Diagram from './Diagram';
import { LANGUAGES } from './languages';

const FIELD = 'h-8 min-w-0 rounded border border-line bg-transparent px-2 text-xs text-t1 placeholder:text-t4 focus:border-gold-400 focus:outline-none';

export default function CodeBlockView({ node, updateAttributes, editor, extension }: NodeViewProps) {
  const [copied, setCopied] = useState(false);
  const language = (node.attrs.language as string | null) ?? '';
  const title = node.attrs.title as string;
  const marked = node.attrs.marked as string;
  const diagram = language === 'mermaid';
  const label = LANGUAGES.find(([value]) => value === language)?.[1] ?? language;
  const named = Boolean((extension.options as { named?: boolean }).named || title || marked);

  async function copy() {
    try {
      await navigator.clipboard.writeText(node.textContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // The clipboard can be refused; the code stays selectable.
    }
  }

  return (
    <NodeViewWrapper className="code-block my-5 overflow-hidden rounded-lg border border-line-soft bg-noir-900">
      <div contentEditable={false} className="code-head flex min-h-11 select-none items-center justify-between gap-3 border-b border-line-soft px-4">
        {editor.isEditable ? (
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 py-1.5">
            <select value={language} onChange={(event) => updateAttributes({ language: event.target.value || null })} aria-label="Langage du bloc"
              className="label cursor-pointer rounded border-0 bg-transparent py-1 pl-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">
              {LANGUAGES.map(([value, name]) => <option key={value} value={value} className="bg-noir-800 text-t1">{name}</option>)}
              {!LANGUAGES.some(([value]) => value === language) && <option value={language}>{language}</option>}
            </select>
            {named && !diagram && (
              <>
                <input value={title} onChange={(event) => updateAttributes({ title: event.target.value.replace(/[`{}\n]/g, '') })} placeholder="Nom du fichier" aria-label="Nom du fichier" className={`${FIELD} w-40`} />
                <input value={marked} onChange={(event) => updateAttributes({ marked: event.target.value.replace(/[^\d,-]/g, '') })} placeholder="Lignes : 3,7-9" aria-label="Lignes à surligner" className={`${FIELD} w-28`} />
              </>
            )}
          </div>
        ) : title ? <span className="min-w-0 truncate font-mono text-[0.8125rem] text-t1">{title}</span> : <span className="label">{label}</span>}
        {!(diagram && !editor.isEditable) && (
          <button type="button" onClick={() => void copy()} aria-label={copied ? 'Copié' : 'Copier'} className="inline-flex min-h-9 items-center gap-1.5 rounded px-2 text-xs text-t3 hover:text-t1">
            {copied ? <Check className="h-3.5 w-3.5 text-tone-tip" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
            {copied ? 'Copié' : 'Copier'}
          </button>
        )}
      </div>
      {/* A reader of a diagram sees the drawing; its author also sees the description. */}
      <div hidden={diagram && !editor.isEditable} className="code-lines relative isolate">
        {markedLines(marked).map(({ from, to }) => <span key={`${from}-${to}`} aria-hidden contentEditable={false} className="code-mark" style={{ '--from': from, '--lines': to - from + 1 } as React.CSSProperties} />)}
        {/* The line a run stands on: the trace around says which. */}
        <span aria-hidden contentEditable={false} className="code-mark code-here" />
        <pre className="overflow-x-auto p-4 text-[0.875rem] leading-relaxed [tab-size:2]">
          <NodeViewContent<'code'> as="code" className={`hljs font-mono ${language ? `language-${language}` : ''}`} />
        </pre>
      </div>
      {diagram && <div contentEditable={false} className={editor.isEditable ? 'border-t border-line-soft' : ''}><Diagram source={node.textContent} /></div>}
    </NodeViewWrapper>
  );
}
