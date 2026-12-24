import { useState } from 'react';
import CodeInput from '@/components/exam/CodeInput';
import RichEditor from '@/components/editor/RichEditor';
import { ChevronDown, ChevronUp } from '@/components/icons';
import { moved } from '@/lib/exam';
import { shuffled, type Answer } from '@/lib/examSession';
import type { ExamBlock, ExamDeposit } from '@/services/types';

/** What a sitting adds: the file already handed in, and how to hand one in. */
export interface DepositLink {
  current: ExamDeposit | null;
  send: (file: File) => Promise<void>;
}

interface AnswerFieldProps {
  block: ExamBlock;
  answer: Answer | undefined;
  onChange: (answer: Answer) => void;
  /** Tells the sitting a paste was refused, which it records. */
  onPasteRefused?: () => void;
  deposit?: DepositLink;
}

const field = 'w-full rounded-lg border border-control bg-page px-3.5 py-2.5 text-t1 placeholder:text-t4 focus:border-gold-400 focus:outline-none';
const small = 'flex h-9 w-9 shrink-0 items-center justify-center rounded text-t3 hover:bg-noir-700 hover:text-t1 disabled:opacity-30';

function Quiz({ block, answer, onChange }: AnswerFieldProps) {
  const chosen = Array.isArray(answer) ? answer : [];
  const single = block.multiple === undefined ? block.correct.length === 1 : !block.multiple;
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm text-t3">{single ? 'Une seule bonne réponse.' : 'Plusieurs réponses possibles : coche tout ce qui te semble juste.'}</legend>
      {block.options.map((option, index) => (
        <label key={index} className={`flex cursor-pointer items-center gap-3 rounded-control border px-3.5 py-3 transition-colors ${chosen.includes(index) ? 'border-gold-400 bg-gold-400/10' : 'border-transparent bg-tint/[0.05] hover:bg-tint/[0.09]'}`}>
          <input type={single ? 'radio' : 'checkbox'} name={block.id} checked={chosen.includes(index)} className="h-4 w-4 shrink-0 accent-gold-400"
            onChange={() => onChange(single ? [index] : chosen.includes(index) ? chosen.filter((other) => other !== index) : [...chosen, index])} />
          <span className="min-w-0 text-t1 [overflow-wrap:anywhere]">{option}</span>
        </label>
      ))}
    </fieldset>
  );
}

function Spot({ block, answer, onChange }: AnswerFieldProps) {
  const chosen = Array.isArray(answer) ? answer : [];
  return (
    <div role="group" aria-label="Lignes à signaler" className="space-y-2">
      <p className="text-sm text-t3">Clique sur la ligne qui te semble fautive. Il peut y en avoir plusieurs.</p>
      <div className="overflow-x-auto rounded-lg border border-line bg-noir-900 py-1">
        {block.options.map((line, index) => (
          <button key={index} type="button" aria-pressed={chosen.includes(index)}
            onClick={() => onChange(chosen.includes(index) ? chosen.filter((other) => other !== index) : [...chosen, index])}
            className={`flex min-h-7 w-max min-w-full items-center gap-4 px-3 text-left font-mono text-[0.85rem] ${chosen.includes(index) ? 'bg-tone-warning/20 text-t1' : 'text-t2 hover:bg-noir-700'}`}>
            <span aria-hidden className={`w-6 shrink-0 text-right ${chosen.includes(index) ? 'text-t1' : 'text-t4'}`}>{index + 1}</span>
            <span className="whitespace-pre">{line}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Order({ block, answer, onChange }: AnswerFieldProps) {
  // Positions in the stored list, in the order the candidate has put them.
  const order = Array.isArray(answer) && answer.length === block.options.length ? answer : shuffled(block.options.length, block.id);
  return (
    <div className="space-y-2">
      <p className="text-sm text-t3">Range les étapes avec les flèches, de la première à la dernière.</p>
      <ol className="space-y-2">
        {order.map((position, index) => (
          <li key={position} className="flex items-center gap-3 rounded-control bg-tint/[0.05] px-3.5 py-2">
            <span className="w-5 shrink-0 font-mono text-sm text-t4">{index + 1}</span>
            <span className="min-w-0 flex-1 text-t1 [overflow-wrap:anywhere]">{block.options[position]}</span>
            <button type="button" className={small} disabled={index === 0} onClick={() => onChange(moved(order, index, -1))} aria-label={`Monter « ${block.options[position]} »`}><ChevronUp className="h-4 w-4" aria-hidden /></button>
            <button type="button" className={small} disabled={index === order.length - 1} onClick={() => onChange(moved(order, index, 1))} aria-label={`Descendre « ${block.options[position]} »`}><ChevronDown className="h-4 w-4" aria-hidden /></button>
          </li>
        ))}
      </ol>
      {/* The first order shown is an answer only once the candidate says so. */}
      {!Array.isArray(answer) && <button type="button" className="text-sm text-gold-ink underline underline-offset-4" onClick={() => onChange(order)}>Cet ordre me convient</button>}
    </div>
  );
}

function Code({ block, answer, onChange, onPasteRefused }: AnswerFieldProps & { onPasteRefused: () => void }) {
  const files = block.files.length ? block.files : [{ name: '', content: '' }];
  const [open, setOpen] = useState(0);
  const written = typeof answer === 'object' && !Array.isArray(answer) ? answer : {};
  const file = files[Math.min(open, files.length - 1)];
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1">
        {block.files.length > 0 && files.map((other, index) => (
          <button key={index} type="button" aria-pressed={index === open} onClick={() => setOpen(index)}
            className={`min-h-9 rounded-t px-3 font-mono text-xs ${index === open ? 'bg-noir-700 text-t1' : 'text-t3 hover:text-t1'}`}>{other.name}</button>
        ))}
        <span className="label ml-auto">{block.language}</span>
      </div>
      <CodeInput key={file.name} label={file.name ? `Fichier ${file.name}` : 'Ton code'} pasteBlocked={block.pasteBlocked} onPasteRefused={onPasteRefused}
        value={written[file.name] ?? file.content} onChange={(content) => onChange({ ...written, [file.name]: content })} />
      <p className="text-xs text-t4">Personne n’exécute ton code : quelqu’un le lit. Un commentaire pour expliquer tes choix est toujours bienvenu. (Échap puis Tab pour sortir du champ.)</p>
    </div>
  );
}

function Deposit({ deposit }: { deposit?: DepositLink }) {
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState('');
  if (!deposit) {
    return <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-sm text-t3">Ici, tu déposeras ton fichier. Le dépôt n’est pas actif dans l’aperçu.</p>;
  }
  async function pick(file: File | undefined) {
    if (!file || !deposit) return;
    setSending(true);
    setFailure('');
    try {
      await deposit.send(file);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'L’envoi a échoué. Réessaie.');
    } finally {
      setSending(false);
    }
  }
  return (
    <div className="space-y-3">
      {deposit.current ? (
        <p className="rounded-lg border border-gold-400/60 px-4 py-3 text-sm text-t1">
          <span className="break-all font-semibold">{deposit.current.name}</span>
          <span className="ml-2 text-t3">{deposit.current.size >= 1024 * 1024 ? `${(deposit.current.size / 1024 / 1024).toFixed(1)} Mo` : `${Math.max(1, Math.round(deposit.current.size / 1024))} Ko`} · déposé</span>
        </p>
      ) : (
        <p className="text-sm text-t3">Rien n’est déposé pour l’instant. 50 Mo au plus.</p>
      )}
      <label className="inline-flex min-h-11 cursor-pointer items-center rounded-control border border-control px-4 text-sm font-medium text-t1 hover:border-t3">
        {sending ? 'Envoi en cours…' : deposit.current ? 'Remplacer le fichier' : 'Choisir un fichier'}
        <input type="file" disabled={sending} className="sr-only" onChange={(event) => { void pick(event.target.files?.[0]); event.target.value = ''; }} />
      </label>
      {failure && <p role="alert" className="text-sm text-error-ink">{failure}</p>}
    </div>
  );
}

/** Where the candidate answers one block, according to what it asks. */
export default function AnswerField({ block, answer, onChange, onPasteRefused, deposit }: AnswerFieldProps) {
  const [refused, setRefused] = useState(false);
  const text = typeof answer === 'string' ? answer : '';
  const announceRefusal = () => { setRefused(true); onPasteRefused?.(); };
  const refuse = (event: React.SyntheticEvent) => { if (block.pasteBlocked) { event.preventDefault(); announceRefusal(); } };
  const type = (value: string) => { setRefused(false); onChange(value); };
  const props = { block, answer, onChange };

  return (
    <div className="space-y-2">
      {block.type === 'QUIZ' && <Quiz {...props} />}
      {block.type === 'SPOT' && <Spot {...props} />}
      {block.type === 'ORDER' && <Order {...props} />}
      {block.type === 'CODE' && <Code {...props} onPasteRefused={announceRefusal} />}
      {block.type === 'SHORT' && (
        <input aria-label="Ta réponse" placeholder="Ta réponse" maxLength={500} value={text} className={`${field} font-mono`} onPaste={refuse} onDrop={refuse} onChange={(event) => type(event.target.value)} />
      )}
      {block.type === 'WRITTEN' && (
        <RichEditor answer compact label="Ta réponse" placeholder="Explique comme à un collègue…" pasteBlocked={block.pasteBlocked} value={text} onChange={type} maxLength={20000} />
      )}
      {block.type === 'LINK' && (
        <input type="url" aria-label="Adresse en ligne" placeholder="https://…" maxLength={1000} value={text} className={field} onChange={(event) => type(event.target.value)} />
      )}
      {block.type === 'DEPOSIT' && <Deposit deposit={deposit} />}
      {refused && <p role="alert" className="text-sm text-error-ink">Ici le collage ne marche pas : écris ta réponse toi-même, avec tes mots.</p>}
    </div>
  );
}
