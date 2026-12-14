import { Link } from 'react-router-dom';
import { Search } from '@/components/icons';

const TOOL = 'grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-card text-t2 transition-colors hover:border-line-strong hover:text-t1';

/** Search at the top of the dashboard: it opens the blog's own search. */
export default function DashboardTools() {
  return (
    <div className="flex items-center gap-2.5">
      <Link to="/blog" className="hidden h-11 w-[21rem] items-center gap-2.5 rounded-xl border border-line bg-card px-3.5 text-sm text-t4 transition-colors hover:border-line-strong md:flex">
        <Search className="h-[18px] w-[18px]" aria-hidden="true" />
        <span className="flex-1">Rechercher un article…</span>
      </Link>
      <Link to="/blog" aria-label="Rechercher" className={`${TOOL} md:hidden`}><Search className="h-[18px] w-[18px]" aria-hidden="true" /></Link>
    </div>
  );
}
