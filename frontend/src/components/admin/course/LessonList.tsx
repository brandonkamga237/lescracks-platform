import { useState } from 'react';
import { Link } from 'react-router-dom';

import { AdminAction, AdminConfirm, AdminModal } from '@/components/admin/AdminTable';
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from '@/components/icons';
import { kindLabel, LESSON_KINDS, moved } from '@/lib/courseLessons';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { CourseLesson, LessonKind } from '@/services/types';

interface LessonListProps {
  courseId: number;
  lessons: CourseLesson[];
  onChange: (lessons: CourseLesson[]) => void;
}

const messageOf = (error: unknown) => (error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.');

/** The lessons of a course, in reading order: added at the end, renamed, retyped, moved, removed. */
export default function LessonList({ courseId, lessons, onChange }: LessonListProps) {
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<LessonKind>('READING');
  const [editing, setEditing] = useState<CourseLesson | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editKind, setEditKind] = useState<LessonKind>('READING');
  const [removing, setRemoving] = useState<CourseLesson | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setFailure(null);
    try { await work(); } catch (error) { setFailure(messageOf(error)); } finally { setBusy(false); }
  }

  const add = () => run(async () => {
    const added = await adminApi.addCourseLesson(courseId, { title: title.trim(), kind });
    onChange([...lessons, added]);
    setTitle('');
  });

  const move = (from: number, to: number) => run(async () => {
    onChange(await adminApi.reorderCourseLessons(courseId, moved(lessons, from, to).map((lesson) => lesson.id)));
  });

  const save = () => run(async () => {
    if (!editing) return;
    const updated = await adminApi.updateCourseLesson(courseId, editing.id, { title: editTitle.trim(), kind: editKind });
    onChange(lessons.map((lesson) => (lesson.id === updated.id ? updated : lesson)));
    setEditing(null);
  });

  const remove = () => run(async () => {
    if (!removing) return;
    await adminApi.removeCourseLesson(courseId, removing.id);
    onChange(lessons.filter((lesson) => lesson.id !== removing.id).map((lesson, position) => ({ ...lesson, position })));
    setRemoving(null);
  });

  return (
    <section aria-labelledby="lessons-title" className="space-y-4">
      <div>
        <h2 id="lessons-title" className="text-base font-semibold text-t1">Leçons</h2>
        <p className="mt-1 text-sm text-t3">Dans l’ordre de lecture, trente au plus. Un grand sujet se découpe en plusieurs cours, chacun renvoyant au suivant.</p>
      </div>

      {failure && !editing && !removing && <p role="alert" className="rounded-lg border border-error/40 p-4 text-sm text-t1">{failure}</p>}

      {lessons.length > 0 && (
        <ol className="divide-y divide-line-soft rounded-lg border border-line-soft bg-card">
          {lessons.map((lesson, index) => (
            <li key={lesson.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span className="w-6 shrink-0 text-sm tabular-nums text-t4">{index + 1}</span>
              <div className="min-w-0 flex-1">
                <Link to={`/admin/cours/${courseId}/lecons/${lesson.id}`} className="break-words text-sm font-semibold text-t1 hover:text-gold-ink hover:underline">{lesson.title}</Link>
                <p className="text-xs text-t3">{kindLabel(lesson.kind)} · <Link to={`/admin/cours/${courseId}/lecons/${lesson.id}`} className="hover:text-t1 hover:underline">Écrire la page</Link></p>
              </div>
              <div className="flex gap-2" role="group" aria-label={`Actions pour ${lesson.title}`}>
                <AdminAction icon={ChevronUp} label="Monter" disabled={busy || index === 0} onClick={() => void move(index, index - 1)} />
                <AdminAction icon={ChevronDown} label="Descendre" disabled={busy || index === lessons.length - 1} onClick={() => void move(index, index + 1)} />
                <AdminAction icon={Pencil} label="Modifier" disabled={busy} onClick={() => { setFailure(null); setEditTitle(lesson.title); setEditKind(lesson.kind); setEditing(lesson); }} />
                <AdminAction icon={Trash2} label="Retirer" danger disabled={busy} onClick={() => { setFailure(null); setRemoving(lesson); }} />
              </div>
            </li>
          ))}
        </ol>
      )}

      <form onSubmit={(event) => { event.preventDefault(); if (title.trim() && !busy) void add(); }} className="flex flex-wrap items-end gap-3">
        <label className="min-w-56 flex-1 text-sm text-t2">Nouvelle leçon
          <input maxLength={160} value={title} placeholder="Ex. Mettre son travail de côté" className="input mt-2" onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="text-sm text-t2">Type
          <select value={kind} className="input mt-2" onChange={(event) => setKind(event.target.value as LessonKind)}>
            {LESSON_KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button type="submit" className="btn-secondary" disabled={busy || !title.trim()}><Plus className="h-4 w-4" aria-hidden />Ajouter</button>
      </form>

      <AdminModal open={!!editing} onClose={() => setEditing(null)} title="Modifier la leçon" description="Son adresse ne change pas." busy={busy}>
        <form onSubmit={(event) => { event.preventDefault(); if (editTitle.trim() && !busy) void save(); }} className="space-y-4">
          <label className="block text-sm text-t2">Titre
            <input maxLength={160} value={editTitle} className="input mt-2" onChange={(event) => setEditTitle(event.target.value)} />
          </label>
          <label className="block text-sm text-t2">Type
            <select value={editKind} className="input mt-2" onChange={(event) => setEditKind(event.target.value as LessonKind)}>
              {LESSON_KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {failure && <p role="alert" className="text-sm text-error-ink">{failure}</p>}
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" className="btn-secondary" disabled={busy} onClick={() => setEditing(null)}>Annuler</button>
            <button type="submit" className="btn-primary" disabled={busy || !editTitle.trim()}>{busy ? 'En cours…' : 'Enregistrer'}</button>
          </div>
        </form>
      </AdminModal>

      <AdminConfirm
        open={!!removing}
        title="Retirer cette leçon ?"
        description={removing ? `« ${removing.title} » et son contenu seront supprimés. Cette action est définitive.` : ''}
        label="Retirer la leçon"
        busy={busy}
        error={failure}
        onCancel={() => { setRemoving(null); setFailure(null); }}
        onConfirm={() => void remove()}
      />
    </section>
  );
}
