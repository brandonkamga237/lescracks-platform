import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import ExamResultCard from '@/components/exam/ExamResultCard';
import ExamSheet from '@/components/exam/ExamSheet';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { useExamImages } from '@/hooks/useExamImages';
import { useSittingSync } from '@/hooks/useSittingSync';
import type { Answer, Answers } from '@/lib/examSession';
import { examPath } from '@/lib/slugs';
import { api } from '@/services/api';
import type { ExamDeposit, ExamSitting as Sitting } from '@/services/types';

const isDeposit = (value: unknown): value is ExamDeposit => typeof value === 'object' && value !== null && 'name' in value && 'size' in value;

/** The exam as it is sat: the server holds the clock and keeps every answer, so a reload or another device picks it up. */
export default function ExamSitting() {
  const { slug = '' } = useParams();
  const loaded = useApi((signal) => api.examSitting(slug, signal), [slug]);
  const [sent, setSent] = useState<Sitting | null>(null);

  if (loaded.error) return <ErrorState title="L’épreuve est momentanément indisponible." message={loaded.error.message} onRetry={loaded.reload} />;
  if (loaded.loading) return <p role="status" className="px-5 py-16 text-center text-sm text-t3">Chargement de ton épreuve…</p>;
  if (!loaded.data) return <Navigate to={examPath(slug)} replace />;
  const sitting = sent ?? loaded.data;
  return sitting.status === 'IN_PROGRESS'
    ? <Live key={sitting.startedAt} sitting={sitting} onSent={setSent} />
    : <Sent sitting={sitting} onChange={setSent} />;
}

function Live({ sitting, onSent }: { sitting: Sitting; onSent: (sitting: Sitting) => void }) {
  const slug = sitting.examSlug;
  const sync = useSittingSync(slug);
  // The server says what time it is: a device clock that is off must not change the time left.
  const deadline = useMemo(() => Date.now() + (Date.parse(sitting.deadlineAt) - Date.parse(sitting.serverNow)), [sitting]);
  const resolveImage = useExamImages(slug, sitting.steps.flatMap((step) => step.blocks.flatMap((block) => [block.prompt, ...block.options])));
  const [deposits, setDeposits] = useState<Record<string, ExamDeposit>>(() => Object.fromEntries(Object.entries(sitting.answers).filter((entry): entry is [string, ExamDeposit] => isDeposit(entry[1]))));
  const initial = useMemo<Answers>(() => Object.fromEntries(Object.entries(sitting.answers).filter(([, value]) => !isDeposit(value)).map(([id, value]) => [id, value as Answer])), [sitting]);

  useEffect(() => {
    const leftTab = () => { if (document.visibilityState === 'hidden') void api.signalExam(slug, 'TAB_LEFT').catch(() => undefined); };
    document.addEventListener('visibilitychange', leftTab);
    return () => document.removeEventListener('visibilitychange', leftTab);
  }, [slug]);

  const workFile = sitting.workFile ? { name: sitting.workFile, onDownload: () => void api.downloadExamWorkFile(slug, sitting.workFile as string) } : null;

  return (
    <ExamSheet
      title={sitting.examTitle} cover={sitting.cover} steps={sitting.steps.map((step) => ({ ...step, minimumPoints: 0 }))}
      durationMinutes={sitting.durationMinutes} resolveImage={resolveImage} workFile={workFile} onFinish={() => undefined}
      live={{
        deadline, initialAnswers: initial, deposits, saveState: sync.state,
        onAnswer: sync.save,
        onPasteRefused: () => void api.signalExam(slug, 'PASTE_REFUSED').catch(() => undefined),
        onDeposit: async (blockId, file) => {
          await api.depositExamFile(slug, blockId, file);
          setDeposits((current) => ({ ...current, [blockId]: { name: file.name, size: file.size } }));
        },
        onSubmit: async (declaration) => {
          await sync.flush();
          onSent(await api.submitExam(slug, declaration));
        },
      }}
    />
  );
}

function Sent({ sitting, onChange }: { sitting: Sitting; onChange: (sitting: Sitting) => void }) {
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-xl flex-col items-start justify-center gap-4 px-5 py-16 text-t2">
      <p className="label text-gold-ink">{sitting.examTitle}</p>
      {sitting.result
        ? <h1 className="font-display text-3xl font-bold tracking-tight text-t1">Ton résultat est publié.</h1>
        : (
          <>
            <h1 className="font-display text-3xl font-bold tracking-tight text-t1">Ton examen est envoyé.</h1>
            <p>Tout ce que tu as enregistré est entre les mains de l’équipe. Elle le corrige, puis publie ton résultat : tu recevras un e-mail à ce moment-là.</p>
          </>
        )}
      <ExamResultCard sitting={sitting} onChange={onChange} />
      <Button asChild><Link to={examPath(sitting.examSlug)}>Retour à l’examen</Link></Button>
    </main>
  );
}
