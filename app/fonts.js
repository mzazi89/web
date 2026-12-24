// MZAZI TECH — typography, self-hosted from this repository.
//
// These faces used to be pulled from Google Fonts during `next build`. That
// made every cold build depend on an external request: one bad response from
// fonts.googleapis.com and the production build died inside next/font.
// The files now live in app/fonts/ and are bundled by next/font/local, so
// builds are deterministic and there is no third-party font request at runtime.
//
//   • Roboto — one variable file (100–900), used for long-form body copy.
//   • IBM Plex Mono — 400/500/600 for prices, keys and code, where tabular
//     digits matter.
//   • Space Grotesk — 300–700, the UI / display grotesk for the editorial look.
//   • Instrument Serif — 400 roman + italic, the headline serif.
//
// All four families are licensed under the SIL Open Font License; see OFL.txt.

import localFont from 'next/font/local';

export const appFont = localFont({
  src: './fonts/roboto-var.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-app',
  preload: true,
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Arial', 'sans-serif'],
});

export const monoFont = localFont({
  src: [
    { path: './fonts/plexmono-400.woff2', weight: '400', style: 'normal' },
    { path: './fonts/plexmono-500.woff2', weight: '500', style: 'normal' },
    { path: './fonts/plexmono-600.woff2', weight: '600', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-mono-app',
  preload: false,
  fallback: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
});

export const groteskFont = localFont({
  src: './fonts/space-grotesk.woff2',
  weight: '300 700',
  style: 'normal',
  display: 'swap',
  variable: '--font-grotesk',
  preload: true,
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Arial', 'sans-serif'],
});

export const serifFont = localFont({
  src: [
    { path: './fonts/instrument-serif.woff2', weight: '400', style: 'normal' },
    { path: './fonts/instrument-serif-italic.woff2', weight: '400', style: 'italic' },
  ],
  display: 'swap',
  variable: '--font-serif',
  preload: true,
  fallback: ['Georgia', 'Times New Roman', 'serif'],
});

export const fontClassNames = `${appFont.variable} ${monoFont.variable} ${groteskFont.variable} ${serifFont.variable}`;
