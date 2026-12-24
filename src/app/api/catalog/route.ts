export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import { getSessionUser, publicUser } from '@/lib/auth';
import type { CountryRow, ExperienceRow, UserRow } from '@/lib/types';

// GET /api/catalog — getcatalog
// All countries with experience counts, featured experiences, top travelers,
// platform stats (totalViews is the real sum of views_count; the seed target
// is 12,639), plus the signed-in user when a session exists.
export async function GET() {
  try {
    const db = getServerClient();
    const [countriesRes, experiencesRes, usersRes] = await Promise.all([
      db.from('countries').select('*').order('name_ar', { ascending: true }),
      db.from('experiences').select('*').order('views_count', { ascending: false }),
      // Public endpoint: fetch only fields safe to expose (never email,
      // referral_code, is_admin, points or password_hash).
      db.from('users').select('id, name, username, avatar_url, role, is_verified, points'),
    ]);
    if (countriesRes.error) throw new Error(countriesRes.error.message);
    if (experiencesRes.error) throw new Error(experiencesRes.error.message);

    const countries = (countriesRes.data ?? []) as CountryRow[];
    const experiences = (experiencesRes.data ?? []) as ExperienceRow[];
    const users = (usersRes.data ?? []) as Pick<UserRow, 'id' | 'name' | 'username' | 'avatar_url' | 'role' | 'is_verified' | 'points'>[];

    const counts = new Map<string, number>();
    for (const e of experiences) counts.set(e.country_code, (counts.get(e.country_code) ?? 0) + 1);
    const countriesWithCounts = countries.map((c) => ({
      ...c,
      experience_count: counts.get(c.code) ?? 0,
    }));

    const totalViews = experiences.reduce((s, e) => s + (e.views_count ?? 0), 0);
    const authorById = new Map(users.map((u) => [u.id, u]));
    const featured = experiences.slice(0, 8).map((e) => ({
      ...e,
      author: authorById.get(e.author_id)
        ? { id: e.author_id, name: authorById.get(e.author_id)!.name, username: authorById.get(e.author_id)!.username, avatar_url: authorById.get(e.author_id)!.avatar_url }
        : null,
    }));

    // Top travelers: most experiences first, then most points.
    const expByAuthor = new Map<string, number>();
    for (const e of experiences) expByAuthor.set(e.author_id, (expByAuthor.get(e.author_id) ?? 0) + 1);
    const topTravelers = users
      .filter((u) => u.role === 'traveler')
      .map((u) => ({
        id: u.id,
        name: u.name,
        username: u.username,
        avatar_url: u.avatar_url,
        is_verified: u.is_verified,
        experience_count: expByAuthor.get(u.id) ?? 0,
        _points: u.points,
      }))
      .sort((a, b) => b.experience_count - a.experience_count || b._points - a._points)
      .slice(0, 6)
      .map(({ _points: _p, ...u }) => u);

    const stats = {
      countries: countries.length,
      countriesWithExperiences: countriesWithCounts.filter((c) => c.experience_count > 0).length,
      experiences: experiences.length,
      travelers: users.filter((u) => u.role === 'traveler').length,
      totalViews,
    };

    const me = await getSessionUser().catch(() => null);
    return Response.json({
      ok: true,
      countries: countriesWithCounts,
      featured,
      topTravelers,
      stats,
      user: me ? publicUser(me) : null,
    });
  } catch (err) {
    console.error('catalog failed', err);
    return Response.json({ ok: false, error: 'تعذّر تحميل البيانات' }, { status: 500 });
  }
}
