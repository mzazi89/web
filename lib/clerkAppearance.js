'use client';

// MZAZI TECH — Clerk appearance.
//
// Clerk's stock card is not shown anywhere. The card is stripped down to
// nothing (transparent, no border, no shadow) and every remaining control is
// restyled from the site's own palette, so the form reads as part of the page
// rather than as an embedded widget.
//
// Two explicit palettes rather than CSS variables: Clerk derives hover and
// focus shades by doing colour math on `colorPrimary`, which it cannot do with
// a `var()` reference. Values are taken from the site tokens in globals.css
// (light: --bg #F6F8FC / --ink #070B14; dark: --bg #05070C / --ink #EEF4FF).
//
// The single line of attribution ("Secured by Clerk") is contractual on Clerk's
// free plan, so it is restyled to near-invisible instead of removed. Set
// NEXT_PUBLIC_CLERK_HIDE_BRANDING=1 once branding removal is enabled on the
// instance, and the footer disappears completely.

import { useMemo } from 'react';
import { useTheme } from '@/components/ui/ThemeProvider';

const FONT = "var(--font-app), 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

const LIGHT = {
  bg: 'transparent',
  surface: '#FFFFFF',
  ink: '#070B14',
  muted: '#4B5A73',
  line: 'rgba(18, 32, 56, 0.12)',
  lineStrong: 'rgba(18, 32, 56, 0.22)',
  brand: '#1D4ED8',
  brandText: '#FFFFFF',
  danger: '#B42318',
  shadow: '0 1px 2px rgba(10, 20, 40, 0.06)',
};

const DARK = {
  bg: 'transparent',
  surface: 'rgba(255, 255, 255, 0.035)',
  ink: '#EEF4FF',
  muted: '#94A5BF',
  line: 'rgba(148, 172, 210, 0.16)',
  lineStrong: 'rgba(148, 172, 210, 0.32)',
  brand: '#4D8BFF',
  brandText: '#05070C',
  danger: '#F97066',
  shadow: 'none',
};

function build(t) {
  return {
    variables: {
      colorPrimary: t.brand,
      colorBackground: t.bg,
      colorText: t.ink,
      colorTextSecondary: t.muted,
      colorInputBackground: t.surface,
      colorInputText: t.ink,
      colorDanger: t.danger,
      colorSuccess: t.brand,
      colorNeutral: t.ink,
      fontFamily: FONT,
      fontSize: '15px',
      borderRadius: '12px',
      spacingUnit: '1rem',
    },
    elements: {
      // No card: the page supplies the surface.
      rootBox: { width: '100%' },
      cardBox: { boxShadow: 'none', border: 'none', background: 'transparent', width: '100%' },
      card: { background: 'transparent', boxShadow: 'none', border: 'none', padding: 0, width: '100%' },

      // The page owns the heading, so Clerk's is suppressed.
      header: { display: 'none' },
      headerTitle: { display: 'none' },
      headerSubtitle: { display: 'none' },

      socialButtons: { gap: '10px' },
      socialButtonsBlockButton: {
        background: t.surface,
        border: `1px solid ${t.line}`,
        color: t.ink,
        boxShadow: t.shadow,
        borderRadius: '12px',
        height: '44px',
        fontSize: '14px',
        fontWeight: 600,
      },
      socialButtonsBlockButtonText: { color: t.ink, fontWeight: 600, fontSize: '14px' },
      socialButtonsProviderIcon: { width: '18px', height: '18px' },

      dividerRow: { margin: '18px 0' },
      dividerLine: { background: t.line },
      dividerText: { color: t.muted, fontSize: '12px', letterSpacing: '0.04em' },

      formFieldLabel: { color: t.muted, fontSize: '12px', fontWeight: 600, letterSpacing: '0.02em' },
      formFieldInput: {
        background: t.surface,
        border: `1px solid ${t.line}`,
        color: t.ink,
        borderRadius: '12px',
        height: '46px',
        fontSize: '15px',
        boxShadow: t.shadow,
      },
      formFieldInputShowPasswordButton: { color: t.muted },
      formFieldHintText: { color: t.muted, fontSize: '12px' },
      formFieldErrorText: { color: t.danger, fontSize: '12px' },
      formFieldSuccessText: { color: t.brand, fontSize: '12px' },

      formButtonPrimary: {
        background: t.brand,
        color: t.brandText,
        borderRadius: '12px',
        height: '46px',
        fontSize: '15px',
        fontWeight: 700,
        letterSpacing: '0.01em',
        boxShadow: 'none',
        textTransform: 'none',
      },
      formButtonReset: { color: t.muted, fontSize: '13px' },

      otpCodeFieldInput: {
        background: t.surface,
        border: `1px solid ${t.line}`,
        color: t.ink,
        borderRadius: '10px',
      },
      formResizableField: { borderRadius: '12px' },

      identityPreview: {
        background: t.surface,
        border: `1px solid ${t.line}`,
        borderRadius: '12px',
      },
      identityPreviewText: { color: t.ink, fontSize: '14px' },
      identityPreviewEditButton: { color: t.brand },

      alert: { background: t.surface, border: `1px solid ${t.line}`, borderRadius: '12px' },
      alertText: { color: t.ink, fontSize: '13px' },

      // Clerk's own "Don't have an account? Sign up" duplicates the link the
      // page already renders underneath, so it is suppressed.
      footerAction: { display: 'none' },
      footerActionText: { display: 'none' },
      footerActionLink: { display: 'none' },

      footer: process.env.NEXT_PUBLIC_CLERK_HIDE_BRANDING === '1'
        ? { display: 'none' }
        : {
            background: 'transparent',
            border: 'none',
            paddingTop: '18px',
            opacity: 0.45,
            fontSize: '11px',
          },
      footerPages: { display: 'none' },
      logoBox: { display: 'none' },
      logoImage: { display: 'none' },
      badge: { display: 'none' },
    },
  };
}

export function useClerkAppearance() {
  const { resolved } = useTheme();
  return useMemo(() => build(resolved === 'dark' ? DARK : LIGHT), [resolved]);
}
