import { createContext, useContext, useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { CalendarClock, ChevronLeft, ChevronRight, X } from '@/components/icons';
import StateDot from '@/components/admin/kit/StateDot';
import type { IconType } from '@/components/icons';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { formatScheduleLong, formatScheduleShort } from '@/lib/schedule';
import type { ApiError } from '@/services/http';
import type { EventStatus, ResourceStatus } from '@/services/types';

interface AdminSectionProps {
  title: string;
  /** Only what cannot be guessed from the page itself. */
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

/** Under this, sections are parts of a page that has its own heading. */
const InsidePage = createContext(false);

export const PageParts = ({ children }: { children: React.ReactNode }) => (
  <InsidePage.Provider value><div className="space-y-12">{children}</div></InsidePage.Provider>
);

/** One heading, one main action, so every back-office screen opens the same way. */
export function AdminSection({ title, description, action, children }: AdminSectionProps) {
  const inside = useContext(InsidePage);
  const Heading = inside ? 'h2' : 'h1';
  return (
    <section>
      {/* Compact on purpose: a working space, where the figures matter more than the heading. */}
      <header className={`flex flex-wrap items-center justify-between gap-x-8 gap-y-3 ${inside ? 'mb-4' : 'mb-5'}`}>
        <div className="min-w-0">
          <Heading className={`break-words font-display font-bold leading-tight tracking-tight text-t1 ${inside ? 'text-lg' : 'text-2xl'}`}>{title}</Heading>
          {description && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-t3">{description}</p>}
        </div>
        {action && <div className="flex flex-wrap items-center gap-3">{action}</div>}
      </header>
      {children}
    </section>
  );
}

interface AdminStateProps {
  loading: boolean;
  error: ApiError | null;
  empty: boolean;
  emptyMessage: string;
  onRetry?: () => void;
  children: React.ReactNode;
}

/**
 * The three states every list has, rendered once.
 *
 * An error shows the sentence the backend wrote rather than a generic one: it already knows
 * what it refused, and rewording it here is how the two drift apart.
 */
export function AdminState({
  loading,
  error,
  empty,
  emptyMessage,
  onRetry,
  children,
}: AdminStateProps) {
  if (loading) return <p role="status" className="rounded-lg border border-line-soft bg-card px-5 py-10 text-center text-sm text-t3">Chargement…</p>;

  if (error) {
    return (
      <ErrorState
        title={error.message}
        message={error.reference ? `Référence ${error.reference}` : undefined}
        onRetry={onRetry}
      />
    );
  }

  if (empty) return <EmptyState compact title={emptyMessage} />;

  return <>{children}</>;
}

/** A row of the flat lists the back office is made of. */
interface AdminRowProps { children: React.ReactNode }

export function AdminRow({ children }: AdminRowProps) {
  return (
    <div className="-mt-px flex flex-wrap items-center gap-x-4 gap-y-3 border border-line-soft bg-card px-4 py-3 first:rounded-t-lg last:rounded-b-lg">
      {children}
    </div>
  );
}

interface AdminActionProps {
  icon: IconType;
  /** Always the accessible name; shown as text from `sm`, as a tooltip on phones. */
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}

/** A row action: a 44px icon on phones so a row's actions fit one line, plain text on wider screens. */
export function AdminAction({ icon: Icon, label, onClick, disabled = false, danger = false }: AdminActionProps) {
  return (
    <button
      type="button"
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-11 min-w-11 items-center justify-center rounded border border-line px-3 text-xs font-medium transition-colors disabled:opacity-40 sm:h-9 ${danger ? 'text-t3 hover:border-error/40 hover:text-error-ink' : 'text-t2 hover:border-gold-400/40 hover:text-gold-ink'}`}
    >
      <Icon className="h-4 w-4 sm:hidden" aria-hidden />
      <span className="sr-only sm:not-sr-only">{label}</span>
    </button>
  );
}

interface StatusBadgeProps { status: ResourceStatus | EventStatus; resource?: boolean; scheduledAt?: string }

export function StatusBadge({ status, scheduledAt }: StatusBadgeProps) {
  if (status === 'DRAFT' && scheduledAt) return <ScheduledBadge scheduledAt={scheduledAt} />;
  const labels = { DRAFT: 'Brouillon', PUBLISHED: 'En ligne', ARCHIVED: 'Archivé', CANCELLED: 'Annulé', COMPLETED: 'Terminé' };
  return <StateDot tone={status === 'PUBLISHED' ? 'online' : status === 'DRAFT' ? 'draft' : 'off'}>{labels[status]}</StateDot>;
}

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  busy?: boolean;
  wide?: boolean;
  children: React.ReactNode;
}

export function AdminModal({ open, onClose, title, description, busy = false, wide = false, children }: AdminModalProps) {
  const previousFocus = useRef<HTMLElement | null>(null);
  return <Dialog.Root open={open} onOpenChange={(next) => { if (!next && !busy) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm" />
      <Dialog.Content
        onOpenAutoFocus={() => { previousFocus.current = document.activeElement as HTMLElement; }}
        onCloseAutoFocus={(event) => { event.preventDefault(); if (previousFocus.current?.isConnected) previousFocus.current.focus(); else document.getElementById('admin-content')?.focus(); }}
        onEscapeKeyDown={(event) => { if (busy) event.preventDefault(); }}
        onPointerDownOutside={(event) => event.preventDefault()}
        // On a phone a form is a sheet anchored to the bottom edge: full width for typing, actions near the thumb.
        className={`fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] w-full overflow-y-auto rounded-t-lg border border-line-soft bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-t1 shadow-2xl sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90dvh] sm:w-[calc(100%-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg sm:p-8 ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
      >
        <Dialog.Title className="pr-10 font-display text-xl font-semibold">{title}</Dialog.Title>
        <Dialog.Description className="mb-6 mt-2 whitespace-pre-line text-sm leading-relaxed text-t3">{description}</Dialog.Description>
        {children}
        <Dialog.Close disabled={busy} aria-label="Fermer" className="absolute right-4 top-4 rounded p-2 text-t3 hover:bg-noir-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400 disabled:opacity-40"><X className="h-5 w-5" aria-hidden /></Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

interface AdminConfirmProps {
  open: boolean;
  title: string;
  description: string;
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
  label?: string;
  cancelLabel?: string;
  /** Loses something for good; the default, as this dialog mostly deletes. */
  danger?: boolean;
  /** Asked for when much is lost at once: the name has to be typed. */
  typed?: string;
}

export function AdminConfirm({ open, title, description, busy, error, onCancel, onConfirm, label, cancelLabel = 'Annuler', danger = !label, typed }: AdminConfirmProps) {
  const [answer, setAnswer] = useState('');
  useEffect(() => { if (!open) setAnswer(''); }, [open]);
  return <AdminModal open={open} onClose={onCancel} title={title} description={description} busy={busy}>
    {error && <p role="alert" className="mb-5 rounded-lg border border-error/30 bg-error/10 p-4 text-sm text-t1">{error}</p>}
    {typed && (
      <label className="mb-6 block text-sm text-t2">Pour confirmer, écris <strong className="font-semibold text-t1">{typed}</strong>
        <input value={answer} autoComplete="off" spellCheck={false} disabled={busy} onChange={(event) => setAnswer(event.target.value)} className="input mt-2" />
      </label>
    )}
    <div className="flex flex-wrap justify-end gap-3">
      <button type="button" disabled={busy} onClick={onCancel} className="btn-secondary">{cancelLabel}</button>
      <button type="button" disabled={busy || (typed !== undefined && answer.trim() !== typed.trim())} onClick={onConfirm} className={danger ? 'btn-danger' : 'btn-primary'}>{busy ? 'En cours…' : label ?? 'Supprimer définitivement'}</button>
    </div>
  </AdminModal>;
}

interface AdminPaginationProps {
  page: number;
  totalPages: number;
  totalElements: number;
  busy: boolean;
  onChange: (page: number) => void;
}

export function AdminPagination({ page, totalPages, totalElements, busy, onChange }: AdminPaginationProps) {
  return <nav aria-label="Pagination" className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line-soft pt-5 text-sm text-t3">
    <p aria-live="polite">{totalElements.toLocaleString('fr-FR')} résultat{totalElements !== 1 ? 's' : ''} · Page {totalPages ? page + 1 : 0} sur {totalPages}</p>
    <div className="flex gap-2">
      <button type="button" disabled={busy || page === 0} onClick={() => onChange(page - 1)} className="flex min-h-11 items-center gap-1 rounded border border-line px-4 text-t2 hover:bg-card disabled:opacity-40"><ChevronLeft className="h-4 w-4" aria-hidden />Précédent</button>
      <button type="button" disabled={busy || page + 1 >= totalPages} onClick={() => onChange(page + 1)} className="flex min-h-11 items-center gap-1 rounded border border-line px-4 text-t2 hover:bg-card disabled:opacity-40">Suivant<ChevronRight className="h-4 w-4" aria-hidden /></button>
    </div>
  </nav>;
}

/** A draft waiting for its publication date. */
export function ScheduledBadge({ scheduledAt }: { scheduledAt: string; feminine?: boolean }) {
  return (
    <span title={`Publication automatique le ${formatScheduleLong(scheduledAt)}`} className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-gold-ink">
      <CalendarClock className="h-4 w-4" aria-hidden />{formatScheduleShort(scheduledAt)}
    </span>
  );
}
