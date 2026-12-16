'use client';

import { useEffect } from 'react';

// Lightweight client-error reporting: listens for window 'error' and
// 'unhandledrejection' and POSTs a small, truncated payload to
// /api/client-errors, which only logs it to the server console (visible in
// Vercel logs). No DB, no paid service, no keys.
//
// Guardrails so a broken page can't spam the endpoint:
// - each distinct message is reported once per page load;
// - at most MAX_REPORTS reports per page load;
// - fields are truncated and only the pathname is sent (no query string,
//   which could carry tokens or personal data).
const MAX_REPORTS = 10;

type Report = {
  type: 'error' | 'unhandledrejection';
  message: string;
  stack?: string;
  source?: string;
  line?: number;
  column?: number;
  path: string;
};

function send(report: Report) {
  try {
    const payload = JSON.stringify(report);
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
}

export function ClientErrorReporter() {
  useEffect(() => {
    const seen = new Set<string>();
    let sent = 0;

    const report = (r: Omit<Report, 'path'>) => {
      const message = String(r.message || 'unknown error').slice(0, 500);
      if (sent >= MAX_REPORTS || seen.has(message)) return;
      seen.add(message);
      sent += 1;
      send({
        ...r,
        message,
        stack: r.stack ? String(r.stack).slice(0, 2000) : undefined,
        source: r.source ? String(r.source).slice(0, 300) : undefined,
        path: window.location.pathname,
      });
    };

    const onError = (ev: ErrorEvent) => {
      report({
        type: 'error',
        message: ev.message || String(ev.error ?? 'unknown error'),
        stack: ev.error instanceof Error ? ev.error.stack : undefined,
        source: ev.filename || undefined,
        line: ev.lineno || undefined,
        column: ev.colno || undefined,
      });
    };

    const onRejection = (ev: PromiseRejectionEvent) => {
      const reason: unknown = ev.reason;
      report({
        type: 'unhandledrejection',
        message:
          reason instanceof Error
            ? reason.message
            : typeof reason === 'string'
              ? reason
              : 'unhandled promise rejection',
        stack: reason instanceof Error ? reason.stack : undefined,
      });
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  return null;
}
