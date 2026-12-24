import { AdminSection } from '@/components/admin/AdminTable';
import MemberPortrait from '@/components/admin/MemberPortrait';

export default function AdminMemberPortrait() {
  return (
    <AdminSection title="Profil des membres">
      <MemberPortrait />
    </AdminSection>
  );
}
