import { Link } from 'react-router-dom';
import { ArrowRight, Check } from '@/components/icons';

import { Button } from '@/components/ui/button';
import { DismissButton } from '@/components/ui/dismiss-button';
import type { FirstStep } from '@/lib/dashboard';
import { cn } from '@/lib/utils';

interface FirstStepsProps {
  steps: FirstStep[];
  onHide: () => void;
}

/** Where to begin, for a member who has started nothing: a short list ticked from what they did, one step at a time in front. */
export default function FirstSteps({ steps, onHide }: FirstStepsProps) {
  const done = steps.filter((step) => step.done).length;
  const current = steps.find((step) => !step.done);

  return (
    <section aria-labelledby="first-steps-title" className="relative overflow-hidden rounded-card bg-card sm:grid sm:grid-cols-[9rem_minmax(0,1fr)]">
      <div className="flex items-baseline gap-2.5 bg-gold-400 px-4 py-2.5 text-black sm:flex-col sm:items-start sm:justify-end sm:gap-1.5 sm:p-5">
        <span className="font-display text-2xl font-bold leading-none tracking-tight tabular-nums sm:text-5xl">{done}<span className="text-lg sm:text-2xl">/{steps.length}</span></span>
        <span className="text-xs font-semibold sm:text-sm">{steps.length > 1 ? 'étapes' : 'étape'}</span>
      </div>
      <div className="min-w-0 px-2 pb-2 pt-4 sm:px-3 sm:pb-3 sm:pt-5">
        <h2 id="first-steps-title" className="px-2 pr-12 text-lg font-semibold tracking-tight sm:px-3">Par où commencer</h2>
        <DismissButton onClick={onHide} what="Par où commencer" className="absolute right-1 top-[3.25rem] sm:right-3 sm:top-3" />
        <ol className="mt-2">
          {steps.map((step, index) => (
            <li key={step.key} className={cn('flex items-center gap-3 rounded-control px-2 py-2.5 sm:px-3', step === current && 'flex-wrap bg-tint/[0.06] sm:flex-nowrap')}>
              <span aria-hidden="true" className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold tabular-nums', step.done ? 'bg-gold-400/15 text-gold-ink' : 'bg-tint/[0.08] text-t2')}>
                {step.done ? <Check className="h-4 w-4" /> : index + 1}
              </span>
              {step.done
                ? <p className="min-w-0 flex-1 text-[15px] text-t3">{step.title}<span className="sr-only">, fait</span></p>
                : (
                  <div className={cn('min-w-0 flex-1', step === current && 'max-sm:basis-[calc(100%-2.5rem)]')}>
                    {step === current
                      ? <p className="text-[15px] font-medium">{step.title}</p>
                      : <Link to={step.to} className="text-[15px] font-medium underline-offset-4 hover:underline">{step.title}</Link>}
                    <p className="line-clamp-2 text-[13px] text-t3">{step.detail}</p>
                  </div>
                )}
              {step === current && (
                <Button asChild size="sm" className="max-sm:mb-1 max-sm:ml-10"><Link to={step.to} aria-label={`${step.action} : ${step.title}`}>{step.action}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></Button>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
