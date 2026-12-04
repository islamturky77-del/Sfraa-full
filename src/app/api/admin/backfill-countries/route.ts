export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getServerClient } from '@/lib/supabase';
import { requireUser } from '@/lib/auth';

// POST /api/admin/backfill-countries — backfillcountries (admin only)
// Inserts missing countries from src/data/countries.ts (DB batch owned file:
// export const COUNTRIES: { code, name_ar, name_en, lat, lng, region }[]).
// Idempotent: existing codes are skipped, never overwritten.
// NOTE: the file is read and parsed as text (not imported) so this route
// still typechecks when the DB batch has not created it yet; when it is
// missing the handler returns a clear 503 instead of crashing.
export async function POST() {
  try {
    const me = await requireUser();
    if (!me.is_admin) return Response.json({ ok: false, error: 'للمشرفين فقط' }, { status: 403 });

    let source: string;
    try {
      source = await readFile(join(process.cwd(), 'src', 'data', 'countries.ts'), 'utf8');
    } catch {
      return Response.json({ ok: false, error: 'ملف src/data/countries.ts غير موجود بعد — أنشئه فريق قاعدة البيانات أولاً' }, { status: 503 });
    }
    const entries: { code: string; name_ar: string; name_en: string; lat: number | null; lng: number | null; region: string | null }[] = [];
    const blockRe = /\{\s*code:\s*['"]([A-Z]{2})['"][^}]*\}/g;
    const strField = (block: string, key: string): string | null => {
      const m = block.match(new RegExp(`${key}:\\s*['"]([^'"]*)['"]`));
      return m ? m[1] : null;
    };
    const numField = (block: string, key: string): number | null => {
      const m = block.match(new RegExp(`${key}:\\s*(-?\\d+(?:\\.\\d+)?)`));
      return m ? Number(m[1]) : null;
    };
    for (const m of source.matchAll(blockRe)) {
      const block = m[0];
      const nameAr = strField(block, 'name_ar');
      const nameEn = strField(block, 'name_en');
      if (!nameAr || !nameEn) continue;
      entries.push({
        code: m[1],
        name_ar: nameAr,
        name_en: nameEn,
        lat: numField(block, 'lat'),
        lng: numField(block, 'lng'),
        region: strField(block, 'region'),
      });
    }
    if (entries.length === 0) {
      return Response.json({ ok: false, error: 'لم يتم العثور على أي دولة في src/data/countries.ts — تحقق من شكل التصدير COUNTRIES' }, { status: 500 });
    }

    const db = getServerClient();
    const { data: existing } = await db.from('countries').select('code');
    const have = new Set(((existing ?? []) as { code: string }[]).map((r) => r.code));
    const missing = entries.filter((e) => !have.has(e.code));
    let inserted = 0;
    if (missing.length > 0) {
      const { error } = await db.from('countries').insert(missing);
      if (error) throw new Error(error.message);
      inserted = missing.length;
    }
    return Response.json({ ok: true, total_in_file: entries.length, already_present: entries.length - missing.length, inserted });
  } catch (err) {
    if (err instanceof Error && err.message === 'UNAUTHENTICATED') {
      return Response.json({ ok: false, error: 'سجّل الدخول أولاً' }, { status: 401 });
    }
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'backfillcountries failed' }, { status: 500 });
  }
}
