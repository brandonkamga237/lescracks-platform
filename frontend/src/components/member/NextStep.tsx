import { Link } from 'react-router-dom';
import { ArrowRight } from '@/components/icons';

import { Button } from '@/components/ui/button';
import type { Learning } from '@/hooks/useLearning';
import type { ExamCardItem } from '@/services/types';

interface NextStepProps {
  learning: Learning;
  /** An exam to offer when the member has nothing under way. */
  suggestion?: ExamCardItem;
}

/**
 * The one thing to do next, at the top of the dashboard: an exam under way, a course to finish,
 * and for a member with neither, the exam that would prove what they know.
 */
export default function NextStep({ learning, suggestion }: NextStepProps) {
  const exam = learning.exams[0];
  const course = learning.courses[0];
  let step: { label: string; title: string; text: string; to: string; action: string } | null = null;
  if (exam) step = { label: 'Ta prochaine étape', title: exam.registration.examTitle, text: exam.text, to: exam.to, action: exam.action };
  else if (course) step = { label: 'Ta prochaine étape', title: course.title, text: `${course.done} leçon${(course.done ?? 0) > 1 ? 's' : ''} sur ${course.lessons} terminée${(course.done ?? 0) > 1 ? 's' : ''}.`, to: `/cours/${course.slug}`, action: 'Continuer le cours' };
  else if (suggestion) step = { label: 'À tenter', title: suggestion.title, text: suggestion.summary, to: `/examens/${suggestion.slug}`, action: 'Voir l’examen' };
  if (!step) return null;

  return (
    <section aria-label="Ta prochaine étape" className="min-w-0 rounded-card border border-gold-400/40 bg-gold-400/10 p-5 sm:p-6">
      <p className="label text-gold-ink">{step.label}</p>
      <h2 className="mt-2 text-xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">{step.title}</h2>
      <p className="mt-2 line-clamp-3 max-w-2xl text-sm leading-relaxed text-t2">{step.text}</p>
      <Button asChild className="mt-4 w-full sm:w-auto"><Link to={step.to}>{step.action}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></Button>
    </section>
  );
}
