import { Link } from 'react-router-dom';

import RowMenu from '@/components/admin/kit/RowMenu';
import type { MenuItem } from '@/components/admin/kit/RowMenu';
import { cn } from '@/lib/utils';

export interface Column<T> {
  header: string;
  cell: (row: T) => React.ReactNode;
  /** Figures line up on the right. */
  numeric?: boolean;
  /** Where there is room for it: from a tablet, from a laptop, or on a wide screen only. */
  from?: 'md' | 'lg' | 'xl';
  className?: string;
}

interface RecordTableProps<T> {
  /** What the table lists, read aloud. */
  label: string;
  /** The header of the first column, which names each row. */
  nameHeader: string;
  rows: T[];
  rowKey: (row: T) => React.Key;
  name: (row: T) => string;
  /** Where a click on the row leads; a function when it opens in place. */
  open: (row: T) => string | (() => void);
  linkState?: (row: T) => unknown;
  /** A short line under the name. */
  detail?: (row: T) => React.ReactNode;
  state?: (row: T) => React.ReactNode;
  /** What a phone keeps of the columns it has no room for. */
  brief?: (row: T) => React.ReactNode;
  columns?: Array<Column<T>>;
  menu?: (row: T) => MenuItem[];
}

const FROM = { md: 'hidden md:table-cell', lg: 'hidden lg:table-cell', xl: 'hidden xl:table-cell' };
const STRETCHED = 'text-left font-medium text-t1 [overflow-wrap:anywhere] after:absolute after:inset-0 hover:text-gold-ink focus-visible:outline-none focus-visible:after:rounded focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-gold-400';

/** The one list of the back office: a row opens on a click, its state reads in the same column, its actions sit at the end. */
export default function RecordTable<T>({ label, nameHeader, rows, rowKey, name, open, linkState, detail, state, brief, columns = [], menu }: RecordTableProps<T>) {
  const head = 'px-3 py-2.5 text-xs font-medium text-t4';
  return (
    <div className="overflow-hidden rounded-lg border border-line-soft bg-card">
      <table className="w-full border-collapse text-left text-sm" aria-label={label}>
        <thead className="border-b border-line-soft">
          <tr>
            <th scope="col" className={cn(head, 'pl-4')}>{nameHeader}</th>
            {state && <th scope="col" className={cn(head, FROM.md)}>État</th>}
            {columns.map((column) => <th key={column.header} scope="col" className={cn(head, FROM[column.from ?? 'md'], 'whitespace-nowrap', column.numeric && 'text-right')}>{column.header}</th>)}
            {menu && <th scope="col" className="w-14"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-line-soft">
          {rows.map((row) => {
            const target = open(row);
            return (
              <tr key={rowKey(row)} className="relative transition-colors hover:bg-noir-800/60">
                <td className="py-3 pl-4 pr-3 align-middle">
                  {typeof target === 'string'
                    ? <Link to={target} state={linkState?.(row)} className={STRETCHED}>{name(row)}</Link>
                    : <button type="button" onClick={target} className={STRETCHED}>{name(row)}</button>}
                  {detail?.(row) && <span className="mt-0.5 block text-xs text-t3 [overflow-wrap:anywhere]">{detail(row)}</span>}
                  {(state || brief) && <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-t2 md:hidden">{state?.(row)}{brief?.(row)}</span>}
                </td>
                {state && <td className={cn('px-3 py-3 align-middle', FROM.md)}>{state(row)}</td>}
                {columns.map((column) => (
                  <td key={column.header} className={cn('px-3 py-3 align-middle text-t2', FROM[column.from ?? 'md'], column.numeric && 'whitespace-nowrap text-right tabular-nums', column.className)}>{column.cell(row)}</td>
                ))}
                {menu && <td className="py-1.5 pr-2 text-right align-middle"><RowMenu label={name(row)} items={menu(row)} /></td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
