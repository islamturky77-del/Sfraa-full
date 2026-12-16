// Global loading UI (App Router Suspense fallback): shown while a route
// segment loads. Arabic, app identity (purple/gold), skeleton bars plus a
// spinner. Self-contained inline styles so it renders instantly without
// waiting on any data or client JS.
export default function Loading() {
  return (
    <main
      className="container"
      aria-busy="true"
      aria-label="جارٍ التحميل…"
      style={{ paddingTop: '2.5rem', textAlign: 'center' }}
    >
      <style>{`
        @keyframes sfraa-spin { to { transform: rotate(360deg); } }
        @keyframes sfraa-pulse { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }
        .sfraa-spinner {
          width: 52px; height: 52px; margin: 0 auto;
          border-radius: 50%;
          border: 5px solid var(--purple-light);
          border-top-color: var(--gold);
          border-right-color: var(--purple);
          animation: sfraa-spin 0.9s linear infinite;
        }
        .sfraa-skel {
          height: 1rem; border-radius: 999px; margin: 0.8rem auto;
          background: linear-gradient(90deg, var(--purple-light), #ffffff, var(--purple-light));
          animation: sfraa-pulse 1.4s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .sfraa-spinner, .sfraa-skel { animation: none; }
        }
      `}</style>
      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--purple-dark)' }}>
        sfraa <span style={{ color: 'var(--gold)' }}>سفرة</span>
      </div>
      <div className="sfraa-spinner" style={{ marginTop: '1.5rem' }} aria-hidden="true" />
      <p style={{ fontWeight: 700, marginTop: '1rem' }}>جارٍ التحميل…</p>
      <p className="muted">لحظات ونجهّز لك تجارب سفر حقيقية ✈️</p>
      <div aria-hidden="true" style={{ maxWidth: '34rem', margin: '1.5rem auto 0' }}>
        <div className="sfraa-skel" style={{ width: '85%', height: '7rem', borderRadius: '1rem' }} />
        <div className="sfraa-skel" style={{ width: '60%' }} />
        <div className="sfraa-skel" style={{ width: '75%' }} />
        <div className="sfraa-skel" style={{ width: '45%' }} />
      </div>
    </main>
  );
}
