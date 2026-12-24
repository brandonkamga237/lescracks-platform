import { Button } from '@/components/ui/button';
import { useInstallApp } from '@/hooks/useInstallApp';

/** A standing way to install the app from the profile, for a member who said "Plus tard" to the invitation. */
export default function InstallAppCard() {
  const { canInstall, install } = useInstallApp();
  if (!canInstall) return null;

  return (
    <section aria-labelledby="install-card-title" className="flex items-center justify-between gap-4 rounded-card bg-card p-4 sm:p-5">
      <div className="min-w-0 flex-1">
        <h2 id="install-card-title" className="text-base font-semibold tracking-tight">L’appli LesCracks</h2>
        <p className="mt-0.5 text-sm text-t3">Sur ton écran d’accueil, en plein écran.</p>
      </div>
      <Button type="button" size="sm" className="shrink-0 font-semibold" onClick={() => void install()}>Installer</Button>
    </section>
  );
}
