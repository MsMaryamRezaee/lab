/**
 * Programmatic token mirror strictly for build-time PNG OG card generation (Satori),
 * where CSS custom properties cannot be evaluated by a browser engine.
 * Keep in sync with src/styles/tokens.css [data-theme='dark'].
 */
export const OG_TOKENS = {
  bgCanvas: '#1c1d22',
  bgSurface: '#22232a',
  bgRecessed: '#14151a',
  borderSubtle: '#2f313c',
  textPrimary: '#ececf2',
  textSecondary: '#bebeca',
  textMuted: '#8b8da0',
  accentYellow: '#facc15',
  accentViolet: '#a786fc',
} as const;
