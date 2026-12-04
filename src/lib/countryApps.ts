// Curated per-country travel-app lists (NOT live search results — the page
// labels them as a fixed curated list). The 9 countries with experiences get
// their own relevant local apps; every other country gets a sensible
// regional default. No two of the 9 experience countries share the same list.

export interface CountryApp {
  name: string;
  purpose_ar: string;
  url: string;
}

const GLOBAL: Record<string, CountryApp> = {
  maps: { name: 'Google Maps', purpose_ar: 'خرائط وملاحة وتنقّل', url: 'https://maps.google.com' },
  translate: { name: 'Google Translate', purpose_ar: 'ترجمة فورية وكاميرا', url: 'https://translate.google.com' },
  xe: { name: 'XE Currency', purpose_ar: 'أسعار العملات', url: 'https://www.xe.com' },
  booking: { name: 'Booking.com', purpose_ar: 'حجز فنادق', url: 'https://www.booking.com' },
  tripadvisor: { name: 'Tripadvisor', purpose_ar: 'تقييمات أماكن ومطاعم', url: 'https://www.tripadvisor.com' },
  airbnb: { name: 'Airbnb', purpose_ar: 'سكن محلي وشقق', url: 'https://www.airbnb.com' },
  agoda: { name: 'Agoda', purpose_ar: 'حجز فنادق وطيران في آسيا', url: 'https://www.agoda.com' },
};

const LOCAL: Record<string, CountryApp> = {
  talabat: { name: 'Talabat', purpose_ar: 'توصيل طعام ومشتريات', url: 'https://www.talabat.com' },
  careem: { name: 'Careem', purpose_ar: 'سيارات وتوصيل', url: 'https://www.careem.com' },
  blablacar: { name: 'BlaBlaCar', purpose_ar: 'مشاركة سيارات بين المدن', url: 'https://www.blablacar.fr' },
  sncf: { name: 'SNCF Connect', purpose_ar: 'حجز قطارات فرنسا', url: 'https://www.sncf-connect.com' },
  beat: { name: 'Beat', purpose_ar: 'سيارات أجرة في اليونان', url: 'https://thebeat.co' },
  ferryhopper: { name: 'Ferryhopper', purpose_ar: 'حجز عبارات الجزر اليونانية', url: 'https://www.ferryhopper.com' },
  getir: { name: 'Getir', purpose_ar: 'توصيل سريع وبقالة', url: 'https://getir.com' },
  bitaksi: { name: 'BiTaksi', purpose_ar: 'تاكسي في إسطنبول', url: 'https://www.bitaksi.com' },
  rta: { name: 'RTA Dubai', purpose_ar: 'مترو وحافلات ومواصلات دبي', url: 'https://www.rta.ae' },
  grab: { name: 'Grab', purpose_ar: 'سيارات وطعام وتوصيل', url: 'https://www.grab.com' },
  foodpanda: { name: 'Foodpanda', purpose_ar: 'توصيل طعام', url: 'https://www.foodpanda.com' },
  navitime: { name: 'NAVITIME Japan Travel', purpose_ar: 'ملاحة ومواصلات اليابان', url: 'https://japantravel.navitime.com' },
  tabelog: { name: 'Tabelog', purpose_ar: 'دليل مطاعم اليابان', url: 'https://tabelog.com' },
  uber: { name: 'Uber', purpose_ar: 'سيارات أجرة', url: 'https://www.uber.com' },
  bolt: { name: 'Bolt', purpose_ar: 'سيارات أجرة وتوصيل', url: 'https://bolt.eu' },
  indrive: { name: 'inDrive', purpose_ar: 'سيارات بأسعار متفاوض عليها', url: 'https://indrive.com' },
  trainline: { name: 'Trainline', purpose_ar: 'حجز قطارات أوروبا', url: 'https://www.thetrainline.com' },
  lyft: { name: 'Lyft', purpose_ar: 'سيارات أجرة', url: 'https://www.lyft.com' },
  rappi: { name: 'Rappi', purpose_ar: 'توصيل طعام ومشتريات', url: 'https://www.rappi.com' },
  didi: { name: 'DiDi', purpose_ar: 'سيارات أجرة', url: 'https://www.didiglobal.com' },
  app99: { name: '99', purpose_ar: 'سيارات أجرة في البرازيل', url: 'https://99app.com' },
};

const G = GLOBAL;
const L = LOCAL;

// The 9 experience countries — each list is unique.
export const COUNTRY_APPS: Record<string, CountryApp[]> = {
  EG: [L.talabat, L.careem, G.maps, G.translate, G.xe, G.booking],
  MA: [L.careem, L.indrive, G.maps, G.translate, G.xe, G.tripadvisor],
  FR: [L.blablacar, L.sncf, G.maps, G.translate, G.xe, G.booking],
  MV: [G.agoda, G.airbnb, G.maps, G.translate, G.xe, G.tripadvisor],
  GR: [L.beat, L.ferryhopper, G.maps, G.translate, G.xe, G.booking],
  TR: [L.getir, L.bitaksi, G.maps, G.translate, G.xe, G.booking],
  AE: [L.careem, L.rta, L.talabat, G.maps, G.xe, G.booking],
  TH: [L.grab, L.foodpanda, G.agoda, G.maps, G.translate, G.xe],
  JP: [L.navitime, L.tabelog, G.maps, G.translate, G.xe, G.booking],
};

// Sensible regional defaults for the other 187 countries.
const REGION_APPS: Record<string, CountryApp[]> = {
  Africa: [L.indrive, L.bolt, G.maps, G.translate, G.xe, G.booking],
  Asia: [L.grab, G.agoda, G.maps, G.translate, G.xe, G.booking],
  Europe: [L.blablacar, L.trainline, G.maps, G.translate, G.xe, G.booking],
  'North America': [L.uber, L.lyft, G.maps, G.translate, G.xe, G.booking],
  'South America': [L.rappi, L.app99, G.maps, G.translate, G.xe, G.booking],
  Oceania: [L.didi, L.uber, G.maps, G.translate, G.xe, G.booking],
};

const GLOBAL_DEFAULT: CountryApp[] = [G.maps, G.translate, G.xe, G.booking, G.tripadvisor];

export function countryAppsFor(code: string, region?: string | null): CountryApp[] {
  if (COUNTRY_APPS[code]) return COUNTRY_APPS[code];
  if (region && REGION_APPS[region]) return REGION_APPS[region];
  return GLOBAL_DEFAULT;
}

// ---- Per-app tile styling: brand colour + a text glyph/emoji. No hotlinked
// trademark logo files — colour + glyph only. Unknown apps fall back to the
// royal-purple + gold theme.
export interface AppStyle {
  bg: string;
  glyph: string;
}

export const APP_STYLES: Record<string, AppStyle> = {
  'Google Maps': { bg: '#34A853', glyph: '📍' },
  'Google Translate': { bg: '#4285F4', glyph: '🌐' },
  'XE Currency': { bg: '#0A5C9E', glyph: '💱' },
  'Booking.com': { bg: '#003580', glyph: '🛏️' },
  Tripadvisor: { bg: '#00AF87', glyph: '🦉' },
  Airbnb: { bg: '#FF5A5F', glyph: '🏠' },
  Agoda: { bg: '#5392F9', glyph: '🏨' },
  Talabat: { bg: '#FF5A00', glyph: '🍔' },
  Careem: { bg: '#00A862', glyph: '🚗' },
  BlaBlaCar: { bg: '#00AFF5', glyph: '🚗' },
  'SNCF Connect': { bg: '#0088CE', glyph: '🚆' },
  Beat: { bg: '#1B1B1B', glyph: '🚕' },
  Ferryhopper: { bg: '#1E88E5', glyph: '⛴️' },
  Getir: { bg: '#5D3EBC', glyph: '🛵' },
  BiTaksi: { bg: '#B8860B', glyph: '🚕' },
  'RTA Dubai': { bg: '#0072BC', glyph: '🚌' },
  Grab: { bg: '#00B14F', glyph: '🛵' },
  Foodpanda: { bg: '#D70F64', glyph: '🍜' },
  'NAVITIME Japan Travel': { bg: '#E60012', glyph: '🗾' },
  Tabelog: { bg: '#FF8C00', glyph: '🍣' },
  Uber: { bg: '#111111', glyph: '🚗' },
  Bolt: { bg: '#32BB42', glyph: '🚗' },
  inDrive: { bg: '#7AC74F', glyph: '🚗' },
  Trainline: { bg: '#00A88F', glyph: '🚆' },
  Lyft: { bg: '#FF00BF', glyph: '🚗' },
  Rappi: { bg: '#FF441F', glyph: '🛵' },
  DiDi: { bg: '#F26621', glyph: '🚗' },
  '99': { bg: '#C9A227', glyph: '🚕' },
};

export function appStyleFor(name: string): AppStyle {
  return APP_STYLES[name] ?? { bg: 'linear-gradient(135deg, #6d28d9, #4c1d95)', glyph: name.trim().charAt(0) };
}
