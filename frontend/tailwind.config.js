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

    // Amber, the one accent: action, active state, the course type.
    gold: {
      50: '#fff8e6',
      100: '#feedbf',
      200: '#fcdc8a',
      300: '#f9ca5e',
      400: '#f5b83d',
      500: '#d99a1e',
      600: '#b87b12',
      700: '#9a6410',
      800: '#6e4710',
      900: '#4a300c',
      DEFAULT: '#f5b83d',
      light: '#f9ca5e',
      dark: '#d99a1e',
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
    sky: '#7db8f7',
    lavender: '#c3a6f7',
    mint: '#6fd3a8',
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
      ink: '#4ade80',
    },
    error: {
      DEFAULT: '#ef4444',
      foreground: '#ffffff',
      ink: '#f87171',
    },
    warning: {
      DEFAULT: '#f59e0b',
      foreground: '#000000',
      ink: '#fcd34d',
    },
    // Legacy - garder pour compatibilite
    primary: {
      DEFAULT: '#f5b83d',
      foreground: '#14110a',
      blue: '#0a0f1e',
      yellow: '#f5b83d',
    },
    background: '#15171c',
    foreground: '#eceef0',
    card: {
      DEFAULT: 'var(--card)',
      foreground: 'var(--text-1)',
    },
    popover: {
      DEFAULT: '#22252c',
      foreground: '#eceef0',
    },
    secondary: {
      DEFAULT: '#272a32',
      foreground: '#eceef0',
    },
    muted: {
      DEFAULT: '#272a32',
      foreground: '#a3a9b5',
    },
    accent: {
      DEFAULT: '#f5b83d',
      foreground: '#14110a',
    },
    destructive: {
      DEFAULT: '#ef4444',
      foreground: '#ffffff',
    },
    border: 'var(--line-soft)',
    input: 'var(--line)',
    ring: '#f5b83d',
  },
    // Only what the app uses. `rise` staggers the hero in; `page-in` softens route changes.
    animation: {
      rise: 'rise 300ms var(--ease-out) both',
      'page-in': 'page-in 180ms var(--ease-out) both',
      // `translate`, not `transform`, so a float can run under a scroll-driven transform.
      float: 'float 6s ease-in-out infinite',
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
      float: {
        '50%': { translate: '0 -10px' },
      },
    },
    // Overrides Tailwind's weak defaults so every existing `ease-out` / `ease-in-out` gets the strong curve.
    // The redesigned pages' display scale: the hero promise, then every section title.
    fontSize: {
      'display-hero': ['clamp(2.5rem, 6.4vw, 5.25rem)', { lineHeight: '1.02', letterSpacing: '-0.045em' }],
      display: ['clamp(2rem, 4.6vw, 3.75rem)', { lineHeight: '1.05', letterSpacing: '-0.04em' }],
    },
    transitionTimingFunction: {
      out: 'var(--ease-out)',
      'in-out': 'var(--ease-in-out)',
      drawer: 'var(--ease-drawer)',
    },
    boxShadow: {
      soft: '0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)',
      medium: '0 4px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 30px -5px rgba(0, 0, 0, 0.05)',
      large: '0 10px 40px -10px rgba(0, 0, 0, 0.15), 0 20px 50px -10px rgba(0, 0, 0, 0.1)',
      gold: '0 10px 40px -10px rgba(245, 184, 61, 0.28)',
      'gold-lg': '0 20px 60px -10px rgba(245, 184, 61, 0.36)',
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
    // Buttons and fields 11px, cards 18px, chips 99px (`rounded-full`).
    borderRadius: {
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
  plugins: [require("tailwindcss-animate")],
};
