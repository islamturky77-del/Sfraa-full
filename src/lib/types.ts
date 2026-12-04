// Row types — must match supabase/schema.sql exactly (same table/column names).
// The DB batch owns schema.sql; every other batch imports types from here and
// must NOT rename tables or columns. Add new fields only by agreement.

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  username: string;
  bio: string | null;
  nationality: string | null;
  city: string | null;
  website: string | null;
  role: 'traveler' | 'explorer';
  is_admin: boolean;
  is_verified: boolean;
  avatar_url: string | null;
  cover_url: string | null;
  consult_price_cents: number;
  referral_code: string;
  referred_by: string | null;
  points: number;
  created_at: string;
}

export interface CountryRow {
  code: string;
  name_ar: string;
  name_en: string;
  capital_ar: string | null;
  capital_en: string | null;
  currency: string | null;
  currency_symbol: string | null;
  population: number | null;
  population_year: number | null;
  languages: string[];
  region: string | null;
  area_km2: number | null;
  calling_code: string | null;
  lat: number | null;
  lng: number | null;
}

export interface ExperienceRow {
  id: string;
  author_id: string;
  country_code: string;
  title: string;
  title_en: string | null;
  body: string;
  body_en: string | null;
  trip_type: string | null;
  season: string | null;
  days: number | null;
  budget_tier: string | null;
  city: string | null;
  tip: string | null;
  best_time: string | null;
  avoid: string | null;
  economy_total: number | null;
  luxury_total: number | null;
  economy_plan: Record<string, unknown> | null;
  luxury_plan: Record<string, unknown> | null;
  cover_image_url: string | null;
  images: string[];
  views_count: number;
  likes_count: number;
  rating_avg: number;
  rating_count: number;
  published_at: string;
  created_at: string;
}

export interface CommentRow {
  id: string;
  experience_id: string;
  author_id: string;
  parent_id: string | null;
  body: string;
  created_at: string;
}

export interface PhraseRow {
  id: string;
  language: string;
  phrase: string;
  pronunciation_ar: string | null;
  meaning_ar: string | null;
  meaning_en: string | null;
  category: string | null;
  author_id: string | null;
  votes: number;
  is_builtin: boolean;
  created_at: string;
  /** Natural-voice recording URL (Supabase Storage) or null when the phrase has no recording. */
  audio_url?: string | null;
}

export interface StoryRow {
  id: string;
  author_id: string;
  caption: string | null;
  photo_url: string | null;
  country_code: string | null;
  expires_at: string;
  created_at: string;
}

export interface PollRow {
  id: string;
  author_id: string;
  question: string;
  question_type: string | null;
  options: string[];
  status: 'open' | 'closed';
  winning_option: number | null;
  linked_experience_id: string | null;
  created_at: string;
}

export interface GuideRow {
  user_id: string;
  city: string;
  country_code: string;
  tour_types: string[];
  languages: string[];
  hourly_rate: number;
  years_residence: number;
  max_group: number;
  is_active: boolean;
  bio: string | null;
  created_at: string;
  // Preview rating baseline (round 4): the guide's published totals from
  // before this DB (e.g. 4.9 from 132 reviews). The API blends these with
  // real guide_reviews rows so new reviews still move the average.
  rating_base_avg?: number | null;
  rating_base_count?: number | null;
}

export interface GuideBookingRow {
  id: string;
  guide_id: string;
  client_id: string;
  tour_type: string;
  tour_date: string;
  start_time: string;
  hours: number;
  total_cents: number;
  status: 'pending' | 'accepted' | 'completed' | 'cancelled' | 'declined';
  created_at: string;
}

export interface ConsultationRow {
  id: string;
  traveler_id: string;
  client_id: string;
  price_cents: number;
  status: 'active' | 'expired';
  expires_at: string;
  created_at: string;
}

export interface GroupTripRow {
  id: string;
  destination: string;
  title: string;
  start_date: string;
  end_date: string;
  days: number;
  price_cents: number;
  seats_total: number;
  seats_taken: number;
  program: Record<string, unknown> | null;
  includes: string[];
  poster_url: string | null;
  status: 'open' | 'closed';
  created_at: string;
}

export interface SouvenirRow {
  id: string;
  seller_id: string;
  country_code: string;
  title: string;
  story: string | null;
  place_bought: string | null;
  price_cents: number;
  photo_url: string | null;
  category: string | null;
  status: 'available' | 'sold';
  created_at: string;
}

export interface BringTripRow {
  id: string;
  traveler_id: string;
  country_code: string;
  depart_date: string;
  return_date: string | null;
  status: 'open' | 'closed';
  created_at: string;
}

export interface BringRequestRow {
  id: string;
  trip_id: string;
  requester_id: string;
  item_name: string;
  category: string | null;
  description: string | null;
  photo_url: string | null;
  max_budget_cents: number;
  agreed_price_cents: number | null;
  status: 'pending' | 'accepted' | 'declined' | 'purchased' | 'delivered' | 'cancelled';
  purchase_photo_url: string | null;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  kind: string;
  title: string;
  body: string | null;
  ref_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface TripPlanRow {
  id: string;
  user_id: string;
  country_code: string;
  days: number;
  budget_cents: number;
  tier: string | null;
  title: string | null;
  notes: string | null;
  plan_json: Record<string, unknown> | null;
  created_at: string;
}

export interface PlaceRow {
  id: string;
  country_code: string;
  category: string;
  name: string;
  name_en: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  rating: number | null;
  tags: Record<string, unknown> | null;
  source: string;
  cached_at: string;
}

export interface ChallengeRow {
  id: string;
  title: string;
  week_start: string;
  status: 'open' | 'closed';
  created_at: string;
}

export interface LedgerRow {
  id: string;
  user_id: string;
  kind: string;
  amount_cents: number;
  ref_id: string | null;
  created_at: string;
}

// --- Row types added by the DB batch for the remaining schema tables ---
// (same table/column names as supabase/schema.sql).

export interface SessionRow {
  id: string;
  user_id: string;
  token: string;
  expires_at: string;
  created_at: string;
}

export interface ExperienceViewRow {
  id: string;
  experience_id: string;
  viewer_id: string | null;
  viewer_hash: string;
  viewed_on: string;
  created_at: string;
}

export interface LikeRow {
  user_id: string;
  experience_id: string;
  created_at: string;
}

export interface SaveRow {
  user_id: string;
  experience_id: string;
  created_at: string;
}

export interface FollowRow {
  follower_id: string;
  following_id: string;
  created_at: string;
}

export interface CountryFollowRow {
  user_id: string;
  country_code: string;
  created_at: string;
}

export interface RatingRow {
  id: string;
  user_id: string;
  experience_id: string;
  stars: number;
  created_at: string;
}

export interface PhraseVoteRow {
  user_id: string;
  phrase_id: string;
  created_at: string;
}

export interface PollVoteRow {
  user_id: string;
  poll_id: string;
  option_index: number;
  created_at: string;
}

export interface ChallengeEntryRow {
  id: string;
  challenge_id: string;
  traveler_id: string;
  experience_id: string | null;
  created_at: string;
}

export interface ChallengeVoteRow {
  id: string;
  user_id: string;
  challenge_id: string;
  entry_id: string;
  created_at: string;
}

export interface GamePlayRow {
  id: string;
  user_id: string;
  played_on: string;
  country_code: string | null;
  correct: boolean;
  points_earned: number;
  created_at: string;
}

export interface CheckinRow {
  id: string;
  user_id: string;
  checked_on: string;
  streak: number;
  created_at: string;
}

export interface GuideReviewRow {
  id: string;
  booking_id: string;
  guide_id: string;
  reviewer_id: string;
  stars: number;
  body: string | null;
  created_at: string;
}

export interface ConsultMessageRow {
  id: string;
  consultation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export interface GroupBookingRow {
  id: string;
  trip_id: string;
  user_id: string;
  seats: number;
  total_cents: number;
  status: 'pending' | 'confirmed' | 'cancelled';
  created_at: string;
}

export interface SouvenirMessageRow {
  id: string;
  souvenir_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export interface DealRatingRow {
  id: string;
  deal_type: string;
  deal_id: string;
  rater_id: string;
  rated_id: string | null;
  stars: number;
  body: string | null;
  created_at: string;
}

export interface WithdrawalRow {
  id: string;
  user_id: string;
  amount_cents: number;
  method: string | null;
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  created_at: string;
}

export interface GiftRow {
  id: string;
  gift_key: string;
  sender_id: string;
  receiver_id: string;
  experience_id: string | null;
  amount_cents: number;
  message: string | null;
  created_at: string;
}

export interface SponsoredAdRow {
  id: string;
  creator_id: string;
  traveler_id: string | null;
  experience_id: string | null;
  title: string;
  body: string | null;
  image_url: string | null;
  target_country_code: string | null;
  price_cents: number;
  expires_at: string | null;
  status: 'pending' | 'active' | 'ended' | 'rejected';
  created_at: string;
}

export interface GoldMembershipRow {
  id: string;
  user_id: string;
  starts_at: string;
  ends_at: string;
  amount_cents: number;
  status: 'active' | 'expired' | 'cancelled';
  created_at: string;
}

export interface ReferralRow {
  id: string;
  referrer_id: string;
  referred_id: string;
  referral_code: string;
  reward_cents: number;
  created_at: string;
}

export interface DuelRow {
  id: string;
  challenger_id: string;
  opponent_id: string;
  kind: 'countries' | 'points';
  week_start: string | null;
  country_code: string | null;
  topic: string | null;
  status: 'pending' | 'accepted' | 'declined' | 'completed' | 'cancelled';
  winner_id: string | null;
  created_at: string;
}
