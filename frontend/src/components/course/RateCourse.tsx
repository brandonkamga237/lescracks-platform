import { useEffect, useState } from 'react';

import { Star } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';

const WORDS = ['Pas utile', 'Décevant', 'Correct', 'Bon cours', 'Excellent'];
const MAX_COMMENT = 1000;

interface RateCourseProps {
  slug: string;
  onRated?: () => void;
  className?: string;
}

/** The member's stars and a word for the team. It shows once the course is started, and can be changed at any time. */
export default function RateCourse({ slug, onRated, className }: RateCourseProps) {
  const { isSignedIn, isAdmin } = useSession();
  const member = isSignedIn && !isAdmin;
  const mine = useApi((signal) => (member ? api.myCourseRating(slug, signal) : Promise.resolve(null)), [slug, member]);
  const [stars, setStars] = useState(0);
  const [pointed, setPointed] = useState(0);
  const [comment, setComment] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState('');

  useEffect(() => {
    setStars(mine.data?.stars ?? 0);
    setComment(mine.data?.comment ?? '');
    setEditing(false);
  }, [mine.data]);

  if (!mine.data?.open) return null;
  const shown = pointed || stars;
  const kept = mine.data.stars !== null;

  async function save() {
    setSaving(true);
    setFailure('');
    try {
      await api.rateCourse(slug, stars, comment);
      mine.reload();
      onRated?.();
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'Ton avis n’a pas pu être envoyé. Réessaie.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="rate-course" className={cn('rounded-card bg-card p-5 sm:p-6', className)}>
      <h2 id="rate-course" className="text-lg font-semibold tracking-tight">{kept && !editing ? 'Merci pour ton avis' : 'Que penses-tu de ce cours ?'}</h2>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        <div role="radiogroup" aria-label="Ta note" className="-ml-1.5 flex" onPointerLeave={() => setPointed(0)}>
          {WORDS.map((word, index) => (
            <label key={word} onPointerEnter={(event) => { if (event.pointerType === 'mouse') setPointed(index + 1); }}
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-control has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold-400">
              <input type="radio" name="course-stars" value={index + 1} checked={stars === index + 1} onChange={() => { setStars(index + 1); setEditing(true); }} className="sr-only" aria-label={`${index + 1} sur 5, ${word}`} />
              <Star aria-hidden="true" className={cn('h-7 w-7 transition-colors [&_path]:fill-current', index < shown ? 'text-gold-400' : 'text-tint/20')} />
            </label>
          ))}
        </div>
        {shown > 0 && <span aria-hidden="true" className="text-sm text-t2">{WORDS[shown - 1]}</span>}
      </div>

      {editing ? (
        <div className="mt-4">
          <label htmlFor="course-comment" className="text-sm font-medium text-t1">Un mot pour l’équipe, si tu veux</label>
          <textarea id="course-comment" value={comment} maxLength={MAX_COMMENT} rows={3} onChange={(event) => setComment(event.target.value)} aria-describedby="course-comment-note"
            placeholder="Ce qui t’a aidé, ce qui manque" className="input mt-2 block h-auto py-3" />
          <p id="course-comment-note" className="mt-2 text-xs text-t4">L’équipe est la seule à lire ton message. Les autres membres voient la moyenne des étoiles.</p>
          {failure && <p role="alert" className="mt-3 text-sm text-error-ink">{failure}</p>}
          <Button type="button" className="mt-4" disabled={saving || stars === 0} onClick={() => void save()}>{saving ? 'Envoi…' : kept ? 'Mettre à jour' : 'Envoyer mon avis'}</Button>
        </div>
      ) : kept && (
        <div className="mt-2 text-sm text-t3">
          {comment && <p className="whitespace-pre-line [overflow-wrap:anywhere]">{comment}</p>}
          <button type="button" onClick={() => setEditing(true)} className="mt-2 inline-flex min-h-9 items-center font-medium text-gold-ink hover:underline">Modifier</button>
        </div>
      )}
    </section>
  );
}
