import { randomBytes } from 'node:crypto';
import { getServerClient } from '@/lib/supabase';
import { getSessionUser, hashPassword } from '@/lib/auth';
import type { UserRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Admin seed endpoints — REAL minimal seeders (not fakes), each idempotent:
 * - seeddemo: inserts demo users ONLY when the users table is empty.
 *   First user created is admin (Islam), then layla@ / omar@ (demo1234)
 *   plus the named authors from the contract.
 * - seedguides: fills in MISSING guide profiles for demo travelers who
 *   have experiences in Marrakech / Kyoto / Santorini / Cairo / Istanbul /
 *   Dubai (per city; cities with no matching traveler are reported skipped).
 * - seedmarketplace: inserts a few souvenirs + one bring trip ONLY when
 *   the souvenirs table is empty (bring trip only if bring_trips is empty).
 * - seedphrases: inserts the builtin starter phrases ONLY when the
 *   phrases table is empty.
 * All data mirrors supabase/seed.sql (DB batch owns the full seed);
 * these endpoints exist so an admin can bootstrap an empty database
 * from the dashboard without opening the SQL editor.
 */

async function requireAdmin(): Promise<UserRow | null> {
  const user = await getSessionUser();
  return user && user.is_admin ? user : null;
}

function referralCode(): string {
  return randomBytes(4).toString('hex').toUpperCase();
}

type Db = ReturnType<typeof getServerClient>;

async function tableCount(db: Db, table: string): Promise<number> {
  const { count } = await db.from(table).select('*', { count: 'exact', head: true });
  return count ?? 0;
}

async function seedDemo(db: Db) {
  if ((await tableCount(db, 'users')) > 0) {
    return { ok: false, error: 'جدول users ليس فارغاً — seeddemo يعمل فقط على قاعدة بيانات فارغة' };
  }
  const passwordHash = hashPassword('demo1234');
  const people: {
    email: string; name: string; username: string; role: 'traveler' | 'explorer';
    is_admin: boolean; is_verified: boolean; nationality: string | null; city: string | null;
  }[] = [
    { email: 'islam@sfraa.demo', name: 'Islam', username: 'islam', role: 'traveler', is_admin: true, is_verified: true, nationality: 'EG', city: 'القاهرة' },
    { email: 'layla@sfraa.demo', name: 'ليلى حسن', username: 'layla', role: 'traveler', is_admin: false, is_verified: true, nationality: 'EG', city: 'القاهرة' },
    { email: 'omar@sfraa.demo', name: 'عمر خليل', username: 'omar', role: 'traveler', is_admin: false, is_verified: true, nationality: 'EG', city: 'القاهرة' },
    { email: 'youssef@sfraa.demo', name: 'يوسف أمين', username: 'youssef', role: 'traveler', is_admin: false, is_verified: true, nationality: 'MA', city: 'مراكش' },
    { email: 'kenji@sfraa.demo', name: 'Kenji Watanabe', username: 'kenji', role: 'traveler', is_admin: false, is_verified: true, nationality: 'JP', city: 'كيوتو' },
    { email: 'elena@sfraa.demo', name: 'Elena Papadopoulos', username: 'elena', role: 'traveler', is_admin: false, is_verified: true, nationality: 'GR', city: 'سانتوريني' },
  ];
  const { data, error } = await db
    .from('users')
    .insert(
      people.map((p) => ({
        ...p,
        password_hash: passwordHash,
        referral_code: referralCode(),
        points: 0,
      })),
    )
    .select('email, name, is_admin');
  if (error) return { ok: false, error: error.message };
  return { ok: true, created: (data ?? []).length, users: data ?? [], note: 'كلمة المرور التجريبية لكل الحسابات: demo1234 — أول مستخدم (Islam) هو المشرف.' };
}

const GUIDE_CITIES: {
  city: string; country_code: string; nameHint: string | null; hourly_rate: number; years: number;
}[] = [
  { city: 'مراكش', country_code: 'MA', nameHint: 'يوسف', hourly_rate: 10, years: 4 },
  { city: 'كيوتو', country_code: 'JP', nameHint: 'Kenji', hourly_rate: 15, years: 7 },
  { city: 'سانتوريني', country_code: 'GR', nameHint: 'Elena', hourly_rate: 14, years: 5 },
  { city: 'القاهرة', country_code: 'EG', nameHint: 'ليلى', hourly_rate: 12, years: 6 },
  { city: 'إسطنبول', country_code: 'TR', nameHint: 'عمر', hourly_rate: 12, years: 6 },
  { city: 'دبي', country_code: 'AE', nameHint: 'سارة', hourly_rate: 18, years: 5 },
];

async function seedGuides(db: Db) {
  const { data: exps } = await db.from('experiences').select('author_id, country_code');
  const authorsByCountry = new Map<string, string[]>();
  for (const e of (exps ?? []) as { author_id: string; country_code: string }[]) {
    const list = authorsByCountry.get(e.country_code) ?? [];
    if (!list.includes(e.author_id)) list.push(e.author_id);
    authorsByCountry.set(e.country_code, list);
  }
  const { data: existingGuides } = await db.from('guides').select('user_id');
  const existing = new Set(((existingGuides ?? []) as { user_id: string }[]).map((g) => g.user_id));
  const created: string[] = [];
  const skipped: string[] = [];
  for (const g of GUIDE_CITIES) {
    const candidates = authorsByCountry.get(g.country_code) ?? [];
    if (candidates.length === 0) {
      skipped.push(`${g.city}: لا يوجد مسافر له تجارب في هذه الدولة بعد`);
      continue;
    }
    // Prefer the named guide from the contract (Omar for Istanbul, Sara for Dubai)
    // when that person has experiences there; otherwise the first author.
    let chosen = candidates[0];
    if (g.nameHint) {
      const { data: named } = await db
        .from('users')
        .select('id')
        .in('id', candidates)
        .ilike('name', `%${g.nameHint}%`)
        .limit(1);
      if (named && named.length > 0) chosen = (named[0] as { id: string }).id;
    }
    if (existing.has(chosen)) {
      skipped.push(`${g.city}: المرشد موجود بالفعل`);
      continue;
    }
    const { error } = await db.from('guides').insert({
      user_id: chosen,
      city: g.city,
      country_code: g.country_code,
      tour_types: ['جولة مدينة', 'جولة طعام', 'جولة تاريخية'],
      languages: ['العربية', 'English'],
      hourly_rate: g.hourly_rate,
      years_residence: g.years,
      max_group: 6,
      is_active: true,
      bio: `مرشد محلي في ${g.city} — خبرة ${g.years} سنوات.`,
    });
    if (error) skipped.push(`${g.city}: ${error.message}`);
    else {
      created.push(g.city);
      existing.add(chosen);
    }
  }
  return {
    ok: true,
    created,
    skipped,
    note: 'seedguides يكمّل المرشدين الناقصين فقط — لا يكرر الموجودين.',
  };
}

async function seedMarketplace(db: Db) {
  if ((await tableCount(db, 'souvenirs')) > 0) {
    return { ok: false, error: 'جدول souvenirs ليس فارغاً — seedmarketplace يعمل فقط عندما يكون فارغاً' };
  }
  const { data: seller } = await db.from('users').select('id').order('created_at').limit(1).maybeSingle();
  if (!seller) return { ok: false, error: 'لا يوجد مستخدمون بعد — شغّل seeddemo أولاً' };
  const sellerId = (seller as { id: string }).id;
  const souvenirs = [
    { seller_id: sellerId, country_code: 'EG', title: 'بطاقة بريدية من القاهرة', story: 'اشتريتها من خان الخليلي وقت الغروب.', place_bought: 'خان الخليلي، القاهرة', price_cents: 100, category: 'بطاقات', status: 'available' },
    { seller_id: sellerId, country_code: 'MA', title: 'فانوس نحاسي من مراكش', story: 'صناعة يدوية من سوق جامع الفنا.', place_bought: 'جامع الفنا، مراكش', price_cents: 2500, category: 'ديكور', status: 'available' },
    { seller_id: sellerId, country_code: 'JP', title: 'مروحة ورقية من كيوتو', story: 'من محل صغير قرب معبد كيوميزو.', place_bought: 'كيوتو', price_cents: 1500, category: 'تذكارات', status: 'available' },
    { seller_id: sellerId, country_code: 'TR', title: 'كوب شاي تركي تقليدي', story: 'من البازار الكبير في إسطنبول.', place_bought: 'البازار الكبير، إسطنبول', price_cents: 1200, category: 'تذكارات', status: 'available' },
  ];
  const { error } = await db.from('souvenirs').insert(souvenirs);
  if (error) return { ok: false, error: error.message };
  let bringTrip: string | null = null;
  if ((await tableCount(db, 'bring_trips')) === 0) {
    const { error: tripErr } = await db.from('bring_trips').insert({
      traveler_id: sellerId,
      country_code: 'TR',
      depart_date: '2027-03-15',
      return_date: '2027-03-22',
      status: 'open',
    });
    if (!tripErr) bringTrip = 'رحلة جلب من تركيا 15–22 مارس 2027';
  }
  return { ok: true, created_souvenirs: souvenirs.length, bring_trip: bringTrip, note: 'تذكارات تجريبية للعرض — الأسعار بالسنت (وضع تجريبي).' };
}

const PHRASES: {
  language: string; phrase: string; pronunciation_ar: string; meaning_ar: string; meaning_en: string; category: string;
}[] = [
  { language: 'fr', phrase: 'Bonjour', pronunciation_ar: 'بونجور', meaning_ar: 'صباح الخير / مرحباً', meaning_en: 'Hello / Good morning', category: 'تحية' },
  { language: 'fr', phrase: 'Merci beaucoup', pronunciation_ar: 'ميرسي بوكو', meaning_ar: 'شكراً جزيلاً', meaning_en: 'Thank you very much', category: 'شكر' },
  { language: 'fr', phrase: 'Où sont les toilettes ?', pronunciation_ar: 'أو سون لي تواليت؟', meaning_ar: 'أين الحمام؟', meaning_en: 'Where is the bathroom?', category: 'أساسي' },
  { language: 'tr', phrase: 'Merhaba', pronunciation_ar: 'ميرهابا', meaning_ar: 'مرحباً', meaning_en: 'Hello', category: 'تحية' },
  { language: 'tr', phrase: 'Teşekkür ederim', pronunciation_ar: 'تشكور إيديريم', meaning_ar: 'شكراً لك', meaning_en: 'Thank you', category: 'شكر' },
  { language: 'tr', phrase: 'Ne kadar?', pronunciation_ar: 'نيه كادار؟', meaning_ar: 'بكم هذا؟', meaning_en: 'How much is it?', category: 'تسوق' },
  { language: 'ja', phrase: 'こんにちは', pronunciation_ar: 'كونّيتشيوا', meaning_ar: 'مرحباً / نهارك سعيد', meaning_en: 'Hello / Good afternoon', category: 'تحية' },
  { language: 'ja', phrase: 'ありがとうございます', pronunciation_ar: 'أريغاتو غوزايماس', meaning_ar: 'شكراً جزيلاً', meaning_en: 'Thank you very much', category: 'شكر' },
  { language: 'es', phrase: 'Hola', pronunciation_ar: 'أولا', meaning_ar: 'مرحباً', meaning_en: 'Hello', category: 'تحية' },
  { language: 'es', phrase: 'Gracias', pronunciation_ar: 'غراسياس', meaning_ar: 'شكراً', meaning_en: 'Thank you', category: 'شكر' },
  { language: 'el', phrase: 'Γεια σας', pronunciation_ar: 'ياسّاس', meaning_ar: 'مرحباً', meaning_en: 'Hello', category: 'تحية' },
  { language: 'el', phrase: 'Ευχαριστώ', pronunciation_ar: 'إفخاريستو', meaning_ar: 'شكراً', meaning_en: 'Thank you', category: 'شكر' },
  { language: 'th', phrase: 'สวัสดี', pronunciation_ar: 'ساوادي', meaning_ar: 'مرحباً', meaning_en: 'Hello', category: 'تحية' },
  { language: 'th', phrase: 'ขอบคุณ', pronunciation_ar: 'خوب خون', meaning_ar: 'شكراً', meaning_en: 'Thank you', category: 'شكر' },
  { language: 'ar', phrase: 'السلام عليكم', pronunciation_ar: 'السلام عليكم', meaning_ar: 'تحية السلام', meaning_en: 'Peace be upon you', category: 'تحية' },
  { language: 'ar', phrase: 'كم السعر؟', pronunciation_ar: 'كم السعر؟', meaning_ar: 'سؤال عن الثمن', meaning_en: 'What is the price?', category: 'تسوق' },
];

async function seedPhrases(db: Db) {
  if ((await tableCount(db, 'phrases')) > 0) {
    return { ok: false, error: 'جدول phrases ليس فارغاً — seedphrases يعمل فقط عندما يكون فارغاً' };
  }
  const { error } = await db
    .from('phrases')
    .insert(PHRASES.map((p) => ({ ...p, author_id: null, votes: 0, is_builtin: true })));
  if (error) return { ok: false, error: error.message };
  return { ok: true, created: PHRASES.length, note: 'عبارات أساسية مدمجة (is_builtin) — نفس مجموعة البداية في seed.sql.' };
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) return Response.json({ ok: false, error: 'هذه الصفحة للمشرفين فقط' }, { status: 403 });
    const body = (await req.json().catch(() => ({}))) as { action?: unknown };
    const action = typeof body.action === 'string' ? body.action : '';
    const db = getServerClient();
    switch (action) {
      case 'seeddemo':
        return Response.json(await seedDemo(db));
      case 'seedguides':
        return Response.json(await seedGuides(db));
      case 'seedmarketplace':
        return Response.json(await seedMarketplace(db));
      case 'seedphrases':
        return Response.json(await seedPhrases(db));
      default:
        return Response.json(
          { ok: false, error: 'action غير معروف — المتاح: seeddemo, seedguides, seedmarketplace, seedphrases' },
          { status: 400 },
        );
    }
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : 'خطأ غير متوقع' }, { status: 500 });
  }
}
