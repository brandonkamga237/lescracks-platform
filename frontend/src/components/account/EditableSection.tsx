import { useState, type FormEvent, type ReactNode } from 'react';
import { Loader2 } from '@/components/icons';

import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/field';

interface EditableSectionProps {
  id: string;
  title: string;
  /** Said above the fields: what they are used for, who sees them. */
  description?: string;
  /** What is saved, in one line. */
  summary: ReactNode;
  /** The fields, shown under the title while editing. */
  children: ReactNode;
  /** Saves the section; the message of an error it throws is shown to the member. */
  onSave: () => Promise<void>;
  /** Puts the fields back to the saved values. */
  onCancel: () => void;
}

/**
 * One part of the profile, as a line that opens into its fields: change a city without scrolling
 * through twelve of them, and see right there that it was saved.
 */
export default function EditableSection({ id, title, description, summary, children, onSave, onCancel }: EditableSectionProps) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSave();
      setEditing(false);
      setSaved(true);
    } catch (cause) {
      // A TypeError is fetch failing to reach the server; any other error carries a message for the member.
      setError(cause instanceof Error && !(cause instanceof TypeError) ? cause.message : 'L’enregistrement a échoué. Réessaie dans un instant.');
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    onCancel();
    setError('');
    setEditing(false);
  }

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 rounded-card bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-base font-semibold tracking-tight">{title}</h2>
          {editing
            ? description && <p className="mt-0.5 text-sm text-t4">{description}</p>
            : <p className="mt-0.5 truncate text-sm text-t3">{summary}</p>}
        </div>
        {!editing && (
          <Button type="button" size="sm" variant="secondary" aria-label={`Modifier : ${title}`} onClick={() => { setEditing(true); setSaved(false); }} className="shrink-0">Modifier</Button>
        )}
      </div>
      {saved && !editing && <p role="status" className="mt-2 text-sm text-gold-ink">Enregistré.</p>}
      {editing ? (
        <form onSubmit={submit} className="mt-5 pb-2" aria-busy={busy}>
          <fieldset disabled={busy} className="space-y-5">
            <legend className="sr-only">{title}</legend>
            {children}
            {error && <Notice tone="error">{error}</Notice>}
            <div className="flex flex-wrap gap-3">
              <Button type="submit" className="font-semibold">
                {busy && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />}
                {busy ? 'Enregistrement…' : 'Enregistrer'}
              </Button>
              <Button type="button" variant="secondary" onClick={cancel}>Annuler</Button>
            </div>
          </fieldset>
        </form>
      ) : null}
    </section>
  );
}
