import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

import { useSession } from '@/hooks/useSession';
import { useThemePreference } from '@/hooks/useThemePreference';
import { isTeamBrowser } from '@/lib/analytics';
import { applyTheme, LIGHT_QUERY, resolveTheme } from '@/lib/theme';

/** Keeps the page in the reader's theme: on a new choice, a change of the device, or a change of page. */
export default function ThemeSync() {
  const [preference] = useThemePreference();
  const { pathname } = useLocation();
  const { isAdmin } = useSession();

  useEffect(() => {
    const device = window.matchMedia(LIGHT_QUERY);
    const apply = () => applyTheme(resolveTheme(preference, device.matches, pathname, isAdmin || isTeamBrowser()));
    apply();
    device.addEventListener('change', apply);
    return () => device.removeEventListener('change', apply);
  }, [preference, pathname, isAdmin]);

  return null;
}
