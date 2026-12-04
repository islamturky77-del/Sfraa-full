import type { NextRequest } from 'next/server';
import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
import type { CountryRow, PhraseRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function err(msg: string, status = 400) {
  return Response.json({ ok: false, error: msg }, { status });
}

// Best-known mapping from country code to the language label used in the
// phrases library (Arabic name + short code). The library's `language`
// values are matched against both.
const LANGUAGE_BY_COUNTRY: Record<string, { name_ar: string; code: string }> = {
  EG: { name_ar: 'العربية', code: 'ar' },
  MA: { name_ar: 'العربية', code: 'ar' },
  SA: { name_ar: 'العربية', code: 'ar' },
  AE: { name_ar: 'العربية', code: 'ar' },
  FR: { name_ar: 'الفرنسية', code: 'fr' },
  TR: { name_ar: 'التركية', code: 'tr' },
  JP: { name_ar: 'اليابانية', code: 'ja' },
  TH: { name_ar: 'التايلندية', code: 'th' },
  GR: { name_ar: 'اليونانية', code: 'el' },
  MV: { name_ar: 'الديفيهي', code: 'dv' },
  IT: { name_ar: 'الإيطالية', code: 'it' },
  ES: { name_ar: 'الإسبانية', code: 'es' },
  GB: { name_ar: 'الإنجليزية', code: 'en' },
  US: { name_ar: 'الإنجليزية', code: 'en' },
  DE: { name_ar: 'الألمانية', code: 'de' },
};

// GET getcountryphrases?country=XX — top phrases for the country's language;
// if the language is not in the library, return the language name + empty list.
export async function GET(req: NextRequest) {
  try {
    const params = new URL(req.url).searchParams;
    const action = params.get('action') || 'getcountryphrases';
    if (action !== 'getcountryphrases') return err('إجراء غير معروف');
    const countryCode = (params.get('country') || '').toUpperCase().slice(0, 2);
    if (!countryCode) return err('حدّد الدولة (?country=XX)');
    const db = getServerClient();
    const { data: country } = await db.from('countries').select('*').eq('code', countryCode).maybeSingle();
    if (!country) return err('الدولة غير موجودة', 404);
    const c = country as CountryRow;
    const known = LANGUAGE_BY_COUNTRY[countryCode];
    // Prefer the country's own recorded languages, then the known mapping.
    const recorded = (c.languages ?? []).filter(Boolean);
    const languageName = known?.name_ar ?? recorded[0] ?? null;
    const candidates = new Set<string>();
    if (known) {
      candidates.add(known.name_ar);
      candidates.add(known.code);
    }
    for (const l of recorded) candidates.add(l);
    let phrases: PhraseRow[] = [];
    if (candidates.size > 0) {
      const { data } = await db
        .from('phrases')
        .select('*')
        .in('language', [...candidates])
        .order('votes', { ascending: false })
        .limit(30);
      phrases = (data ?? []) as PhraseRow[];
    }
    const me = await getSessionUser();
    let myVotes = new Set<string>();
    if (me && phrases.length > 0) {
      const { data: v } = await db.from('phrase_votes').select('phrase_id').eq('user_id', me.id).in('phrase_id', phrases.map((p) => p.id));
      myVotes = new Set(((v ?? []) as { phrase_id: string }[]).map((x) => x.phrase_id));
    }
    return Response.json({
      ok: true,
      country: { code: c.code, name_ar: c.name_ar, name_en: c.name_en },
      language: languageName,
      language_in_library: phrases.length > 0,
      phrases: phrases.map((p) => ({ ...p, my_voted: myVotes.has(p.id) })),
    });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'خطأ غير متوقع', 500);
  }
}
