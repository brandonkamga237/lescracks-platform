interface CourseProgressProps {
  done: number;
  lessons: number;
}

/** How far a member got: a thin bar and the same thing in words, so the colour is never the only clue. */
export default function CourseProgress({ done, lessons }: CourseProgressProps) {
  if (lessons === 0) return null;
  const share = Math.min(100, Math.round((done / lessons) * 100));
  return (
    <div>
      <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-line-soft"><div className="h-full rounded-full bg-gold-400" style={{ width: `${share}%` }} /></div>
      <p className="mt-1.5 text-xs tabular-nums text-t3">{done >= lessons ? 'Cours terminé' : `${done} sur ${lessons} leçon${lessons > 1 ? 's' : ''}`}</p>
    </div>
  );
}
