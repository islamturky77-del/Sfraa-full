import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'sfraa — سفرة | تجارب سفر حقيقية',
  description: 'منصة سفر اجتماعية: تجارب مسافرين حقيقية لكل دولة، مرشدون محليون بالساعة، سوق تذكارات، ورحلات جماعية.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
