import { Link } from 'react-router-dom';
import { ArrowRight } from '@/components/icons';

import { Badge } from '@/components/ui/badge';
import { SectionHeading } from '@/components/ui/section-heading';
import { SPACES } from '@/config/site';

/** The spaces of the platform, one line each: what is there, and the way in when there is one. */
export default function Platform() {
  return (
    <section id="plateforme" aria-labelledby="platform-title" className="mx-auto w-full max-w-[1320px] scroll-mt-24 border-t border-line px-4 py-10 sm:px-8 lg:py-20">
      <SectionHeading id="platform-title" title="Lire, regarder, pratiquer." />
      <ul className="mt-4 border-t border-line lg:mt-6">
        {SPACES.map((space) => (
          <li key={space.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-line py-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,6fr)_minmax(0,3fr)] lg:items-baseline lg:gap-x-10 lg:py-6">
            <h3 className="flex min-h-11 flex-wrap items-center gap-x-3 text-lg font-semibold tracking-tight sm:text-xl lg:min-h-0">
              {space.label}
              {space.soon && <Badge>En préparation</Badge>}
            </h3>
            <p className="order-last col-span-2 max-w-xl text-sm leading-relaxed text-t3 sm:text-base lg:order-none lg:col-span-1">{space.description}</p>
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
