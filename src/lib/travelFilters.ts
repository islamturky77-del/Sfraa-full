// Shared travel filter vocabulary (search / planner / map / country).
// Experiences store English keys (seed.sql: trip_type city/beach/family/…,
// budget_tier economy/mixed/luxury, season winter/…), while the UI shows
// Arabic labels. Every filter coming from the UI must be translated through
// these maps before it hits the DB — an exact eq() on the Arabic label
// matches nothing. Already-English values pass through unchanged.

export const TRIP_TYPE_AR_TO_EN: Record<string, string> = {
  'عائلي': 'family', 'مغامرة': 'adventure', 'ثقافي': 'culture',
  'شاطئ': 'beach', 'طعام': 'food', 'تاريخي': 'history', 'مدينة': 'city',
  'ثنائي': 'couple', 'شبابي': 'youth', 'أطفال': 'kids', 'فردي': 'solo',
  'رومانسي': 'romantic', 'اقتصادي': 'budget', 'فاخر': 'luxury',
};

export const TRIP_TYPE_EN_TO_AR: Record<string, string> = {
  family: 'عائلي', adventure: 'مغامرة', culture: 'ثقافي', beach: 'شاطئ',
  food: 'طعام', history: 'تاريخي', city: 'مدينة', couple: 'ثنائي',
  youth: 'شبابي', kids: 'أطفال', solo: 'فردي', romantic: 'رومانسي',
  budget: 'اقتصادي', luxury: 'فاخر',
};

/** Trip types offered in filter UIs (value = stored English key). */
export const TRIP_TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: 'family', label: 'عائلي' },
  { value: 'culture', label: 'ثقافي' },
  { value: 'beach', label: 'شاطئ' },
  { value: 'city', label: 'مدينة' },
  { value: 'couple', label: 'ثنائي' },
  { value: 'youth', label: 'شبابي' },
  { value: 'kids', label: 'أطفال' },
  { value: 'solo', label: 'فردي' },
  { value: 'adventure', label: 'مغامرة' },
  { value: 'food', label: 'طعام' },
  { value: 'history', label: 'تاريخي' },
  { value: 'romantic', label: 'رومانسي' },
];

export const BUDGET_AR_TO_EN: Record<string, string> = {
  'اقتصادي': 'economy', 'متوسط': 'mixed', 'فاخر': 'luxury',
  budget: 'economy', mid: 'mixed',
};

export const BUDGET_EN_TO_AR: Record<string, string> = {
  economy: 'اقتصادي', mixed: 'متوسط', luxury: 'فاخر', budget: 'اقتصادي', mid: 'متوسط',
};

export const BUDGET_OPTIONS: { value: string; label: string }[] = [
  { value: 'economy', label: 'اقتصادي' },
  { value: 'mixed', label: 'متوسط' },
  { value: 'luxury', label: 'فاخر' },
];

export const SEASON_AR_TO_EN: Record<string, string> = {
  'شتاء': 'winter', 'ربيع': 'spring', 'صيف': 'summer', 'خريف': 'autumn',
};

export const SEASON_EN_TO_AR: Record<string, string> = {
  winter: 'شتاء', spring: 'ربيع', summer: 'صيف', autumn: 'خريف', fall: 'خريف',
};

export const SEASON_OPTIONS: { value: string; label: string }[] = [
  { value: 'winter', label: 'شتاء' },
  { value: 'spring', label: 'ربيع' },
  { value: 'summer', label: 'صيف' },
  { value: 'autumn', label: 'خريف' },
];

export type ExperienceSort = 'latest' | 'top-rated' | 'popular' | 'cheapest';

export const SORT_OPTIONS: { value: ExperienceSort; label: string }[] = [
  { value: 'top-rated', label: 'الأعلى تقييمًا' },
  { value: 'latest', label: 'الأحدث' },
  { value: 'popular', label: 'الأكثر مشاهدة' },
  { value: 'cheapest', label: 'الأرخص' },
];

export function normalizeSort(raw: string | null | undefined): ExperienceSort {
  return raw === 'top-rated' || raw === 'popular' || raw === 'cheapest' ? raw : 'latest';
}

/** Translate an Arabic (or English) filter value to the stored English key. */
export function mapFilterParam(
  raw: string | null | undefined,
  map: Record<string, string>,
): string | null {
  if (!raw) return null;
  const v = raw.trim();
  if (!v) return null;
  return map[v] ?? map[v.toLowerCase()] ?? v;
}

export function tripTypeLabel(v: string | null | undefined): string {
  if (!v) return '';
  return TRIP_TYPE_EN_TO_AR[v] ?? v;
}

export function budgetLabel(v: string | null | undefined): string {
  if (!v) return '';
  return BUDGET_EN_TO_AR[v] ?? v;
}

export function seasonLabel(v: string | null | undefined): string {
  if (!v) return '';
  return SEASON_EN_TO_AR[v] ?? v;
}

export const REGION_EN_TO_AR: Record<string, string> = {
  Africa: 'أفريقيا', Asia: 'آسيا', Europe: 'أوروبا',
  'North America': 'أمريكا الشمالية', 'South America': 'أمريكا الجنوبية',
  Oceania: 'أوقيانوسيا',
};

export function regionLabel(v: string | null | undefined): string {
  if (!v) return '';
  return REGION_EN_TO_AR[v] ?? v;
}
