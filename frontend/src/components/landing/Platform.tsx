import { Link } from 'react-router-dom';
import { ArrowRight } from '@/components/icons';

import { Badge } from '@/components/ui/badge';
import { SectionHeading } from '@/components/ui/section-heading';
import { SPACES } from '@/config/site';

/** The spaces of the platform, one line each: what is there, and the way in when there is one. */
export default function Platform() {
  return (
    <section id="plateforme" aria-labelledby="platform-title" className="mx-auto w-full max-w-[1320px] scroll-mt-24 border-t border-line px-4 py-14 sm:px-8 lg:py-20">
      <SectionHeading id="platform-title" title="Lire, regarder, pratiquer." />
      <ul className="mt-6 border-t border-line">
        {SPACES.map((space) => (
          <li key={space.label} className="grid gap-2 border-b border-line py-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,6fr)_minmax(0,3fr)] lg:items-baseline lg:gap-10">
            <h3 className="flex flex-wrap items-center gap-x-3 text-xl font-semibold tracking-tight">
              {space.label}
              {space.soon && <Badge>En préparation</Badge>}
            </h3>
            <p className="max-w-xl leading-relaxed text-t3">{space.description}</p>
            {space.action && (
              <Link to={space.to} className="group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-gold-ink lg:justify-self-end">
                {space.action}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
