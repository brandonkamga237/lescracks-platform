import { Link } from 'react-router-dom';

import { useApi } from '@/hooks/useApi';
import { withoutHackathons } from '@/lib/events';
import { api } from '@/services/api';

const DATE = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

/** The last article and the next date, for real: what someone finds on the other side of the form. */
export default function InsideNow() {
  const articles = useApi((signal) => api.articles(0, 1, signal), []);
  const events = useApi((signal) => api.upcomingEvents(0, 6, signal), []);
  const article = articles.data?.content[0];
  const event = withoutHackathons(events.data?.content ?? [])[0];
  if (!article && !event) return null;
  return (
    <ul className="grid animate-page-in gap-x-8 gap-y-5 xl:grid-cols-2">
      {article && (
        <li>
          <p className="text-sm">Le dernier article</p>
          <Link to={`/blog/${article.slug}`} className="mt-1 line-clamp-2 font-semibold leading-snug underline-offset-4 hover:underline">{article.title}</Link>
        </li>
      )}
      {event && (
        <li>
          <p className="text-sm first-letter:uppercase">{DATE.format(new Date(event.startDate))}</p>
          <Link to={`/rendez-vous/${event.slug ?? event.id}`} className="mt-1 line-clamp-2 font-semibold leading-snug underline-offset-4 hover:underline">{event.title}</Link>
        </li>
      )}
    </ul>
  );
}
