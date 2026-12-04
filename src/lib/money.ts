// Money rules — identical to the original sfraa (demo/test mode throughout:
// no real payment gateway is connected; all payments are recorded in the
// earnings ledger as test-mode entries).

export const VIEW_RATE_PER_1000 = 5; // $5 per 1,000 unique views
export const MIN_WITHDRAWAL_CENTS = 2000; // $20 minimum withdrawal
export const GOLD_CLUB_MONTHLY_CENTS = 999; // Gold Club $9.99/month
export const GOLD_CLUB_CONSULT_DISCOUNT = 0.3; // members get 30% off consultations
export const BRING_COMMISSION = 0.1; // traveler takes 10% commission on bring-me items
export const AD_CREATOR_SHARE = 0.6; // traveler earns 60% of sponsored-ad price
export const REFERRAL_REWARD_RATE = 0.1; // 10% of an invited member's first payment
export const UNIQUE_VIEW_WINDOW = 'per visitor per day'; // one unique view per viewer per day

export interface GiftItem {
  key: string;
  name_ar: string;
  name_en: string;
  price_cents: number;
  emoji: string;
  luxury: boolean;
}

// Gifts catalog — matches the original sfraa preview GIFTS exactly
// (12 gifts, $1 postcard to $10,000 around-the-world first class;
// the 5 luxury gifts are yacht, balloon, jet, island, around-the-world).
export const GIFTS: GiftItem[] = [
  { key: 'postcard', name_ar: 'بطاقة بريدية من الرحلة', name_en: 'Trip postcard', price_cents: 100, emoji: '💌', luxury: false },
  { key: 'compass', name_ar: 'بوصلة المسافر', name_en: 'Traveler compass', price_cents: 300, emoji: '🧭', luxury: false },
  { key: 'map', name_ar: 'خريطة سفر مطوية', name_en: 'Folded travel map', price_cents: 500, emoji: '🗺️', luxury: false },
  { key: 'backpack', name_ar: 'حقيبة ظهر رحّالة', name_en: 'Explorer backpack', price_cents: 1000, emoji: '🎒', luxury: false },
  { key: 'camera', name_ar: 'كاميرا رحلات', name_en: 'Travel camera', price_cents: 2000, emoji: '📷', luxury: false },
  { key: 'flight', name_ar: 'تذكرة طيران', name_en: 'Flight ticket', price_cents: 3500, emoji: '✈️', luxury: false },
  { key: 'hotel-night', name_ar: 'ليلة في فندق بوتيك', name_en: 'Boutique hotel night', price_cents: 7500, emoji: '🏨', luxury: false },
  { key: 'yacht', name_ar: 'يخت خاص عند الغروب', name_en: 'Private sunset yacht', price_cents: 50000, emoji: '🛥️', luxury: true },
  { key: 'balloon', name_ar: 'منطاد ذهبي فوق كابادوكيا', name_en: 'Golden balloon over Cappadocia', price_cents: 100000, emoji: '🎈', luxury: true },
  { key: 'jet', name_ar: 'طائرة خاصة', name_en: 'Private jet', price_cents: 250000, emoji: '🛩️', luxury: true },
  { key: 'island', name_ar: 'جزيرة خاصة لأسبوع', name_en: 'Private island for a week', price_cents: 500000, emoji: '🏝️', luxury: true },
  { key: 'world-first-class', name_ar: 'حول العالم — درجة أولى', name_en: 'Around the world — first class', price_cents: 1000000, emoji: '🌍', luxury: true },
];

export function viewEarningsCents(uniqueViews: number): number {
  return Math.floor((uniqueViews / 1000) * VIEW_RATE_PER_1000 * 100);
}

export function formatUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
