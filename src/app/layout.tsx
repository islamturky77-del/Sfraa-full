import type { Metadata, Viewport } from 'next';
import './globals.css';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex-arabic',
  display: 'swap',
});
import { LanguageProvider, NO_FLASH_SCRIPT } from '@/lib/i18n';
import { LangNotice } from '@/components/LanguageToggle';
import { THEME_NO_FLASH_SCRIPT } from '@/lib/theme';
import { SwRegister } from '@/components/SwRegister';
import { ClientErrorReporter } from '@/components/ClientErrorReporter';
import { Analytics } from '@vercel/analytics/next';
import { MotionShell } from '@/components/Animated';
import { SITE_URL } from '@/lib/images';

const SITE_NAME = 'سفرة Sfraa';
const SITE_TITLE = 'Sfraa — سفرة | تجارب سفر حقيقية';
const SITE_DESCRIPTION =
  'منصة سفر اجتماعية: تجارب مسافرين حقيقية لكل دولة، مرشدون محليون بالساعة، سوق تذكارات، ورحلات جماعية.';

export const metadata: Metadata = {
  // Absolute base for canonical/OG URLs. Override per deployment with
  // NEXT_PUBLIC_SITE_URL; defaults to the production Vercel domain.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || SITE_URL),
  title: {
    default: SITE_TITLE,
    template: '%s | سفرة Sfraa',
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ['سفر', 'تجارب سفر', 'سفرة', 'Sfraa', 'رحلات', 'مرشد محلي', 'travel experiences'],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'ar_EG',
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: '/',
    images: [
      {
        url: '/api/icon/1024',
        width: 1200,
        height: 630,
        alt: 'سفرة Sfraa — تجارب سفر حقيقية',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/api/icon/1024'],
  },
  manifest: '/manifest.webmanifest?v=table-compass-3',
  icons: {
    icon: [
      { url: '/favicon.svg?v=table-compass-3', type: 'image/svg+xml' },
      { url: '/api/icon/192?v=table-compass-3', sizes: '192x192', type: 'image/png' },
      { url: '/api/icon/512?v=table-compass-3', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/api/icon/apple?v=table-compass-3', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    title: 'Sfraa',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Lets env(safe-area-inset-*) work for the mobile bottom nav (notched phones).
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#14575a' },
    { media: '(prefers-color-scheme: dark)', color: '#102e30' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the no-flash script below sets <html>
    // lang/dir and data-theme from localStorage before hydration, so the server-rendered
    // ar/rtl attributes may legitimately differ on first paint.
    <html lang="ar" dir="rtl" className={plexArabic.variable} suppressHydrationWarning>
      <head>
        {/* No-flash language boot: applies the stored language (ar/en)
            to <html> before first paint. See src/lib/i18n.ts. */}
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_SCRIPT }} />
        {/* No-flash theme boot: stored sfraa-theme choice, else the OS
            color scheme, applied as <html data-theme> before first paint
            (petrol dark mode). See src/components/ThemeToggle.tsx. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_NO_FLASH_SCRIPT }} />
      </head>
      <body>
        <LanguageProvider>
          <LangNotice />
          {/* Service worker registration (Worker H): production-only,
              silent on failure; see src/components/SwRegister.tsx. */}
          <SwRegister />
          {/* Client error reporting: window.onerror/unhandledrejection ->
              POST /api/client-errors (server console log only). */}
          <ClientErrorReporter />
          <MotionShell>{children}</MotionShell>
          {/* Vercel Web Analytics: no keys needed; collects only when the
              deployment runs on Vercel with Analytics enabled in the
              project dashboard, and is inert elsewhere (local/Capacitor). */}
          <Analytics />
          {/* The language toggle now lives in the Shell topbar
              (src/components/ui.tsx, <LanguageToggle fixed={false} />),
              so the fixed bottom-corner pill is no longer mounted here. */}
        </LanguageProvider>
      </body>
    </html>
  );
}
