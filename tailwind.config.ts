import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';
import { tokens } from './src/theme/tokens';

const ms = (n: number) => `${n}ms`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    // Replaced (not extended) so only design tokens are available for these.
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      ...tokens.colors,
    },
    fontSize: tokens.fontSize,
    borderRadius: { none: '0', ...tokens.radius },
    extend: {
      fontFamily: { sans: tokens.fontFamily, display: tokens.displayFontFamily },
      // Keys 1-8 are the token scale. Larger keys (10, 12, 16...) are Tailwind's
      // defaults, which are multiples of the 8px token.
      spacing: { ...tokens.spacing, page: '4%' },
      boxShadow: tokens.shadow,
      transitionDuration: {
        instant: ms(tokens.motion.instant),
        fast: ms(tokens.motion.fast),
        normal: ms(tokens.motion.normal),
      },
    },
  },
  plugins: [
    // `mouse:` = devices with a real hover pointer, so touch screens skip hover-only UI.
    // A variant, not a `screens` entry: a raw screen would switch off every `max-md:` class.
    plugin(({ addVariant }) => addVariant('mouse', '@media (hover: hover) and (pointer: fine)')),
  ],
} satisfies Config;
