type EventData = Record<string, string | number>;

declare global {
  interface Window {
    umami?: { track: (event: string, data?: EventData) => void };
    lescracksBeforeSend?: typeof measured;
  }
}

const UNMEASURED = /^\/(admin|auth)(\/|$)/;

/**
 * The tracker calls this before each send (data-before-send on the tag nginx injects) and drops
 * what it answers false to: neither the back office nor the sign-in round trip is audience.
 */
function measured<T extends { url?: string }>(_type: string, payload: T): T | false {
  const { pathname } = new URL(payload.url ?? window.location.href, window.location.origin);
  return UNMEASURED.test(pathname) ? false : payload;
}

window.lescracksBeforeSend = measured;

/**
 * Sends a custom event to Umami, which records the page it happened on. The tracker only exists
 * in production (nginx injects it), so elsewhere this does nothing; it never breaks the page.
 */
export function track(event: string, data?: EventData) {
  try {
    window.umami?.track(event, data);
  } catch {
    // Analytics must never stop a click from working.
  }
}

/**
 * Turns measurement off on this browser for good: in a community this size, the team's own
 * visits would outweigh the audience. The tracker reads this key before every send.
 */
export function excludeTeamBrowser() {
  try {
    localStorage.setItem('umami.disabled', '1');
  } catch {
    // Storage blocked: this browser stays counted.
  }
}

/** Whether someone already ran the back office from this browser. */
export function isTeamBrowser() {
  try {
    return localStorage.getItem('umami.disabled') === '1';
  } catch {
    return false;
  }
}

/**
 * One listener for the links worth counting, so a new sign-up button or WhatsApp link is
 * counted without extra markup: WhatsApp, the sign-up page, and any link leaving the site
 * (a hackathon submission form, a video on YouTube).
 */
export function trackLinkClicks() {
  document.addEventListener('click', (event) => {
    const link = (event.target as Element | null)?.closest?.('a[href]');
    if (!(link instanceof HTMLAnchorElement)) return;
    const url = new URL(link.href, window.location.href);
    if (url.hostname === 'chat.whatsapp.com') track('Rejoindre WhatsApp');
    else if (url.origin === window.location.origin && url.pathname === '/inscription') track('Clic créer un compte');
    else if (url.protocol.startsWith('http') && url.origin !== window.location.origin) track('Lien externe', { lien: `${url.hostname}${url.pathname}` });
  }, { capture: true });
}
