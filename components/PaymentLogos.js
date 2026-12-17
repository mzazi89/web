// components/PaymentLogos.js
//
// Payment methods are shown as brand marks rather than provider names.
// Nominative use only: each logo belongs to its owner and identifies the rail
// a customer would pay with. Files live in public/images/payments; provenance
// and trademark notes are recorded in docs/image-credits.md.
//
// `size` controls the optical scale of the whole strip:
//   'xs' — inside notes and dense dashboard rows
//   'sm' — aside lists, fact tables, method pickers
//   'md' — hero / section strips (default)

const BRANDS = [
  { id: 'mpesa', name: 'M-PESA', src: '/images/payments/mpesa.png', width: 471, height: 174, mark: 19 },
  { id: 'airtel', name: 'Airtel Money', src: '/images/payments/airtel.svg', width: 309, height: 323, mark: 24 },
  { id: 'paystack', name: 'Paystack', src: '/images/payments/paystack.svg', width: 157, height: 28, mark: 14 },
  { id: 'intasend', name: 'IntaSend', src: '/images/payments/intasend.png', width: 479, height: 156, mark: 16 },
  { id: 'visa', name: 'Visa', src: '/images/payments/visa.svg', width: 1000, height: 325, mark: 15 },
  { id: 'mastercard', name: 'Mastercard', src: '/images/payments/mastercard.svg', width: 1000, height: 618, mark: 20 },
  { id: 'dana', name: 'DANA', src: '/images/payments/dana.svg', width: 382, height: 109, mark: 15 },
  { id: 'qris', name: 'QRIS', src: '/images/payments/qris.svg', width: 307, height: 49, mark: 15 },
  { id: 'tkash', name: 'T-Kash', src: '/images/payments/tkash.png', width: 372, height: 166, mark: 17, tone: 'teal' },
];

// The card option is one rail but two marks.
const CARD = { id: 'card', name: 'Visa and Mastercard', members: ['visa', 'mastercard'] };

const BY_ID = {};
for (const brand of BRANDS) BY_ID[brand.id] = brand;

export const PAYMENT_BRAND_IDS = BRANDS.map((brand) => brand.id);

function LogoImage({ brand, mark }) {
  return (
    <img
      src={brand.src}
      alt={brand.name}
      width={brand.width}
      height={brand.height}
      style={{ height: `calc(${mark || brand.mark}px * var(--pay-s, 1))` }}
      decoding="async"
    />
  );
}

function Chip({ brand, plain = false }) {
  return (
    <span
      role={plain ? undefined : 'listitem'}
      className={`pay-chip${brand.tone ? ` pay-chip--${brand.tone}` : ''}`}
    >
      <LogoImage brand={brand} />
    </span>
  );
}

function CardChip({ size }) {
  return (
    <span role="listitem" className="pay-chip pay-chip--pair" aria-label={CARD.name}>
      {CARD.members.map((id) => {
        const brand = BY_ID[id];
        const scale = size === 'xs' ? 0.9 : 1;
        return (
          <img
            key={id}
            src={brand.src}
            alt={brand.name}
            width={brand.width}
            height={brand.height}
            style={{ height: `calc(${brand.mark}px * ${scale} * var(--pay-s, 1))` }}
            decoding="async"
          />
        );
      })}
    </span>
  );
}

// A single brand mark for method pickers ("card" draws both card networks).
export function PaymentMark({ id, size = 'sm' }) {
  if (id === 'card') {
    return (
      <span className={`pay-strip pay-strip--solo pay-strip--${size}`} role="list" aria-label={CARD.name}>
        <CardChip size={size} />
      </span>
    );
  }
  const brand = BY_ID[id];
  if (!brand) return null;
  return (
    <span className={`pay-strip pay-strip--solo pay-strip--${size}`} role="list" aria-label={brand.name}>
      <Chip brand={brand} />
    </span>
  );
}

// A row of logos. `ids` narrows the strip; the default is every brand we show.
export default function PaymentLogos({ ids, size = 'md', label = 'Accepted payment methods', className = '' }) {
  const list = ids && ids.length ? ids.map((id) => BY_ID[id]).filter(Boolean) : BRANDS;
  return (
    <span
      className={`pay-strip pay-strip--${size}${className ? ` ${className}` : ''}`}
      role="list"
      aria-label={label}
    >
      {list.map((brand) => (
        <Chip key={brand.id} brand={brand} />
      ))}
    </span>
  );
}

// Right-to-left ticker for the hero footer. The same list is rendered twice in
// one track and the track slides by half its width, so the loop is seamless.
// The visible copy is decorative for assistive tech; the outer label names
// every method once.
export function PaymentMarquee({ size = 'md', label, duration = 30, className = '' }) {
  const names = BRANDS.map((brand) => brand.name).join(', ');
  const group = (dup) => (
    <span className={dup ? 'pay-group pay-group--dup' : 'pay-group'} aria-hidden="true">
      {BRANDS.map((brand) => (
        <Chip key={brand.id} brand={brand} plain />
      ))}
    </span>
  );
  return (
    <span
      className={`pay-marquee pay-marquee--${size}${className ? ` ${className}` : ''}`}
      role="img"
      aria-label={label || `Payment methods: ${names}`}
      style={{ '--pay-dur': `${duration}s` }}
    >
      <span className="pay-track">
        {group(false)}
        {group(true)}
      </span>
    </span>
  );
}
