import { useRef } from 'react';

interface CodeInputProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  pasteBlocked: boolean;
  onPasteRefused: () => void;
}

const INDENT = '    ';
// The numbers and the text must share every measure, or the lines drift apart.
const LINE = 'font-mono text-[0.875rem] leading-6 py-3';

/** A place to type code: line numbers, Tab that indents, Enter that keeps the indentation. */
export default function CodeInput({ value, onChange, label, pasteBlocked, onPasteRefused }: CodeInputProps) {
  const gutter = useRef<HTMLPreElement>(null);
  const lines = value.split('\n').length;

  function insert(area: HTMLTextAreaElement, text: string) {
    area.focus();
    // The browser's own command keeps Ctrl+Z working.
    if (!document.execCommand('insertText', false, text)) {
      area.setRangeText(text, area.selectionStart, area.selectionEnd, 'end');
      onChange(area.value);
    }
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    const area = event.currentTarget;
    // Escape gives Tab back to the page, so the keyboard is never trapped here.
    if (event.key === 'Escape') { area.blur(); return; }
    if (event.key === 'Tab' && !event.shiftKey) { event.preventDefault(); insert(area, INDENT); return; }
    if (event.key === 'Enter' && !event.ctrlKey && !event.metaKey) {
      const before = area.value.slice(0, area.selectionStart);
      const indent = before.slice(before.lastIndexOf('\n') + 1).match(/^[ \t]*/)![0];
      if (indent) { event.preventDefault(); insert(area, `\n${indent}`); }
    }
  }

  return (
    <div className="flex overflow-hidden rounded-lg border border-line bg-noir-900 focus-within:border-gold-400">
      <pre ref={gutter} aria-hidden className={`${LINE} max-h-96 select-none overflow-hidden border-r border-line-soft px-3 text-right text-t4`}>
        {Array.from({ length: Math.max(lines, 8) }, (_, index) => index + 1).join('\n')}
      </pre>
      <textarea
        aria-label={label}
        rows={Math.min(Math.max(lines, 8), 16)}
        value={value}
        wrap="off"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        maxLength={40000}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        onScroll={(event) => { if (gutter.current) gutter.current.scrollTop = event.currentTarget.scrollTop; }}
        onPaste={(event) => { if (pasteBlocked) { event.preventDefault(); onPasteRefused(); } }}
        onDrop={(event) => { if (pasteBlocked) { event.preventDefault(); onPasteRefused(); } }}
        className={`${LINE} min-w-0 flex-1 resize-none border-0 bg-transparent px-3 text-t1 caret-gold-400 [tab-size:4] focus:outline-none focus:ring-0`}
      />
    </div>
  );
}
