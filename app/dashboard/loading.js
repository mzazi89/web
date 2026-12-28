// Instant skeleton: the dashboard reads a few tables, so paint the frame
// immediately instead of leaving the browser on a blank screen.
export default function DashboardLoading() {
  const bar = (w, h = 12) => (
    <div style={{ width: w, height: h, borderRadius: 6, background: 'var(--surface-2, #1b2130)', opacity: 0.7 }} />
  );

  return (
    <div className="container-site" style={{ paddingTop: 24, paddingBottom: 24, maxWidth: 1100 }} aria-busy="true" aria-live="polite">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 22 }}>
        {bar(110, 10)}
        {bar(260, 22)}
        {bar(180, 10)}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {bar(90, 10)}
            {bar(120, 20)}
            {bar(70, 10)}
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {bar(150, 12)}
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            {bar('46%')}
            {bar('18%')}
          </div>
        ))}
      </div>
    </div>
  );
}
