'use client';

import { useEffect } from 'react';
import { BrandErrorState } from '@/components/BrandStates';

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
    <main className="container">
      <BrandErrorState onRetry={() => reset()} digest={error?.digest} />
    </main>
  );
}
