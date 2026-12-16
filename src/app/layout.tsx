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
import { SwRegister } from '@/components/SwRegister';

export const metadata: Metadata = {
  title: 'sfraa — سفرة | تجارب سفر حقيقية',
  description: 'منصة سفر اجتماعية: تجارب مسافرين حقيقية لكل دولة، مرشدون محليون بالساعة، سوق تذكارات، ورحلات جماعية.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/api/icon/192', sizes: '192x192', type: 'image/png' },
      { url: '/api/icon/512', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/api/icon/apple', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    title: 'sfraa',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport: Viewport = {
  themeColor: '#6d28d9',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the no-flash script below sets <html>
    // lang/dir from localStorage before hydration, so the server-rendered
    // ar/rtl attributes may legitimately differ on first paint.
    <html lang="ar" dir="rtl" className={plexArabic.variable} suppressHydrationWarning>
      <head>
        {/* No-flash language boot: applies the stored language (ar/en)
            to <html> before first paint. See src/lib/i18n.ts. */}
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_SCRIPT }} />
      </head>
      <body>
        <LanguageProvider>
          <LangNotice />
          {/* Service worker registration (Worker H): production-only,
              silent on failure; see src/components/SwRegister.tsx. */}
          <SwRegister />
          {children}
          {/* The language toggle now lives in the Shell topbar
              (src/components/ui.tsx, <LanguageToggle fixed={false} />),
              so the fixed bottom-corner pill is no longer mounted here. */}
        </LanguageProvider>
      </body>
    </html>
  );
}
