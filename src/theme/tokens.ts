// Single source of truth for the design system.
// tailwind.config.ts reads these, and Framer Motion reads `motion` below.
export const tokens = {
  colors: {
    text: { primary: '#ffffff', secondary: '#808080' },
    surface: { base: '#000000', strong: '#141414' },
    accent: '#7a62e8',
    // Deeper accent for filled buttons: white text on it is 5.4:1 (on `accent` it's 4.4:1).
    'accent-strong': '#6b52dc',
  },
  fontFamily: ['"Helvetica Neue"', '"Segoe UI"', 'Roboto', 'Ubuntu', 'sans-serif'],
  // Logo only. Anton (SIL OFL), a tall condensed face, bundled via @fontsource.
  displayFontFamily: ['Anton', 'Impact', '"Arial Black"', 'sans-serif'],
  fontSize: {
    xs: '13px',
    sm: '16px',
    md: '18px',
    lg: '24px',
    xl: '32px',
    hero: '48px',
  },
  spacing: {
    1: '2px',
    2: '7px',
    3: '8px',
    4: '10px',
    5: '12px',
    6: '15px',
    7: '16px',
    8: '20px',
  },
  radius: {
    xs: '4px',
    sm: '6px',
    md: '12px',
    lg: '16px',
    xl: '20px',
    '2xl': '24px',
    full: '9999px',
  },
  shadow: {
    card: '10px 20px 32px rgba(0, 0, 0, 0.45)',
  },
  motion: {
    instant: 200,
    fast: 250,
    normal: 400,
  },
};

/** Motion durations in seconds, for Framer Motion. */
export const motionSeconds = {
  instant: tokens.motion.instant / 1000,
  fast: tokens.motion.fast / 1000,
  normal: tokens.motion.normal / 1000,
};
