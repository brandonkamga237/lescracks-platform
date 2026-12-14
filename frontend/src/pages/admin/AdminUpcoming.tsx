import { AdminSection } from '@/components/admin/AdminTable';

interface AdminUpcomingProps {
  title: string;
  question: string;
}

/** A sub-section announced by the menu and not built yet: it says which question it will answer. */
export default function AdminUpcoming({ title, question }: AdminUpcomingProps) {
  return (
    <AdminSection title={title} description={question}>
      <p className="rounded-lg border border-dashed border-line px-6 py-16 text-center text-sm text-t3">Cette vue est en cours de construction.</p>
    </AdminSection>
  );
}
