import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Check, Download, Link2, ShieldCheck } from '@/components/icons';

import SEO from '@/components/common/SEO';
import CertificateDocument from '@/components/recognition/CertificateDocument';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { useApi } from '@/hooks/useApi';
import { track } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';

/** An attestation anyone can check by its code, print as a PDF or share. */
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

  return (
    <Container className="pb-16 pt-8 sm:pt-10">
      <SEO title={certificate.data ? `Attestation de ${certificate.data.holderName}` : 'Attestation'} url={`/attestations/${code}`} noindex description="Une attestation LesCracks, vérifiable par son code." />
      <div className="mx-auto max-w-4xl">
        {/* The verdict is the page's title: whoever checks a code reads it before anything else. */}
        <h1 className="flex items-start gap-3 text-2xl font-semibold tracking-tight sm:text-3xl">
          {certificate.data && <ShieldCheck className={cn('mt-1 h-6 w-6 shrink-0', certificate.data.revoked ? 'text-error-ink' : 'text-gold-400')} aria-hidden="true" />}
          {!certificate.data ? 'Vérification d’une attestation' : certificate.data.revoked ? 'Attestation révoquée' : 'Attestation authentique'}
        </h1>
        <p className="mt-2 text-sm text-t3">
          {certificate.data && (certificate.data.revoked ? 'Elle a été révoquée par LesCracks. ' : `Délivrée par LesCracks à ${certificate.data.holderName}. `)}
          Code <span className="font-mono tracking-wider text-t1">{code}</span>
        </p>

        <div className="mt-6">
          {certificate.loading && <Loading label="Chargement de l’attestation…"><Skeleton className="aspect-[1.414] w-full" /></Loading>}
          {missing && <EmptyState title="Aucune attestation ne porte ce code." description="Vérifie les caractères : le code compte dix lettres et chiffres, sans 0 ni 1." />}
          {!missing && certificate.error && <ErrorState title="L’attestation est momentanément indisponible." message={certificate.error.message} onRetry={certificate.reload} />}
          {certificate.data && (
            <>
              <CertificateDocument certificate={certificate.data} />
              {!certificate.data.revoked && (
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button type="button" size="lg" className="font-semibold" onClick={() => { track('Attestation téléchargée'); window.print(); }}><Download className="h-4 w-4" aria-hidden="true" />Télécharger en PDF</Button>
                  <Button type="button" size="lg" variant="secondary" onClick={() => void copyLink()}>{copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Link2 className="h-4 w-4" aria-hidden="true" />}{copied ? 'Lien copié' : 'Copier le lien'}</Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Container>
  );
}
