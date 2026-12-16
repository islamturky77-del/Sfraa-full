export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// POST /api/client-errors — sink for browser error reports from
// src/components/ClientErrorReporter.tsx and src/app/error.tsx.
// Deliberately minimal: the report is only written to the server console
// (visible in Vercel function logs). No DB, no paid error service.
//
// Abuse guardrails:
// - body size cap (16 KB) — reports are small by construction;
// - per-IP rate limit (30/min) with a bounded in-memory map. In-memory
//   state is per serverless instance, so this is a best-effort brake on
//   floods, not a hard guarantee — enough for a log-only endpoint;
// - every field is type-checked and truncated before logging, and the
//   raw IP is used only as the rate-limit key, never logged.

const MAX_BODY_BYTES = 16 * 1024;
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 60_000;
const MAX_TRACKED_IPS = 5_000;

const hits = new Map<string, { count: number; windowStart: number }>();

function rateLimited(ip: string, now: number): boolean {
  const entry = hits.get(ip);
  if (!entry || now - entry.windowStart >= RATE_WINDOW_MS) {
    if (hits.size >= MAX_TRACKED_IPS) {
      // Bound memory: drop expired windows, then oldest entries if needed.
      for (const [key, value] of hits) {
        if (now - value.windowStart >= RATE_WINDOW_MS) hits.delete(key);
      }
      while (hits.size >= MAX_TRACKED_IPS) {
        const oldest = hits.keys().next().value;
        if (oldest === undefined) break;
        hits.delete(oldest);
      }
    }
    hits.set(ip, { count: 1, windowStart: now });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

function str(value: unknown, max: number): string | undefined {
  return typeof value === 'string' && value ? value.slice(0, max) : undefined;
}

function num(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export async function POST(req: Request) {
  const declaredLength = Number(req.headers.get('content-length') ?? 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return Response.json({ ok: false, error: 'payload too large' }, { status: 413 });
  }

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    'unknown';
  if (rateLimited(ip, Date.now())) {
    return Response.json({ ok: false, error: 'rate limited' }, { status: 429 });
  }

  let body: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) {
      return Response.json({ ok: false, error: 'payload too large' }, { status: 413 });
    }
    body = JSON.parse(text);
  } catch {
    return Response.json({ ok: false, error: 'invalid JSON' }, { status: 400 });
  }

  const r = (body ?? {}) as Record<string, unknown>;
  const report = {
    type: str(r.type, 40) ?? 'error',
    message: str(r.message, 500) ?? 'unknown error',
    stack: str(r.stack, 2000),
    source: str(r.source, 300),
    line: num(r.line),
    column: num(r.column),
    digest: str(r.digest, 100),
    // Pathname only by construction on the client; strip any query/hash
    // defensively so tokens never land in logs.
    path: str(r.path, 300)?.split(/[?#]/)[0],
    userAgent: str(req.headers.get('user-agent') ?? undefined, 200),
    at: new Date().toISOString(),
  };

  console.error('[client-error]', JSON.stringify(report));
  return Response.json({ ok: true }, { status: 202 });
}
