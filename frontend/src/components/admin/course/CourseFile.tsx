import { useRef, useState } from 'react';

import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { CourseImport } from '@/services/types';

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

const summary = ({ created, updated, questions }: CourseImport) =>
  `${plural(created, 'leçon ajoutée', 'leçons ajoutées')}, ${plural(updated, 'réécrite', 'réécrites')}, ${plural(questions, 'question', 'questions')}.`;

interface CourseFileProps {
  courseId: number;
  slug: string;
  onImported: () => Promise<void>;
}

export default function CourseFile({ courseId, slug, onImported }: CourseFileProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState<string | null>(null);

  async function run(work: () => Promise<string>) {
    setBusy(true);
    setNotice('');
    setFailure(null);
    try { setNotice(await work()); } catch (error) { setFailure(error instanceof ApiError ? error.message : 'L’action a échoué. Réessaie.'); } finally { setBusy(false); }
  }

  const exportFile = () => run(async () => { await adminApi.exportCourse(courseId, `${slug}.md`); return 'Le fichier est téléchargé.'; });

  const importFile = (file: File) => run(async () => {
    const result = await adminApi.importCourse(courseId, await file.text());
    await onImported();
    return summary(result);
  });

  return (
    <div className="space-y-3 border-t border-line-soft pt-6">
      <h2 className="text-sm font-semibold text-t1">Fichier Markdown</h2>
      <p className="max-w-prose text-sm text-t3">
        Chaque leçon s’ouvre par « ## Titre ». Une leçon du même titre est réécrite, les autres sont ajoutées à la fin, celles que le fichier ne cite pas restent intactes.
        Les questions s’écrivent avec « ? », « - », « + » et « &gt; ».
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => input.current?.click()}>Importer un fichier</button>
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => void exportFile()}>Exporter le cours</button>
        <input ref={input} type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" className="sr-only" tabIndex={-1} aria-label="Fichier Markdown à importer"
          onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void importFile(file); }} />
      </div>
      {notice && <p role="status" className="text-sm text-gold-ink">{notice}</p>}
      {failure && <p role="alert" className="whitespace-pre-line rounded-lg border border-error/40 p-4 text-sm text-t1">{failure}</p>}
    </div>
  );
}
