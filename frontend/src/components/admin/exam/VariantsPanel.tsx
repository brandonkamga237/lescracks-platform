import { useMemo, useRef, useState } from 'react';

import { AdminConfirm, AdminModal } from '@/components/admin/AdminTable';
import RecordTable from '@/components/admin/kit/RecordTable';
import StateDot from '@/components/admin/kit/StateDot';
import { Download, Plus, Trash2 } from '@/components/icons';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { pairVariants, readAnswers } from '@/lib/variantImport';
import type { VariantDraft } from '@/lib/variantImport';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { ExamVariant, ExamVariants } from '@/services/types';

interface VariantsPanelProps {
  examId: number;
  onChanged: () => void;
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
export default function VariantsPanel({ examId, onChanged }: VariantsPanelProps) {
  const overview = useApi((signal) => adminApi.examVariants(examId, signal), [examId]);
  const [files, setFiles] = useState<File[]>([]);
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [adding, setAdding] = useState(false);
  const [shown, setShown] = useState<ExamVariant | null>(null);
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
    onChanged();
  }

  async function remove() {
    if (!removing) return;
    setRemoveBusy(true);
    setRemoveError(null);
    try {
      await adminApi.removeExamVariant(examId, removing.id);
      setRemoving(null);
      overview.reload();
      onChanged();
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
  const needsNothing = !current.needsFile && current.expectedKeys.length === 0;
  const close = () => { setAdding(false); setFiles([]); setOutcomes({}); };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 basis-72 text-sm text-t3">
          {needsNothing ? 'Cet examen se passe sans variante. Il en faut dès qu’une question donne un fichier ou attend une réponse propre à chacun.' : 'Chaque candidat reçoit une variante que personne d’autre n’a eue.'}
        </p>
        <button type="button" className="btn-primary" onClick={() => setAdding(true)}><Plus className="h-4 w-4" aria-hidden />Ajouter des variantes</button>
      </div>
      {downloadError && <p role="alert" className="mb-3 text-sm text-error-ink">{downloadError}</p>}

      {current.variants.length === 0 ? <EmptyState compact title="Aucune variante pour le moment." /> : (
        <RecordTable label="Variantes" nameHeader="Variante" rows={current.variants} rowKey={(variant) => variant.id} name={(variant) => `Variante ${variant.label}`}
          open={(variant) => () => setShown(variant)}
          detail={(variant) => variant.fileName ?? 'Sans fichier'}
          state={(variant) => (variant.missingKeys.length > 0 ? <StateDot tone="todo">Réponses manquantes</StateDot> : <StateDot tone="online">Complète</StateDot>)}
          columns={[
            { header: 'Taille', from: 'lg', numeric: true, cell: (variant) => (variant.fileSize ? size(variant.fileSize) : '—') },
            { header: 'Réponses', numeric: true, cell: (variant) => Object.keys(variant.answers).length },
          ]}
          menu={(variant) => [
            ...(variant.fileName ? [{ label: 'Télécharger le fichier', icon: Download, onSelect: () => void download(variant) }] : []),
            { label: 'Supprimer', icon: Trash2, danger: true, onSelect: () => { setRemoveError(null); setRemoving(variant); } },
          ]} />
      )}

      <AdminModal open={shown !== null} onClose={() => setShown(null)} title={`Variante ${shown?.label ?? ''}`} description={shown?.fileName ?? 'Sans fichier'}>
        {shown && (
          <dl className="divide-y divide-line-soft text-sm">
            {Object.entries(shown.answers).map(([key, value]) => (
              <div key={key} className="flex justify-between gap-6 py-2.5"><dt className="break-all text-t3">{key}</dt><dd className="text-right font-mono text-t1 [overflow-wrap:anywhere]">{value}</dd></div>
            ))}
            {shown.missingKeys.map((key) => <div key={key} className="flex justify-between gap-6 py-2.5"><dt className="break-all text-t3">{key}</dt><dd className="text-gold-ink">Manquante</dd></div>)}
          </dl>
        )}
      </AdminModal>

      <AdminModal open={adding} onClose={close} wide busy={sending} title="Ajouter des variantes"
        description="Dépose ensemble les archives et leurs fichiers de réponses. Le numéro à la fin du nom les associe : boutique-101.tar.gz va avec reponses-101.json.">
        <div className="space-y-4">
          {current.expectedKeys.length > 0 && <p className="text-sm text-t3">Chaque fichier de réponses doit contenir <span className="font-mono text-t2 [overflow-wrap:anywhere]">{current.expectedKeys.join(', ')}</span>.</p>}
          <div onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); add(event.dataTransfer.files); }}
            className="rounded-lg border border-dashed border-line p-8 text-center text-sm text-t3">
            <p>Dépose les fichiers ici</p>
            <button type="button" className="btn-secondary mt-3" onClick={() => picker.current?.click()}>Choisir des fichiers</button>
            <input ref={picker} type="file" multiple className="sr-only" aria-label="Choisir les archives et les fichiers de réponses" onChange={(event) => { add(event.target.files); event.target.value = ''; }} />
          </div>
          {pairing.drafts.length > 0 && (
            <ul className="divide-y divide-line-soft rounded-lg border border-line-soft">
              {pairing.drafts.map((draft) => {
                const issue = taken.has(draft.label) ? 'Cette variante existe déjà. Supprime-la d’abord pour la remplacer.' : issueOf(draft, current);
                const outcome = outcomes[draft.label];
                return (
                  <li key={draft.label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
                    <span className="font-medium text-t1">Variante {draft.label}</span>
                    <span className="min-w-0 break-all text-t3">{[draft.archive?.name, draft.answers?.name].filter(Boolean).join(', ')}</span>
                    <span role="status" className={outcome?.state === 'failed' || issue ? 'w-full text-error-ink' : 'text-t3'}>
                      {outcome?.state === 'failed' ? outcome.message : outcome?.state === 'sending' ? 'Envoi…' : outcome?.state === 'done' ? 'Envoyée' : issue ?? 'Prête'}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {pairing.problems.map((problem) => <p key={problem} role="alert" className="text-sm text-error-ink">{problem}</p>)}
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" className="btn-secondary" disabled={sending} onClick={close}>Fermer</button>
            <button type="button" className="btn-primary" disabled={sending || ready.length === 0} onClick={() => void send()}>
              {sending ? 'Envoi en cours…' : ready.length === 0 ? 'Envoyer' : `Envoyer ${ready.length} variante${ready.length > 1 ? 's' : ''}`}
            </button>
          </div>
        </div>
      </AdminModal>

      <AdminConfirm open={removing !== null} title={`Supprimer la variante ${removing?.label ?? ''} ?`} description="Son fichier et ses réponses attendues sont supprimés pour de bon."
        busy={removeBusy} error={removeError} onCancel={() => setRemoving(null)} onConfirm={() => void remove()} />
    </div>
  );
}
