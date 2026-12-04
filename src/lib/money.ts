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
}

// Gifts catalog — $1 postcard to $10,000 around-the-world (first class).
export const GIFTS: GiftItem[] = [
  { key: 'postcard', name_ar: 'بطاقة بريدية', name_en: 'Postcard', price_cents: 100, emoji: '💌' },
  { key: 'coffee', name_ar: 'قهوة على الطريق', name_en: 'Road coffee', price_cents: 500, emoji: '☕' },
  { key: 'meal', name_ar: 'وجبة محلية', name_en: 'Local meal', price_cents: 1500, emoji: '🍽️' },
  { key: 'souvenir', name_ar: 'تذكار', name_en: 'Souvenir', price_cents: 2500, emoji: '🎁' },
  { key: 'hotel-night', name_ar: 'ليلة فندق', name_en: 'Hotel night', price_cents: 10000, emoji: '🏨' },
  { key: 'flight', name_ar: 'تذكرة طيران', name_en: 'Flight ticket', price_cents: 50000, emoji: '✈️' },
  { key: 'world-first-class', name_ar: 'لفّة حول العالم — درجة أولى', name_en: 'Around the world — first class', price_cents: 1000000, emoji: '🌍' },
];

export function viewEarningsCents(uniqueViews: number): number {
  return Math.floor((uniqueViews / 1000) * VIEW_RATE_PER_1000 * 100);
}

export function formatUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
