export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';

// GET /api/search?q=… — search countries, cities (country capitals),
// experiences, and travelers by Arabic/English name.
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const q = url.searchParams.get('q')?.trim() ?? '';
    if (!q || q.length < 2) {
      return Response.json({ ok: true, q, countries: [], cities: [], experiences: [], travelers: [] });
    }
    const db = getServerClient();
    const like = `%${q}%`;
    const [countriesRes, experiencesRes, usersRes] = await Promise.all([
      db.from('countries').select('*').or(`name_ar.ilike.${like},name_en.ilike.${like},capital_ar.ilike.${like},capital_en.ilike.${like}`).limit(10),
      db.from('experiences').select('*, users:author_id(id,name,username,avatar_url)').or(`title.ilike.${like},title_en.ilike.${like}`).limit(10),
      db.from('users').select('id,name,username,avatar_url,nationality,role,points').eq('role', 'traveler').or(`name.ilike.${like},username.ilike.${like}`).limit(10),
    ]);
    const countries = (countriesRes.data ?? []) as { code: string; name_ar: string; name_en: string; capital_ar: string | null; capital_en: string | null }[];
    const cities = countries
      .filter((c) => c.capital_ar || c.capital_en)
      .map((c) => ({ country_code: c.code, country_ar: c.name_ar, name_ar: c.capital_ar, name_en: c.capital_en }));
    return Response.json({
      ok: true,
      q,
      countries,
      cities,
      experiences: experiencesRes.data ?? [],
      travelers: usersRes.data ?? [],
    });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'search failed' }, { status: 500 });
  }
}
