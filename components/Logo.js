// MZAZI TECH — wordmark.
//
// Clean lockup: the M·T monogram tile plus the name. The seasonal holly,
// garland and trees that used to live inside this component were removed with
// the redesign — a technology company's logo should not change with the month.

export default function Logo({ size = 34, withText = false }) {
  const wordSize = Math.round(size * 0.6);

  return (
    <span className="mz-brand" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <picture style={{ display: 'inline-flex', flexShrink: 0 }}>
        <source srcSet="/brand/logo.webp" type="image/webp" />
        <img
          src="/brand/logo.png"
          width={size}
          height={size}
          alt="MZAZI TECH"
          decoding="async"
          style={{
            display: 'block',
            flexShrink: 0,
            objectFit: 'cover',
            borderRadius: 6,
          }}
        />
      </picture>

      {withText && (
        <span
          className="mz-wordmark"
          style={{
            '--mz-word': `${wordSize}px`,
            display: 'inline-flex',
            alignItems: 'baseline',
            gap: '0.34em',
            lineHeight: 1,
            whiteSpace: 'nowrap',
            fontFamily: 'var(--font-display)',
          }}
        >
          <span style={{ fontWeight: 800, letterSpacing: '-0.03em', color: 'var(--ink)' }}>MZAZI</span>
          <span style={{ fontWeight: 600, letterSpacing: '0.18em', fontSize: '0.72em', color: 'var(--muted)' }}>TECH</span>
        </span>
      )}
    </span>
  );
}
