import { CINEMA_BOOKING } from '@/lib/cinema';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Cinema source: Wikidata (CC0) via the public SPARQL endpoint — no API key,
 * commercial use permitted, attribution shown in the UI. TMDB/OMDb free tiers
 * are non-commercial, and specialist showtime APIs (MovieGlu, International
 * Showtimes) are paid licences, so they are not used. See docs/cinema-source.md.
 *
 * Honesty rules: a film is labelled "country" only when Wikidata records a
 * release date with that country as place of publication, "local" when it is
 * a production of that country, otherwise "global" (recent worldwide release —
 * the user must confirm local screening via the official booking links).
 * No showtimes are ever invented.
 */
const COUNTRY_QID: Record<string, string> = {
  SA: 'Q851', EG: 'Q79', AE: 'Q878', QA: 'Q846',
  KW: 'Q817', BH: 'Q398', OM: 'Q842', LB: 'Q822',
};
type Movie = {
  id: string; title: string; poster: string | null; rating: number;
  genres: string[]; runtime: number | null; release: string;
  scope: 'country' | 'local' | 'global'; sourceUrl: string;
};

function sparql(from: string, to: string) {
  return `SELECT ?film ?filmLabel ?date ?place ?origin ?genreLabel ?duration ?image ?sitelinks WHERE {
  { SELECT ?film (MAX(?sl) AS ?sitelinks) WHERE {
      ?film wdt:P31 wd:Q11424; p:P577 ?st0.
      ?st0 ps:P577 ?date0.
      FILTER(?date0 >= "${from}T00:00:00Z"^^xsd:dateTime && ?date0 <= "${to}T00:00:00Z"^^xsd:dateTime)
      OPTIONAL { ?film wikibase:sitelinks ?sl. }
    } GROUP BY ?film ORDER BY DESC(?sitelinks) LIMIT 80 }
  ?film p:P577 ?st. ?st ps:P577 ?date.
  FILTER(?date >= "${from}T00:00:00Z"^^xsd:dateTime && ?date <= "${to}T00:00:00Z"^^xsd:dateTime)
  OPTIONAL { ?st pq:P291 ?place. }
  OPTIONAL { ?film wdt:P495 ?origin. }
  OPTIONAL { ?film wdt:P136 ?genre. }
  OPTIONAL { ?film wdt:P2047 ?duration. }
  OPTIONAL { ?film wdt:P18 ?image. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "ar,en". }
}`;
}

export async function GET(req: Request) {
  const code = (new URL(req.url).searchParams.get('country') || '').toUpperCase().slice(0, 2);
  const booking = CINEMA_BOOKING[code] ?? [];
  const qid = COUNTRY_QID[code];
  const now = new Date();
  const from = new Date(now.getTime() - 50 * 864e5).toISOString().slice(0, 10);
  const to = new Date(now.getTime() + 100 * 864e5).toISOString().slice(0, 10);
  try {
    const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql(from, to))}`;
    const r = await fetch(url, {
      headers: {
        Accept: 'application/sparql-results+json',
        'User-Agent': 'SfraaTravelApp/1.0 (https://sfraa-full-islamturky.vercel.app; islamturky@maisonforte.org)',
      },
      next: { revalidate: 21600 },
    });
    if (!r.ok) throw new Error(`Wikidata ${r.status}`);
    const data = await r.json();
    const rows: Record<string, { value: string }>[] = data?.results?.bindings ?? [];
    const byFilm = new Map<string, Movie & { pop: number; dateMs: number }>();
    for (const row of rows) {
      const filmUrl = row.film?.value || '';
      const id = filmUrl.split('/').pop() || '';
      const date = (row.date?.value || '').slice(0, 10);
      if (!id || !date) continue;
      const place = (row.place?.value || '').split('/').pop();
      const origin = (row.origin?.value || '').split('/').pop();
      const scope: Movie['scope'] = qid && place === qid ? 'country' : qid && origin === qid ? 'local' : 'global';
      const existing = byFilm.get(id);
      const genre = row.genreLabel?.value;
      if (existing) {
        if (genre && !existing.genres.includes(genre)) existing.genres.push(genre);
        // Prefer the country-specific release date/scope over a global one.
        if (scope !== 'global' && existing.scope === 'global') {
          existing.scope = scope; existing.release = date; existing.dateMs = Date.parse(date);
        }
        continue;
      }
      const image = row.image?.value || null;
      byFilm.set(id, {
        id,
        title: row.filmLabel?.value || id,
        poster: image ? `${image}${image.includes('?') ? '&' : '?'}width=342` : null,
        rating: 0,
        genres: genre ? [genre] : [],
        runtime: row.duration ? Math.round(Number(row.duration.value)) || null : null,
        release: date,
        scope,
        sourceUrl: filmUrl,
        pop: Number(row.sitelinks?.value || 0),
        dateMs: Date.parse(date),
      });
    }
    const all = [...byFilm.values()];
    const rank = (m: Movie & { pop: number }) =>
      (m.scope === 'country' ? 0 : m.scope === 'local' ? 1 : 2) * 10000 - m.pop;
    const todayMs = Date.parse(now.toISOString().slice(0, 10));
    const strip = ({ pop: _pop, dateMs: _d, ...m }: Movie & { pop: number; dateMs: number }): Movie => m;
    const nowPlaying = all.filter(m => m.dateMs <= todayMs).sort((a, b) => rank(a) - rank(b)).slice(0, 12).map(strip);
    const upcoming = all.filter(m => m.dateMs > todayMs).sort((a, b) => rank(a) - rank(b)).slice(0, 12).map(strip);
    return Response.json({
      ok: true, configured: true, country: code, booking,
      now: nowPlaying, upcoming,
      attribution: 'بيانات الأفلام وتواريخ الإصدار من Wikidata (CC0). شارة «إصدار عالمي» تعني أن الفيلم حديث عالميًا وتأكد من عرضه وحجزه في دولتك من روابط السينمات الرسمية؛ مواعيد الحفلات من السينمات نفسها.',
    });
  } catch {
    return Response.json({
      ok: true, configured: true, country: code, now: [], upcoming: [], booking,
      message: 'تعذر جلب قائمة الأفلام الآن، جرّب روابط الحجز المباشرة.',
    });
  }
}
