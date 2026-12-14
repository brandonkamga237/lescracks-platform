import { AdminSection } from '@/components/admin/AdminTable';
import MemberPortrait from '@/components/admin/MemberPortrait';

export default function AdminMemberPortrait() {
  return (
    <AdminSection title="Portrait" description="La communauté en un coup d’œil : qui elle est et ce qu’elle cherche.">
      <MemberPortrait />
    </AdminSection>
  );
}
