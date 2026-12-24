import { Link } from 'react-router-dom';

import RowMenu from '@/components/admin/kit/RowMenu';
import type { MenuItem } from '@/components/admin/kit/RowMenu';
import { ArrowLeft } from '@/components/icons';
import { useCurrentInView } from '@/hooks/useCurrentInView';
import { cn } from '@/lib/utils';

export interface WorkspaceTab {
  /** Its address under the workspace; empty for the one it opens on. */
  path: string;
  label: string;
  /** Something is waiting there. */
  todo?: number;
  /** Starts another kind of work: a line sets it apart. */
  divided?: boolean;
}

interface WorkspaceProps {
  back: { to: string; label: string };
  /** The field that holds the title. */
  title: React.ReactNode;
  state: React.ReactNode;
  /** Said next to the state: saved, saving, not saved. */
  saving?: React.ReactNode;
  actions: React.ReactNode;
  menu: MenuItem[];
  menuLabel: string;
  base: string;
  tabs: WorkspaceTab[];
  current: string;
  children: React.ReactNode;
}

/** One item and everything about it: its state and its main action stay in view, its parts are one click away. */
export default function Workspace({ back, title, state, saving, actions, menu, menuLabel, base, tabs, current, children }: WorkspaceProps) {
  const row = useCurrentInView<HTMLUListElement>(current);

  return (
    <section>
      <div className="-mx-4 -mt-6 border-b border-line-soft bg-black px-4 pt-3 sm:-mx-8 sm:-mt-8 sm:px-8 lg:sticky lg:top-0 lg:z-20">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex min-w-0 flex-1 basis-80 items-center gap-1">
            <Link to={back.to} aria-label={back.label} title={back.label} className="-ml-2 grid h-10 w-10 shrink-0 place-items-center rounded text-t3 transition-colors hover:bg-noir-800 hover:text-t1">
              <ArrowLeft className="h-5 w-5" aria-hidden />
            </Link>
            <div className="min-w-0 flex-1">{title}</div>
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="mr-auto flex flex-wrap items-center gap-x-3 gap-y-0.5 sm:mr-2">{state}{saving && <span role="status" className="text-xs text-t4">{saving}</span>}</div>
            <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">{actions}</div>
            {menu.length > 0 && <RowMenu label={menuLabel} items={menu} />}
          </div>
        </div>
        <nav aria-label="Parties">
          <ul ref={row} className="-mx-4 mt-1 flex overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
            {tabs.map((tab) => (
              <li key={tab.path} className={cn('flex shrink-0', tab.divided && 'ml-2 border-l border-line-soft pl-2')}>
                <Link to={tab.path ? `${base}/${tab.path}` : base} aria-current={tab.path === current ? 'page' : undefined}
                  className={cn('inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-400',
                    tab.path === current ? 'border-gold-400 font-semibold text-t1' : 'border-transparent text-t3 hover:text-t1')}>
                  {tab.label}
                  {Boolean(tab.todo) && <span className="rounded-full bg-gold-400 px-1.5 text-xs font-bold tabular-nums leading-5 text-black">{tab.todo}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="pt-6 [--editor-top:3.5rem] lg:[--editor-top:7rem]">{children}</div>
    </section>
  );
}

interface TitleFieldProps {
  value: string;
  label: string;
  maxLength: number;
  onChange: (value: string) => void;
}

/** The title is edited where it is read. */
export function TitleField({ value, label, maxLength, onChange }: TitleFieldProps) {
  return (
    <input aria-label={label} title={value} maxLength={maxLength} value={value} placeholder="Donne un titre" onChange={(event) => onChange(event.target.value)}
      className="h-10 w-full truncate rounded border border-transparent bg-transparent px-2 font-display text-lg font-bold text-t1 transition-colors placeholder:text-t4 hover:border-line focus:border-gold-400 focus:outline-none sm:text-xl" />
  );
}
