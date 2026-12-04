export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';

// GET /api/trending — gettrending
// Computed from real DB windows, with honest fallbacks when a window is empty:
//   mostViewedExperience — highest views_count
//   mostTalkedCountry    — country with the most comments on its experiences
//   mostTippedTraveler   — top tip/gift recipient from earnings_ledger
export async function GET() {
  try {
    const db = getServerClient();
    const [expsRes, commentsRes, ledgerRes, countriesRes] = await Promise.all([
      db.from('experiences').select('*, users:author_id(id,name,username,avatar_url)').order('views_count', { ascending: false }).limit(1),
      db.from('comments').select('experience_id'),
      db.from('earnings_ledger').select('user_id,kind,amount_cents'),
      db.from('countries').select('code,name_ar,name_en'),
    ]);
    const mostViewed = (expsRes.data ?? [])[0] ?? null;

    // Most-talked country: comments → experience → country.
    let mostTalkedCountry: { code: string; name_ar: string; name_en: string; comments: number } | null = null;
    const commentRows = (commentsRes.data ?? []) as { experience_id: string }[];
    if (commentRows.length > 0) {
      const { data: allExps } = await db.from('experiences').select('id,country_code');
      const countryOf = new Map(((allExps ?? []) as { id: string; country_code: string }[]).map((e) => [e.id, e.country_code]));
      const byCountry = new Map<string, number>();
      for (const c of commentRows) {
        const code = countryOf.get(c.experience_id);
        if (code) byCountry.set(code, (byCountry.get(code) ?? 0) + 1);
      }
      const top = [...byCountry.entries()].sort((a, b) => b[1] - a[1])[0];
      if (top) {
        const row = ((countriesRes.data ?? []) as { code: string; name_ar: string; name_en: string }[]).find((c) => c.code === top[0]);
        if (row) mostTalkedCountry = { ...row, comments: top[1] };
      }
    }

    // Most-tipped traveler: tips/gifts in the ledger (test mode — no real money).
    let mostTipped: { user_id: string; name: string; username: string; avatar_url: string | null; total_cents: number } | null = null;
    const ledger = (ledgerRes.data ?? []) as { user_id: string; kind: string; amount_cents: number }[];
    const tips = ledger.filter((l) => /tip|gift/i.test(l.kind) && l.amount_cents > 0);
    if (tips.length > 0) {
      const totals = new Map<string, number>();
      for (const t of tips) totals.set(t.user_id, (totals.get(t.user_id) ?? 0) + t.amount_cents);
      const top = [...totals.entries()].sort((a, b) => b[1] - a[1])[0];
      const { data: user } = await db.from('users').select('id,name,username,avatar_url').eq('id', top[0]).maybeSingle();
      if (user) mostTipped = { user_id: top[0], name: (user as { name: string }).name, username: (user as { username: string }).username, avatar_url: (user as { avatar_url: string | null }).avatar_url, total_cents: top[1] };
    }
    // Honest fallback for the tipped slot when nobody has been tipped yet:
    // the most-viewed experience's author, labelled as a fallback.
    let mostTippedFallback = false;
    if (!mostTipped && mostViewed) {
      const author = (mostViewed as { users: { id: string; name: string; username: string; avatar_url: string | null } | null }).users;
      if (author) {
        mostTipped = { user_id: author.id, name: author.name, username: author.username, avatar_url: author.avatar_url, total_cents: 0 };
        mostTippedFallback = true;
      }
    }

    return Response.json({
      ok: true,
      mostViewedExperience: mostViewed,
      mostTalkedCountry,
      mostTippedTraveler: mostTipped,
      fallbacks: {
        mostTalkedCountry: mostTalkedCountry === null,
        mostTippedTraveler: mostTippedFallback,
      },
      note: 'الترندات محسوبة من بيانات المنصة الفعلية؛ الخانات الفارغة تعني عدم وجود بيانات كافية بعد (وضع تجريبي).',
    });
  } catch (err) {
    return Response.json({ ok: false, error: err instanceof Error ? err.message : 'gettrending failed' }, { status: 500 });
  }
}
