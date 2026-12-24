import { useId, useState } from 'react';

import { BadgeCheck, ChevronDown, Sparkles, Target, type IconType } from '@/components/icons';

import { Container } from '@/components/ui/container';
import { DismissButton } from '@/components/ui/dismiss-button';
import { useSnooze } from '@/hooks/useSnooze';
import { cn } from '@/lib/utils';

const PRINCIPLES: Array<[IconType, string, string, string]> = [
  [Target, 'Un objectif précis', 'Objectif précis', 'Chaque examen vise une seule chose et te la dit d’avance : ce que tu vas prouver, ce qu’il faut savoir avant de venir et comment préparer ton poste.'],
  [Sparkles, 'L’IA n’est pas interdite', 'IA autorisée', 'Tu peux t’aider d’une IA à condition de dire où et comment, car certaines questions portent sur ce que tu as rendu et c’est alors ce que tu as réellement compris qui compte.'],
  [BadgeCheck, 'Un certificat qui se vérifie', 'Certificat vérifiable', 'Ton certificat a son propre lien et son propre code : un recruteur, un proche ou un ami l’ouvre, voit qu’il est authentique et lit aussi les preuves, c’est-à-dire ce que tu as trouvé, ce que tu as raté et les remarques du correcteur.'],
];

/**
 * What an exam is, folded away: a single line under the title, so the list of exams starts at the
 * top of the screen. The full text opens on demand, and the same click closes it.
 */
export default function ExamPrinciples() {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const [hidden, hide] = useSnooze('exam-principles');
  if (hidden) return null;

  return (
    <Container className="pb-8">
      <div className="rounded-card bg-tint/[0.035]">
        <div className="flex items-center pr-2">
          <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen((value) => !value)}
            className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-3 pl-5 pr-2 text-left">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-t1">Comment fonctionne un examen</span>
              <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-t3">
                {PRINCIPLES.map(([Icon, , short]) => (
                  <span key={short} className="inline-flex items-center gap-1"><Icon className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />{short}</span>
                ))}
              </span>
            </span>
            <ChevronDown className={cn('h-5 w-5 shrink-0 text-t4 transition-transform duration-200 motion-reduce:transition-none', open && 'rotate-180')} aria-hidden="true" />
          </button>
          <DismissButton onClick={hide} what="comment fonctionne un examen" />
        </div>
        <div id={panel} className={cn('grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
          <div className="min-h-0 overflow-hidden" aria-hidden={!open}>
            <p className="px-5 text-sm leading-relaxed text-t2">Un examen te demande de réaliser un vrai travail en temps limité, et si tu réussis tu reçois un certificat que n’importe qui peut vérifier.</p>
            <ul className="grid gap-x-8 gap-y-4 px-5 pb-6 pt-4 md:grid-cols-3">
              {PRINCIPLES.map(([Icon, title, , text]) => (
                <li key={title} className="flex gap-3">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-gold-ink" aria-hidden="true" />
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-t1">{title}</h2>
                    <p className="mt-1 text-sm leading-relaxed text-t3">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Container>
  );
}
