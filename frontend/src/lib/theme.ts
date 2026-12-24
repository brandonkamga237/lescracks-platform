/** What the reader chose: follow the device, or always one of the two. */
export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];
export type Theme = 'light' | 'dark';

export const THEME_LABELS: Record<ThemePreference, string> = { system: 'Appareil', light: 'Clair', dark: 'Sombre' };

/** Read by the script of index.html too, which colours the page before the application loads. */
export const THEME_KEY = 'lc:ui:theme';
export const LIGHT_QUERY = '(prefers-color-scheme: light)';

const PAGE_COLOUR: Record<Theme, string> = { dark: '#15171c', light: '#f3f3ef' };

/** Screens a candidate sees, previewed from the back office: they follow the reader like the public pages. */
const CANDIDATE_SCREEN = /^\/admin\/examens\/\d+\/apercu\/?$/;

/** The seasonal page takes place at night. */
const NIGHT_SCREEN = /^\/surprise\/?$/;

/**
 * The back office is designed for the dark page only. Where it is closed, its addresses are unknown
 * pages like any other and follow the reader.
 */
export function resolveTheme(preference: ThemePreference, deviceIsLight: boolean, pathname: string, backOfficeOpen: boolean): Theme {
  if (NIGHT_SCREEN.test(pathname)) return 'dark';
  if (backOfficeOpen && pathname.startsWith('/admin') && !CANDIDATE_SCREEN.test(pathname)) return 'dark';
  if (preference === 'system') return deviceIsLight ? 'light' : 'dark';
  return preference;
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', PAGE_COLOUR[theme]);
}
