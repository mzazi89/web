'use client';

// MZAZI TECH — Clerk appearance.
//
// None of Clerk's chrome is rendered: the card is stripped to nothing, its
// header is suppressed, and its footer (the attribution line and the duplicate
// "Don't have an account?" row) is removed outright. The page supplies all of
// that itself, so the form reads as part of the product.
//
// Two explicit palettes rather than CSS variables, because Clerk derives hover
// and focus shades by doing colour maths on `colorPrimary` and cannot do that
// with a `var()` reference. Values come from the site tokens in globals.css.
//
// Geometry is deliberately uniform: every control is 46px tall on a 12px
// radius, and every vertical gap is a multiple of 6px, so inputs, buttons and
// dividers share exactly the same left and right edge.

import { useMemo } from 'react';
import { useTheme } from '@/components/ui/ThemeProvider';

const FONT = "var(--font-app), 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

const LIGHT = {
  surface: '#FFFFFF',
  ink: '#070B14',
  muted: '#4B5A73',
  line: 'rgba(18, 32, 56, 0.12)',
  brand: '#1D4ED8',
  brandText: '#FFFFFF',
  danger: '#B42318',
  shadow: '0 1px 2px rgba(10, 20, 40, 0.05)',
};

const DARK = {
  surface: 'rgba(255, 255, 255, 0.04)',
  ink: '#EEF4FF',
  muted: '#94A5BF',
  line: 'rgba(148, 172, 210, 0.18)',
  brand: '#4D8BFF',
  brandText: '#05070C',
  danger: '#F97066',
  shadow: 'none',
};

const H = '46px';
const R = '12px';

function build(t) {
  const field = {
    background: t.surface,
    border: `1px solid ${t.line}`,
    color: t.ink,
    borderRadius: R,
    height: H,
    minHeight: H,
    fontSize: '15px',
    padding: '0 14px',
    boxShadow: t.shadow,
  };

  return {
    variables: {
      colorPrimary: t.brand,
      colorBackground: 'transparent',
      colorText: t.ink,
      colorTextSecondary: t.muted,
      colorInputBackground: t.surface,
      colorInputText: t.ink,
      colorDanger: t.danger,
      colorSuccess: t.brand,
      colorNeutral: t.ink,
      fontFamily: FONT,
      fontSize: '15px',
      borderRadius: R,
      spacingUnit: '0.75rem',
    },
    elements: {
      rootBox: { width: '100%' },
      cardBox: { boxShadow: 'none', border: 'none', background: 'transparent', width: '100%' },
      card: { background: 'transparent', boxShadow: 'none', border: 'none', padding: 0, width: '100%' },

      // The page owns the heading.
      header: { display: 'none' },
      headerTitle: { display: 'none' },
      headerSubtitle: { display: 'none' },

      main: { gap: '12px' },
      form: { gap: '12px' },
      formFields: { gap: '12px' },
      formField: { gap: '6px' },
      formFieldRow: { gap: '10px' },

      socialButtons: { gap: '10px' },
      socialButtonsBlockButton: {
        background: t.surface,
        border: `1px solid ${t.line}`,
        color: t.ink,
        boxShadow: t.shadow,
        borderRadius: R,
        height: H,
        minHeight: H,
        fontSize: '14px',
        fontWeight: 600,
      },
      socialButtonsBlockButtonText: { color: t.ink, fontWeight: 600, fontSize: '14px' },
      socialButtonsProviderIcon: { width: '18px', height: '18px' },

      dividerRow: { margin: '6px 0' },
      dividerLine: { background: t.line },
      dividerText: { color: t.muted, fontSize: '12px', letterSpacing: '0.04em' },

      formFieldLabel: { color: t.muted, fontSize: '12px', fontWeight: 600, letterSpacing: '0.02em', marginBottom: 0 },
      formFieldInput: field,
      formFieldInputShowPasswordButton: { color: t.muted },
      formFieldHintText: { color: t.muted, fontSize: '12px' },
      formFieldErrorText: { color: t.danger, fontSize: '12px' },
      formFieldSuccessText: { color: t.brand, fontSize: '12px' },

      formButtonPrimary: {
        background: t.brand,
        color: t.brandText,
        borderRadius: R,
        height: H,
        minHeight: H,
        fontSize: '15px',
        fontWeight: 700,
        letterSpacing: '0.01em',
        boxShadow: 'none',
        textTransform: 'none',
        marginTop: '2px',
      },
      formButtonReset: { color: t.muted, fontSize: '13px' },

      otpCodeField: { gap: '8px' },
      otpCodeFieldInput: { ...field, padding: 0, textAlign: 'center' },
      formResizableField: { borderRadius: R },

      identityPreview: { background: t.surface, border: `1px solid ${t.line}`, borderRadius: R },
      identityPreviewText: { color: t.ink, fontSize: '14px' },
      identityPreviewEditButton: { color: t.brand },

      alert: { background: t.surface, border: `1px solid ${t.line}`, borderRadius: R, padding: '10px 12px' },
      alertText: { color: t.ink, fontSize: '13px' },

      // Removed entirely — including the "Secured by Clerk" attribution line.
      footer: { display: 'none' },
      footerAction: { display: 'none' },
      footerActionText: { display: 'none' },
      footerActionLink: { display: 'none' },
      footerPages: { display: 'none' },
      footerPagesLink: { display: 'none' },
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
