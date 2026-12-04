// Distinct thumbnail photo per famous place (places_cache seed rows).
// Every URL below is a stable Wikimedia Commons Special:FilePath link that
// was curl-verified 2026-12-04 to return HTTP 200 with content-type image/*.
// Keyed by the place's English name (places_cache.name_en); fall back to
// the country hero image only when a place has no entry here.
const W = 'https://commons.wikimedia.org/wiki/Special:FilePath/';

export const PLACE_PHOTOS: Record<string, string> = {
  // Egypt
  'Giza Pyramids': `${W}All%20Gizah%20Pyramids.jpg`,
  'Grand Egyptian Museum': `${W}Grand%20Egyptian%20Museum.jpg`,
  'Karnak Temple': `${W}Karnak%20temple.jpg`,
  'Cairo Citadel': `${W}Cairo%20Citadel.jpg`,
  'Khan el-Khalili': `${W}Khan%20El%20Khalili.jpg`,
  // France
  'Eiffel Tower': `${W}Tour%20Eiffel%20Wikimedia%20Commons.jpg`,
  'Louvre Museum': `${W}Louvre%20Museum%20Wikimedia%20Commons.jpg`,
  'Notre-Dame Cathedral': `${W}Notre-Dame%20de%20Paris%202013-07-24.jpg`,
  'Arc de Triomphe': `${W}Arc%20de%20Triomphe%2C%20Paris%2021%20October%202010.jpg`,
  // Maldives
  'Malé Beach': `${W}Beach%20Scene%20-%20Male%20-%20Maldives%20-%2001%20%2814064527178%29.jpg`,
  'Maafushi Island': `${W}Maafushi%20island.jpg`,
  'Banana Reef': `${W}Banana%20Reef.jpg`,
  // Greece
  'Acropolis of Athens': `${W}Attica%2006-13%20Athens%2050%20View%20from%20Philopappos%20-%20Acropolis%20Hill.jpg`,
  Oia: `${W}Oia%2C%20Santorini%2C%20Greece.jpg`,
  'Red Beach': `${W}Red%20Beach%2C%20Santorini.jpg`,
  'Palace of Knossos': `${W}Knossos%20palace.jpg`,
  // Turkey
  'Hagia Sophia': `${W}Hagia%20Sophia%2C%20Istanbul.jpg`,
  'Blue Mosque': `${W}Blue%20Mosque%2C%20Istanbul%2C%20Turkey.jpg`,
  'Grand Bazaar': `${W}Grand%20Bazaar%2C%20Istanbul.jpg`,
  Cappadocia: `${W}Cappadocia%20Aerial%20View%20Landscape.jpg`,
  // UAE
  'Burj Khalifa': `${W}Burj%20dubai%203.11.08.jpg`,
  'Gold Souk': `${W}Dubai%20Gold%20Souk.jpg`,
  'Sheikh Zayed Grand Mosque': `${W}SZGM%2C%20Abu%20Dhabi%20%28IMG%2020230812%20132052%29.jpg`,
  'Palm Jumeirah': `${W}Palm%20Jumeirah%2C%20Dubai.jpg`,
  // Thailand
  'Wat Arun': `${W}Wat%20Arun%2C%20Bangkok.jpg`,
  'Grand Palace': `${W}Grand%20Palace%20Bangkok.jpg`,
  'Chatuchak Market': `${W}Chatuchak%20Weekend%20Market.jpg`,
  'Railay Beach': `${W}Railay%20Beach.jpg`,
  // Japan
  'Kiyomizu-dera': `${W}Kiyomizu-dera.jpg`,
  'Fushimi Inari Shrine': `${W}Fushimi%20Inari%20Shrine.jpg`,
  'Gion District': `${W}Wooden%20and%20bamboo%20facades%20of%20dwellings%20with%20sudare%20in%20a%20cobbled%20street%20of%20Gion%2C%20perspective%20effect%20with%20vanishing%20point%2C%20Kyoto%2C%20Japan.jpg`,
  'Mount Fuji': `${W}Mount%20Fuji%20from%20Lake%20Kawaguchi.jpg`,
  // Morocco
  'Jemaa el-Fnaa': `${W}Jemaa%20el-Fnaa.jpg`,
  'Majorelle Garden': `${W}Majorelle%20Garden.jpg`,
  'Fes el Bali': `${W}Fez%2C%20Morocco.jpg`,
  Chefchaouen: `${W}Chefchaouen.jpg`,
};

export function placePhotoFor(nameEn: string | null | undefined): string | null {
  if (!nameEn) return null;
  return PLACE_PHOTOS[nameEn] ?? PLACE_PHOTOS[nameEn.trim()] ?? null;
}
