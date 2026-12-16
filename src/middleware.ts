import { NextRequest, NextResponse } from 'next/server';
import { MONEY_FEATURES, HIDDEN_ROUTES, HIDDEN_API_ROUTES } from '@/lib/features';

// While money features are off (store release), hidden sections redirect
// home and their APIs return 404, so reviewers never reach simulated
// payments, prices, earnings or demo wording.
export function middleware(req: NextRequest) {
  if (MONEY_FEATURES) return NextResponse.next();
  const { pathname } = req.nextUrl;
  if (HIDDEN_API_ROUTES.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return NextResponse.json({ ok: false, error: 'غير متاح حالياً' }, { status: 404 });
  }
  if (HIDDEN_ROUTES.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    return NextResponse.redirect(new URL('/', req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/gold/:path*', '/earnings/:path*', '/market/:path*', '/bring/:path*',
    '/guides/:path*', '/trips/:path*', '/consultations/:path*',
    '/api/gold/:path*', '/api/earnings/:path*', '/api/gifts/:path*',
    '/api/market/:path*', '/api/bring/:path*', '/api/consultations/:path*',
    '/api/guides/bookings/:path*', '/api/trips/:path*', '/api/ads/:path*',
  ],
};
