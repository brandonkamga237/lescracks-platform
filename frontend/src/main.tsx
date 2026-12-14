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

// The loader drawn by index.html covers the bundle download, and leaves as soon as React has painted:
// holding it longer only delays the page the reader asked for.
function dismissBootLoader() {
  const loader = document.getElementById('boot-loader');
  if (!loader) return;
  loader.classList.add('is-done');
  window.dispatchEvent(new Event(BOOT_DONE_EVENT));
  window.setTimeout(() => loader.remove(), 850);
}

requestAnimationFrame(dismissBootLoader);
trackLinkClicks();

// Production only: in development the worker would answer for the dev server's pages.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js').catch(() => undefined); });
}
