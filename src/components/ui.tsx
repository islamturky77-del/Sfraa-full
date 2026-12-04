'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export function Shell({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.user) setUser(d.user);
      })
      .catch(() => undefined);
  }, []);
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link href="/" className="logo">
            sfraa <span>سفرة</span>
          </Link>
          <nav className="nav">
            <Link href="/">الرئيسية</Link>
            <Link href="/guides">مرشد محلي</Link>
            <Link href="/trips">رحلات جماعية</Link>
            <Link href="/market">سوق الهدايا</Link>
            <Link href="/bring">جبلي معاك</Link>
            <Link href="/challenges">التحديات</Link>
            <Link href="/game">خمّن الدولة</Link>
            <Link href="/phrases">عبارات المسافر</Link>
            <Link href="/passport">جواز السفر</Link>
            <Link href="/planner">خطّط رحلتك</Link>
            <Link href="/earnings">الأرباح</Link>
            <Link href="/gold">النادي الذهبي</Link>
          </nav>
          <span style={{ flex: 1 }} />
          {user ? (
            <>
              <Link href="/account" style={{ color: '#fff' }}>
                👤 {user.name} ({user.role === 'traveler' ? 'مسافر' : 'مستكشف'})
              </Link>
              <Link href="/notifications" style={{ color: '#fff' }}>
                🔔
              </Link>
            </>
          ) : (
            <Link href="/auth" className="btn btn-gold">
              تسجيل الدخول
            </Link>
          )}
        </div>
      </header>
      <main className="container">{children}</main>
      <footer style={{ textAlign: 'center', color: '#6b7280', padding: '1.5rem', fontSize: '0.9rem' }}>
        sfraa — سفرة · تجارب سفر حقيقية من مسافرين حقيقيين · برعاية Lama Basha
      </footer>
    </>
  );
}

export function Card({ children }: { children: React.ReactNode }) {
  return <div className="card">{children}</div>;
}

export function ErrorBox({ msg }: { msg: string }) {
  if (!msg) return null;
  return <div className="error">{msg}</div>;
}
