import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowUpRight, CalendarClock, Check, AlertCircle, Columns2, Eye, ListTree, Loader2, Monitor,
  PenLine, Settings2, Smartphone, AlertTriangle, X, ChevronDown, ChevronUp, Maximize2, Minimize2, PanelLeftClose, PanelLeftOpen,
} from '@/components/icons';

import { htmlToBlocks } from '@/components/admin/BlockEditor';
import ScheduleDialog from '@/components/admin/ScheduleDialog';
import ArticlePreview from '@/components/admin/studio/ArticlePreview';
import MarkdownEditor from '@/components/admin/studio/MarkdownEditor';
import SEO from '@/components/common/SEO';
import { useApi } from '@/hooks/useApi';
import { useStoredFlag } from '@/hooks/useStoredFlag';
import { checkArticle } from '@/lib/articleChecks';
import { fitCoverImage } from '@/lib/image';
import { articleStats, blocksToMarkdown, headingId, markdownToBlocks } from '@/lib/articleMarkdown';
import { formatScheduleLong, formatScheduleShort } from '@/lib/schedule';
import { articlePath } from '@/lib/slugs';
import { adminApi, type ArticleRequest } from '@/services/adminApi';
import { api } from '@/services/api';
import { ApiError } from '@/services/http';
import type { AdminArticle, ArticleBlock, ResourceStatus, Tag } from '@/services/types';

type Mode = 'write' | 'split' | 'preview';

interface Draft {
  title: string;
  description: string;
  markdown: string;
  categoryId: number | '';
  tagIds: number[];
}

const EMPTY: Draft = { title: '', description: '', markdown: '', categoryId: '', tagIds: [] };

// A local copy survives a crash, a closed tab or an expired session; it is never the source of truth.
const draftKey = (id?: number) => `lescracks.studio.${id ?? 'new'}`;
function readLocal(key: string): (Draft & { savedAt: number }) | null {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
function writeLocal(key: string, draft: Draft) {
  try { localStorage.setItem(key, JSON.stringify({ ...draft, savedAt: Date.now() })); } catch { /* storage full or blocked */ }
}
function clearLocal(key: string) {
  try { localStorage.removeItem(key); } catch { /* storage blocked */ }
}

function isBlock(candidate: unknown): candidate is ArticleBlock {
  return typeof candidate === 'object' && candidate !== null && 'type' in candidate;
}

function bodyToMarkdown(body: unknown): string {
  if (Array.isArray(body)) return blocksToMarkdown(body.filter(isBlock));
  if (body && typeof body === 'object' && typeof (body as { html?: unknown }).html === 'string') return blocksToMarkdown(htmlToBlocks((body as { html: string }).html));
  return '';
}

const sameDraft = (a: Draft, b: Draft) => a.title === b.title && a.description === b.description && a.markdown === b.markdown
  && a.categoryId === b.categoryId && a.tagIds.join() === b.tagIds.join();

/** Pixel offset of a character inside a wrapping textarea, measured on an invisible twin. */
function caretTop(area: HTMLTextAreaElement, offset: number): number {
  const mirror = document.createElement('div');
  const style = getComputedStyle(area);
  ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderWidth', 'boxSizing', 'tabSize']
    .forEach((prop) => { mirror.style.setProperty(prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`), style.getPropertyValue(prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`))); });
  Object.assign(mirror.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre-wrap', overflowWrap: 'break-word', width: `${area.clientWidth}px`, top: '0', left: '-9999px' });
  mirror.textContent = area.value.slice(0, offset);
  document.body.appendChild(mirror);
  const top = mirror.scrollHeight;
  mirror.remove();
  return top;
}

/** Grows a textarea with its content; called on every render so a narrower column re-measures it. */
function grow(area: HTMLTextAreaElement | null) {
  if (!area) return;
  area.style.height = 'auto';
  area.style.height = `${area.scrollHeight}px`;
}

const timeFormat = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });
const dayFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });

/**
 * The writing studio: a full-screen page for long-form articles.
 *
 * Written in Markdown, stored as blocks (the backend never sees Markdown), previewed with the
 * exact renderer readers get. A local copy is kept while typing; the server is only written
 * when the author saves.
 */
interface TagPickerProps {
  tags: Tag[];
  selected: number[];
  query: string;
  busy: boolean;
  error: string;
  onQuery: (query: string) => void;
  onToggle: (id: number) => void;
  onCreate: (name: string) => void;
}

/** Chosen tags first, then those matching what is typed; a new word becomes a tag in one click. */
function TagPicker({ tags, selected, query, busy, error, onQuery, onToggle, onCreate }: TagPickerProps) {
  const needle = query.trim().toLocaleLowerCase('fr');
  const chosen = tags.filter((tag) => selected.includes(tag.id));
  const matches = needle ? tags.filter((tag) => !selected.includes(tag.id) && tag.name.toLocaleLowerCase('fr').includes(needle)).slice(0, 12) : [];
  const exists = tags.some((tag) => tag.name.toLocaleLowerCase('fr') === needle);
  const chip = (tag: Tag, on: boolean) => (
    <button key={tag.id} type="button" aria-pressed={on} onClick={() => onToggle(tag.id)}
      className={`min-h-9 rounded border px-3 text-xs transition-colors ${on ? 'border-gold-400 bg-gold-400/10 text-gold-ink' : 'border-line text-t3 hover:text-t1'}`}>
      {tag.name}
    </button>
  );
  return (
    <div>
      <label htmlFor="studio-tag-search" className="text-sm font-medium text-t1">Tags</label>
      {chosen.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{chosen.map((tag) => chip(tag, true))}</div>}
      <input id="studio-tag-search" value={query} maxLength={60} onChange={(event) => onQuery(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); if (needle && !exists && !busy) onCreate(query.trim()); } }}
        placeholder="Chercher ou créer un tag…" className="input mt-2" />
      {matches.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{matches.map((tag) => chip(tag, false))}</div>}
      {needle && !exists && (
        <button type="button" disabled={busy} onClick={() => onCreate(query.trim())} className="mt-2 text-xs font-medium text-gold-ink underline underline-offset-4 disabled:opacity-60">
          {busy ? 'Création…' : `Créer le tag « ${query.trim()} »`}
        </button>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-error-ink">{error}</p>}
    </div>
  );
}

export default function ArticleStudio() {
  const { id } = useParams();
  const articleId = id && /^\d+$/.test(id) ? Number(id) : undefined;
  const invalidId = Boolean(id) && articleId === undefined;
  const location = useLocation();
  const navigate = useNavigate();
  const passed = (location.state as { resource?: AdminArticle } | null)?.resource;

  const [resource, setResource] = useState<AdminArticle | null>(passed && passed.id === articleId ? passed : null);
  const [loadError, setLoadError] = useState(invalidId ? 'Cet article est introuvable.' : '');
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [saved, setSaved] = useState<Draft>(EMPTY);
  const [ready, setReady] = useState(!articleId && !invalidId);
  const [restorable, setRestorable] = useState<(Draft & { savedAt: number }) | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverObjectUrl, setCoverObjectUrl] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('split');
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Every panel can be folded, and the choice is kept: writing is the point, the rest is there when asked for.
  const [sideOpen, , toggleSide] = useStoredFlag('studio:plan', true);
  const [headOpen, setHeadOpen, toggleHead] = useStoredFlag('studio:head', true);
  const [planFold, , togglePlanFold] = useStoredFlag('studio:plan-section', true);
  const [qualityFold, , toggleQualityFold] = useStoredFlag('studio:quality-section', true);
  const [focus, setFocus] = useState(false);
  const [busy, setBusy] = useState<'save' | 'publish' | 'unpublish' | 'schedule' | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [failure, setFailure] = useState('');
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [tagsMatched, setTagsMatched] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const key = draftKey(articleId);

  // Refreshing on /admin/articles/:id has no router state: find the article in the admin list.
  useEffect(() => {
    if (!articleId || resource) return;
    const controller = new AbortController();
    adminApi.articles({ size: 200 }, controller.signal)
      .then((page) => {
        const found = page.content.find((item) => item.id === articleId);
        if (found) setResource(found);
        else setLoadError('Cet article est introuvable. Il a peut-être été supprimé.');
      })
      .catch((error) => { if (!controller.signal.aborted) setLoadError(error instanceof ApiError ? error.message : 'Impossible de charger l’article.'); });
    return () => controller.abort();
  }, [articleId, resource]);

  useEffect(() => {
    if (ready || !resource) return;
    const fromServer: Draft = { title: resource.title, description: resource.description, markdown: bodyToMarkdown(resource.body), categoryId: resource.categoryId, tagIds: [] };
    setDraft(fromServer);
    setSaved(fromServer);
    setReady(true);
  }, [resource, ready]);

  // Offer the local copy once, when it differs from what the server holds.
  useEffect(() => {
    if (!ready) return;
    const local = readLocal(key);
    if (local && !sameDraft({ ...local, tagIds: local.tagIds ?? [] }, saved)) setRestorable(local);
    // Only on arrival: later saves rewrite the local copy themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key]);

  const categories = useApi((signal) => api.categories(signal), []);
  const tags = useApi((signal) => api.tags(signal), []);
  const [tagQuery, setTagQuery] = useState('');
  const [tagBusy, setTagBusy] = useState(false);
  const [tagError, setTagError] = useState('');

  // The API returns tag names; map them to ids once the tags are known.
  useEffect(() => {
    if (tagsMatched || !resource || !tags.data) return;
    const names = new Set(resource.tags ?? []);
    const ids = tags.data.filter((tag) => names.has(tag.name)).map((tag) => tag.id);
    setDraft((value) => ({ ...value, tagIds: ids }));
    setSaved((value) => ({ ...value, tagIds: ids }));
    setTagsMatched(true);
  }, [resource, tags.data, tagsMatched]);

  const dirty = ready && (!sameDraft(draft, saved) || coverFile !== null);

  useEffect(() => {
    if (!ready || !dirty) return;
    const timer = window.setTimeout(() => writeLocal(key, draft), 600);
    return () => window.clearTimeout(timer);
  }, [draft, dirty, ready, key]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // Focus mode: only the text. Escape brings everything back.
  useEffect(() => {
    if (!focus) return;
    const leave = (event: KeyboardEvent) => { if (event.key === 'Escape') setFocus(false); };
    window.addEventListener('keydown', leave);
    return () => window.removeEventListener('keydown', leave);
  }, [focus]);

  // The preview opens on the hero (title, cover, standfirst) that the editor folds away with "Titre et chapô".
  // While it is folded, side by side keeps both panes on the body so the same text faces the same text.
  function previewBodyTop() {
    const preview = previewRef.current;
    const anchor = preview?.querySelector<HTMLElement>('[data-preview-body]');
    if (!preview || !anchor) return 0;
    return anchor.getBoundingClientRect().bottom - preview.getBoundingClientRect().top + preview.scrollTop;
  }

  useEffect(() => {
    const preview = previewRef.current;
    if (preview && mode === 'split' && !focus) preview.scrollTop = headOpen ? 0 : previewBodyTop();
  }, [headOpen, mode, focus]);

  useEffect(() => () => { if (coverObjectUrl) URL.revokeObjectURL(coverObjectUrl); }, [coverObjectUrl]);

  // The preview, outline and checks follow a deferred copy so typing never waits on rendering.
  const deferredMarkdown = useDeferredValue(draft.markdown);
  const blocks = useMemo(() => markdownToBlocks(deferredMarkdown), [deferredMarkdown]);
  const stats = useMemo(() => articleStats(blocks), [blocks]);
  const hasCover = Boolean(coverFile || resource?.coverImage);
  const checks = useMemo(() => checkArticle({ ...draft, hasCover, blocks, words: stats.words }), [draft, hasCover, blocks, stats.words]);
  const blocking = checks.filter((check) => check.level === 'blocking');
  const advice = checks.filter((check) => check.level === 'advice');
  const outline = blocks.flatMap((block, index) => (block.type === 'heading' ? [{ index, level: block.level, text: block.text }] : []));
  const status: ResourceStatus = resource?.status ?? 'DRAFT';
  const scheduledAt = status === 'DRAFT' ? resource?.scheduledAt : undefined;
  const categoryName = categories.data?.find((category) => category.id === draft.categoryId)?.name;
  const coverUrl = coverObjectUrl ?? resource?.coverImage ?? null;

  const update = (patch: Partial<Draft>) => setDraft((value) => ({ ...value, ...patch }));

  /** A plain save keeps the current schedule; publishing now, or passing null, cancels it. */
  async function save(target: ResourceStatus, schedule: string | null = target === 'DRAFT' ? scheduledAt ?? null : null) {
    if (busy || !ready) return;
    setFailure('');
    if (blocking.length) {
      setFailure(blocking[0].message);
      if (!hasCover || !draft.categoryId) setSettingsOpen(true);
      return;
    }
    setBusy(schedule !== (scheduledAt ?? null) ? 'schedule' : target === status ? 'save' : target === 'PUBLISHED' ? 'publish' : 'unpublish');
    const data: ArticleRequest = {
      title: draft.title.trim(),
      description: draft.description.trim(),
      coverImage: resource?.coverImage ?? '',
      categoryId: Number(draft.categoryId),
      tagIds: draft.tagIds,
      status: target,
      scheduledAt: schedule,
      body: markdownToBlocks(draft.markdown),
    };
    try {
      const result = resource
        ? await adminApi.updateArticle(resource.id, data, coverFile ?? undefined)
        : await adminApi.createArticle(data, coverFile!);
      clearLocal(key);
      setSaved(draft);
      setCoverFile(null);
      setCoverObjectUrl(null);
      setResource(result);
      setSavedAt(new Date());
      setRestorable(null);
      setScheduling(false);
      if (!resource) navigate(`/admin/articles/${result.id}`, { replace: true, state: { resource: result } });
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : 'L’enregistrement a échoué. Ta copie locale est conservée, réessaie.');
    } finally {
      setBusy(null);
    }
  }

  function jumpTo(entry: { text: string; level: 2 | 3; index: number }) {
    const area = textareaRef.current;
    const nth = outline.filter((item) => item.text === entry.text && item.index < entry.index).length;
    const pattern = new RegExp(`^#{${entry.level === 3 ? 3 : '1,2'}}\\s+${entry.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'gm');
    const matches = [...draft.markdown.matchAll(pattern)];
    const offset = matches[nth]?.index;
    if (area && offset !== undefined && mode !== 'preview') {
      area.focus({ preventScroll: true });
      area.setSelectionRange(offset, offset);
      area.scrollTop = Math.max(0, caretTop(area, offset) - 80);
    }
    const preview = previewRef.current;
    const target = preview?.querySelectorAll<HTMLElement>(`[id="${headingId(entry.text)}"]`)[nth];
    if (preview && target) preview.scrollTop = Math.max(0, target.offsetTop - 24);
  }

  // Framed here, before the preview, so what the editor sees is exactly what readers and link previews get.
  async function chooseCover(file: File | null) {
    const framed = file ? await fitCoverImage(file) : null;
    setCoverFile(framed);
    setCoverObjectUrl(framed ? URL.createObjectURL(framed) : null);
  }

  function leave(event: React.MouseEvent) {
    if (dirty && !window.confirm('Des modifications ne sont pas encore enregistrées sur le serveur. Une copie reste sur cet appareil. Quitter le studio ?')) event.preventDefault();
  }

  const saveLabel = busy ? 'Enregistrement…'
    : dirty ? 'Modifications non enregistrées'
      : savedAt ? `Enregistré à ${timeFormat.format(savedAt)}`
        : resource ? (status === 'PUBLISHED' ? 'Publié · à jour' : scheduledAt ? 'Programmé · à jour' : 'Brouillon · à jour') : 'Nouvel article';

  if (loadError) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 bg-black px-6 text-center text-t1">
        <p className="font-display text-2xl font-bold">{loadError}</p>
        <Link to="/admin/blog" className="btn-secondary"><ArrowLeft className="h-4 w-4" aria-hidden />Retour au blog</Link>
      </div>
    );
  }

  if (!ready) {
    return <div role="status" className="flex min-h-[100dvh] items-center justify-center gap-3 bg-black text-t3"><Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden />Ouverture du studio…</div>;
  }

  const effectiveMode: Mode = focus ? 'write' : mode;
  const showSettings = settingsOpen && !focus;
  const showSide = sideOpen && !focus;

  function enterFocus() {
    setFocus(true);
    setHeadOpen(false);
  }

  const modeButton = (value: Mode, label: string, Icon: typeof PenLine, extra = '') => (
    <button type="button" onClick={() => setMode(value)} aria-pressed={mode === value}
      title={label} aria-label={label}
      className={`inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-xs font-medium transition-colors ${extra} ${mode === value ? 'bg-noir-700 text-t1' : 'text-t3 hover:text-t1'}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden /><span className="hidden xl:inline">{label}</span>
    </button>
  );

  const editor = (
    <section aria-label="Écriture" className={`flex min-h-0 min-w-0 flex-col ${effectiveMode === 'split' ? 'lg:flex-1 lg:border-r lg:border-line-soft' : 'mx-auto w-full max-w-[56rem]'} ${effectiveMode === 'preview' ? 'hidden' : 'flex-1'}`}>
      <div className={headOpen ? 'px-5 pt-5 sm:px-10' : 'border-b border-line-soft px-3 py-1.5 sm:px-6'}>
        <div className={headOpen ? 'flex justify-end' : 'flex items-center gap-2'}>
          {!headOpen && <p className="min-w-0 flex-1 truncate text-sm text-t2">{draft.title || 'Titre et chapô'}</p>}
          <button type="button" onClick={toggleHead} aria-expanded={headOpen} aria-controls="studio-head"
            className="inline-flex h-8 items-center gap-1.5 rounded px-2 text-xs text-t3 transition-colors hover:bg-noir-800 hover:text-t1">
            {headOpen ? <ChevronUp className="h-3.5 w-3.5" aria-hidden /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden />}
            {headOpen ? 'Replier titre et chapô' : 'Titre et chapô'}
          </button>
        </div>
        <div id="studio-head" hidden={!headOpen}>
        <label htmlFor="studio-title" className="sr-only">Titre de l’article</label>
        <textarea id="studio-title" ref={(el) => grow(el)} rows={1} value={draft.title} onChange={(event) => { update({ title: event.target.value.replace(/\n/g, ' ') }); grow(event.target); }}
          placeholder="Titre de l’article" maxLength={200}
          className="w-full resize-none bg-transparent font-display text-3xl font-bold leading-tight tracking-tight text-t1 placeholder:text-t4 focus:outline-none sm:text-4xl" />
        <label htmlFor="studio-lead" className="sr-only">Chapô</label>
        <textarea id="studio-lead" ref={(el) => grow(el)} rows={2} value={draft.description} onChange={(event) => { update({ description: event.target.value }); grow(event.target); }}
          placeholder="Chapô : deux ou trois phrases qui donnent envie de lire la suite. Il sert aussi de résumé dans la bibliothèque et les partages."
          className="mt-3 w-full resize-none bg-transparent text-lg leading-relaxed text-t2 placeholder:text-t4 focus:outline-none" />
        </div>
      </div>
      <MarkdownEditor
        value={draft.markdown}
        onChange={(markdown) => update({ markdown })}
        onSave={() => void save(status)}
        textareaRef={textareaRef}
        onScrollRatio={(ratio) => {
          const preview = previewRef.current;
          if (effectiveMode !== 'split' || !preview) return;
          const start = headOpen ? 0 : previewBodyTop();
          preview.scrollTop = start + ratio * Math.max(0, preview.scrollHeight - preview.clientHeight - start);
        }}
      />
    </section>
  );

  return (
    <div className="flex h-[100dvh] flex-col bg-black text-t1">
      <SEO title={draft.title ? `${draft.title} · Studio` : 'Studio d’écriture'} description="Écrire un article LesCracks." url="/admin/articles" />

      <header className={`mode-raised flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line-soft px-3 sm:px-4 ${focus ? 'min-h-11 py-1' : 'min-h-14 py-2'}`}>
        <Link to="/admin/blog" onClick={leave} className="inline-flex h-9 items-center gap-1.5 rounded px-2 text-sm text-t3 transition-colors hover:bg-noir-800 hover:text-t1">
          <ArrowLeft className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">Ressources</span>
        </Link>
        <span aria-hidden className="hidden h-5 w-px bg-line sm:block" />
        <p className="flex min-w-0 items-center gap-2 text-sm">
          <span className="font-semibold text-t1">Studio</span>
          <span role="status" className={`hidden truncate md:inline ${dirty ? 'text-warning-ink' : 'text-t4'}`}>{saveLabel}</span>
        </p>

        <div className="ml-auto flex items-center gap-2">
          {focus ? (
            <button type="button" onClick={() => setFocus(false)} title="Quitter le mode focus (Échap)"
              className="inline-flex h-9 items-center gap-1.5 rounded px-2.5 text-sm text-t1 transition-colors hover:bg-noir-800">
              <Minimize2 className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">Quitter le focus</span>
            </button>
          ) : (
            <>
          <div role="group" aria-label="Affichage" className="hidden items-center rounded border border-line p-0.5 sm:flex">
            {modeButton('write', 'Écrire', PenLine)}
            {modeButton('split', 'Côte à côte', Columns2, 'hidden lg:inline-flex')}
            {modeButton('preview', 'Aperçu', Eye)}
          </div>
          <span className="hidden text-xs tabular-nums text-t4 2xl:inline">{stats.words.toLocaleString('fr-FR')} mots · {stats.minutes} min</span>
          <button type="button" onClick={toggleSide} aria-pressed={sideOpen} title="Plan et qualité" aria-label="Plan"
            className={`hidden h-9 items-center gap-1.5 rounded px-2.5 text-sm transition-colors hover:bg-noir-800 xl:inline-flex ${sideOpen ? 'text-t1' : 'text-t3'}`}>
            <ListTree className="h-4 w-4" aria-hidden /><span className="hidden 2xl:inline">Plan</span>
          </button>
          <button type="button" onClick={() => setSettingsOpen((open) => !open)} aria-pressed={settingsOpen} aria-controls="studio-settings" title="Réglages de l’article" aria-label="Réglages"
            className={`relative inline-flex h-9 items-center gap-1.5 rounded px-2.5 text-sm transition-colors hover:bg-noir-800 ${settingsOpen ? 'text-t1' : 'text-t3'}`}>
            <Settings2 className="h-4 w-4" aria-hidden /><span className="hidden 2xl:inline">Réglages</span>
            {(!hasCover || !draft.categoryId) && <span aria-label="à compléter" className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-gold-400" />}
          </button>
              <button type="button" onClick={enterFocus} title="Mode focus : seulement le texte (Échap pour quitter)" aria-label="Mode focus"
                className="inline-flex h-9 items-center gap-1.5 rounded px-2.5 text-sm text-t3 transition-colors hover:bg-noir-800 hover:text-t1">
                <Maximize2 className="h-4 w-4" aria-hidden /><span className="hidden 2xl:inline">Focus</span>
              </button>
            </>
          )}
          {status === 'PUBLISHED'
            ? <button type="button" disabled={!!busy} onClick={() => void save('DRAFT')} className="btn-secondary hidden md:inline-flex">{busy === 'unpublish' ? 'Dépublication…' : 'Dépublier'}</button>
            : <>
              <button type="button" disabled={!!busy} onClick={() => void save('DRAFT')} className="btn-secondary">{busy === 'save' ? 'Enregistrement…' : 'Enregistrer'}</button>
              <button type="button" disabled={!!busy} onClick={() => setScheduling(true)} title={scheduledAt ? `Publication automatique le ${formatScheduleLong(scheduledAt)}` : 'Choisir une date de publication'}
                className={`inline-flex h-10 items-center gap-1.5 rounded border px-3 text-sm transition-colors ${scheduledAt ? 'border-dashed border-gold-400/60 text-gold-ink hover:bg-gold-400/10' : 'border-line text-t2 hover:bg-noir-800 hover:text-t1'}`}>
                <CalendarClock className="h-4 w-4" aria-hidden /><span className="hidden 2xl:inline">{scheduledAt ? formatScheduleShort(scheduledAt) : 'Programmer'}</span>
              </button>
            </>}
          <button type="button" disabled={!!busy} onClick={() => void save('PUBLISHED')} className="btn-primary">
            {busy === 'publish' ? 'Publication…' : status === 'PUBLISHED' ? (busy === 'save' ? 'Mise à jour…' : 'Mettre à jour') : 'Publier'}
          </button>
        </div>
      </header>

      {restorable && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-gold-400/30 bg-gold-400/[0.06] px-4 py-2.5 text-sm">
          <p className="text-t1">Une version non enregistrée du {dayFormat.format(new Date(restorable.savedAt))} a été retrouvée sur cet appareil.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => { setDraft({ ...EMPTY, ...restorable, tagIds: restorable.tagIds ?? [] }); setRestorable(null); }} className="font-semibold text-gold-ink underline-offset-4 hover:underline">Restaurer</button>
            <button type="button" onClick={() => { clearLocal(key); setRestorable(null); }} className="text-t3 underline-offset-4 hover:text-t1 hover:underline">Ignorer</button>
          </div>
        </div>
      )}
      {failure && (
        <div role="alert" className="flex items-center gap-3 border-b border-error/30 bg-error/10 px-4 py-2.5 text-sm text-t1">
          <AlertCircle className="h-4 w-4 shrink-0 text-error-ink" aria-hidden /><p className="flex-1">{failure}</p>
          <button type="button" onClick={() => setFailure('')} aria-label="Fermer le message" className="flex h-8 w-8 items-center justify-center rounded text-t3 hover:text-t1"><X className="h-4 w-4" aria-hidden /></button>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        {showSide && (
          <aside aria-label="Plan et qualité" className={`hidden w-64 shrink-0 flex-col overflow-y-auto border-r border-line-soft px-4 py-6 ${showSettings ? '2xl:flex' : 'xl:flex'}`}>
            <div className="mb-3 flex items-center justify-between px-2">
              <p className="text-sm font-medium text-t1">Plan et qualité</p>
              <button type="button" onClick={toggleSide} aria-label="Réduire le plan" title="Réduire le plan"
                className="flex h-8 w-8 items-center justify-center rounded text-t3 transition-colors hover:bg-noir-800 hover:text-t1"><PanelLeftClose className="h-4 w-4" aria-hidden /></button>
            </div>
            <button type="button" onClick={togglePlanFold} aria-expanded={planFold} className="flex w-full items-center justify-between rounded px-2 py-1 text-left hover:bg-noir-800">
              <span className="label">Plan</span>
              {planFold ? <ChevronUp className="h-3.5 w-3.5 text-t4" aria-hidden /> : <ChevronDown className="h-3.5 w-3.5 text-t4" aria-hidden />}
            </button>
            {planFold && (outline.length ? (
              <ol className="mt-3 space-y-0.5">
                {outline.map((entry) => (
                  <li key={entry.index}>
                    <button type="button" onClick={() => jumpTo(entry)}
                      className={`w-full truncate rounded px-2 py-1.5 text-left text-sm transition-colors hover:bg-noir-800 hover:text-t1 ${entry.level === 3 ? 'pl-5 text-t4' : 'text-t2'}`}>
                      {entry.text.replace(/[*`]/g, '')}
                    </button>
                  </li>
                ))}
              </ol>
            ) : <p className="mt-3 px-2 text-sm leading-relaxed text-t4">Les intertitres (##) apparaîtront ici.</p>)}

            <button type="button" onClick={toggleQualityFold} aria-expanded={qualityFold} className="mt-6 flex w-full items-center justify-between rounded px-2 py-1 text-left hover:bg-noir-800">
              <span className="label">Qualité{!qualityFold && blocking.length > 0 ? ` · ${blocking.length} à corriger` : ''}</span>
              {qualityFold ? <ChevronUp className="h-3.5 w-3.5 text-t4" aria-hidden /> : <ChevronDown className="h-3.5 w-3.5 text-t4" aria-hidden />}
            </button>
            {qualityFold && <ul className="mt-3 space-y-2 px-2 text-sm">
              {checks.length === 0 && <li className="flex gap-2 text-success-ink"><Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />Prêt à publier.</li>}
              {blocking.map((check) => <li key={check.message} className="flex gap-2 text-t1"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-error-ink" aria-hidden />{check.message}</li>)}
              {advice.map((check) => <li key={check.message} className="flex gap-2 text-t3"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-ink" aria-hidden />{check.message}</li>)}
            </ul>}
            <p className="mt-auto px-2 pt-8 text-xs leading-relaxed text-t4">{stats.words.toLocaleString('fr-FR')} mots · {stats.minutes} min de lecture. Raccourcis : Ctrl+S enregistrer, Ctrl+B gras, Ctrl+I italique, Ctrl+K lien.</p>
          </aside>
        )}

        {!sideOpen && !focus && (
          <div className={`hidden w-11 shrink-0 flex-col items-center border-r border-line-soft py-3 ${showSettings ? '2xl:flex' : 'xl:flex'}`}>
            <button type="button" onClick={toggleSide} aria-label="Afficher le plan" title="Afficher le plan"
              className="flex h-9 w-9 items-center justify-center rounded text-t3 transition-colors hover:bg-noir-800 hover:text-t1"><PanelLeftOpen className="h-4 w-4" aria-hidden /></button>
            {blocking.length > 0 && <span aria-label={`${blocking.length} points à corriger`} className="mt-2 grid h-5 min-w-5 place-items-center rounded-full bg-gold-400 px-1 text-[11px] font-semibold text-black">{blocking.length}</span>}
          </div>
        )}

        {editor}

        {effectiveMode !== 'write' && (
          <section aria-label="Aperçu" className={`relative min-h-0 min-w-0 flex-1 flex-col ${effectiveMode === 'split' ? 'hidden lg:flex' : 'flex'}`}>
            <div className="flex items-center justify-between border-b border-line-soft px-4 py-1.5">
              <span className="label">Aperçu fidèle à la page publique</span>
              <div role="group" aria-label="Appareil" className="flex items-center gap-0.5">
                <button type="button" onClick={() => setDevice('desktop')} aria-pressed={device === 'desktop'} aria-label="Aperçu ordinateur" title="Ordinateur"
                  className={`flex h-9 w-9 items-center justify-center rounded transition-colors hover:bg-noir-800 ${device === 'desktop' ? 'text-gold-ink' : 'text-t3'}`}><Monitor className="h-4 w-4" aria-hidden /></button>
                <button type="button" onClick={() => setDevice('mobile')} aria-pressed={device === 'mobile'} aria-label="Aperçu mobile" title="Mobile"
                  className={`flex h-9 w-9 items-center justify-center rounded transition-colors hover:bg-noir-800 ${device === 'mobile' ? 'text-gold-ink' : 'text-t3'}`}><Smartphone className="h-4 w-4" aria-hidden /></button>
                <button type="button" onClick={() => setMode('write')} aria-label="Masquer l’aperçu" title="Masquer l’aperçu"
                  className="ml-1 flex h-9 w-9 items-center justify-center rounded text-t3 transition-colors hover:bg-noir-800 hover:text-t1"><X className="h-4 w-4" aria-hidden /></button>
              </div>
            </div>
            <div className="min-h-0 flex-1">
              <ArticlePreview ref={previewRef} title={draft.title} description={draft.description} coverUrl={coverUrl} categoryName={categoryName} minutes={stats.minutes} blocks={blocks} device={device} />
            </div>
          </section>
        )}

        {showSettings && (
          <aside id="studio-settings" aria-label="Réglages de l’article" className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-card lg:static lg:z-auto lg:w-80 lg:shrink-0 lg:border-l lg:border-line-soft">
            <div className="flex items-center justify-between border-b border-line-soft px-5 py-3">
              <p className="font-display text-lg font-bold text-t1">Réglages</p>
              <button type="button" onClick={() => setSettingsOpen(false)} aria-label="Fermer les réglages" className="flex h-9 w-9 items-center justify-center rounded text-t3 hover:bg-noir-800 hover:text-t1"><X className="h-4 w-4" aria-hidden /></button>
            </div>
            <div className="space-y-7 px-5 py-6">
              <div>
                <p className="text-sm font-medium text-t1">Couverture</p>
                <div className="mt-2 aspect-[16/9] overflow-hidden rounded border border-line bg-noir-800">
                  {coverUrl ? <img src={coverUrl} alt="Couverture de l’article" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-xs text-t4">Aucune couverture</div>}
                </div>
                <label className="btn-secondary mt-3 w-full cursor-pointer">
                  {coverUrl ? 'Changer l’image' : 'Choisir une image'}
                  <input type="file" accept="image/*" className="sr-only" onChange={(event) => void chooseCover(event.target.files?.[0] ?? null)} />
                </label>
                <p className="mt-2 text-xs leading-relaxed text-t4">Toute image convient : elle est ajustée sans être coupée (1200×630).</p>
              </div>

              <label className="block text-sm font-medium text-t1">Thème
                <select value={draft.categoryId} disabled={categories.loading || !!categories.error}
                  onChange={(event) => update({ categoryId: event.target.value ? Number(event.target.value) : '' })} className="input mt-2">
                  <option value="">Choisir un thème</option>
                  {categories.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </label>

              <TagPicker tags={tags.data ?? []} selected={draft.tagIds} query={tagQuery} busy={tagBusy} error={tagError}
                onQuery={setTagQuery}
                onToggle={(id) => update({ tagIds: draft.tagIds.includes(id) ? draft.tagIds.filter((tagId) => tagId !== id) : [...draft.tagIds, id] })}
                onCreate={async (name) => {
                  setTagBusy(true);
                  setTagError('');
                  try {
                    const created = await adminApi.createTag(name);
                    tags.reload();
                    update({ tagIds: [...draft.tagIds, created.id] });
                    setTagQuery('');
                  } catch (cause) {
                    setTagError(cause instanceof ApiError ? cause.message : 'Le tag n’a pas pu être créé.');
                  } finally {
                    setTagBusy(false);
                  }
                }} />

              <div className="border-t border-line-soft pt-6 text-sm">
                <p className="font-medium text-t1">Visibilité</p>
                <p className="mt-1 text-t3">{status === 'PUBLISHED' ? 'Publié : visible par tout le monde.' : scheduledAt ? `Programmé : en ligne automatiquement le ${formatScheduleLong(scheduledAt)}.` : 'Brouillon : visible uniquement dans l’administration.'}</p>
                {resource && status === 'PUBLISHED' && (
                  <a href={articlePath(resource)} target="_blank" rel="noopener noreferrer" className="link mt-3 inline-flex items-center gap-1.5">Voir l’article publié<ArrowUpRight className="h-4 w-4" aria-hidden /></a>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>

      <ScheduleDialog open={scheduling} onOpenChange={setScheduling} current={scheduledAt} busy={busy === 'schedule'} subject="cet article"
        onConfirm={(value) => void save('DRAFT', value)} onUnschedule={() => void save('DRAFT', null)} />
    </div>
  );
}
