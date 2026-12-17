import { AlertTriangle, Bell, Bookmark, Flag, FlaskConical, Lightbulb, MapPin, type IconType } from '@/components/icons';
import type { CalloutTone } from '@/services/types';

interface CalloutKind {
  label: string;
  /** The word between `[!` and `]` when the text is kept as Markdown. */
  mark: string;
  icon: IconType;
  frame: string;
  ink: string;
}

export const CALLOUTS: Record<CalloutTone, CalloutKind> = {
  context: { label: 'Contexte', mark: 'CONTEXT', icon: MapPin, frame: 'border-line-strong bg-tint/[0.04]', ink: 'text-t2' },
  note: { label: 'À retenir', mark: 'NOTE', icon: Bookmark, frame: 'border-tone-note bg-tone-note/[0.08]', ink: 'text-tone-note' },
  reminder: { label: 'Rappel', mark: 'REMINDER', icon: Bell, frame: 'border-gold-400 bg-gold-400/[0.08]', ink: 'text-gold-ink' },
  warning: { label: 'Attention', mark: 'WARNING', icon: AlertTriangle, frame: 'border-tone-warning bg-tone-warning/[0.08]', ink: 'text-tone-warning' },
  deliverable: { label: 'À rendre', mark: 'DELIVERABLE', icon: Flag, frame: 'border-gold-400 bg-gold-400/[0.08]', ink: 'text-gold-ink' },
  tip: { label: 'Astuce', mark: 'TIP', icon: Lightbulb, frame: 'border-tone-tip bg-tone-tip/[0.08]', ink: 'text-tone-tip' },
  example: { label: 'Exemple concret', mark: 'EXAMPLE', icon: FlaskConical, frame: 'border-tone-example bg-tone-example/[0.08]', ink: 'text-tone-example' },
};

export const CALLOUT_TONES = Object.keys(CALLOUTS) as CalloutTone[];

/** Also reads the French words and the GitHub synonyms people type by hand. */
export const MARK_TO_TONE: Record<string, CalloutTone> = {
  ...Object.fromEntries(CALLOUT_TONES.map((tone) => [CALLOUTS[tone].mark, tone])),
  ASTUCE: 'tip',
  IMPORTANT: 'note', RETENIR: 'note',
  CAUTION: 'warning', ATTENTION: 'warning',
  EXEMPLE: 'example',
  CONTEXTE: 'context',
  RAPPEL: 'reminder',
  RENDU: 'deliverable',
};
