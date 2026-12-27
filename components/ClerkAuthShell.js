'use client';

// MZAZI TECH — shared frame for /login and /signup.
//
// Both pages render through this, so their headings, gutters and rule lines sit
// at exactly the same place. Width 400px, symmetric padding, one hairline
// divider above the footer links — the edges stay even whatever the form
// happens to be showing.
export default function ClerkAuthShell({ title, subtitle, children, footer }) {
  return (
    <section
      style={{
        padding: 'clamp(24px, 7vw, 52px) 20px clamp(32px, 8vw, 60px)',
      }}
    >
      <div style={{ width: '100%', maxWidth: 400, margin: '0 auto' }}>
        <p
          style={{
            margin: 0,
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.16em',
            color: 'var(--brand, #1D4ED8)',
          }}
        >
          MZAZI TECH
        </p>

        <h1
          style={{
            margin: '10px 0 0',
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(26px, 6.4vw, 31px)',
            lineHeight: 1.12,
            letterSpacing: '-0.022em',
            color: 'var(--ink, #070B14)',
          }}
        >
          {title}
        </h1>

        <p
          style={{
            margin: '8px 0 24px',
            fontSize: 14,
            lineHeight: 1.5,
            color: 'var(--muted, #4B5A73)',
          }}
        >
          {subtitle}
        </p>

        {children}

        {footer ? (
          <div
            style={{
              marginTop: 22,
              paddingTop: 16,
              borderTop: '1px solid var(--line-soft, rgba(18,32,56,0.08))',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
              textAlign: 'center',
            }}
          >
            {footer}
          </div>
        ) : null}
      </div>
    </section>
  );
}
