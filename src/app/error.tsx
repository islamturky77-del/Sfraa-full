'use client';

import { useEffect } from 'react';
import Link from 'next/link';

// Global error boundary (App Router): catches render/runtime errors in a
// route segment and offers a retry instead of a blank/crashed page.
// The error is also reported to /api/client-errors (server console log
// only) so failures are visible in Vercel logs; reporting is best-effort
// and never blocks the UI.
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[sfraa] route error:', error);
    try {
      const payload = JSON.stringify({
        type: 'route-error',
        message: String(error?.message ?? 'unknown error').slice(0, 500),
        stack: String(error?.stack ?? '').slice(0, 2000),
        digest: error?.digest ?? null,
        path: window.location.pathname,
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/client-errors', new Blob([payload], { type: 'application/json' }));
      } else {
        fetch('/api/client-errors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => undefined);
      }
    } catch {
      /* reporting must never throw */
    }
  }, [error]);

  return (
    <main className="container" style={{ paddingTop: '2.5rem', textAlign: 'center' }}>
      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--purple-dark)' }}>
        sfraa <span style={{ color: 'var(--gold)' }}>سفرة</span>
      </div>
      <div
        className="card"
        role="alert"
        style={{
          maxWidth: '32rem',
          margin: '1.5rem auto 0',
          padding: '2rem 1.25rem',
          background: 'linear-gradient(180deg, #ffffff, var(--purple-light))',
        }}
      >
        <div aria-hidden="true" style={{ fontSize: '2.6rem', lineHeight: 1.2 }}>
          🧳
        </div>
        <h1 style={{ margin: '0.5rem 0 0.25rem', color: 'var(--purple-dark)', fontSize: '1.5rem' }}>
          عذرًا، حدث خطأ غير متوقع
        </h1>
        <p className="muted" style={{ margin: '0 auto', maxWidth: '26rem' }}>
          تعثّرت الرحلة لحظة في هذه الصفحة. جرّب مرة أخرى، وإن استمرت المشكلة عد إلى الصفحة
          الرئيسية وكمّل استكشافك من هناك.
        </p>
        <div
          style={{
            display: 'flex',
            gap: '0.75rem',
            justifyContent: 'center',
            flexWrap: 'wrap',
            marginTop: '1.25rem',
          }}
        >
          <button type="button" className="btn btn-gold" onClick={() => reset()}>
            🔄 حاول مرة أخرى
          </button>
          <Link href="/" className="btn btn-ghost">
            🏠 الصفحة الرئيسية
          </Link>
        </div>
        {error?.digest && (
          <p className="muted" style={{ marginTop: '1rem', fontSize: '0.8rem' }} dir="ltr">
            ref: {error.digest}
          </p>
        )}
      </div>
    </main>
  );
}
