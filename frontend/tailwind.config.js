/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ["class"],
    // Touch screens fire :hover on tap and leave it stuck; hover styles only apply to real pointers.
    future: { hoverOnlyWhenSupported: true },
    content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
  	extend: {
 fontFamily: {
  sans: [
    'Inter',
    '-apple-system',
    'BlinkMacSystemFont',
    'system-ui',
    'sans-serif'
  ],
  geist: [
    'Inter',
    '-apple-system',
    'system-ui',
    'sans-serif'
  ],
  display: [
    'Space Grotesk',
    'Inter',
    'system-ui',
    'sans-serif'
  ],
  mono: [
    'JetBrains Mono',
    'Monaco',
    'Cascadia Code',
    'Segoe UI Mono',
    'Roboto Mono',
    'Oxygen Mono',
    'Ubuntu Monospace',
    'Source Code Pro',
    'Fira Mono',
    'Droid Sans Mono',
    'Courier New',
    'monospace'
  ]
},
  colors: {
    // ── TEXT RAMP — the only tints allowed for text. All WCAG AA on the #1f2229 card.
    //    t1 13:1 · t2 8:1 · t3 6.5:1 · t4 5:1 (floor)
    t1: 'var(--text-1)',
    t2: 'var(--text-2)',
    t3: 'var(--text-3)',
    t4: 'var(--text-4)',

    // The edge of inputs and other controls.
    control: 'var(--control-border)',

    // The page itself, and the translucent wash that lifts a block or a hovered row off it.
    page: 'rgb(var(--page) / <alpha-value>)',
    tint: 'rgb(var(--tint) / <alpha-value>)',

    // ── BORDER RAMP — decorative only, never used for text.
    line: {
      soft: 'var(--line-soft)',
      DEFAULT: 'var(--line)',
      strong: 'var(--line-strong)',
    },

    // Section-aware surfaces: they flip inside .mode-light.
    ink: '#15171c',
    graphite: '#30343d',
    fog: '#e7e7e2',
    ash: '#8f95a1',
    charcoal: '#1f2229',

    // Pure black is retired: every `bg-black` and `text-black` lands on the anthracite ink.
    black: '#15171c',

    // The logo gold, the one accent: action, active state, the course type.
    gold: {
      50: '#fbf6e4',
      100: '#f4e9bd',
      200: '#eada92',
      300: '#e0c55c',
      400: '#d4af37',
      500: '#b8962a',
      600: '#977a1f',
      700: '#7a5a0c',
      800: '#564008',
      900: '#3a2b06',
      DEFAULT: '#d4af37',
      light: '#e0c55c',
      dark: '#b8962a',
      // Accent text that stays AA on both ink and light sections.
      ink: 'var(--gold-ink)',
    },
    // Article information: blue to remember (and links), green for a tip, red for a danger,
    // violet for an example. Each reading palette redefines them.
    tone: {
      note: 'rgb(var(--tone-note) / <alpha-value>)',
      tip: 'rgb(var(--tone-tip) / <alpha-value>)',
      warning: 'rgb(var(--tone-warning) / <alpha-value>)',
      example: 'rgb(var(--tone-example) / <alpha-value>)',
    },
    // Cover grounds: the content type's hue, very dark, under a dot grid.
    cover: { amber: '#2a2416', sky: '#18222f', lavender: '#231d2e' },
    // One colour per content type, each also named by a text label.
    sky: 'rgb(var(--sky) / <alpha-value>)',
    lavender: 'rgb(var(--lavender) / <alpha-value>)',
    mint: 'rgb(var(--mint) / <alpha-value>)',
    // The night of the seasonal event: one deep red for its keeper, everything else is night, snow and lamplight.
    yule: { night: '#0a101c', dusk: '#15233a', haze: '#24385a', snow: '#e6edf7', frost: '#a9bbd6', cloak: '#a62a33', shade: '#6a1820', wood: '#43291b', bark: '#2a1911', lamp: '#ffd584' },
    // The light band of the redesigned pages: warm, never pure white.
    ivory: '#fafaf7',
    // Noir pur pour fond
    noir: {
      950: '#15171c',
      900: 'var(--surface-1)',
      800: 'var(--surface-2)',
      700: 'var(--surface-3)',
      600: 'var(--surface-4)',
      DEFAULT: '#15171c',
    },
    // Blanc pour texte en mode sombre
    blanc: {
      50: '#fafafa',
      100: '#f5f5f5',
      200: '#e5e5e5',
      300: '#d4d4d4',
      400: '#a3a3a3',
      500: '#737373',
      600: '#525252',
      700: '#404040',
      800: '#262626',
      900: '#171717',
      DEFAULT: '#ffffff',
    },
    // Couleurs semantiques
    // `ink` is the text tint: DEFAULT red drops to ~4.2:1 on the #232424 card, ink stays above 5.5:1.
    success: {
      DEFAULT: '#22c55e',
      foreground: '#ffffff',
      ink: 'var(--success-ink)',
    },
    error: {
      DEFAULT: '#ef4444',
      foreground: '#ffffff',
      ink: 'var(--error-ink)',
    },
    warning: {
      DEFAULT: '#f59e0b',
      foreground: '#000000',
      ink: 'var(--warning-ink)',
    },
    // Legacy - garder pour compatibilite
    primary: {
      DEFAULT: '#d4af37',
      foreground: '#14110a',
      blue: '#0a0f1e',
      yellow: '#d4af37',
    },
    background: 'var(--background)',
    foreground: 'var(--foreground)',
    card: {
      DEFAULT: 'var(--card)',
      foreground: 'var(--text-1)',
    },
    popover: {
      DEFAULT: 'var(--popover)',
      foreground: 'var(--text-1)',
    },
    secondary: {
      DEFAULT: 'var(--muted)',
      foreground: 'var(--text-1)',
    },
    muted: {
      DEFAULT: 'var(--muted)',
      foreground: 'var(--text-3)',
    },
    accent: {
      DEFAULT: '#d4af37',
      foreground: '#14110a',
    },
    destructive: {
      DEFAULT: '#ef4444',
      foreground: '#ffffff',
    },
    border: 'var(--line-soft)',
    input: 'var(--line)',
    ring: '#d4af37',
  },
    // Only what the app uses. `rise` staggers the hero in; `page-in` softens route changes.
    animation: {
      rise: 'rise 300ms var(--ease-out) both',
      'page-in': 'page-in 180ms var(--ease-out) both',
      // Loading placeholders wait 300ms: an answer that comes at once must not flash.
      appear: 'page-in 180ms var(--ease-out) 300ms both',
      // The landing's one gesture: the gold line over the article of the moment.
      'draw-line': 'draw-line 900ms var(--ease-out) 150ms both',
      // The keeper of the seasonal event: his lantern, his step, his eyes.
      lantern: 'lantern 2.6s ease-in-out infinite',
      stride: 'stride 520ms ease-in-out infinite',
      step: 'step 520ms ease-in-out infinite',
      blink: 'blink 5.2s linear infinite',
      flame: 'flame 1.7s ease-in-out infinite',
    },
    keyframes: {
      rise: {
        from: { opacity: '0', transform: 'translateY(8px)' },
        to: { opacity: '1', transform: 'translateY(0)' },
      },
      'page-in': {
        from: { opacity: '0' },
        to: { opacity: '1' },
      },
      'draw-line': {
        from: { transform: 'scaleX(0)' },
        to: { transform: 'scaleX(1)' },
      },
      lantern: { '0%, 100%': { transform: 'rotate(-7deg)' }, '50%': { transform: 'rotate(7deg)' } },
      stride: { '0%, 100%': { transform: 'translateY(0) rotate(-1.5deg)' }, '50%': { transform: 'translateY(-3px) rotate(1.5deg)' } },
      step: { '0%, 100%': { transform: 'translate(-5px, 0)' }, '50%': { transform: 'translate(6px, -3px)' } },
      blink: { '0%, 94%, 100%': { transform: 'scaleY(1)' }, '97%': { transform: 'scaleY(0.08)' } },
      flame: { '0%, 100%': { opacity: '0.85', transform: 'scale(1)' }, '40%': { opacity: '1', transform: 'scale(1.12)' }, '70%': { opacity: '0.75', transform: 'scale(0.94)' } },
    },
    // Overrides Tailwind's weak defaults so every existing `ease-out` / `ease-in-out` gets the strong curve.
    transitionTimingFunction: {
      out: 'var(--ease-out)',
      'in-out': 'var(--ease-in-out)',
      drawer: 'var(--ease-drawer)',
    },
    boxShadow: {
      float: 'var(--shadow-float)',
      soft: '0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)',
      medium: '0 4px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 30px -5px rgba(0, 0, 0, 0.05)',
      large: '0 10px 40px -10px rgba(0, 0, 0, 0.15), 0 20px 50px -10px rgba(0, 0, 0, 0.1)',
      gold: '0 10px 40px -10px rgba(212, 175, 55, 0.28)',
      'gold-lg': '0 20px 60px -10px rgba(212, 175, 55, 0.36)',
    },
    backdropBlur: {
      xs: '2px'
    },
    backgroundImage: {
      'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
      'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
      shimmer: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)'
    },
    backgroundSize: {
      '200%': '200% 100%'
    },
    letterSpacing: {
      tighter: '-0.05em',
      wider: '0.05em'
    },
    lineHeight: {
      'extra-tight': '1.1',
      'extra-loose': '2'
    },
    // Controls 6px, cards 10px, chips `rounded-full`; the numbered sizes stay with the older screens.
    borderRadius: {
      control: '0.375rem',
      card: '0.625rem',
      DEFAULT: '0.6875rem',
      xl: '0.875rem',
      '2xl': '1rem',
      '3xl': '1.125rem',
      '4xl': '2rem',
      '5xl': '2.5rem',
      '6xl': '3rem',
      lg: 'var(--radius)',
      md: 'calc(var(--radius) - 2px)',
      sm: 'calc(var(--radius) - 4px)'
    },
    screens: {
      xs: '475px',
      '3xl': '1600px'
    }
  }
 },
  plugins: [
    require("tailwindcss-animate"),
    // A phone held sideways, or a page zoomed in: full-screen scenes that never scroll lie down.
    // A variant and not a screen, which would switch every max-* variant off.
    ({ addVariant }) => addVariant('short', '@media (max-height: 520px) and (orientation: landscape)'),
  ],
};
