import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Check, Download, Link2, Share2, ShieldCheck } from '@/components/icons';

import SEO from '@/components/common/SEO';
import CertificateDocument from '@/components/recognition/CertificateDocument';
import ExamProofPanel from '@/components/recognition/ExamProofPanel';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { track } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import type { Certificate } from '@/services/types';

/** What the page's title says about a code: the verdict is read before anything else. */
function verdict(certificate: Certificate | null | undefined) {
  if (!certificate) return 'Vérification d’une attestation';
  if (certificate.kind !== 'EXAM') return certificate.revoked ? 'Attestation révoquée' : 'Attestation authentique';
  if (certificate.revoked) return 'Certificat révoqué';
  return certificate.exam?.expired ? 'Certificat expiré' : 'Certificat authentique';
}

/** An attestation or an exam certificate anyone can check by its code, print as a PDF or share. */
export default function Attestation() {
  const { code = '' } = useParams();
  const certificate = useApi((signal) => api.verifyCertificate(code, signal), [code]);
  const [copied, setCopied] = useState(false);
  const missing = certificate.error?.status === 404;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      track('Lien d’attestation copié');
    } catch {
      setCopied(false);
    }
  }

  async function share() {
    try {
      await navigator.share({ title: certificate.data?.title ? `${certificate.data.holderName} : ${certificate.data.title}` : 'Certificat LesCracks', url: window.location.href });
      track('Certificat partagé');
    } catch {
      // Closing the share sheet is not an error.
    }
  }

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <Container className="pb-16 pt-8 sm:pt-10">
      <SEO title={certificate.data ? `${certificate.data.kind === 'EXAM' ? 'Certificat' : 'Attestation'} de ${certificate.data.holderName}` : 'Attestation'} url={`/attestations/${code}`} noindex description="Une attestation ou un certificat LesCracks, vérifiable par son code." />
      <div className="mx-auto max-w-4xl">
        {/* The verdict is the page's title: whoever checks a code reads it before anything else. */}
        <h1 className="flex items-start gap-3 text-2xl font-semibold tracking-tight sm:text-3xl">
          {certificate.data && <ShieldCheck className={cn('mt-1 h-6 w-6 shrink-0', certificate.data.revoked ? 'text-error-ink' : certificate.data.exam?.expired ? 'text-t3' : 'text-gold-ink')} aria-hidden="true" />}
          {verdict(certificate.data)}
        </h1>
        <p className="mt-2 text-sm text-t3">
          {certificate.data && (certificate.data.revoked ? 'Elle a été révoquée par LesCracks. ' : certificate.data.exam?.expired ? `Délivré par LesCracks à ${certificate.data.holderName}, il n’est plus valable. ` : `${certificate.data.kind === 'EXAM' ? 'Délivré' : 'Délivrée'} par LesCracks à ${certificate.data.holderName}. `)}
          Code <span className="font-mono tracking-wider text-t1">{code}</span>
        </p>

        <div className="mt-6">
          {certificate.loading && <Loading label="Chargement de l’attestation…"><Skeleton className="aspect-[1.414] w-full" /></Loading>}
          {missing && <EmptyState title="Aucune attestation ne porte ce code." description="Vérifie les caractères : le code compte dix lettres et chiffres, sans 0 ni 1." />}
          {!missing && certificate.error && <ErrorState title="L’attestation est momentanément indisponible." message={certificate.error.message} onRetry={certificate.reload} />}
          {certificate.data && (
            <>
              <CertificateDocument certificate={certificate.data} />
              {certificate.data.exam && !certificate.data.revoked && <ExamProofPanel exam={certificate.data.exam} />}
              {!certificate.data.revoked && (
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button type="button" size="lg" className="font-semibold" onClick={() => { track('Attestation téléchargée'); window.print(); }}><Download className="h-4 w-4" aria-hidden="true" />Télécharger en PDF</Button>
                  <Button type="button" size="lg" variant="secondary" onClick={() => void copyLink()}>{copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Link2 className="h-4 w-4" aria-hidden="true" />}{copied ? 'Lien copié' : 'Copier le lien'}</Button>
                  {canShare && <Button type="button" size="lg" variant="secondary" onClick={() => void share()}><Share2 className="h-4 w-4" aria-hidden="true" />Partager</Button>}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Container>
  );
}
