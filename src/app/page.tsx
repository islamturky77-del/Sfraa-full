import Link from 'next/link';
import dynamicImport from 'next/dynamic';
import { Shell, Card } from '@/components/ui';
import { T, Localized } from '@/components/LanguageToggle';
import { coverFor } from '@/lib/images';
import { getCatalogData } from '@/lib/catalog';
import { getServerClient } from '@/lib/supabase';
import { countryAppsFor } from '@/lib/countryApps';
import { toppedUpPlaceCount, mapPlaceCategory, type PlaceNameRef } from '@/lib/placesData';
import {
  StoriesRail,
  TrendingSection,
  HomeGiftSection,
  HomeFeed,
  AtlasSection,
  HeroSearch,
  PwaInstallSection,
} from '@/components/StoriesRail';
import type { FeedExp, AtlasCountry, HeroCountry, HeroPlace, TopCountry } from '@/components/StoriesRail';
import type { GiftRecipient } from '@/components/GiftModal';
import { MONEY_FEATURES } from '@/lib/features';
import styles from './home.module.css';
import { AnimatedNumber, Reveal } from '@/components/Animated';
import type { LitCountry } from '@/components/Globe';

// Fresh data on every request, like the old no-store self-fetch — but read
// directly from the database (src/lib/catalog.ts) instead of an HTTP hop
// to our own /api/catalog route.
export const dynamic = 'force-dynamic';

const Globe = dynamicImport(() => import('@/components/Globe'), { ssr: false });

async function getCatalog() {
  try {
    return await getCatalogData();
  } catch {
    return null;
  }
}

/** Extra home data the catalog helper does not return: all experiences
 *  (the filterable feed needs all of them, not just the top 8 featured)
 *  and the famous-places rows (36 seeded) for hero search + atlas counts. */
async function getHomeExtras() {
  try {
    const db = getServerClient();
    const [expsRes, usersRes, placesRes] = await Promise.all([
      db.from('experiences').select('*').order('views_count', { ascending: false }),
      db.from('users').select('id,name'),
      db.from('places_cache').select('country_code,name,name_en,category'),
    ]);
    return {
      experiences: (expsRes.data ?? []) as {
        id: string;
        author_id: string;
        country_code: string;
        title: string;
        economy_total: number | null;
        luxury_total: number | null;
        rating_avg: number;
        views_count: number;
        cover_image_url: string | null;
      }[],
      users: (usersRes.data ?? []) as { id: string; name: string }[],
      places: (placesRes.data ?? []) as HeroPlace[],
    };
  } catch {
    return { experiences: [], users: [], places: [] };
  }
}

export default async function HomePage() {
  const catalog = await getCatalog();
  const stats = catalog?.stats ?? { countries: 196, countriesWithExperiences: 9, experiences: 11, totalViews: 12639 };
  const featured = catalog?.featured ?? [];
  const countries = catalog?.countries ?? [];
  const lit: LitCountry[] = countries
    .filter((c: { experience_count: number }) => c.experience_count > 0)
    .map((c: { code: string; name_ar: string; experience_count: number }) => ({
      code: c.code,
      name_ar: c.name_ar,
      count: c.experience_count,
    }));

  const extras = await getHomeExtras();
  const authorName = new Map(extras.users.map((u) => [u.id, u.name]));
  const countryName = new Map(countries.map((c: { code: string; name_ar: string }) => [c.code, c.name_ar]));

  // Feed: all experiences with author + country names and cover.
  const feedExps: FeedExp[] = extras.experiences.map((e) => ({
    id: e.id,
    title: e.title,
    country_code: e.country_code,
    country_name: countryName.get(e.country_code) ?? e.country_code,
    author_name: authorName.get(e.author_id) ?? 'مسافر',
    economy_total: e.economy_total,
    luxury_total: e.luxury_total,
    rating_avg: e.rating_avg,
    views_count: e.views_count,
    cover: coverFor(e.country_code, e.cover_image_url),
  }));

  // Trending card 1 (preview renderTrend): top country by summed views.
  const viewsByCountry = new Map<string, { views: number; count: number }>();
  for (const e of extras.experiences) {
    const cur = viewsByCountry.get(e.country_code) ?? { views: 0, count: 0 };
    viewsByCountry.set(e.country_code, { views: cur.views + (e.views_count ?? 0), count: cur.count + 1 });
  }
  let topCountry: TopCountry | null = null;
  for (const [code, v] of viewsByCountry) {
    if (!topCountry || v.views > topCountry.views) {
      topCountry = { code, name_ar: countryName.get(code) ?? code, views: v.views, expCount: v.count };
    }
  }

  // Atlas + hero search: place counts per country — the SAME topped-up
  // list the country pages show (seeded DB rows first, then the static
  // top-up, deduped, capped at 25) via the shared helper in
  // src/lib/placesData.ts, so the atlas can never drift from the country
  // pages again. Counting only the places_cache rows (36 seeded) left
  // most countries at 0.
  const seededByCountry = new Map<string, PlaceNameRef[]>();
  for (const p of extras.places) {
    const list = seededByCountry.get(p.country_code) ?? [];
    list.push({
      nameAr: p.name,
      nameEn: p.name_en ?? p.name,
      category: mapPlaceCategory(p.category ?? ''),
    });
    seededByCountry.set(p.country_code, list);
  }
  const placeCounts: Record<string, number> = {};
  for (const c of countries as { code: string; name_ar: string; name_en: string; capital_ar: string | null; capital_en: string | null }[]) {
    placeCounts[c.code] = toppedUpPlaceCount(seededByCountry.get(c.code) ?? [], c.code, {
      capitalAr: c.capital_ar ?? c.name_ar,
      capitalEn: c.capital_en ?? c.name_en,
      nameAr: c.name_ar,
      nameEn: c.name_en,
    });
  }

  // Atlas: per-country curated app counts (static ported lists).
  const atlasCountries: AtlasCountry[] = countries.map(
    (c: { code: string; name_ar: string; name_en: string; capital_ar: string | null; capital_en: string | null; region: string | null; experience_count: number }) => ({
      code: c.code,
      name_ar: c.name_ar,
      name_en: c.name_en,
      capital_ar: c.capital_ar,
      capital_en: c.capital_en,
      region: c.region,
      experience_count: c.experience_count,
    }),
  );
  const appCounts: Record<string, number> = {};
  for (const c of atlasCountries) {
    appCounts[c.code] = countryAppsFor(c.code, c.region).length;
  }

  const heroCountries: HeroCountry[] = atlasCountries.map((c) => ({
    code: c.code,
    name_ar: c.name_ar,
    name_en: c.name_en,
    capital_ar: c.capital_ar,
    capital_en: c.capital_en,
    experience_count: c.experience_count,
  }));

  // Gift recipients on home: the featured experiences' authors (unique).
  // Fallback is Islam, the founder (seeded demo user), so the section never
  // renders a modal with no recipient.
  const seenAuthors = new Set<string>();
  const giftRecipients: GiftRecipient[] = [];
  for (const e of featured as { author: { id: string; name: string } | null }[]) {
    if (e.author && !seenAuthors.has(e.author.id)) {
      seenAuthors.add(e.author.id);
      giftRecipients.push({ id: e.author.id, name: e.author.name });
    }
  }
  if (giftRecipients.length === 0) {
    giftRecipients.push({ id: '11111111-1111-1111-1111-111111111111', name: 'Islam' });
  }

  return (
    <Shell>
      <section className="hero">
        <h1><T k="home.heroTitle" /></h1>
        <p><T k="home.heroSub" /></p>
        <HeroSearch countries={heroCountries} places={extras.places} placeCounts={placeCounts} />
        <Globe lit={lit} />
        <div className="stat-row">
          <div className="stat"><b><AnimatedNumber value={stats.countries} /></b> <T k="home.statCountries" /></div>
          <div className="stat"><b><AnimatedNumber value={stats.countriesWithExperiences} /></b> <T k="home.statCountriesWithExp" /></div>
          <div className="stat"><b><AnimatedNumber value={stats.experiences} /></b> <T k="home.statExperiences" /></div>
          <div className="stat"><b><AnimatedNumber value={Number(stats.totalViews)} /></b> <T k="home.statViews" /></div>
        </div>
      </section>

      <div className="notice">
        <b><T k="home.noticeTitle" /></b> <T k="home.noticeBody" />
      </div>

      <StoriesRail />

      <TrendingSection topCountry={topCountry} />

      {MONEY_FEATURES && <HomeGiftSection recipients={giftRecipients} />}

      <div className={styles.sectionHead}><h2><T k="home.featuredTitle" /></h2></div>
      {featured.length === 0 && <p className="muted"><T k="home.featuredEmpty" /></p>}
      {featured.length > 0 && (
        <div className={styles.leadGrid}>
          {featured.slice(0, 3).map((e: { id: string; title: string; country_code: string; economy_total: number | null; luxury_total: number | null; rating_avg: number; views_count: number; cover_image_url?: string | null }, i: number) => {
            const cover = coverFor(e.country_code, e.cover_image_url ?? null);
            const card = (
              <article className={i === 0 ? styles.lead : styles.story}>
                {cover && <Link href={`/experience/${e.id}`}><img src={cover} alt={e.title} /></Link>}
                <div className={styles.body}>
                  <Link href={`/experience/${e.id}`}><b>{e.title}</b></Link>
                  <p className={styles.meta}>{countryName.get(e.country_code) ?? e.country_code} · تقييم {Number(e.rating_avg).toFixed(1)} · {Number(e.views_count).toLocaleString('en-US')} مشاهدة</p>
                  <p className={styles.price}><T k="home.economy" /> {e.economy_total!=null?<AnimatedNumber value={Number(e.economy_total)} prefix="$" />:'—'} · <T k="home.luxury" /> {e.luxury_total!=null?<AnimatedNumber value={Number(e.luxury_total)} prefix="$" />:'—'}</p>
                </div>
              </article>
            );
            return i === 0 ? <div key={e.id}>{card}</div> : null;
          })}
          <div className={styles.stack}>
            {featured.slice(1, 3).map((e: { id: string; title: string; country_code: string; economy_total: number | null; luxury_total: number | null; rating_avg: number; views_count: number; cover_image_url?: string | null }) => {
              const cover = coverFor(e.country_code, e.cover_image_url ?? null);
              return (
                <article key={e.id} className={styles.story}>
                  {cover && <Link href={`/experience/${e.id}`}><img src={cover} alt={e.title} /></Link>}
                  <div className={styles.body}>
                    <Link href={`/experience/${e.id}`}><b>{e.title}</b></Link>
                    <p className={styles.meta}>{countryName.get(e.country_code) ?? e.country_code} · تقييم {Number(e.rating_avg).toFixed(1)} · {Number(e.views_count).toLocaleString('en-US')} مشاهدة</p>
                    <p className={styles.price}><T k="home.economy" /> {e.economy_total!=null?<AnimatedNumber value={Number(e.economy_total)} prefix="$" />:'—'} · <T k="home.luxury" /> {e.luxury_total!=null?<AnimatedNumber value={Number(e.luxury_total)} prefix="$" />:'—'}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      <HomeFeed experiences={feedExps} />

      <AtlasSection countries={atlasCountries} placeCounts={placeCounts} appCounts={appCounts} preview />


      <PwaInstallSection />

      <div className={styles.sectionHead}><h2><T k="home.countriesTitle" /></h2></div>
      <div className={styles.rail}>
        {countries.filter((c: { experience_count: number }) => c.experience_count > 0).map((c: { code: string; name_ar: string; name_en: string; experience_count: number }) => {
          const cover = coverFor(c.code, null);
          return (
            <article key={c.code} className={styles.country}>
              {cover && <Link href={`/country/${c.code}`}><img src={cover} alt={c.name_ar} /></Link>}
              <div className={styles.body}>
                <Link href={`/country/${c.code}`}><b><Localized ar={c.name_ar} en={c.name_en} /></b></Link>
                <p className={styles.meta}>{c.experience_count} <T k="home.experienceCount" /></p>
              </div>
            </article>
          );
        })}
      </div>

      {MONEY_FEATURES && (<div className="grid">
        <Card>
          <h3><T k="home.guideTitle" /></h3>
          <p className="muted"><T k="home.guideText" /></p>
          <Link href="/guides" className="btn"><T k="home.guideBtn" /></Link>
        </Card>
        <Card>
          <h3><T k="home.tripTitle" /></h3>
          <p className="muted"><T k="home.tripText" /></p>
          <Link href="/trips" className="btn"><T k="home.tripBtn" /></Link>
        </Card>
        <Card>
          <h3><T k="home.marketTitle" /></h3>
          <p className="muted"><T k="home.marketText" /></p>
          <Link href="/market" className="btn"><T k="home.marketBtn" /></Link>
        </Card>
      </div>)}
    </Shell>
  );
}
