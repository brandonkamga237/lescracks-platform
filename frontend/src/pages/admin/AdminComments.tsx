import { useState } from 'react';
import { EyeOff, ExternalLink, RotateCcw, Trash2 } from '@/components/icons';

import { AdminConfirm, AdminPagination, AdminSection, AdminState } from '@/components/admin/AdminTable';
import ListToolbar from '@/components/admin/kit/ListToolbar';
import RowMenu from '@/components/admin/kit/RowMenu';
import StateDot from '@/components/admin/kit/StateDot';
import type { StateTone } from '@/components/admin/kit/StateDot';
import { useApi } from '@/hooks/useApi';
import { adminApi } from '@/services/adminApi';
import { ApiError } from '@/services/http';
import type { AdminComment, CommentStatus } from '@/services/types';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });

const STATUS: Record<CommentStatus, { label: string; tone: StateTone }> = {
  VISIBLE: { label: 'Visible', tone: 'online' },
  HIDDEN: { label: 'Masqué', tone: 'off' },
  DELETED: { label: 'Supprimé par son auteur', tone: 'off' },
};

/**
 * Post-moderation: comments go live at once, the admin reviews what members report. Three reports
 * hide a comment on their own until it is reviewed here.
 */
export default function AdminComments() {
  const [reported, setReported] = useState(true);
  const [page, setPage] = useState(0);
  const list = useApi((signal) => adminApi.comments(reported, page, signal), [reported, page]);
  const [updated, setUpdated] = useState<Record<number, AdminComment>>({});
  const [busy, setBusy] = useState<number | null>(null);
  const [erasing, setErasing] = useState<AdminComment | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const comments = (list.data?.content ?? []).map((comment) => updated[comment.id] ?? comment);

  async function moderate(comment: AdminComment, status: 'VISIBLE' | 'HIDDEN') {
    setBusy(comment.id);
    setFailure(null);
    try {
      const saved = await adminApi.moderateComment(comment.id, status);
      setUpdated((current) => ({ ...current, [saved.id]: saved }));
    } catch (cause) {
      setFailure(cause instanceof ApiError ? cause.message : 'La modération a échoué.');
    } finally {
      setBusy(null);
    }
  }

  async function erase() {
    if (!erasing) return;
    setBusy(erasing.id);
    setFailure(null);
    try {
      await adminApi.eraseComment(erasing.id);
      setErasing(null);
      list.reload();
    } catch (cause) {
      setFailure(cause instanceof ApiError ? cause.message : 'La suppression a échoué.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <AdminSection title="Commentaires">
      <ListToolbar filter={reported ? 'reported' : 'all'} onFilter={(key) => { setReported(key === 'reported'); setPage(0); }}
        filters={[{ key: 'reported', label: 'Signalés' }, { key: 'all', label: 'Tous' }]} />
      {failure && !erasing && <p role="alert" className="mb-3 text-sm text-error-ink">{failure}</p>}

      <AdminState loading={list.loading && !list.data} error={list.error} empty={!comments.length} onRetry={list.reload}
        emptyMessage={reported ? 'Aucun commentaire signalé.' : 'Aucun commentaire pour le moment.'}>
        <ul className="divide-y divide-line-soft overflow-hidden rounded-lg border border-line-soft bg-card">
          {comments.map((comment) => (
            <li key={comment.id} className="flex items-start gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="font-medium text-t1">{comment.author?.name || comment.author?.email || 'Membre supprimé'}</span>
                  <StateDot tone={STATUS[comment.status].tone}>{STATUS[comment.status].label}</StateDot>
                  {comment.reportCount > 0 && <StateDot tone="todo">{comment.reportCount} signalement{comment.reportCount > 1 ? 's' : ''}</StateDot>}
                </p>
                <p className="mt-2 line-clamp-6 whitespace-pre-line text-sm text-t2 [overflow-wrap:anywhere]">{comment.body}</p>
                {comment.reasons.length > 0 && (
                  <ul className="mt-3 space-y-1 border-l-2 border-gold-400/50 pl-3 text-sm text-t3" aria-label="Motifs des signalements">
                    {comment.reasons.map((reason, index) => <li key={index}>{reason}</li>)}
                  </ul>
                )}
                <p className="mt-2 text-xs text-t4">
                  {comment.parentId ? 'Réponse' : 'Commentaire'} sur « {comment.target?.title ?? 'un contenu supprimé'} », {dateFormat.format(new Date(comment.createdAt))}{comment.editedAt ? ', modifié' : ''}
                </p>
                {comment.reportCount > 0 && comment.status !== 'DELETED' && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className="btn-secondary" disabled={busy === comment.id} onClick={() => void moderate(comment, 'VISIBLE')}>{comment.status === 'HIDDEN' ? 'Rétablir' : 'Garder'}</button>
                    {comment.status === 'VISIBLE' && <button type="button" className="btn-secondary" disabled={busy === comment.id} onClick={() => void moderate(comment, 'HIDDEN')}>Masquer</button>}
                  </div>
                )}
              </div>
              <RowMenu label={`Commentaire de ${comment.author?.name || 'un membre supprimé'}`} items={[
                ...(comment.target ? [{ label: 'Voir sur le site', icon: ExternalLink, onSelect: () => void window.open(`${comment.target?.path}#commentaire-${comment.id}`, '_blank', 'noopener') }] : []),
                ...(comment.status === 'HIDDEN' ? [{ label: 'Rétablir', icon: RotateCcw, disabled: busy === comment.id, onSelect: () => void moderate(comment, 'VISIBLE') }] : []),
                ...(comment.status === 'VISIBLE' ? [{ label: 'Masquer', icon: EyeOff, disabled: busy === comment.id, onSelect: () => void moderate(comment, 'HIDDEN') }] : []),
                { label: 'Supprimer', icon: Trash2, danger: true, disabled: busy === comment.id, onSelect: () => { setFailure(null); setErasing(comment); } },
              ]} />
            </li>
          ))}
        </ul>
        {list.data && list.data.totalPages > 1 && (
          <AdminPagination page={page} totalPages={list.data.totalPages} totalElements={list.data.totalElements} busy={list.loading} onChange={setPage} />
        )}
      </AdminState>

      <AdminConfirm open={Boolean(erasing)} busy={busy === erasing?.id} error={failure} onCancel={() => { setErasing(null); setFailure(null); }} onConfirm={() => void erase()}
        title="Supprimer ce commentaire ?" description={erasing?.parentId ? 'La réponse est supprimée pour de bon.' : 'Le commentaire et ses réponses sont supprimés pour de bon. Le masquer suffit souvent.'} />
    </AdminSection>
  );
}
