export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { randomBytes } from 'node:crypto';
import { getServerClient, getStorageBucket } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';

const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const KINDS = ['avatar', 'cover', 'experience', 'market', 'poster', 'proof'] as const;
type UploadKind = (typeof KINDS)[number];

/**
 * POST /api/uploads — shared image upload for all batches.
 * Multipart FormData: field `file` (image, max 5MB) + `kind`
 * (avatar | cover | experience | market | poster | proof).
 * Uploads to the `sfraa-uploads` Supabase Storage bucket via the
 * service-role client and returns a stable public URL.
 * Response shape (kept stable): { ok: true, url }.
 * Requires a logged-in session (prevents anonymous storage abuse).
 */
export async function POST(req: Request): Promise<Response> {
  const me = await getSessionUser();
  if (!me) {
    return Response.json({ ok: false, error: 'يجب تسجيل الدخول أولاً' }, { status: 401 });
  }
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ ok: false, error: 'بيانات النموذج غير صالحة' }, { status: 400 });
  }
  const kindRaw = form.get('kind');
  const kind: UploadKind = typeof kindRaw === 'string' && (KINDS as readonly string[]).includes(kindRaw)
    ? (kindRaw as UploadKind)
    : 'experience';
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ ok: false, error: 'لم يتم اختيار ملف' }, { status: 400 });
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return Response.json(
      { ok: false, error: 'نوع الملف غير مدعوم — استخدم JPG أو PNG أو WebP أو GIF' },
      { status: 400 },
    );
  }
  if (file.size > MAX_SIZE) {
    return Response.json({ ok: false, error: 'حجم الملف أكبر من 5MB' }, { status: 400 });
  }

  const db = getServerClient();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-60) || 'image';
  const path = `${kind}/${me.id}/${Date.now()}-${randomBytes(6).toString('hex')}-${safeName}`;
  const buf = Buffer.from(await file.arrayBuffer());
  const { error } = await db.storage.from(getStorageBucket()).upload(path, buf, {
    contentType: file.type,
    upsert: false,
  });
  if (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
  const { data } = db.storage.from(getStorageBucket()).getPublicUrl(path);
  return Response.json({ ok: true, url: data.publicUrl });
}
