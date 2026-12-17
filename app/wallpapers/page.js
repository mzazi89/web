import Link from 'next/link';
import { Icons } from '@/components/ui';

export const metadata = {
  title: 'Wallpapers',
  description:
    'Free wallpapers from MZAZI TECH INC — Nairobi at dusk, fibre lights, the workspace at night and other photographs used across the site. WebP, no watermark.',
  alternates: { canonical: 'https://www.mzazi.shop/wallpapers' },
};

// The same files that sit behind the site's sections. Served straight from
// /public/images, so a download is one small WebP and nothing is re-encoded.
const WALLPAPERS = [
  {
    file: 'nairobi-dusk.webp',
    title: 'Nairobi at dusk',
    note: '1920 × 1280 · desktop',
    alt: "Nairobi's skyline at dusk, viewed from above the city centre",
  },
  {
    file: 'nairobi-aerial.webp',
    title: 'Nairobi from the air',
    note: '1600 × 1000 · desktop',
    alt: 'Aerial view of Nairobi city centre and the expressway at sunset',
  },
  {
    file: 'fiber-blue.webp',
    title: 'Fibre, lit',
    note: '1400 × 933 · desktop',
    alt: 'Bundles of fibre optic strands glowing blue against black',
  },
  {
    file: 'light-tunnel.webp',
    title: 'Blue tunnel',
    note: '1200 × 1800 · phone',
    alt: 'Blue light streaks radiating down a dark tunnel',
  },
  {
    file: 'workspace-night.webp',
    title: 'The desk at night',
    note: '1200 × 1499 · phone',
    alt: 'A laptop and desk lamp glowing in a dark room at night',
  },
  {
    file: 'server-aisle.webp',
    title: 'Server aisle',
    note: '1400 × 933 · desktop',
    alt: 'Rows of server cabinets along a data centre aisle',
  },
  {
    file: 'code-screen.webp',
    title: 'Editor glare',
    note: '1400 × 934 · desktop',
    alt: 'A laptop screen filled with code in a dim room',
  },
  {
    file: 'phone-night.webp',
    title: 'After hours',
    note: '1400 × 788 · desktop',
    alt: 'A hand holding a phone, lit by the screen in a dark room',
  },
];

export default function WallpapersPage() {
  return (
    <>
      <section className="wp-head">
        <div className="corp-wrap">
          <span className="eyebrow">Wallpapers</span>
          <h1>Photos from the site, yours to keep.</h1>
          <p>
            We picked a handful of photographs for the backgrounds on this site — Nairobi at
            dusk, fibre in the dark, a desk lamp at 2am. They are free to download for your
            own laptop or phone. No watermark, no form.
          </p>
          <div className="wp-note">
            <span>WebP format</span>
            <span>Free for personal use · Pexels License</span>
            <span>{WALLPAPERS.length} wallpapers</span>
          </div>
        </div>
      </section>

      <div className="corp-wrap">
        <div className="wp-grid">
          {WALLPAPERS.map((w) => (
            <article className="wp-card" key={w.file}>
              <a className="wp-card-img" href={`/images/${w.file}`} download={w.file} aria-label={`Download ${w.title}`}>
                <img
                  src={`/images/${w.file}`}
                  alt={w.alt}
                  loading="lazy"
                  decoding="async"
                  width="1400"
                  height="900"
                />
              </a>
              <div className="wp-card-body">
                <div>
                  <strong>{w.title}</strong>
                  <small>{w.note}</small>
                </div>
                <a className="wp-dl" href={`/images/${w.file}`} download={w.file}>
                  <Icons.Download size={14} /> Save
                </a>
              </div>
            </article>
          ))}
        </div>

        <div className="wp-foot">
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--muted)' }}>
            Photographs are illustrative and licensed under the{' '}
            <a
              href="https://www.pexels.com/license/"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--brand-bright)', textDecoration: 'none' }}
            >
              Pexels License
            </a>
            . Looking for something specific? <Link href="/contact" style={{ color: 'var(--brand-bright)', textDecoration: 'none' }}>Tell us</Link> and we may add it next.
          </p>
        </div>
      </div>
    </>
  );
}
