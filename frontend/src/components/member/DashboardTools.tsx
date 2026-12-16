import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from '@/components/icons';

const TOOL = 'grid h-11 w-11 shrink-0 place-items-center rounded-control border border-line bg-card text-t2 transition-colors hover:border-line-strong hover:text-t1';

/** Search at the top of the dashboard: what is typed here is searched in the blog. */
export default function DashboardTools() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const words = query.trim();
    navigate(words ? `/blog?q=${encodeURIComponent(words)}` : '/blog');
  }

  return (
    <>
      <form role="search" onSubmit={search} className="relative hidden w-[21rem] shrink-0 md:block">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-t4" aria-hidden="true" />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Rechercher un article" placeholder="Rechercher un article…" className="input pl-10" />
      </form>
      <Link to="/blog" aria-label="Rechercher un article" className={`${TOOL} md:hidden`}><Search className="h-[18px] w-[18px]" aria-hidden="true" /></Link>
    </>
  );
}
