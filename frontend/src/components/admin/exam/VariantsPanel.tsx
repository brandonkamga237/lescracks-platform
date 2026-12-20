import { useMemo, useRef, useState } from 'react';

import { AdminAction, AdminConfirm } from '@/components/admin/AdminTable';
import { Download, Trash2 } from '@/components/icons';
import { ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { pairVariants, readAnswers } from '@/lib/variantImport';
import type { VariantDraft } from '@/lib/variantImport';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { ExamVariant, ExamVariants } from '@/services/types';

interface VariantsPanelProps {
  examId: number;
}

type Outcome = { state: 'sending' | 'done' } | { state: 'failed'; message: string };

const size = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} Mo` : `${Math.max(1, Math.round(bytes / 1024))} Ko`);

const messageOf = (error: unknown) => (error instanceof ApiError ? error.message : 'L’envoi a échoué. Réessaie.');

/** What stops a pair from being sent, given what the exam asks of its variants. */
function issueOf(draft: VariantDraft<File>, overview: ExamVariants): string | null {
  if (overview.needsFile && !draft.archive) return 'Il manque l’archive de cette variante.';
  if (overview.expectedKeys.length > 0 && !draft.answers) return 'Il manque le fichier des réponses attendues.';
  return null;
}

/** The variants of an exam: one file and one set of expected answers for each, imported together. */
export default function VariantsPanel({ examId }: VariantsPanelProps) {
  const overview = useApi((signal) => adminApi.examVariants(examId, signal), [examId]);
  const [files, setFiles] = useState<File[]>([]);
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [sending, setSending] = useState(false);
  const [removing, setRemoving] = useState<ExamVariant | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState('');
  const picker = useRef<HTMLInputElement>(null);

  const pairing = useMemo(() => pairVariants(files), [files]);

  if (overview.error) return <ErrorState title={overview.error.message} onRetry={overview.reload} />;
  if (!overview.data) return <p role="status" className="py-8 text-center text-sm text-t3">Chargement…</p>;
  const current = overview.data;
  const taken = new Set(current.variants.map((variant) => variant.label));

  function add(picked: FileList | null) {
    if (!picked) return;
    setFiles((before) => [...before.filter((file) => ![...picked].some((next) => next.name === file.name)), ...picked]);
    setOutcomes({});
  }

  async function send() {
    setSending(true);
    const sent = new Set<string>();
    for (const draft of pairing.drafts) {
      if (issueOf(draft, current) || taken.has(draft.label)) continue;
      setOutcomes((before) => ({ ...before, [draft.label]: { state: 'sending' } }));
      try {
        let answers: Record<string, string> = {};
        if (draft.answers) {
          const read = readAnswers(await draft.answers.text());
          if ('error' in read) throw new Error(`${draft.answers.name} : ${read.error}`);
          answers = read.answers;
        }
        await adminApi.addExamVariant(examId, { label: draft.label, answers, file: draft.archive });
        sent.add(draft.label);
        setOutcomes((before) => ({ ...before, [draft.label]: { state: 'done' } }));
      } catch (error) {
        setOutcomes((before) => ({ ...before, [draft.label]: { state: 'failed', message: error instanceof Error && !(error instanceof ApiError) ? error.message : messageOf(error) } }));
      }
    }
    setFiles((before) => before.filter((file) => !pairing.drafts.some((draft) => sent.has(draft.label) && (draft.archive === file || draft.answers === file))));
    setSending(false);
    overview.reload();
  }

  async function remove() {
    if (!removing) return;
    setRemoveBusy(true);
    setRemoveError(null);
    try {
      await adminApi.removeExamVariant(examId, removing.id);
      setRemoving(null);
      overview.reload();
    } catch (error) {
      setRemoveError(messageOf(error));
    } finally {
      setRemoveBusy(false);
    }
  }

  async function download(variant: ExamVariant) {
    setDownloadError('');
    try {
      await adminApi.downloadExamVariantFile(examId, variant.id, variant.fileName ?? `variante-${variant.label}`);
    } catch {
      setDownloadError('Le téléchargement a échoué. Réessaie.');
    }
  }

  const ready = pairing.drafts.filter((draft) => !issueOf(draft, current) && !taken.has(draft.label));

  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-sm text-t3">
        Chaque candidat reçoit une variante différente. Dépose ensemble les archives et leurs fichiers de réponses : le numéro qui suit le dernier tiret du nom les associe
        (<span className="whitespace-nowrap">boutique-101.tar.gz</span> et <span className="whitespace-nowrap">reponses-101.json</span> forment la variante 101).
        {current.expectedKeys.length > 0 && <> Les réponses attendues sont : {current.expectedKeys.join(', ')}.</>}
        {' '}Les réponses ne sont jamais envoyées au navigateur du candidat.
      </p>

      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => { event.preventDefault(); add(event.dataTransfer.files); }}
        className="rounded-card border border-dashed border-line p-6 text-center text-sm text-t3"
      >
        <p>Dépose les fichiers ici</p>
        <button type="button" className="btn-secondary mt-3" onClick={() => picker.current?.click()}>Choisir des fichiers</button>
        <input ref={picker} type="file" multiple className="sr-only" aria-label="Choisir les archives et les fichiers de réponses" onChange={(event) => { add(event.target.files); event.target.value = ''; }} />
      </div>

      {(pairing.drafts.length > 0 || pairing.problems.length > 0) && (
        <div className="space-y-3">
          <ul className="divide-y divide-line-soft rounded-card border border-line-soft">
            {pairing.drafts.map((draft) => {
              const issue = taken.has(draft.label) ? 'Cette variante existe déjà : supprime-la d’abord pour la remplacer.' : issueOf(draft, current);
              const outcome = outcomes[draft.label];
              return (
                <li key={draft.label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
                  <span className="font-semibold text-t1">Variante {draft.label}</span>
                  <span className="min-w-0 break-all text-t3">{[draft.archive?.name, draft.answers?.name].filter(Boolean).join(' + ')}</span>
                  <span role="status" className={outcome?.state === 'failed' || issue ? 'w-full text-error-ink' : 'text-t3'}>
                    {outcome?.state === 'failed' ? outcome.message : outcome?.state === 'sending' ? 'Envoi…' : outcome?.state === 'done' ? 'Envoyée' : issue ?? 'Prête'}
                  </span>
                </li>
              );
            })}
          </ul>
          {pairing.problems.map((problem) => <p key={problem} role="alert" className="text-sm text-error-ink">{problem}</p>)}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-primary" disabled={sending || ready.length === 0} onClick={() => void send()}>
              {sending ? 'Envoi en cours…' : `Envoyer ${ready.length} variante${ready.length > 1 ? 's' : ''}`}
            </button>
            <button type="button" className="btn-secondary" disabled={sending} onClick={() => { setFiles([]); setOutcomes({}); }}>Tout retirer</button>
          </div>
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold text-t1">{current.variants.length === 0 ? 'Aucune variante pour l’instant' : `${current.variants.length} variante${current.variants.length > 1 ? 's' : ''} enregistrée${current.variants.length > 1 ? 's' : ''}`}</h3>
        {downloadError && <p role="alert" className="mt-2 text-sm text-error-ink">{downloadError}</p>}
        {current.variants.length > 0 && (
          <ul className="mt-3 divide-y divide-line-soft rounded-card border border-line-soft">
            {current.variants.map((variant) => (
              <li key={variant.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-t1">Variante {variant.label}</p>
                  <p className="break-all text-t3">
                    {variant.fileName ? `${variant.fileName} · ${size(variant.fileSize ?? 0)}` : 'Sans fichier'} · {Object.keys(variant.answers).length} réponse{Object.keys(variant.answers).length > 1 ? 's' : ''}
                  </p>
                  {variant.missingKeys.length > 0 && <p className="text-error-ink">Réponses manquantes : {variant.missingKeys.join(', ')}</p>}
                </div>
                <div className="flex gap-2">
                  {variant.fileName && <AdminAction icon={Download} label="Télécharger" onClick={() => void download(variant)} />}
                  <AdminAction icon={Trash2} label="Supprimer" danger onClick={() => { setRemoveError(null); setRemoving(variant); }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <AdminConfirm
        open={removing !== null}
        title={`Supprimer la variante ${removing?.label ?? ''} ?`}
        description="Son fichier et ses réponses attendues sont supprimés. Cette action est définitive."
        busy={removeBusy}
        error={removeError}
        onCancel={() => setRemoving(null)}
        onConfirm={() => void remove()}
      />
    </div>
  );
}
