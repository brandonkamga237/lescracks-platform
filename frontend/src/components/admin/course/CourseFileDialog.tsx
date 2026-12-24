import { useRef, useState } from 'react';

import { AdminModal } from '@/components/admin/AdminTable';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { CourseImport } from '@/services/types';

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

const summary = ({ created, updated, questions }: CourseImport) =>
  `${plural(created, 'leçon ajoutée', 'leçons ajoutées')}, ${plural(updated, 'réécrite', 'réécrites')}, ${plural(questions, 'question', 'questions')}.`;

interface CourseFileDialogProps {
  courseId: number;
  open: boolean;
  onClose: () => void;
  onImported: () => Promise<void>;
}

/** A whole course from one Markdown file. */
export default function CourseFileDialog({ courseId, open, onClose, onImported }: CourseFileDialogProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');

  async function importFile(file: File) {
    setBusy(true);
    setNotice('');
    setFailure('');
    try {
      const result = await adminApi.importCourse(courseId, await file.text());
      await onImported();
      setNotice(summary(result));
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'L’import a échoué. Réessaie.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminModal open={open} busy={busy} onClose={() => { setNotice(''); setFailure(''); onClose(); }} title="Importer un fichier"
      description="Un fichier Markdown où chaque leçon commence par « ## Titre ». Une leçon qui a déjà ce titre est réécrite, les autres s’ajoutent à la fin.">
      {notice && <p role="status" className="mb-4 text-sm text-success-ink">{notice}</p>}
      {failure && <p role="alert" className="mb-4 whitespace-pre-line rounded-lg border border-error/40 bg-error/10 p-4 text-sm text-t1">{failure}</p>}
      <div className="flex justify-end">
        <button type="button" className="btn-primary" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Import en cours…' : 'Choisir un fichier'}</button>
        <input ref={input} type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" className="sr-only" tabIndex={-1} aria-label="Fichier Markdown à importer"
          onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void importFile(file); }} />
      </div>
    </AdminModal>
  );
}
