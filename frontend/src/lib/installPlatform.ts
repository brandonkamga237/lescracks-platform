/** The invitation is for phones: an iPad reports itself as a Mac, its touch screen gives it away. */
export function isPhoneOrTablet(userAgent: string, touchPoints: number): boolean {
  return /iPhone|iPad|iPod|Android/i.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1);
}

/** Opened from the home screen: the display mode says so, and iOS Safari also flags it on navigator. */
export function isStandalone(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || ['standalone', 'fullscreen', 'minimal-ui'].some((mode) => window.matchMedia(`(display-mode: ${mode})`).matches);
}
