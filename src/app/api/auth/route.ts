export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Auth actions — ONE route, dispatched on POST body `{ action, ... }`.
 * Pattern: POST /api/auth with action = one of the original sfraa actions:
 *   register | login | logout | switchrole | updateprofile |
 *   uploadavatar | uploadcover | removeavatar | removecover | setconsultprice
 * Session state lives in GET /api/auth/me.
 * Every handler returns Response.json({ ok: true, ... } | { ok: false, error }).
 */
import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { getServerClient, getStorageBucket } from '@/lib/supabase';
import {
  clearSessionCookie,
  createSession,
  getSessionUser,
  hashPassword,
  hashSessionToken,
  publicUser,
  setSessionCookie,
  verifyPassword,
} from '@/lib/auth';
import type { UserRow } from '@/lib/types';

const SESSION_COOKIE = 'sfraa_session';

function fail(error: string, status = 400, headers?: Record<string, string>): Response {
  return Response.json({ ok: false, error }, { status, headers });
}

// --- Rate limiting (in-memory, per serverless instance) -------------------
// Best-effort abuse brake for login/register without a paid service. Limits
// reset on cold start and are per-instance, so treat this as a floor, not a
// guarantee; move to a shared store (DB/Redis) if abuse appears.
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'unknown';
}

/** Returns seconds to wait if the key is over its limit, else null. */
function rateLimit(key: string, limit: number, windowMs: number): number | null {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }
  bucket.count += 1;
  if (bucket.count > limit) return Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
  return null;
}

function tooMany(retryAfter: number): Response {
  return fail('محاولات كثيرة، حاول مرة أخرى بعد قليل', 429, {
    'Retry-After': String(retryAfter),
  });
}

function ok(data: Record<string, unknown> = {}): Response {
  return Response.json({ ok: true, ...data });
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidUsername(username: string): boolean {
  return /^[a-zA-Z0-9_.]{3,20}$/.test(username);
}

async function generateReferralCode(): Promise<string> {
  const db = getServerClient();
  for (let i = 0; i < 10; i++) {
    const code = 'SF' + randomBytes(3).toString('hex').toUpperCase();
    const { data } = await db.from('users').select('id').eq('referral_code', code).maybeSingle();
    if (!data) return code;
  }
  return 'SF' + randomBytes(4).toString('hex').toUpperCase();
}

/** Best-effort delete of a previously uploaded file given its public URL. */
async function deleteOldStorageFile(oldUrl: string | null): Promise<void> {
  if (!oldUrl) return;
  try {
    const db = getServerClient();
    const marker = `/storage/v1/object/public/${getStorageBucket()}/`;
    const idx = oldUrl.indexOf(marker);
    if (idx === -1) return;
    const path = decodeURIComponent(oldUrl.slice(idx + marker.length));
    await db.storage.from(getStorageBucket()).remove([path]);
  } catch {
    // Best-effort only; a stale file must never fail the profile update.
  }
}

/**
 * Shared image upload used by uploadavatar / uploadcover when the client
 * posts multipart FormData directly (field `file`). The normal page flow
 * posts the file to /api/uploads first and passes the returned `url` as
 * JSON instead — both shapes are accepted here.
 */
async function uploadImageFile(file: File, kind: 'avatar' | 'cover'): Promise<string> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowed.includes(file.type)) throw new Error('نوع الصورة غير مدعوم — استخدم JPG أو PNG أو WebP');
  if (file.size > 5 * 1024 * 1024) throw new Error('حجم الصورة أكبر من 5MB');
  const db = getServerClient();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-60) || 'image';
  const path = `${kind}/${Date.now()}-${randomBytes(6).toString('hex')}-${safeName}`;
  const buf = Buffer.from(await file.arrayBuffer());
  const { error } = await db.storage.from(getStorageBucket()).upload(path, buf, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error(error.message);
  const { data } = db.storage.from(getStorageBucket()).getPublicUrl(path);
  return data.publicUrl;
}

async function resolveImageUrl(body: unknown, kind: 'avatar' | 'cover'): Promise<string> {
  if (body instanceof FormData) {
    const file = body.get('file');
    if (!(file instanceof File) || file.size === 0) throw new Error('لم يتم اختيار صورة');
    return uploadImageFile(file, kind);
  }
  const url = (body as Record<string, unknown> | null)?.url;
  if (typeof url !== 'string' || !url.startsWith('http')) {
    throw new Error('رابط صورة غير صالح — ارفع الصورة أولاً عبر /api/uploads');
  }
  return url;
}

async function readBody(req: Request): Promise<Record<string, unknown> | FormData> {
  const ct = req.headers.get('content-type') || '';
  if (ct.includes('multipart/form-data')) return req.formData();
  try {
    return (await req.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

// ---------------------------------------------------------------- register
async function register(body: Record<string, unknown>, req: Request): Promise<Response> {
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const name = str(body.name);
  const username = str(body.username).toLowerCase();
  const role = body.role === 'explorer' ? 'explorer' : 'traveler';
  const referralInput = str(body.referral_code);

  if (!isValidEmail(email)) return fail('بريد إلكتروني غير صالح');
  if (password.length < 8) return fail('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
  if (!name) return fail('الاسم مطلوب');
  if (!isValidUsername(username)) {
    return fail('اسم المستخدم يجب أن يكون 3–20 حرفاً (أحرف وأرقام ونقطة و _ فقط)');
  }

  const ip = clientIp(req);
  const retry = rateLimit(`register:ip:${ip}`, 5, 60 * 60 * 1000) ?? rateLimit(`register:email:${email}`, 3, 60 * 60 * 1000);
  if (retry) return tooMany(retry);

  const db = getServerClient();
  const { data: byEmail } = await db.from('users').select('id').eq('email', email).maybeSingle();
  if (byEmail) return fail('هذا البريد مسجّل بالفعل', 409);
  const { data: byUsername } = await db.from('users').select('id').eq('username', username).maybeSingle();
  if (byUsername) return fail('اسم المستخدم محجوز بالفعل', 409);

  // Admin is never granted automatically; it is set manually in the
  // database by the owner (existing admins are unaffected).
  const isAdmin = false;

  let referredBy: string | null = null;
  let referrerId: string | null = null;
  if (referralInput) {
    const { data: referrer } = await db
      .from('users')
      .select('id')
      .eq('referral_code', referralInput.toUpperCase())
      .maybeSingle();
    if (referrer) {
      referredBy = (referrer as { id: string }).id;
      referrerId = referredBy;
    }
    // An unknown referral code is ignored (registration still succeeds).
  }

  const referralCode = await generateReferralCode();
  const { data: user, error } = await db
    .from('users')
    .insert({
      email,
      password_hash: hashPassword(password),
      name,
      username,
      role,
      is_admin: isAdmin,
      is_verified: false,
      referral_code: referralCode,
      referred_by: referredBy,
      points: 0,
      consult_price_cents: 0,
    })
    .select('*')
    .single();
  if (error || !user) { console.error('register failed', error); return fail('تعذّر إنشاء الحساب، حاول مرة أخرى', 500); }

  // Record the referral link; any reward is paid by the earnings batch logic.
  if (referrerId) {
    await db.from('referrals').insert({ referrer_id: referrerId, referred_id: (user as UserRow).id, referral_code: referralCode });
  }

  const token = await createSession((user as UserRow).id);
  setSessionCookie(token);
  return ok({ user: publicUser(user as UserRow) });
}

// ------------------------------------------------------------------- login
async function login(body: Record<string, unknown>, req: Request): Promise<Response> {
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password) return fail('البريد وكلمة المرور مطلوبان');
  const ip = clientIp(req);
  const retry =
    rateLimit(`login:ip-email:${ip}:${email}`, 10, 15 * 60 * 1000) ??
    rateLimit(`login:ip:${ip}`, 30, 15 * 60 * 1000);
  if (retry) return tooMany(retry);
  // Seeded demo accounts are content authors only; login is disabled for
  // them in production (their old shared password was public in the repo).
  if (email.endsWith('@sfraa.demo')) return fail('البريد أو كلمة المرور غير صحيحة', 401);
  const db = getServerClient();
  const { data: user } = await db.from('users').select('*').eq('email', email).maybeSingle();
  if (!user || !verifyPassword(password, (user as UserRow).password_hash)) {
    return fail('البريد أو كلمة المرور غير صحيحة', 401);
  }
  const token = await createSession((user as UserRow).id);
  setSessionCookie(token);
  return ok({ user: publicUser(user as UserRow) });
}

// ------------------------------------------------------------------ logout
async function logout(): Promise<Response> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (token) {
    const db = getServerClient();
    await db.from('sessions').delete().in('token', [hashSessionToken(token), token]);
  }
  clearSessionCookie();
  return ok();
}

// -------------------------------------------------------------- switchrole
async function switchRole(): Promise<Response> {
  const user = await getSessionUser();
  if (!user) return fail('يجب تسجيل الدخول أولاً', 401);
  // Flip the role, keep ALL data (experiences, saves, follows, earnings).
  const newRole = user.role === 'traveler' ? 'explorer' : 'traveler';
  const db = getServerClient();
  const { data, error } = await db
    .from('users')
    .update({ role: newRole })
    .eq('id', user.id)
    .select('*')
    .single();
  if (error || !data) return fail(error?.message || 'تعذّر تبديل الدور', 500);
  return ok({ user: publicUser(data as UserRow) });
}

// ----------------------------------------------------------- updateprofile
async function updateProfile(body: Record<string, unknown>): Promise<Response> {
  const user = await getSessionUser();
  if (!user) return fail('يجب تسجيل الدخول أولاً', 401);
  const updates: Record<string, string | null> = {};
  if (body.name !== undefined) {
    const name = str(body.name);
    if (!name) return fail('الاسم لا يمكن أن يكون فارغاً');
    updates.name = name;
  }
  if (body.bio !== undefined) updates.bio = str(body.bio) || null;
  if (body.nationality !== undefined) updates.nationality = str(body.nationality).toUpperCase() || null;
  if (body.city !== undefined) updates.city = str(body.city) || null;
  if (body.website !== undefined) {
    const website = str(body.website);
    if (website && !/^https?:\/\//i.test(website)) return fail('الموقع يجب أن يبدأ بـ http:// أو https://');
    updates.website = website || null;
  }
  if (Object.keys(updates).length === 0) return fail('لا توجد بيانات للتحديث');
  const db = getServerClient();
  const { data, error } = await db
    .from('users')
    .update(updates)
    .eq('id', user.id)
    .select('*')
    .single();
  if (error || !data) return fail(error?.message || 'تعذّر تحديث الملف', 500);
  return ok({ user: publicUser(data as UserRow) });
}

// ------------------------------------------- uploadavatar / uploadcover
async function uploadPhoto(
  body: Record<string, unknown> | FormData,
  kind: 'avatar' | 'cover',
): Promise<Response> {
  const user = await getSessionUser();
  if (!user) return fail('يجب تسجيل الدخول أولاً', 401);
  let url: string;
  try {
    url = await resolveImageUrl(body, kind);
  } catch (e) {
    return fail(e instanceof Error ? e.message : 'تعذّر رفع الصورة');
  }
  const column = kind === 'avatar' ? 'avatar_url' : 'cover_url';
  const oldUrl = kind === 'avatar' ? user.avatar_url : user.cover_url;
  const db = getServerClient();
  const { data, error } = await db
    .from('users')
    .update({ [column]: url })
    .eq('id', user.id)
    .select('*')
    .single();
  if (error || !data) return fail(error?.message || 'تعذّر حفظ الصورة', 500);
  await deleteOldStorageFile(oldUrl);
  return ok({ user: publicUser(data as UserRow), url });
}

// ------------------------------------------- removeavatar / removecover
async function removePhoto(kind: 'avatar' | 'cover'): Promise<Response> {
  const user = await getSessionUser();
  if (!user) return fail('يجب تسجيل الدخول أولاً', 401);
  const column = kind === 'avatar' ? 'avatar_url' : 'cover_url';
  const oldUrl = kind === 'avatar' ? user.avatar_url : user.cover_url;
  const db = getServerClient();
  const { data, error } = await db
    .from('users')
    .update({ [column]: null })
    .eq('id', user.id)
    .select('*')
    .single();
  if (error || !data) return fail(error?.message || 'تعذّر حذف الصورة', 500);
  await deleteOldStorageFile(oldUrl);
  return ok({ user: publicUser(data as UserRow) });
}

// --------------------------------------------------------- setconsultprice
async function setConsultPrice(body: Record<string, unknown>): Promise<Response> {
  const user = await getSessionUser();
  if (!user) return fail('يجب تسجيل الدخول أولاً', 401);
  let cents: number | null = null;
  if (typeof body.price_cents === 'number') cents = Math.round(body.price_cents);
  else if (typeof body.price_usd === 'number') cents = Math.round(body.price_usd * 100);
  else if (typeof body.price_cents === 'string' && body.price_cents.trim() !== '') {
    cents = Math.round(Number(body.price_cents));
  }
  if (cents === null || Number.isNaN(cents) || cents < 0) {
    return fail('سعر الاستشارة غير صالح — أدخل مبلغاً بالسنت (0 = تعطيل الاستشارات)');
  }
  const db = getServerClient();
  const { data, error } = await db
    .from('users')
    .update({ consult_price_cents: cents })
    .eq('id', user.id)
    .select('*')
    .single();
  if (error || !data) return fail(error?.message || 'تعذّر حفظ السعر', 500);
  return ok({ user: publicUser(data as UserRow) });
}

// ---------------------------------------------------------------- dispatcher
export async function POST(req: Request): Promise<Response> {
  const body = await readBody(req);
  const action = body instanceof FormData ? str(body.get('action')) : str(body.action);
  try {
    switch (action) {
      case 'register':
        return register(body instanceof FormData ? {} : body, req);
      case 'login':
        return login(body instanceof FormData ? {} : body, req);
      case 'logout':
        return logout();
      case 'switchrole':
        return switchRole();
      case 'updateprofile':
        return updateProfile(body instanceof FormData ? {} : body);
      case 'uploadavatar':
        return uploadPhoto(body, 'avatar');
      case 'uploadcover':
        return uploadPhoto(body, 'cover');
      case 'removeavatar':
        return removePhoto('avatar');
      case 'removecover':
        return removePhoto('cover');
      case 'setconsultprice':
        return setConsultPrice(body instanceof FormData ? {} : body);
      default:
        return fail(`إجراء غير معروف: ${action || '(فارغ)'}`, 400);
    }
  } catch (e) {
    console.error('auth action failed', e);
    return fail('حدث خطأ غير متوقع، حاول مرة أخرى', 500);
  }
}
