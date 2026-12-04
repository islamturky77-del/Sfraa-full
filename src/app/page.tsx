import Link from 'next/link';
import { headers } from 'next/headers';
import dynamic from 'next/dynamic';
import { Shell, Card } from '@/components/ui';
import { coverFor } from '@/lib/images';
import type { LitCountry } from '@/components/Globe';

const Globe = dynamic(() => import('@/components/Globe'), { ssr: false });

async function getCatalog() {
  try {
    // Build the base URL from the incoming request (works on Vercel and
    // locally). NEXT_PUBLIC_SITE_URL is an optional explicit override.
    // A relative fetch is not possible from a Server Component, so the
    // host must come from the request headers.
    const h = headers();
    const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
    const proto = h.get('x-forwarded-proto') ?? 'http';
    const base = process.env.NEXT_PUBLIC_SITE_URL || `${proto}://${host}`;
    const res = await fetch(`${base}/api/catalog`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    return data.ok ? data : null;
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const catalog = await getCatalog();
  const stats = catalog?.stats ?? { countries: 196, countriesWithExperiences: 9, experiences: 11, totalViews: 12639 };
  const featured = catalog?.featured ?? [];
  const countries = catalog?.countries ?? [];
  const lit: LitCountry[] = countries
    .filter((c: { experience_count: number }) => c.experience_count > 0)
    .map((c: { code: string; name_ar: string; experience_count: number }) => ({
      code: c.code,
      name_ar: c.name_ar,
      count: c.experience_count,
    }));
  return (
    <Shell>
      <section className="hero">
        <h1>🌍 أدر الكرة… واختر وجهتك القادمة</h1>
        <p>تجارب سفر حقيقية من مسافرين حقيقيين — لا إعلانات. اقرأ تجربة، خطّط رحلتك، واحجز مرشدًا محليًا بالساعة.</p>
        <Globe lit={lit} />
        <div className="stat-row">
          <div className="stat"><b>{stats.countries}</b> دولة حول العالم</div>
          <div className="stat"><b>{stats.countriesWithExperiences}</b> دولة بها تجارب</div>
          <div className="stat"><b>{stats.experiences}</b> تجربة</div>
          <div className="stat"><b>{Number(stats.totalViews).toLocaleString('en-US')}</b> إجمالي المشاهدات</div>
        </div>
      </section>

      <div className="notice">
        <b>نسخة كاملة على استضافتك الخاصة.</b> سجّل دخولك لتنشر تجاربك وتحفظها وتتابع أرباحك.
        الحسابات التجريبية: layla@sfraa.demo / omar@sfraa.demo — كلمة المرور: demo1234
      </div>

      <h2>✨ تجارب مميزة</h2>
      <div className="grid">
        {featured.map((e: { id: string; title: string; country_code: string; economy_total: number | null; luxury_total: number | null; rating_avg: number; views_count: number; cover_image_url?: string | null }) => {
          const cover = coverFor(e.country_code, e.cover_image_url ?? null);
          return (
            <Card key={e.id}>
              {cover && (
                <Link href={`/experience/${e.id}`}>
                  <img src={cover} alt={e.title} style={{ width: '100%', height: 150, objectFit: 'cover', borderRadius: '0.75rem', marginBottom: '0.5rem', display: 'block' }} />
                </Link>
              )}
              <Link href={`/experience/${e.id}`}><b>{e.title}</b></Link>
              <p className="muted">
                {e.country_code} · ⭐ {Number(e.rating_avg).toFixed(1)} · 👁 {Number(e.views_count).toLocaleString('en-US')}
              </p>
              <p>
                اقتصادي: ${e.economy_total ?? '—'} · فاخر: ${e.luxury_total ?? '—'}
              </p>
            </Card>
          );
        })}
        {featured.length === 0 && <p className="muted">لا توجد تجارب بعد — شغّل ملف seed.sql في Supabase (انظر README).</p>}
      </div>

      <h2>🗺️ دول بها تجارب</h2>
      <div className="grid">
        {countries
          .filter((c: { experience_count: number }) => c.experience_count > 0)
          .map((c: { code: string; name_ar: string; experience_count: number }) => {
            const cover = coverFor(c.code, null);
            return (
              <Card key={c.code}>
                {cover && (
                  <Link href={`/country/${c.code}`}>
                    <img src={cover} alt={c.name_ar} style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: '0.75rem', marginBottom: '0.5rem', display: 'block' }} />
                  </Link>
                )}
                <Link href={`/country/${c.code}`}><b>{c.name_ar}</b></Link>
                <p className="muted">{c.experience_count} تجربة</p>
              </Card>
            );
          })}
      </div>

      <div className="grid">
        <Card>
          <h3>🧭 مرشد محلي بالساعة</h3>
          <p className="muted">جولات مشي وطعام وتسوق مع مقيمين في مراكش وكيوتو وسانتوريني والقاهرة وإسطنبول ودبي.</p>
          <Link href="/guides" className="btn">تصفح المرشدين</Link>
        </Card>
        <Card>
          <h3>👥 رحلة جماعية — اليونان</h3>
          <p className="muted">أثينا وسانتوريني، 15–19 مارس 2027، 5 أيام، $1,450.</p>
          <Link href="/trips" className="btn">احجز مقعدك</Link>
        </Card>
        <Card>
          <h3>🎁 سوق الهدايا وجبلي معاك</h3>
          <p className="muted">تذكارات أصلية من رحلات حقيقية، واطلب من مسافر يجيب لك حاجة من بلد رايحها.</p>
          <Link href="/market" className="btn">تسوّق الآن</Link>
        </Card>
      </div>
    </Shell>
  );
}
