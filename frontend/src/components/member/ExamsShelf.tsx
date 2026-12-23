import ExamCard from '@/components/exam/ExamCard';
import PromoShelf from '@/components/member/PromoShelf';
import type { ExamCardItem } from '@/services/types';

interface ExamsShelfProps {
  exams: ExamCardItem[];
  /** The exams the member is already signed up for: the hero and the resume list carry them. */
  registered: Set<string>;
  className?: string;
}

/** The open exams, offered to a member as the way to prove what they learned. */
export default function ExamsShelf({ exams, registered, className }: ExamsShelfProps) {
  const open = exams.filter((exam) => !registered.has(exam.slug)).slice(0, 4);
  return (
    <PromoShelf id="exams-shelf-title" title="Prouve ce que tu sais" more={{ to: '/examens', label: 'Examens' }} className={className}>
      {open.map((exam) => <ExamCard key={exam.slug} exam={exam} />)}
    </PromoShelf>
  );
}
