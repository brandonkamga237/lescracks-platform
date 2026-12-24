import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { AdminConfirm } from '@/components/admin/AdminTable';
import CourseFileDialog from '@/components/admin/course/CourseFileDialog';
import CreateDialog from '@/components/admin/kit/CreateDialog';
import RowMenu from '@/components/admin/kit/RowMenu';
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from '@/components/icons';
import { moved } from '@/lib/courseLessons';
import { cn } from '@/lib/utils';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { CourseLesson } from '@/services/types';

const MAX_LESSONS = 30;

interface LessonListProps {
  courseId: number;
  lessons: CourseLesson[];
  onChange: (lessons: CourseLesson[]) => void;
  onImported: () => Promise<void>;
}

/** The lessons in reading order: opened on a click, moved by dragging or from their menu. */
export default function LessonList({ courseId, lessons, onChange, onImported }: LessonListProps) {
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [removing, setRemoving] = useState<CourseLesson | null>(null);
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const page = (lesson: CourseLesson) => `/admin/cours/${courseId}/lecons/${lesson.id}`;

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setFailure(null);
    try { await work(); } catch (error) { setFailure(error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.'); } finally { setBusy(false); }
  }

  function move(from: number, to: number) {
    const next = moved(lessons, from, to);
    if (next === lessons) return;
    // Shown in its new place at once, put back if the server refuses.
    onChange(next);
    void run(async () => {
      try { onChange(await adminApi.reorderCourseLessons(courseId, next.map((lesson) => lesson.id))); }
      catch (error) { onChange(lessons); throw error; }
    });
  }

  const remove = () => run(async () => {
    if (!removing) return;
    await adminApi.removeCourseLesson(courseId, removing.id);
    onChange(lessons.filter((lesson) => lesson.id !== removing.id).map((lesson, position) => ({ ...lesson, position })));
    setRemoving(null);
  });

  const full = lessons.length >= MAX_LESSONS;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <p className="mr-auto text-sm text-t3">{lessons.length === 0 ? 'Aucune leçon pour le moment.' : `${lessons.length} leçon${lessons.length > 1 ? 's' : ''} sur ${MAX_LESSONS} au plus.${lessons.length > 1 ? ' Glisse une ligne pour la déplacer.' : ''}`}</p>
        <button type="button" className="btn-secondary" onClick={() => setImporting(true)}>Importer un fichier</button>
        <button type="button" className="btn-primary" disabled={full} onClick={() => setAdding(true)}><Plus className="h-4 w-4" aria-hidden />Nouvelle leçon</button>
      </div>
      {failure && !removing && <p role="alert" className="mb-3 text-sm text-error-ink">{failure}</p>}

      {lessons.length > 0 && (
        <ol className="divide-y divide-line-soft overflow-hidden rounded-lg border border-line-soft bg-card">
          {lessons.map((lesson, index) => (
            <li key={lesson.id} draggable={!busy}
              onDragStart={(event) => { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', lesson.title); setDragged(index); }}
              onDragOver={(event) => { if (dragged === null) return; event.preventDefault(); setOver(index); }}
              onDrop={(event) => { event.preventDefault(); if (dragged !== null) move(dragged, index); setDragged(null); setOver(null); }}
              onDragEnd={() => { setDragged(null); setOver(null); }}
              className={cn('relative flex items-center gap-3 py-1.5 pl-4 pr-2 transition-colors hover:bg-noir-800/60 sm:cursor-grab', dragged === index && 'opacity-40', over === index && dragged !== index && 'bg-gold-400/10')}>
              <span className="w-6 shrink-0 text-sm tabular-nums text-t4">{index + 1}</span>
              <Link to={page(lesson)} draggable={false} className="flex min-h-11 min-w-0 flex-1 items-center text-sm font-medium text-t1 [overflow-wrap:anywhere] after:absolute after:inset-0 hover:text-gold-ink focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-gold-400">{lesson.title}</Link>
              <RowMenu label={lesson.title} items={[
                { label: 'Écrire', icon: Pencil, onSelect: () => navigate(page(lesson)) },
                { label: 'Monter', icon: ChevronUp, disabled: busy || index === 0, onSelect: () => move(index, index - 1) },
                { label: 'Descendre', icon: ChevronDown, disabled: busy || index === lessons.length - 1, onSelect: () => move(index, index + 1) },
                { label: 'Supprimer', icon: Trash2, danger: true, disabled: busy, onSelect: () => { setFailure(null); setRemoving(lesson); } },
              ]} />
            </li>
          ))}
        </ol>
      )}

      <CreateDialog open={adding} title="Nouvelle leçon" description="Elle s’ajoute à la fin du cours et s’ouvre pour que tu l’écrives." placeholder="Ex. Mettre son travail de côté" maxLength={160}
        onClose={() => setAdding(false)} onCreate={async (title) => { const added = await adminApi.addCourseLesson(courseId, { title }); onChange([...lessons, added]); navigate(page(added)); }} />
      <CourseFileDialog courseId={courseId} open={importing} onClose={() => setImporting(false)} onImported={onImported} />
      <AdminConfirm open={removing !== null} title="Supprimer cette leçon ?" busy={busy} error={failure}
        description={removing ? `« ${removing.title} » part avec son texte et ses questions. C’est définitif.` : ''}
        onCancel={() => { setRemoving(null); setFailure(null); }} onConfirm={() => void remove()} />
    </div>
  );
}
