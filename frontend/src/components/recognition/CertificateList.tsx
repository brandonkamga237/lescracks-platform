import { Link } from 'react-router-dom';
import { Award, ChevronRight } from '@/components/icons';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });

interface CertificateListProps {
  certificates: Array<{ code: string; title: string; issuedAt?: string | null }>;
}

/** Attestations and certificates as lines, each opening the page that proves it. */
export default function CertificateList({ certificates }: CertificateListProps) {
  return (
    <ul>
      {certificates.map((certificate) => (
        <li key={certificate.code}>
          <Link to={`/attestations/${certificate.code}`} className="group -mx-2 flex min-h-14 items-center gap-3 rounded-control px-2 py-2.5 transition-colors hover:bg-tint/[0.05]">
            <Award className="h-5 w-5 shrink-0 text-gold-ink" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-sm font-medium first-letter:uppercase group-hover:text-gold-ink">{certificate.title}</span>
              {certificate.issuedAt && <span className="block text-xs text-t4">Délivrée le {dateFormat.format(new Date(certificate.issuedAt))}</span>}
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-t4" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
