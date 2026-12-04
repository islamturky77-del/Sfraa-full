export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';

// GET /api/nearby — getnearby
// Recent experiences in countries the user follows; falls back to the user's
// nationality country, then to the most recent experiences overall.
// Also returns pulsing country codes (followed countries with new activity).
export async function GET() {
  try {
    const db = getServerClient();
    const me = await getSessionUser().catch(() => null);
    let followed: string[] = [];
    if (me) {
      const { data } = await db.from('country_follows').select('country_code').eq('user_id', me.id);
      followed = ((data ?? []) as { country_code: string }[]).map((r) => r.country_code);
    }
    const codes = [...followed];
    let source: 'followed' | 'nationality' | 'recent' = 'followed';
    if (codes.length === 0 && me?.nationality) {
      codes.push(me.nationality.toUpperCase());
      source = 'nationality';
    }
    let q = db.from('experiences').select('*, users:author_id(id,name,username,avatar_url)').order('created_at', { ascending: false }).limit(10);
    if (codes.length > 0) q = q.in('country_code', codes);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    let experiences = data ?? [];
    if (experiences.length === 0 && codes.length > 0) {
      // Nothing recent in the followed/nationality countries — show the
      // newest experiences overall rather than an empty page.
      const { data: recent } = await db.from('experiences').select('*, users:author_id(id,name,username,avatar_url)').order('created_at', { ascending: false }).limit(10);
      experiences = recent ?? [];
      source = 'recent';
    }
    const pulsing = [...new Set(experiences.map((e) => (e as { country_code: string }).country_code))].slice(0, 9);
    return Response.json({
      ok: true,
      experiences,
      followedCountries: followed,
      pulsingCountryCodes: pulsing,
      source,
      user: me ? { id: me.id, nationality: me.nationality } : null,
    });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'getnearby failed' }, { status: 500 });
  }
}
