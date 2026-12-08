import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Clock3, Play } from '@/components/icons';

import { TypeTag } from '@/components/ui/type-tag';
import { tutorialPath } from '@/lib/slugs';
import { youtubeThumbnail } from '@/lib/youtube';
import type { Tutorial } from '@/services/types';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });

interface TutorialCardProps {
  tutorial: Tutorial;
}

/** A tutorial as a card: the cover with its play mark, then the title, the promise and its facts. */
export default function TutorialCard({ tutorial }: TutorialCardProps) {
  const [broken, setBroken] = useState(false);
  const cover = tutorial.coverImage || youtubeThumbnail(tutorial.youtubeUrl);
  const published = tutorial.publishedAt ?? tutorial.createdAt;

  return (
    <Link
      to={tutorialPath(tutorial)}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] transition-[transform,border-color,background-color] duration-300 ease-out hover:border-gold-400/40 hover:bg-white/[0.05] active:scale-[0.99] motion-reduce:transform-none sm:hover:-translate-y-1 sm:active:translate-y-0"
    >
      <div className="relative aspect-[16/9] shrink-0 overflow-hidden bg-noir-900">
        {cover && !broken
          ? <img src={cover} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} className="h-full w-full object-cover transition duration-700 group-hover:scale-105 motion-reduce:transition-none" />
          : <div aria-hidden="true" className="dots absolute inset-0 bg-cover-lavender" />}
        <span aria-hidden="true" className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-black/75 text-white transition-colors group-hover:bg-gold-400 group-hover:text-black">
          <Play className="ml-0.5 h-5 w-5" />
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <h3 className="line-clamp-2 text-[17px] font-semibold leading-snug tracking-tight transition-colors group-hover:text-gold-400">{tutorial.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/55">{tutorial.description}</p>
        <div aria-hidden="true" className="min-h-4 flex-1" />
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-white/[0.07] pt-4">
          <p className="flex min-w-0 items-center gap-2">
            <TypeTag kind="tutorial">Tutoriel</TypeTag>
            {tutorial.categoryName && <span className="truncate text-xs text-t3">{tutorial.categoryName}</span>}
          </p>
          <p className="flex items-center gap-3 text-xs text-white/45">
            <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /><time dateTime={published}>{dateFormat.format(new Date(published))}</time></span>
            {tutorial.durationMinutes && <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" aria-hidden="true" />{tutorial.durationMinutes} min</span>}
          </p>
        </div>
      </div>
    </Link>
  );
}
