import { Check, Clock } from '@/components/icons';
import { durationLabel } from '@/lib/examSession';
import type { CertificateExam } from '@/services/types';

interface ExamProofPanelProps {
  exam: CertificateExam;
}

/** What stands behind a certificate: the skills, how the exam was sat, and each step. No score is shown. */
export default function ExamProofPanel({ exam }: ExamProofPanelProps) {
  const hasProof = Boolean(exam.steps?.length || exam.skills?.length);
  if (!hasProof) return null;

  return (
    <section aria-labelledby="proof-title" className="mt-8 space-y-6">
      <h2 id="proof-title" className="text-lg font-semibold tracking-tight">Ce que ce certificat prouve</h2>

      {exam.skills && exam.skills.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-medium text-t2">Compétences évaluées</h3>
          <ul className="flex flex-wrap gap-2">
            {exam.skills.map((skill) => <li key={skill} className="rounded-full border border-line px-3 py-1 text-sm text-t2">{skill}</li>)}
          </ul>
        </div>
      )}

      {exam.steps && exam.steps.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-medium text-t2">Étapes de l’épreuve</h3>
          <ul className="border-t border-line">
            {exam.steps.map((step) => (
              <li key={step.title} className="flex items-center gap-3 border-b border-line py-2.5 text-sm">
                {step.acquired ? <Check className="h-4 w-4 shrink-0 text-gold-ink" aria-hidden="true" /> : <Clock className="h-4 w-4 shrink-0 text-t4" aria-hidden="true" />}
                <span className="min-w-0 flex-1">{step.title}</span>
                <span className={step.acquired ? 'text-gold-ink' : 'text-t3'}>{step.acquired ? 'Acquis' : 'À revoir'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h3 className="mb-2 text-sm font-medium text-t2">Conditions de passage</h3>
        <ul className="space-y-1 text-sm text-t3">
          {exam.durationMinutes ? <li>Épreuve chronométrée de {durationLabel(exam.durationMinutes)}, corrigée par l’équipe.</li> : null}
          {exam.individualSubject ? <li>Sujet individuel : chaque candidat reçoit ses propres données.</li> : null}
          {exam.aiUsed !== undefined && (
            <li>{exam.aiUsed ? `Le candidat a déclaré avoir utilisé une IA${exam.aiNote ? ` : « ${exam.aiNote} »` : '.'}` : 'Le candidat a déclaré n’avoir utilisé aucune IA.'}</li>
          )}
        </ul>
      </div>

      {exam.remarks && exam.remarks.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-medium text-t2">Remarques de l’équipe</h3>
          <ul className="space-y-2 text-sm text-t2">
            {exam.remarks.map((remark) => <li key={remark} className="border-l-2 border-gold-400/50 pl-3">{remark}</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}
