/** The colours and sizes a reader can pick for an article; index.css gives each its values. */
export const PALETTES = ['night', 'paper', 'sepia'] as const;
export type Palette = (typeof PALETTES)[number];

export const PALETTE_LABELS: Record<Palette, string> = { night: 'Nuit', paper: 'Papier', sepia: 'Sépia' };

export const TEXT_SIZES = ['small', 'medium', 'large'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];
