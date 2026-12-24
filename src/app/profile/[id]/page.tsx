'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, ErrorBox, Shell } from '@/components/ui';
import { BrandEmptyState, BrandLoadingState } from '@/components/BrandStates';
import { GiftButton } from '@/components/GiftModal';
import { MONEY_FEATURES } from '@/lib/features';
import { ReportButton, BlockButton } from '@/components/ReportBlock';
import { StoriesRail } from '@/components/StoriesRail';
import { coverFor } from '@/lib/images';
import styles from './profile.module.css';
/* Authored inline SVG icons (1.8px stroke, round caps — DESIGN.md).
   Brand wave D: no emoji as interface icons on this page. */
const ICON_PATHS: Record<string, React.ReactNode> = {
  medal: (<><circle cx="12" cy="8" r="6" /><polyline points="15.5 13 17 22 12 19 7 22 8.5 13" /></>),
  shield: <path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10z" />,
  compass: (<><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88" /></>),
  crown: <path d="M3 18h18M4 18l-1-9 5 4 4-7 4 7 5-4-1 9z" />,
  book: (<><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></>),
  globe: (<><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></>),
  star: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26" />,
  eye: (<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>),
  heart: <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />,
  check: <polyline points="20 6 9 17 4 12" />,
};

function Icon({ name, size = 18, filled = false }: { name: string; size?: number; filled?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={styles.icon}
    >
      {ICON_PATHS[name]}
    </svg>
  );
}


interface ProfileExperience {
  id: string;
  country_code: string;
  title: string;
  cover_image_url: string | null;
  views_count: number;
  likes_count: number;
  rating_avg: number;
  published_at: string;
}

interface VisitedCountry {
  code: string;
  count: number;
  name_ar: string | null;
  name_en: string | null;
}

interface ProfileData {
  user: {
    id: string;
    name: string;
    username: string;
    bio: string | null;
    nationality: string | null;
    city: string | null;
    website: string | null;
    role: string;
    is_admin: boolean;
    is_verified: boolean;
    avatar_url: string | null;
    cover_url: string | null;
    consult_price_cents: number;
    points: number;
    created_at: string;
  };
  stats: {
    experiences: number;
    followers: number;
    following: number;
    countries_visited: number;
    total_views: number;
  };
  visited_countries: VisitedCountry[];
  experiences: ProfileExperience[];
  is_following: boolean;
  is_self: boolean;
}

// Round 4 (Worker G) — passport mini + badges row. Passport data comes from
// the real GET /api/passport?action=getpassport&user_id=… (stamps, continents,
// rank, earned badges). Gold Club membership is only exposed by /api/gold for
// the session user, so it is shown only on one's own profile — never invented
// for other users.
interface PassportMini {
  stamps: { country_code: string; name_ar: string; name_en: string; continent: string }[];
  stamp_count: number;
  continent_count: number;
  continents: string[];
  badges: { key: string; name_ar: string; earned: boolean }[];
  rank: number | null;
}

export default function ProfilePage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [data, setData] = useState<ProfileData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [followBusy, setFollowBusy] = useState(false);
  const [passport, setPassport] = useState<PassportMini | null>(null);
  const [goldMember, setGoldMember] = useState(false);

  useEffect(() => {
    fetch(`/api/users/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setData(d as ProfileData);
          // Gold Club state exists only for the session user — check it only
          // on one's own profile.
          if (d.is_self) {
            fetch('/api/gold?action=getgoldclub')
              .then((r) => r.json())
              .then((g) => { if (g.ok && g.is_member) setGoldMember(true); })
              .catch(() => undefined);
          }
        } else setError(d.error || 'تعذّر تحميل الملف');
      })
      .catch(() => setError('تعذّر الاتصال بالخادم'))
      .finally(() => setLoading(false));
    // Passport mini is a nice-to-have: a failure must not break the profile.
    fetch(`/api/passport?action=getpassport&user_id=${encodeURIComponent(params.id)}`)
      .then((r) => r.json())
      .then((p) => { if (p.ok) setPassport(p as PassportMini); })
      .catch(() => undefined);
  }, [params.id]);

  async function toggleFollow() {
    if (!data) return;
    setFollowBusy(true);
    try {
      const r = await fetch(`/api/users/${params.id}/follow`, { method: 'POST' });
      const d = (await r.json()) as { ok: boolean; error?: string; following?: boolean; followers_count?: number };
      if (!d.ok) {
        setError(d.error || 'تعذّر تنفيذ المتابعة');
        return;
      }
      setData({
        ...data,
        is_following: d.following ?? !data.is_following,
        stats: { ...data.stats, followers: d.followers_count ?? data.stats.followers },
      });
    } catch {
      setError('تعذّر الاتصال بالخادم');
    } finally {
      setFollowBusy(false);
    }
  }

  if (loading) {
    return (
      <Shell>
        <BrandLoadingState label="جارٍ تحميل الملف…" />
      </Shell>
    );
  }

  if (error || !data) {
    return (
      <Shell>
        <Card>
          <ErrorBox msg={error || 'الملف غير موجود'} />
          <Link href="/" className="btn btn-ghost">
            العودة للرئيسية
          </Link>
        </Card>
      </Shell>
    );
  }

  const u = data.user;
  const consultEnabled = u.consult_price_cents > 0;

  return (
    <Shell>
      <p style={{ margin: '0 0 0.7rem' }}>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => (window.history.length > 1 ? router.back() : router.push('/passport'))}
        >
          → رجوع
        </button>
      </p>
      {u.cover_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={u.cover_url} alt="" className={`${styles.cover} img-warm`} />
      ) : (
        <div className={styles.coverFallback} aria-hidden="true" />
      )}
      <div className={`card ${styles.headerCard}`}>
        <div className={styles.headerTop}>
          {u.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={u.avatar_url} alt={u.name} className={styles.avatar} />
          ) : (
            <div className={`${styles.avatar} ${styles.avatarFallback}`}>{u.name.charAt(0)}</div>
          )}
          <div className={styles.identity}>
            <div className={styles.nameRow}>
              <h1>{u.name}</h1>
              {u.is_verified && (
                <span className={styles.verified} title="حساب موثّق" aria-label="حساب موثّق"><Icon name="check" size={13} /></span>
              )}
              {u.is_admin && <span className={styles.adminTag}>· مشرف</span>}
            </div>
            <p className={styles.meta}>
              @{u.username} · {u.role === 'traveler' ? 'مسافر' : 'مستكشف'}
              {u.city ? ` · ${u.city}` : ''}
            </p>
            {u.bio && <p className={styles.bio}>{u.bio}</p>}
            {u.website && (
              <a href={u.website} target="_blank" rel="noreferrer" className={styles.website}>
                {u.website}
              </a>
            )}
          </div>
          <div className={styles.actions}>
            {!data.is_self && (
              <button
                type="button"
                className={data.is_following ? 'btn btn-ghost' : `btn ${styles.followBtn}`}
                onClick={toggleFollow}
                disabled={followBusy}
              >
                {followBusy ? '…' : data.is_following ? 'أتابعه ✓' : 'تابِع'}
              </button>
            )}
            {data.is_self && (
              <Link href="/account" className="btn btn-ghost">
                تعديل حسابي
              </Link>
            )}
            {MONEY_FEATURES && consultEnabled && !data.is_self && (
              <Link href={`/consultations/new?traveler=${u.id}`} className="btn btn-gold">
                استشارة ${(u.consult_price_cents / 100).toFixed(0)}
              </Link>
            )}
            {!data.is_self && (<><ReportButton targetType="user" targetId={u.id} /><BlockButton userId={u.id} userName={u.name} /></>)}
            {!data.is_self && MONEY_FEATURES && (<GiftButton recipient={{ id: u.id, name: u.name }} label="أرسل هدية دعم" className="btn btn-gold" />)}
          </div>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.stat}>
            <b>{data.stats.experiences}</b>
            <span>تجربة</span>
          </div>
          <div className={styles.stat}>
            <b>{data.stats.followers}</b>
            <span>متابع</span>
          </div>
          <div className={styles.stat}>
            <b>{data.stats.following}</b>
            <span>يتابعهم</span>
          </div>
          <div className={styles.stat}>
            <b>{data.stats.countries_visited}</b>
            <span>دولة زارها</span>
          </div>
          <div className={styles.stat}>
            <b>{data.stats.total_views.toLocaleString('ar-EG')}</b>
            <span>مشاهدة</span>
          </div>
          <div className={`${styles.stat} ${styles.statGold}`}>
            <b><Icon name="star" size={16} filled /> {u.points}</b>
            <span>نقطة</span>
          </div>
        </div>
      </div>

      {/* Round 4 (Worker G) — badges row: only real data, nothing invented.
          Verified / admin / role come from the profile itself; the passport
          badges are the earned ones from /api/passport; Gold Club is shown
          only on one's own profile when /api/gold says the user is a member. */}
      <Card>
        <h2 className={styles.sectionTitle}><Icon name="medal" /> الشارات</h2>
        <div className={styles.countryChips}>
          {u.is_verified && <span className={styles.countryChip}><Icon name="check" size={15} /> حساب موثّق</span>}
          {u.is_admin && <span className={styles.countryChip}><Icon name="shield" size={15} /> مشرف</span>}
          <span className={styles.countryChip}><Icon name="compass" size={15} /> {u.role === 'traveler' ? 'مسافر' : 'مستكشف'}</span>
          {goldMember && <span className={styles.countryChip}><Icon name="crown" size={15} /> عضو النادي الذهبي</span>}
          {(passport?.badges ?? [])
            .filter((b) => b.earned)
            .map((b) => (
              <span key={b.key} className={styles.countryChip}><Icon name="medal" size={15} /> {b.name_ar}</span>
            ))}
        </div>
        {passport && passport.badges.filter((b) => b.earned).length === 0 && !u.is_verified && !u.is_admin && (
          <p className={styles.empty}>لا توجد شارات مفتوحة بعد — انشر تجربة لتختم أول دولة في جوازك.</p>
        )}
      </Card>

      {/* Round 4 (Worker G) — passport mini (preview: pvPassMini): stamp count
          + latest stamps, linking to the full passport page. */}
      <Card>
        <h2 className={styles.sectionTitle}><Icon name="book" /> جواز سفر Sfraa الرقمي</h2>
        {passport ? (
          <>
            <p style={{ margin: '0.4rem 0 0.6rem' }}>
              <b>{passport.stamp_count}</b> {passport.stamp_count === 1 ? 'ختم' : 'أختام'} ·{' '}
              <b>{passport.continent_count}</b> {passport.continent_count === 1 ? 'قارة' : 'قارات'}
              {passport.rank ? (
                <> · الترتيب <b>#{passport.rank}</b></>
              ) : null}
            </p>
            {passport.stamps.length > 0 ? (
              <div className={styles.countryChips}>
                {[...passport.stamps]
                  .slice(-3)
                  .reverse()
                  .map((st) => (
                    <Link key={st.country_code} href={`/country/${st.country_code}`} className={styles.countryChip}>
                      <Icon name="book" size={15} /> {st.name_ar} · {st.continent}
                    </Link>
                  ))}
              </div>
            ) : (
              <p className={styles.empty}>لا توجد أختام بعد — لم ينشر تجربة عن أي دولة بعد.</p>
            )}
            <p style={{ margin: '0.7rem 0 0' }}>
              <Link href={`/passport?user_id=${encodeURIComponent(u.id)}`} className="btn btn-gold">
                عرض الجواز
              </Link>
            </p>
          </>
        ) : (
          <p className={styles.empty}>تعذّر تحميل بيانات الجواز — جرّب تحديث الصفحة.</p>
        )}
      </Card>

      {/* Round 4 (Worker G) — stories rail, reused from src/components/StoriesRail.tsx. */}
      <Card>
        <StoriesRail />
      </Card>

      {data.visited_countries.length > 0 && (
        <Card>
          <h2 className={styles.sectionTitle}><Icon name="globe" /> الدول التي زارها</h2>
          <div className={styles.countryChips}>
            {data.visited_countries.map((c) => (
              <Link key={c.code} href={`/country/${c.code}`} className={styles.countryChip}>
                {c.name_ar || c.name_en || c.code} · <b>{c.count}</b> {c.count === 1 ? 'تجربة' : 'تجارب'}
              </Link>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <h2 className={styles.sectionTitle}><Icon name="compass" /> تجاربه</h2>
        {data.experiences.length === 0 ? (
          <BrandEmptyState
            title="لا توجد تجارب منشورة بعد"
            description="أول حكاية سفر من هذا المسافر ستظهر هنا."
          />
        ) : (
          <div className={styles.expGrid}>
            {data.experiences.map((e) => {
              const photo = coverFor(e.country_code, e.cover_image_url);
              return (
                <Link key={e.id} href={`/experience/${e.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div className={styles.expCard}>
                    {photo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt={e.title} className={`${styles.expPhoto} img-warm`} loading="lazy" />
                    )}
                    <div className={styles.expBody}>
                      <strong>{e.title}</strong>
                      <p className={styles.expMeta}>
                        <span><Icon name="eye" size={15} /> <b>{e.views_count.toLocaleString('ar-EG')}</b></span>
                        <span><Icon name="heart" size={15} /> <b>{e.likes_count}</b></span>
                        <span><Icon name="star" size={15} filled /> <b>{Number(e.rating_avg).toFixed(1)}</b></span>
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Card>
    </Shell>
  );
}
