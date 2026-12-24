import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import { AdminConfirm, AdminSection, AdminState } from '@/components/admin/AdminTable';
import BlockEditor, { type BlockEditorHandle } from '@/components/admin/BlockEditor';
import ListToolbar from '@/components/admin/kit/ListToolbar';
import StateDot from '@/components/admin/kit/StateDot';
import type { StateTone } from '@/components/admin/kit/StateDot';
import { Download } from '@/components/icons';
import { useApi } from '@/hooks/useApi';
import { matches } from '@/lib/matches';
import { cn } from '@/lib/utils';
import { adminApi } from '@/services/adminApi';
import type { AdminSubscriber, ArticleBlock } from '@/services/types';

const STATUS: Record<AdminSubscriber['status'], { label: string; tone: StateTone }> = {
  SUBSCRIBED: { label: 'Abonné', tone: 'online' },
  PENDING: { label: 'À confirmer', tone: 'todo' },
  UNSUBSCRIBED: { label: 'Désabonné', tone: 'off' },
};

const TABS = [{ path: '', label: 'Écrire' }, { path: 'abonnes', label: 'Abonnés' }, { path: 'envois', label: 'Envois' }];
const dayTime = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function hasBody(blocks: ArticleBlock[]) {
  return blocks.some((block) => {
    if (block.type === 'image' || block.type === 'link') return !!block.url;
    if (block.type === 'list') return block.items.some((item) => item.text.trim());
    return 'text' in block && block.text.trim().length > 0;
  });
}

export default function AdminNewsletter() {
  const { section = '' } = useParams();
  const [filter, setFilter] = useState<'all' | AdminSubscriber['status']>('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [busyBroadcast, setBusyBroadcast] = useState(false);
  // Sending to every subscriber cannot be undone: it is asked again.
  const [confirming, setConfirming] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [busyTest, setBusyTest] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [subject, setSubject] = useState('');
  const [blocks, setBlocks] = useState<ArticleBlock[]>([{ type: 'paragraph', text: '' }]);
  const editorRef = useRef<BlockEditorHandle>(null);
  const [previewHtml, setPreviewHtml] = useState('');
  const previewRequest = useRef(0);

  // The server renders the preview, so it is the exact email subscribers get, frame included.
  useEffect(() => {
    const id = ++previewRequest.current;
    const timer = window.setTimeout(() => {
      adminApi.newsletterPreview(subject.trim(), blocks)
        .then(({ html }) => { if (id === previewRequest.current) setPreviewHtml(html); })
        .catch(() => undefined);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [subject, blocks]);

  const stats = useApi((signal) => adminApi.newsletterStats(signal), []);
  const subscriptions = useApi((signal) => adminApi.newsletterSubscriptions('', signal), []);
  const campaigns = useApi((signal) => adminApi.newsletterCampaigns(signal), []);

  async function toggle(subscriber: AdminSubscriber) {
    setBusyId(subscriber.id);
    setError('');
    setNotice('');
    try {
      await (subscriber.status === 'SUBSCRIBED'
        ? adminApi.newsletterUnsubscribe(subscriber.id)
        : adminApi.newsletterSubscribe(subscriber.id));
      setNotice(`${subscriber.email} a été ${subscriber.status === 'SUBSCRIBED' ? 'désabonné' : 'abonné'}.`);
      await subscriptions.reload();
      await stats.reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'L’action a échoué.');
    } finally {
      setBusyId(null);
    }
  }

  function insertVariable(variable: string) {
    editorRef.current?.insertText(variable);
  }

  async function sendTest() {
    setError('');
    setNotice('');
    if (!subject.trim() || !hasBody(blocks) || !testEmail.trim()) {
      setError('Renseigne un objet, un message et l’adresse qui recevra le test.');
      return;
    }
    setBusyTest(true);
    try {
      await adminApi.newsletterTest(subject.trim(), blocks, testEmail.trim());
      setNotice(`Test envoyé à ${testEmail.trim()}. Vérifie aussi le dossier des indésirables.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'L’envoi du test a échoué.');
    } finally {
      setBusyTest(false);
    }
  }

  function askToSend(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!subject.trim() || !hasBody(blocks)) {
      setError('Renseigne un objet et un message.');
      return;
    }
    setConfirming(true);
  }

  async function send() {
    setBusyBroadcast(true);
    try {
      const count = await adminApi.newsletterBroadcast(subject.trim(), blocks);
      setNotice(`Campagne envoyée à ${count} abonné${count > 1 ? 's' : ''}.`);
      setSubject('');
      setBlocks([{ type: 'paragraph', text: '' }]);
      await campaigns.reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'L’envoi a échoué.');
    } finally {
      setBusyBroadcast(false);
      setConfirming(false);
    }
  }

  const all = subscriptions.data ?? [];
  const shown = all.filter((row) => (filter === 'all' || row.status === filter) && matches(search, row.email, row.firstName ?? '', row.lastName ?? ''));
  const subscribed = stats.data?.subscribed;
  const people = subscribed === undefined ? 'tous les abonnés' : `${subscribed.toLocaleString('fr-FR')} abonné${subscribed > 1 ? 's' : ''}`;

  if (!TABS.some((tab) => tab.path === section)) return <Navigate to="/admin/newsletter" replace />;
  return (
    <AdminSection title="Newsletter" action={section === 'abonnes' && <button type="button" onClick={() => void adminApi.exportNewsletter().catch(() => setError('Le téléchargement a échoué. Réessaie.'))} className="btn-secondary"><Download className="h-4 w-4" aria-hidden />Exporter</button>}>
      <nav aria-label="Newsletter" className="-mt-2 mb-6 border-b border-line-soft">
        <ul className="flex">
          {TABS.map((tab) => (
            <li key={tab.path}>
              <Link to={`/admin/newsletter${tab.path && `/${tab.path}`}`} aria-current={tab.path === section ? 'page' : undefined}
                className={cn('inline-flex min-h-11 items-center border-b-2 px-3 text-sm transition-colors', tab.path === section ? 'border-gold-400 font-semibold text-t1' : 'border-transparent text-t3 hover:text-t1')}>{tab.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      {error && <p role="alert" className="mb-4 text-sm text-error-ink">{error}</p>}
      {notice && <p role="status" className="mb-4 text-sm text-success-ink">{notice}</p>}

      {section === '' && (
        <form onSubmit={askToSend} className="grid items-start gap-6 xl:grid-cols-2">
          <div className="space-y-5">
            <label className="block text-sm text-t2">Objet de l’e-mail
              <input value={subject} onChange={(event) => setSubject(event.target.value)} required maxLength={200} className="input mt-2" />
            </label>
            <div>
              <p className="mb-2 text-sm text-t2">Message</p>
              <BlockEditor ref={editorRef} value={blocks} onChange={setBlocks} />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs text-t3">Insérer :</span>
                {[['{{firstName}}', 'Prénom'], ['{{lastName}}', 'Nom'], ['{{email}}', 'E-mail']].map(([token, label]) => (
                  <button key={token} type="button" onClick={() => insertVariable(token)} className="min-h-9 rounded border border-line px-3 text-xs text-t2 transition-colors hover:border-gold-400/40 hover:text-gold-ink">{label}</button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-end gap-3 border-t border-line-soft pt-5">
              <label className="min-w-0 flex-1 basis-56 text-sm text-t2">Recevoir un test
                <input type="email" value={testEmail} onChange={(event) => setTestEmail(event.target.value)} className="input mt-2" placeholder="ton.adresse@exemple.com" />
              </label>
              <button type="button" onClick={() => void sendTest()} disabled={busyTest} className="btn-secondary">{busyTest ? 'Envoi…' : 'Envoyer le test'}</button>
            </div>
            <button type="submit" disabled={busyBroadcast} className="btn-primary w-full sm:w-auto">Envoyer à {people}</button>
          </div>
          <div>
            <p className="mb-2 text-sm text-t2">Aperçu avec un abonné fictif</p>
            {previewHtml
              // The page of an email client is light whatever the theme: the frame shows it as received.
              ? <iframe title="Aperçu de l’e-mail" srcDoc={previewHtml} sandbox="" className="h-[760px] w-full rounded border border-line bg-white" />
              : <p className="rounded border border-line py-16 text-center text-sm text-t3">Préparation de l’aperçu…</p>}
          </div>
        </form>
      )}

      {section === 'abonnes' && (
        <>
          <ListToolbar search={{ value: search, onChange: setSearch, label: 'Nom ou e-mail' }} filter={filter} onFilter={setFilter}
            filters={([['all', 'Tous'], ['SUBSCRIBED', 'Abonnés'], ['PENDING', 'À confirmer'], ['UNSUBSCRIBED', 'Désabonnés']] as const).map(([key, label]) => ({ key, label, count: key === 'all' ? all.length : all.filter((row) => row.status === key).length }))} />
          <AdminState loading={subscriptions.loading && !subscriptions.data} error={subscriptions.error} empty={!shown.length} emptyMessage={all.length === 0 ? 'Aucun abonné pour le moment.' : 'Personne ne correspond.'} onRetry={subscriptions.reload}>
            <ul className="divide-y divide-line-soft overflow-hidden rounded-lg border border-line-soft bg-card">
              {shown.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2 text-sm">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="truncate text-sm font-medium text-t1">{row.email}</p>
                    {(row.firstName || row.lastName) && <p className="truncate text-xs text-t3">{[row.firstName, row.lastName].filter(Boolean).join(' ')}</p>}
                  </div>
                  <div className="w-32"><StateDot tone={STATUS[row.status].tone}>{STATUS[row.status].label}</StateDot></div>
                  <button type="button" disabled={busyId === row.id} onClick={() => void toggle(row)} className="ml-auto min-h-10 w-28 text-right text-sm text-t3 underline-offset-4 hover:text-t1 hover:underline disabled:opacity-40">{row.status === 'SUBSCRIBED' ? 'Désabonner' : 'Abonner'}</button>
                </li>
              ))}
            </ul>
          </AdminState>
        </>
      )}

      {section === 'envois' && (
        <AdminState loading={campaigns.loading && !campaigns.data} error={campaigns.error} empty={!campaigns.data?.length} emptyMessage="Aucun envoi pour le moment." onRetry={campaigns.reload}>
          <ul className="divide-y divide-line-soft overflow-hidden rounded-lg border border-line-soft bg-card">
            {campaigns.data?.map((campaign) => (
              <li key={campaign.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 text-sm">
                <span className="min-w-0 flex-1 basis-56 font-medium text-t1 [overflow-wrap:anywhere]">{campaign.subject}</span>
                <span className="text-t3">{dayTime.format(new Date(campaign.sentAt))}</span>
                <span className="w-32 text-right tabular-nums text-t2">{campaign.recipientCount} destinataire{campaign.recipientCount > 1 ? 's' : ''}</span>
              </li>
            ))}
          </ul>
        </AdminState>
      )}

      <AdminConfirm open={confirming} busy={busyBroadcast} error={null} title="Envoyer cette newsletter ?" label="Envoyer" description={`« ${subject.trim()} » part à ${people}. Un envoi ne se rattrape pas.`}
        onCancel={() => setConfirming(false)} onConfirm={() => void send()} />
    </AdminSection>
  );
}
