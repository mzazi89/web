import Button from '../../components/ui/Button';
import '../design-system.css';

// MZAZI TECH INC — living styleguide.
//
// Stage 2 of the redesign ships here first: every control the site will use,
// visible in one place, so the system can be reviewed before a single customer
// page is touched. Not linked from navigation, not indexed.

export const metadata = {
  title: 'Design system',
  robots: { index: false, follow: false },
};

const SWATCHES = [
  ['Background', '--mz-bg', '#080D18'],
  ['Deep black', '--mz-bg-deep', '#05080F'],
  ['Surface', '--mz-surface', '#0D1524'],
  ['Surface 2', '--mz-surface-2', '#101827'],
  ['Primary', '--mz-primary', '#2563EB'],
  ['Primary bright', '--mz-primary-bright', '#3B82F6'],
  ['Primary light', '--mz-primary-light', '#60A5FA'],
  ['Border', '--mz-border', '#263449'],
  ['Text', '--mz-text', '#FFFFFF'],
  ['Text 2', '--mz-text-2', '#94A3B8'],
  ['Muted', '--mz-muted', '#64748B'],
  ['Success', '--mz-success', '#22C55E'],
  ['Warning', '--mz-warning', '#F59E0B'],
  ['Danger', '--mz-danger', '#EF4444'],
];

const S = {
  page: {
    minHeight: '100dvh',
    background: 'var(--mz-bg)',
    color: 'var(--mz-text)',
    padding: '40px 20px 96px',
    fontFamily: 'inherit',
  },
  wrap: { maxWidth: 980, margin: '0 auto', display: 'grid', gap: 40 },
  h1: { fontSize: 'clamp(1.6rem, 4vw, 2.25rem)', margin: 0, letterSpacing: '-0.02em' },
  lead: { color: 'var(--mz-text-2)', margin: 0, maxWidth: '62ch', lineHeight: 1.6 },
  h2: { fontSize: '1rem', margin: 0, color: 'var(--mz-text)', letterSpacing: '-0.01em' },
  section: { display: 'grid', gap: 16 },
  row: { display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 },
  swatch: { borderRadius: 10, border: '1px solid var(--mz-border)', overflow: 'hidden', background: 'var(--mz-surface)' },
  chip: { height: 56, borderBottom: '1px solid var(--mz-border-soft)' },
  chipMeta: { padding: '8px 10px', display: 'grid', gap: 2 },
  chipName: { fontSize: '0.75rem', color: 'var(--mz-text)' },
  chipHex: { fontSize: '0.6875rem', color: 'var(--mz-muted)', fontFamily: 'ui-monospace, monospace' },
  note: { fontSize: '0.75rem', color: 'var(--mz-muted)', margin: 0 },
};

export default function StyleguidePage() {
  return (
    <main style={S.page} data-theme="dark">
      <div style={S.wrap}>
        <header style={{ display: 'grid', gap: 10 }}>
          <h1 style={S.h1}>MZAZI TECH INC — design system</h1>
          <p style={S.lead}>
            Stage 2 of the redesign. Additive layer, namespaced <code>mz-</code>, adopted page by
            page. Nothing on this page is wired to production data yet.
          </p>
        </header>

        <section style={S.section}>
          <h2 style={S.h2}>Colour tokens</h2>
          <div style={S.grid}>
            {SWATCHES.map(([name, token, hex]) => (
              <div key={token} style={S.swatch}>
                <div style={{ ...S.chip, background: `var(${token})` }} />
                <div style={S.chipMeta}>
                  <span style={S.chipName}>{name}</span>
                  <span style={S.chipHex}>{hex}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={S.section}>
          <h2 style={S.h2}>Buttons — variants</h2>
          <div style={S.row}>
            <Button>Get started</Button>
            <Button variant="secondary">View products</Button>
            <Button variant="success">Confirm payment</Button>
            <Button variant="danger">Cancel subscription</Button>
            <Button variant="ghost">Back</Button>
          </div>
          <p style={S.note}>Primary 44px, radius 10px, semibold — the same metrics on every page.</p>
        </section>

        <section style={S.section}>
          <h2 style={S.h2}>Buttons — sizes</h2>
          <div style={S.row}>
            <Button size="sm">Small</Button>
            <Button>Medium</Button>
            <Button size="lg">Large</Button>
          </div>
        </section>

        <section style={S.section}>
          <h2 style={S.h2}>Buttons — states</h2>
          <div style={S.row}>
            <Button>Default</Button>
            <Button disabled>Disabled</Button>
            <Button loading>Saving</Button>
            <Button variant="secondary" loading>
              Secondary loading
            </Button>
            <Button variant="ghost" loading>
              Ghost loading
            </Button>
          </div>
          <p style={S.note}>
            Loading keeps the label&rsquo;s width so the button cannot collapse under a thumb mid
            submit, and disables itself to stop double posts.
          </p>
        </section>

        <section style={S.section}>
          <h2 style={S.h2}>Buttons — block</h2>
          <div style={{ display: 'grid', gap: 10, maxWidth: 420 }}>
            <Button block>Continue</Button>
            <Button block variant="secondary" href="/products">
              Explore products
            </Button>
          </div>
        </section>

        <section style={S.section}>
          <h2 style={S.h2}>Badges</h2>
          <div style={S.row}>
            <span className="mz-badge">Neutral</span>
            <span className="mz-badge mz-badge--info">Active</span>
            <span className="mz-badge mz-badge--success">Paid</span>
            <span className="mz-badge mz-badge--warning">Pending</span>
            <span className="mz-badge mz-badge--danger">Failed</span>
          </div>
        </section>

        <section style={S.section}>
          <h2 style={S.h2}>Form fields</h2>
          <div style={{ display: 'grid', gap: 16, maxWidth: 420 }}>
            <label className="mz-field">
              <span className="mz-label">Email address</span>
              <input className="mz-input" placeholder="you@example.com" />
              <span className="mz-hint">We use this for receipts and service notices.</span>
            </label>
            <label className="mz-field">
              <span className="mz-label">Phone</span>
              <input className="mz-input" defaultValue="0712" aria-invalid="true" />
              <span className="mz-error">Enter the 9 digits after +254.</span>
            </label>
          </div>
        </section>

        <section style={S.section}>
          <h2 style={S.h2}>Surface</h2>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <div className="mz-card">
              <h3 style={{ margin: '0 0 6px', fontSize: '0.9375rem' }}>Card</h3>
              <p style={{ margin: 0, color: 'var(--mz-text-2)', fontSize: '0.875rem' }}>
                Base surface, 1px border, 12px radius.
              </p>
            </div>
            <div className="mz-card mz-card--raised">
              <h3 style={{ margin: '0 0 6px', fontSize: '0.9375rem' }}>Raised card</h3>
              <p style={{ margin: 0, color: 'var(--mz-text-2)', fontSize: '0.875rem' }}>
                One step lighter, for content that sits above the page.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
