import VideoPlayer from '@/components/media/VideoPlayer';
import { videoSource } from '@/lib/videoEmbed';
import type { LessonKind } from '@/services/types';

interface LessonHeaderProps {
  kind: LessonKind;
  videoUrl: string;
  objective: string;
  onChange: (patch: { videoUrl?: string; objective?: string }) => void;
}

/** What a lesson shows above its page, by type: a video, an objective, or nothing for a reading. */
export default function LessonHeader({ kind, videoUrl, objective, onChange }: LessonHeaderProps) {
  if (kind === 'VIDEO') {
    const playable = videoUrl.trim() && videoSource(videoUrl.trim());
    return (
      <div className="space-y-3">
        <label className="block text-xs text-t4">Adresse de la vidéo
          <input type="url" value={videoUrl} maxLength={1000} placeholder="https://www.youtube.com/watch?v=…" className="input mt-1" onChange={(event) => onChange({ videoUrl: event.target.value })} />
        </label>
        {playable
          ? <VideoPlayer url={videoUrl.trim()} title="Vidéo de la leçon" className="max-w-2xl" />
          : <p className="text-xs text-t4">{videoUrl.trim() ? 'Cette adresse ne peut pas être lue dans la page : les lecteurs recevront un lien.' : 'Colle l’adresse d’une vidéo YouTube : elle se lira en haut de la leçon.'}</p>}
      </div>
    );
  }
  if (kind === 'EXERCISE') {
    return (
      <label className="block text-xs text-t4">Objectif de l’exercice
        <textarea value={objective} maxLength={600} rows={2} placeholder="Ce que la personne saura faire à la fin, en une phrase." className="input mt-1" onChange={(event) => onChange({ objective: event.target.value })} />
        <span className="mt-1 block">Les étapes à faire sur sa machine s’écrivent dans la page, en liste numérotée ; les questions de contrôle en bas.</span>
      </label>
    );
  }
  return null;
}
