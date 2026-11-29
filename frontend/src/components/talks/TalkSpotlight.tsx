import { memo, useState } from 'react';
import { Play } from '@/components/icons';

import ShareButton from '@/components/common/ShareButton';
import { Button } from '@/components/ui/button';
import { TypeTag } from '@/components/ui/type-tag';
import VideoPlayer from '@/components/media/VideoPlayer';
import { youtubeThumbnail, youtubeWatchUrl } from '@/lib/youtube';
import type { TalkVideo } from '@/services/types';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });

interface TalkSpotlightProps {
  video: TalkVideo;
}

/** The latest episode, announced like the cover of the issue. */
function TalkSpotlight({ video }: TalkSpotlightProps) {
  const [playing, setPlaying] = useState(false);
  const thumbnail = video.coverImage || youtubeThumbnail(video.youtubeUrl);
  const meta = [
    video.guest ? `avec ${video.guest}` : null,
    video.durationMinutes ? `${video.durationMinutes} min` : null,
    video.publishedAt ? dateFormat.format(new Date(video.publishedAt)) : null,
  ].filter(Boolean).join('  ·  ');

  return (
    <article className="grid items-center gap-8 rounded-3xl border border-white/10 bg-white/[0.03] p-3 sm:p-4 lg:grid-cols-[1.2fr_1fr] lg:gap-8">
      <VideoPlayer id={`episode-${video.id}`} url={video.youtubeUrl} title={video.title} poster={thumbnail} platform="YouTube" started={playing} onStart={() => setPlaying(true)} />

      <div className="min-w-0 p-2 sm:p-4">
        <TypeTag kind="talk">Dernier épisode</TypeTag>
        <h3 className="mt-3 break-words text-xl font-semibold leading-tight tracking-tight sm:text-2xl">{video.title}</h3>
        <p className="mt-3 line-clamp-3 max-w-xl text-sm leading-relaxed text-white/55">{video.description}</p>
        {meta && <p className="mt-3 text-sm text-white/45">{meta}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button type="button" onClick={() => setPlaying(true)} className="font-semibold">
            {playing ? 'Lecture en cours' : 'Regarder l’épisode'}
            <Play className="h-4 w-4" aria-hidden />
          </Button>
          {/* The episode lives on YouTube, so that is the link shared: its own preview card is the video. */}
          <ShareButton title={video.title} url={youtubeWatchUrl(video.youtubeUrl)} label="Partager" className="w-auto" />
        </div>
      </div>
    </article>
  );
}

export default memo(TalkSpotlight);
