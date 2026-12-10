import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from 'react-oidc-context';
import { BrowserRouter } from 'react-router-dom';

import App from '@/App';
import { SessionProvider } from '@/contexts/AuthContext';
import { oidcConfig } from '@/services/auth';
import '@/index.css';
import { trackLinkClicks } from '@/lib/analytics';
import { BOOT_DONE_EVENT } from '@/hooks/useBootDone';
import { captureInstallPrompt } from '@/lib/installPrompt';

captureInstallPrompt();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider {...oidcConfig}>
      <BrowserRouter>
        <SessionProvider>
          <App />
        </SessionProvider>
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
);

// The loader drawn by index.html covers the bundle download. A first visit in the session keeps it on
// screen long enough to be read as intentional; a reload within the session drops it at once.
function dismissBootLoader() {
  const loader = document.getElementById('boot-loader');
  if (!loader) return;
  let seen = false;
  try {
    seen = sessionStorage.getItem('boot-seen') === '1';
    sessionStorage.setItem('boot-seen', '1');
  } catch {
    // Storage blocked: behave as a first visit.
  }
  // A first visit waits for the logo to finish drawing; the wipe then needs its full transition.
  window.setTimeout(() => {
    loader.classList.add('is-done');
    window.dispatchEvent(new Event(BOOT_DONE_EVENT));
    window.setTimeout(() => loader.remove(), 850);
  }, seen ? 0 : Math.max(0, 2300 - performance.now()));
}

requestAnimationFrame(dismissBootLoader);
trackLinkClicks();

// Production only: in development the worker would answer for the dev server's pages.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js').catch(() => undefined); });
}
