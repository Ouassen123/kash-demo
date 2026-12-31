import type { Config } from 'tailwindcss';
import defaultTheme from 'tailwindcss/defaultTheme';

/**
 * Jetons KASH. Source : _bmad-output/planning-artifacts/ux-design-specification.md
 * (bleu profond, vert de progression, orange d'encouragement, Inter + Poppins).
 * Les teintes de texte sont assombries par rapport à la spec pour tenir 4.5:1 sur fond clair.
 */
const config: Config = {
  content: ['./components/**/*.{ts,tsx}', './app/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', ...defaultTheme.fontFamily.sans],
        display: ['var(--font-display)', ...defaultTheme.fontFamily.sans],
        mono: ['var(--font-mono)', ...defaultTheme.fontFamily.mono],
      },
      colors: {
        canvas: '#F3F4F6',
        surface: '#FFFFFF',
        sunken: '#F3F5F8',
        line: { DEFAULT: '#DDE1E8', strong: '#858E9E' },
        ink: { DEFAULT: '#172033', soft: '#374151', faint: '#566072' },
        brand: { DEFAULT: '#1E3A8A', dark: '#162C6B', tint: '#E8EDF9' },
        accent: { DEFAULT: '#F59E0B', dark: '#D98806' },
        positive: { DEFAULT: '#047857', tint: '#E4F5ED' },
        warning: { DEFAULT: '#92400E', tint: '#FEF3DC' },
        danger: { DEFAULT: '#B91C1C', tint: '#FCEBEB' },
        knowledge: { DEFAULT: '#047857', tint: '#E4F5ED' },
        abilities: { DEFAULT: '#6D3FD1', tint: '#F0EBFB' },
        skills: { DEFAULT: '#B45309', tint: '#FEF3DC' },
        habits: { DEFAULT: '#1D5FC2', tint: '#E6F0FC' },
      },
    },
  },
  plugins: [],
};

export default config;
