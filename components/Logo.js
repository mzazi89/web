// MZAZI TECH — logo.
//
// "Signal M": an ink tile with a lime M and a cobalt dot — drawn inline as SVG
// so it stays sharp at any size and follows the theme (the tile outline uses
// currentColor, so it reads on both the paper and the dark canvas). The
// wordmark pairs Instrument Serif with a small mono "TECH INC".

export default function Logo({ size = 34, withText = false }) {
  return (
    <span className="mz-brand">
      <svg
        className="mz-mark"
        width={size}
        height={size}
        viewBox="0 0 64 64"
        role="img"
        aria-label="MZAZI TECH"
        focusable="false"
      >
        <rect x="2" y="2" width="60" height="60" rx="15" fill="#121212" stroke="currentColor" strokeWidth="2.4" />
        <path
          d="M17 45V19l15 17 15-17v26"
          fill="none"
          stroke="#C6F24E"
          strokeWidth="6.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="48.5" cy="15.5" r="4" fill="#1F3BFF" />
      </svg>

      {withText && (
        <span className="mz-wordmark">
          <span className="mz-word" style={{ fontSize: Math.round(size * 0.82) }}>
            Mzazi
          </span>
          <span className="mz-word-sub" style={{ fontSize: Math.max(8, Math.round(size * 0.3)) }}>
            Tech Inc
          </span>
        </span>
      )}
    </span>
  );
}
