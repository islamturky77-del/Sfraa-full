// Global loading UI (App Router Suspense fallback): branded route-mark
// state with skeleton bars. Renders instantly, no data or client JS.
import { BrandLoadingState } from '@/components/BrandStates';

export default function Loading() {
  return (
    <main className="container">
      <BrandLoadingState />
    </main>
  );
}
