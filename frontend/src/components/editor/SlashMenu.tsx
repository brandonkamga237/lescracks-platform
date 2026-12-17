import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { EditorBridge } from './bridge';
import type { SlashState } from './extensions/slash';

interface SlashMenuProps {
  state: SlashState;
  bridge: EditorBridge;
}

export default function SlashMenu({ state, bridge }: SlashMenuProps) {
  // The choice belongs to what was typed: a new query starts from the top again.
  const [choice, setChoice] = useState({ query: '', index: 0 });
  const items = state?.items ?? [];
  const query = state?.query ?? '';
  const chosen = choice.query === query ? Math.min(choice.index, Math.max(0, items.length - 1)) : 0;
  const setChosen = (index: number) => setChoice({ query, index });

  useEffect(() => bridge.handleKeys((event) => {
    if (!state || !items.length) return false;
    if (event.key === 'ArrowDown') { setChosen((chosen + 1) % items.length); return true; }
    if (event.key === 'ArrowUp') { setChosen((chosen - 1 + items.length) % items.length); return true; }
    if (event.key === 'Enter') { state.command(items[chosen]); return true; }
    return false;
  }));

  const caret = state?.clientRect?.();
  if (!state || !items.length || !caret) return null;
  const above = caret.bottom + 320 > window.innerHeight;

  return createPortal(
    <div role="listbox" aria-label="Insérer" style={{ left: Math.min(caret.left, window.innerWidth - 280), top: above ? undefined : caret.bottom + 6, bottom: above ? window.innerHeight - caret.top + 6 : undefined }}
      className="fixed z-[70] max-h-80 w-64 overflow-y-auto rounded-lg border border-line bg-noir-800 p-1 shadow-float">
      {items.map((item, index) => (
        <button key={item.id} type="button" role="option" aria-selected={index === chosen}
          ref={index === chosen ? (element) => element?.scrollIntoView({ block: 'nearest' }) : undefined}
          onMouseDown={(event) => event.preventDefault()} onMouseEnter={() => setChosen(index)} onClick={() => state.command(item)}
          className={`flex w-full items-center gap-2.5 rounded px-2.5 py-1.5 text-left ${index === chosen ? 'bg-noir-700' : ''}`}>
          <item.icon className={`h-4 w-4 shrink-0 ${item.ink ?? 'text-t3'}`} aria-hidden />
          <span className="min-w-0">
            <span className="block truncate text-sm text-t1">{item.label}</span>
            <span className="block truncate text-xs text-t4">{item.hint}</span>
          </span>
        </button>
      ))}
    </div>,
    document.body,
  );
}
