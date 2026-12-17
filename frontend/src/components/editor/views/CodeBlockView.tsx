import { useState } from 'react';
import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { Check, Copy } from '@/components/icons';
import Diagram from './Diagram';
import { LANGUAGES } from './languages';

export default function CodeBlockView({ node, updateAttributes, editor }: NodeViewProps) {
  const [copied, setCopied] = useState(false);
  const language = (node.attrs.language as string | null) ?? '';
  const diagram = language === 'mermaid';
  const label = LANGUAGES.find(([value]) => value === language)?.[1] ?? language;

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
    <NodeViewWrapper className="my-5 overflow-hidden rounded-lg border border-line-soft bg-noir-900">
      <div contentEditable={false} className="flex min-h-11 select-none items-center justify-between gap-3 border-b border-line-soft px-4">
        {editor.isEditable ? (
          <select value={language} onChange={(event) => updateAttributes({ language: event.target.value || null })} aria-label="Langage du bloc"
            className="label cursor-pointer rounded border-0 bg-transparent py-1 pl-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">
            {LANGUAGES.map(([value, name]) => <option key={value} value={value} className="bg-noir-800 text-t1">{name}</option>)}
            {!LANGUAGES.some(([value]) => value === language) && <option value={language}>{language}</option>}
          </select>
        ) : <span className="label">{label}</span>}
        {!(diagram && !editor.isEditable) && (
          <button type="button" onClick={() => void copy()} aria-label={copied ? 'Copié' : 'Copier'} className="inline-flex min-h-9 items-center gap-1.5 rounded px-2 text-xs text-t3 hover:text-t1">
            {copied ? <Check className="h-3.5 w-3.5 text-tone-tip" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
            {copied ? 'Copié' : 'Copier'}
          </button>
        )}
      </div>
      {/* A reader of a diagram sees the drawing; its author also sees the description. */}
      <pre hidden={diagram && !editor.isEditable} className="overflow-x-auto p-4 text-[0.875rem] leading-relaxed [tab-size:2]">
        <NodeViewContent<'code'> as="code" className={`hljs font-mono ${language ? `language-${language}` : ''}`} />
      </pre>
      {diagram && <div contentEditable={false} className={editor.isEditable ? 'border-t border-line-soft' : ''}><Diagram source={node.textContent} /></div>}
    </NodeViewWrapper>
  );
}
