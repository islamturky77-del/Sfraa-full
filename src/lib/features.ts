// Store-release feature flags. Money features (gold club, gifts, earnings,
// withdrawals, paid bookings, market, consultations) are simulated in this
// codebase, so they are OFF by default for the App Store / Google Play
// release. Re-enable only when real payments (IAP / Play Billing) exist:
//   NEXT_PUBLIC_ENABLE_MONEY=true
export const MONEY_FEATURES = process.env.NEXT_PUBLIC_ENABLE_MONEY === 'true';

// Sections hidden from navigation and blocked by middleware while the flag
// is off. Code stays in place so the features can return later.
export const HIDDEN_ROUTES = [
  '/gold', '/earnings', '/market', '/bring', '/guides', '/trips', '/consultations',
];
export const HIDDEN_API_ROUTES = [
  '/api/gold', '/api/earnings', '/api/gifts', '/api/market', '/api/bring',
  '/api/consultations', '/api/guides/bookings', '/api/trips', '/api/ads',
];
