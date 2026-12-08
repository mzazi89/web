// MZAZI TECH — one typographic system for every surface.
//
// The reference is the BETKENYA build: it declares "Inter" in --font but never
// loads it, so on the Android phone the screenshots were taken from, what
// actually rendered was the system fallback — Roboto. That is the face we ship
// here, except self-hosted through next/font instead of hoped for:
//
//   * the file is served from our own origin, so an iPhone and a Windows laptop
//     see the same letterforms as that reference screenshot;
//   * next/font writes metric-matched fallbacks, so swapping in costs no layout
//     shift and the fallback is only visible for a few frames;
//   * display:swap means text paints immediately — a slow network never leaves
//     the page blank waiting for a glyph.
//
// Weights are limited to the four the UI actually uses; each extra weight is a
// separate file on a Kenyan mobile connection.

import { Roboto, IBM_Plex_Mono } from 'next/font/google';

export const appFont = Roboto({
  subsets: ['latin'],
  weight: ['400', '500', '700', '900'],
  style: ['normal'],
  display: 'swap',
  variable: '--font-app',
  preload: true,
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Arial', 'sans-serif'],
});

// Numbers, keys and code keep a mono face: Roboto's digits are proportional,
// which makes a column of prices or a pairing code ragged.
export const monoFont = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-mono-app',
  preload: false,
  fallback: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
});

export const fontClassNames = `${appFont.variable} ${monoFont.variable}`;
