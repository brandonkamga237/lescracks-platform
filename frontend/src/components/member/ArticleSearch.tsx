import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from '@/components/icons';

/** Search at the top of the dashboard, from the tablet up: what is typed here is searched in the blog. A phone has the Blog tab under the thumb. */
export default function ArticleSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const words = query.trim();
    navigate(words ? `/blog?q=${encodeURIComponent(words)}` : '/blog');
  }

  return (
    <form role="search" onSubmit={search} className="relative hidden w-72 shrink-0 md:block">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-t4" aria-hidden="true" />
      <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Rechercher un article" placeholder="Rechercher un article" className="h-11 w-full rounded-control bg-tint/[0.06] pl-10 pr-4 text-[15px] text-t1 placeholder:text-t3" />
    </form>
  );
}
