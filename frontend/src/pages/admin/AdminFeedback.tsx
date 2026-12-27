import { AdminSection } from '@/components/admin/AdminTable';
import FeedbackList from '@/components/admin/course/FeedbackList';

/** Every rating of every course, with what members wrote to the team. */
export default function AdminFeedback() {
  return <AdminSection title="Avis sur les cours"><FeedbackList /></AdminSection>;
}
