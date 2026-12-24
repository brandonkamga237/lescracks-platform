import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useSession } from '@/hooks/useSession';
import { api } from '@/services/api';
import { track } from '@/lib/analytics';

export default function NewsletterCard() {
  const { user } = useSession();
  const [subscribed, setSubscribed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) {
      setSubscribed(null);
      return;
    }
    const controller = new AbortController();
    api.newsletterStatus(controller.signal)
      .then((response) => setSubscribed(response.status === 'SUBSCRIBED'))
      .catch(() => setSubscribed(false));
    return () => controller.abort();
  }, [user]);

  if (!user) return null;

  async function toggle() {
    if (subscribed == null || busy) return;
    setBusy(true);
    try {
      const response = subscribed
        ? await api.newsletterUnsubscribe()
        : await api.newsletterSubscribe();
      setSubscribed(response.status === 'SUBSCRIBED');
      if (!subscribed) track('Abonnement newsletter', { compte: 'membre' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="newsletter-card-title" className="flex items-center justify-between gap-4 rounded-card bg-card p-4 sm:p-5">
      <div className="min-w-0">
        <h2 id="newsletter-card-title" className="text-base font-semibold tracking-tight">Newsletter</h2>
        <p className="mt-0.5 text-sm text-t3">{subscribed ? 'Tu reçois les nouveautés par email.' : 'Les nouveaux articles et rendez-vous, par email.'}</p>
      </div>
      <Button type="button" size="sm" variant={subscribed ? 'quiet' : 'secondary'} onClick={() => void toggle()} disabled={busy || subscribed == null} className="shrink-0">
        {busy ? 'Mise à jour…' : subscribed ? 'Me désabonner' : 'M’abonner'}
      </Button>
    </section>
  );
}
