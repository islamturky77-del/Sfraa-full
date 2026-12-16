import type { Metadata } from 'next';
import Link from 'next/link';

// Global 404 page: Arabic, app identity, with a way back into the app
// instead of Next.js's default English page.
export const metadata: Metadata = {
  title: 'الصفحة غير موجودة',
  description: 'الصفحة التي تبحث عنها غير موجودة على سفرة.',
};

export default function NotFound() {
  return (
    <main className="container" style={{ paddingTop: '2.5rem', textAlign: 'center' }}>
      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--purple-dark)' }}>
        sfraa <span style={{ color: 'var(--gold)' }}>سفرة</span>
      </div>
      <div
        className="card"
        style={{
          maxWidth: '32rem',
          margin: '1.5rem auto 0',
          padding: '2rem 1.25rem',
          background: 'linear-gradient(180deg, #ffffff, var(--purple-light))',
        }}
      >
        <div
          aria-hidden="true"
          style={{ fontSize: '3rem', fontWeight: 800, lineHeight: 1.1, color: 'var(--purple)' }}
          dir="ltr"
        >
          404
        </div>
        <div aria-hidden="true" style={{ fontSize: '2.2rem', lineHeight: 1.2 }}>
          🗺️
        </div>
        <h1 style={{ margin: '0.5rem 0 0.25rem', color: 'var(--purple-dark)', fontSize: '1.5rem' }}>
          يبدو أنك ضللت الطريق
        </h1>
        <p className="muted" style={{ margin: '0 auto', maxWidth: '26rem' }}>
          الصفحة التي تبحث عنها غير موجودة، أو ربما نُقلت إلى وجهة أخرى. لا تقلق — تجارب
          المسافرين الحقيقية بانتظارك في الصفحة الرئيسية.
        </p>
        <div
          style={{
            display: 'flex',
            gap: '0.75rem',
            justifyContent: 'center',
            flexWrap: 'wrap',
            marginTop: '1.25rem',
          }}
        >
          <Link href="/" className="btn btn-gold">
            🏠 الصفحة الرئيسية
          </Link>
          <Link href="/tours" className="btn btn-ghost">
            ✈️ استكشف الجولات
          </Link>
        </div>
      </div>
    </main>
  );
}
