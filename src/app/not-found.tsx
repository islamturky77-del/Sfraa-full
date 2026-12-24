import type { Metadata } from 'next';
import { BrandNotFoundState } from '@/components/BrandStates';

// Global 404 page: branded Arabic state with a way back into the app
// instead of Next.js's default English page.
export const metadata: Metadata = {
  title: 'الصفحة غير موجودة',
  description: 'الصفحة التي تبحث عنها غير موجودة على سفرة.',
};

export default function NotFound() {
  return (
    <main className="container">
      <BrandNotFoundState />
    </main>
  );
}
