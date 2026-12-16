// In-app notifications (phase 8) — server-only helpers.
//
// The `notifications` table is defined in supabase/schema.sql, but a live
// database built before it (or without running
// supabase/migrations/20261217_notifications.sql) may not have it yet.
// Every helper here is therefore best-effort: it never throws, so a missing
// table can never break commenting, publishing, or opening the center.
import type { SupabaseClient } from '@supabase/supabase-js';

export interface NotifyInput {
  userId: string;
  kind: string;
  title: string;
  body?: string | null;
  refId?: string | null;
}

interface PgErrorLike {
  code?: string;
  message?: string;
}

/** True when the error means the notifications table does not exist (yet). */
export function isMissingNotificationsTable(error: PgErrorLike | null | undefined): boolean {
  if (!error) return false;
  // 42P01 = undefined_table (Postgres); PGRST205 = table not in PostgREST
  // schema cache; PGRST204 = column not in schema cache.
  if (error.code === '42P01' || error.code === 'PGRST205' || error.code === 'PGRST204') return true;
  const msg = (error.message ?? '').toLowerCase();
  return (
    msg.includes('notifications') &&
    (msg.includes('does not exist') || msg.includes('could not find') || msg.includes('schema cache'))
  );
}

/** Insert one notification. Returns false (never throws) on any failure. */
export async function notifyUser(db: SupabaseClient, input: NotifyInput): Promise<boolean> {
  try {
    if (!input.userId || !input.title) return false;
    const { error } = await db.from('notifications').insert({
      user_id: input.userId,
      kind: input.kind,
      title: input.title.slice(0, 200),
      body: input.body ? input.body.slice(0, 500) : null,
      ref_id: input.refId ?? null,
      is_read: false,
    });
    return !error;
  } catch {
    return false;
  }
}

/** Monday (UTC) of the current week, YYYY-MM-DD — same rule as challenges API. */
export function weekStartUtc(d = new Date()): string {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const diff = (x.getUTCDay() + 6) % 7;
  x.setUTCDate(x.getUTCDate() - diff);
  return x.toISOString().slice(0, 10);
}

/**
 * Notify everyone who follows the experience's country (except its author)
 * that a new experience was published there. Called at publish time;
 * syncDerivedNotifications() below backfills anything missed, and dedupes
 * on (kind, ref_id) so the two paths never double-notify.
 */
export async function notifyCountryFollowers(
  db: SupabaseClient,
  exp: { id: string; author_id: string; country_code: string; title: string },
  authorName: string,
): Promise<number> {
  try {
    const { data: follows, error } = await db
      .from('country_follows')
      .select('user_id')
      .eq('country_code', exp.country_code)
      .neq('user_id', exp.author_id)
      .limit(1000);
    if (error || !follows || follows.length === 0) return 0;
    const { data: country } = await db
      .from('countries')
      .select('name_ar')
      .eq('code', exp.country_code)
      .maybeSingle();
    const countryName = (country as { name_ar?: string } | null)?.name_ar ?? exp.country_code;
    const rows = (follows as { user_id: string }[]).map((f) => ({
      user_id: f.user_id,
      kind: 'country_experience',
      title: `تجربة جديدة في ${countryName}`,
      body: `${authorName}: ${exp.title}`.slice(0, 500),
      ref_id: exp.id,
      is_read: false,
    }));
    const { error: insertError } = await db.from('notifications').insert(rows);
    return insertError ? 0 : rows.length;
  } catch {
    return 0;
  }
}

/**
 * Lazily materialize derived notifications for one user when they open the
 * center (or fetch the list):
 *  - weekly_challenge: the current week's open challenge, once per challenge.
 *  - country_experience: experiences published in followed countries after
 *    the follow started (last 14 days, capped), once per experience.
 * Existing rows are checked first, so repeated calls insert nothing new.
 * Best-effort: any failure (including a missing table) is swallowed.
 */
export async function syncDerivedNotifications(db: SupabaseClient, userId: string): Promise<void> {
  try {
    await syncWeeklyChallenge(db, userId);
  } catch {
    /* best-effort */
  }
  try {
    await syncCountryExperiences(db, userId);
  } catch {
    /* best-effort */
  }
}

async function syncWeeklyChallenge(db: SupabaseClient, userId: string): Promise<void> {
  const { data: challenge, error } = await db
    .from('challenges')
    .select('id,title,week_start')
    .eq('week_start', weekStartUtc())
    .eq('status', 'open')
    .maybeSingle();
  if (error || !challenge) return;
  const ch = challenge as { id: string; title: string };
  const { data: existing, error: existingError } = await db
    .from('notifications')
    .select('id')
    .eq('user_id', userId)
    .eq('kind', 'weekly_challenge')
    .eq('ref_id', ch.id)
    .limit(1);
  if (existingError || (existing && existing.length > 0)) return;
  await notifyUser(db, {
    userId,
    kind: 'weekly_challenge',
    title: '🏆 تحدي الأسبوع بدأ',
    body: ch.title,
    refId: ch.id,
  });
}

async function syncCountryExperiences(db: SupabaseClient, userId: string): Promise<void> {
  const { data: follows, error } = await db
    .from('country_follows')
    .select('country_code,created_at')
    .eq('user_id', userId)
    .limit(100);
  if (error || !follows || follows.length === 0) return;
  const followRows = follows as { country_code: string; created_at: string }[];
  const followedSince = new Map(followRows.map((f) => [f.country_code, f.created_at]));
  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
  const { data: exps, error: expError } = await db
    .from('experiences')
    .select('id,author_id,country_code,title,created_at')
    .in('country_code', [...followedSince.keys()])
    .neq('author_id', userId)
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(20);
  if (expError || !exps || exps.length === 0) return;
  type ExpLite = { id: string; author_id: string; country_code: string; title: string; created_at: string };
  // Only experiences published after the user started following that country.
  const candidates = (exps as ExpLite[]).filter((e) => {
    const followedAt = followedSince.get(e.country_code);
    return followedAt !== undefined && e.created_at > followedAt;
  });
  if (candidates.length === 0) return;
  const { data: existing, error: existingError } = await db
    .from('notifications')
    .select('ref_id')
    .eq('user_id', userId)
    .eq('kind', 'country_experience')
    .in('ref_id', candidates.map((e) => e.id));
  if (existingError) return; // e.g. table missing — stay graceful
  const already = new Set(((existing ?? []) as { ref_id: string | null }[]).map((n) => n.ref_id));
  const fresh = candidates.filter((e) => !already.has(e.id)).slice(0, 10);
  if (fresh.length === 0) return;

  const authorIds = [...new Set(fresh.map((e) => e.author_id))];
  const countryCodes = [...new Set(fresh.map((e) => e.country_code))];
  const [{ data: authors }, { data: countries }] = await Promise.all([
    db.from('users').select('id,name').in('id', authorIds),
    db.from('countries').select('code,name_ar').in('code', countryCodes),
  ]);
  const authorName = new Map(((authors ?? []) as { id: string; name: string }[]).map((u) => [u.id, u.name]));
  const countryName = new Map(
    ((countries ?? []) as { code: string; name_ar: string }[]).map((c) => [c.code, c.name_ar]),
  );
  const rows = fresh.map((e) => ({
    user_id: userId,
    kind: 'country_experience',
    title: `تجربة جديدة في ${countryName.get(e.country_code) ?? e.country_code}`,
    body: `${authorName.get(e.author_id) ?? 'مسافر'}: ${e.title}`.slice(0, 500),
    ref_id: e.id,
    is_read: false,
  }));
  await db.from('notifications').insert(rows);
}
