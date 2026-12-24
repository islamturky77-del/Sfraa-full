import { getServerClient } from '@/lib/supabase';
import type { CountryRow, ExperienceRow, UserRow } from '@/lib/types';

// Direct catalog read for the home page — the same queries and data shape
// as GET /api/catalog (src/app/api/catalog/route.ts), but read straight
// from the database instead of self-fetching the route over HTTP from a
// Server Component (an extra serverless hop + cold start on every home
// render, which showed "جارٍ التحميل…" with 0 counts for ~8s). The API
// route itself is untouched and keeps serving the same contract.
export interface CatalogData {
  countries: (CountryRow & { experience_count: number })[];
  featured: (ExperienceRow & {
    author: { id: string; name: string; username: string; avatar_url: string | null } | null;
  })[];
  stats: {
    countries: number;
    countriesWithExperiences: number;
    experiences: number;
    travelers: number;
    totalViews: number;
  };
}

export async function getCatalogData(): Promise<CatalogData> {
  const db = getServerClient();
  const [countriesRes, experiencesRes, usersRes] = await Promise.all([
    db.from('countries').select('*').order('name_ar', { ascending: true }),
    db.from('experiences').select('*').order('views_count', { ascending: false }),
    // Server-side home read: only public author fields + role for stats.
    db.from('users').select('id, name, username, avatar_url, role'),
  ]);
  if (countriesRes.error) throw new Error(countriesRes.error.message);
  if (experiencesRes.error) throw new Error(experiencesRes.error.message);

  const countries = (countriesRes.data ?? []) as CountryRow[];
  const experiences = (experiencesRes.data ?? []) as ExperienceRow[];
  const users = (usersRes.data ?? []) as Pick<UserRow, 'id' | 'name' | 'username' | 'avatar_url' | 'role'>[];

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

  const stats = {
    countries: countries.length,
    countriesWithExperiences: countriesWithCounts.filter((c) => c.experience_count > 0).length,
    experiences: experiences.length,
    travelers: users.filter((u) => u.role === 'traveler').length,
    totalViews,
  };

  return { countries: countriesWithCounts, featured, stats };
}
