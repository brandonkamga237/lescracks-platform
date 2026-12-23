import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import BeforeStart from '@/components/exam/BeforeStart';
import DisplaySettings from '@/components/exam/DisplaySettings';
import ExamSheet from '@/components/exam/ExamSheet';
import { ArrowLeft } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { useStoredChoice } from '@/hooks/useStoredChoice';
import { outlineOf } from '@/lib/exam';
import { adminExamImage } from '@/lib/examImages';
import { afterSaves } from '@/lib/pendingSave';
import { TEXT_SIZES } from '@/lib/readingSettings';
import { adminApi } from '@/services/adminApi';

/** The draft, sat as a candidate would sit it. Nothing is sent and nothing is kept. */
export default function AdminExamPreview() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const exam = useApi((signal) => afterSaves(() => adminApi.exam(id, signal)), [id]);
  const variants = useApi((signal) => adminApi.examVariants(id, signal), [id]);
  const [started, setStarted] = useState(false);
  const [textSize, setTextSize] = useStoredChoice('reading:size', TEXT_SIZES, 'medium');
  const back = `/admin/examens/${id}`;

  if (exam.error) return <ErrorState title={exam.error.message} onRetry={exam.reload} />;
  if (!exam.data || exam.data.id !== id) return <p role="status" className="px-5 py-16 text-center text-sm text-t3">Chargement…</p>;
  const { title, presentation, rules, steps } = exam.data;

  if (started) {
    // The preview hands out the first variant that has a file, to show what a candidate would be given.
    const sample = variants.data?.variants.find((variant) => variant.fileName);
    const workFile = sample ? { name: sample.fileName as string, onDownload: () => void adminApi.downloadExamVariantFile(id, sample.id, sample.fileName as string) } : null;
    return <ExamSheet title={title} cover={presentation.cover} steps={steps} durationMinutes={rules.durationMinutes} resolveImage={adminExamImage} workFile={workFile} onFinish={() => navigate(back)} />;
  }
  return (
    <main data-text-size={textSize} className="mx-auto min-h-[100dvh] max-w-6xl px-4 pb-16 pt-4 text-t2">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link to={back} className="inline-flex min-h-11 items-center gap-2 text-sm text-t3 hover:text-t1"><ArrowLeft className="h-4 w-4" aria-hidden />Retour à l’éditeur</Link>
        <DisplaySettings size={textSize} onSizeChange={setTextSize} />
      </div>
      <BeforeStart title={title} presentation={presentation} rules={rules} steps={outlineOf(steps)} resolveImage={adminExamImage}
        access={<Button type="button" className="w-full" onClick={() => { window.scrollTo(0, 0); setStarted(true); }}>Commencer l’aperçu</Button>} />
    </main>
  );
}
