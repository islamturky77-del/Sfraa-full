'use client';

import { Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Shell, Card } from '@/components/ui';
import { coverFor } from '@/lib/images';
import styles from './passport.module.css';

interface Stamp {
  country_code: string;
  name_ar: string;
  name_en: string;
  continent: string;
  first_experience: { id: string; title: string; published_at: string };
}
interface Badge {
  key: string;
  name_ar: string;
  earned: boolean;
}
interface PassportData {
  user: { id: string; name: string; username: string; avatar_url: string | null; points: number };
  stamps: Stamp[];
  stamp_count: number;
  continents: string[];
  continent_count: number;
  badges: Badge[];
  rank: number | null;
  total_members: number;
  // Round 4 (Worker D) — daily check-in stamps. The checkins table has NO
  // country_code, so these are NOT country stamps.
  checkin_days: number;
  checkin_streak: number;
  checkin_longest_streak: number;
  checkin_stamps: { checked_on: string; streak: number; kind: 'checkin' }[];
}
interface LeaderRow {
  rank: number;
  user: { id: string; name: string; username: string; avatar_url: string | null } | null;
  stamps: number;
  continents: number;
  first_stamp: string;
}

const MILESTONES = [1, 5, 10, 20];
/* Presentation labels for the client-derived level (from stamp_count —
   the API returns no level of its own). */
const LEVEL_NAMES: Record<number, string> = {
  1: 'جواز جديد',
  2: 'مسافر بدأ الرحلة',
  3: 'مستكشف',
  4: 'رحّالة',
  5: 'أسطورة سفرة',
};

/* Authored inline SVG icons (1.8px stroke, round caps — DESIGN.md).
   No emoji as interface icons anywhere on this page. */
const ICON_PATHS: Record<string, ReactNode> = {
  book: (<><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></>),
  trophy: (<><path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0V4z" /><path d="M7 6H4a2 2 0 0 0 0 4h3M17 6h3a2 2 0 0 1 0 4h-3" /></>),
  medal: (<><circle cx="12" cy="8" r="6" /><polyline points="15.5 13 17 22 12 19 7 22 8.5 13" /></>),
  lock: (<><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>),
  flame: <path d="M12 22c4.4 0 7-2.8 7-7.2 0-3-1.9-5.4-3.4-7C14.1 6.3 13.2 4.6 13 2c-3.2 2.1-5 4.7-5 8.1-1-.5-1.8-1.4-2.1-2.6C5.4 9.1 5 10.6 5 12.3 5 17.5 7.6 22 12 22z" />,
  calendar: (<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>),
  check: <polyline points="20 6 9 17 4 12" />,
  map: (<><path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z" /><path d="M8 2v16M16 6v16" /></>),
  compass: (<><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88" /></>),
  star: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26" />,
  globe: (<><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></>),
  pin: (<><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></>),
  plus: <path d="M12 5v14M5 12h14" />,
  chevron: <polyline points="15 18 9 12 15 6" />,
  alert: (<><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><path d="M12 9v4M12 17h.01" /></>),
  refresh: (<><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></>),
  search: (<><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></>),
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

/* Brand route mark for empty/error states. */
function RouteMark({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="15" fill="var(--brand-petrol, #14575a)" />
      <circle cx="32" cy="32" r="19" fill="none" stroke="#fbf6ec" strokeWidth="3.2"/><circle cx="32" cy="32" r="11.5" fill="none" stroke="#a8c3a5" strokeWidth="2"/><path d="M32 10v6M32 48v6M10 32h6M48 32h6" stroke="#fbf6ec" strokeWidth="3" strokeLinecap="round"/><path d="M20 43c6-9 10-3 15-9 3-4 6-6 10-6" fill="none" stroke="#f0b27a" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="0.1 6"/><circle cx="32" cy="32" r="3" fill="#fbf6ec"/><path d="M45 18c3.8 0 6 2.4 6 5.2 0 4-6 8.8-6 8.8s-6-4.8-6-8.8C39 20.4 41.2 18 45 18z" fill="#f0b27a"/><circle cx="45" cy="23.2" r="2.2" fill="#14575a"/>
    </svg>
  );
}

function stampDate(iso: string | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' });
}

function PassportInner() {
  const searchParams = useSearchParams();
  const userId = searchParams.get('user_id') ?? '';
  const [data, setData] = useState<PassportData | null>(null);
  const [leaders, setLeaders] = useState<LeaderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Guest (no session, no ?user_id=): the passport API answers 401 — that
  // used to leave an error box on an otherwise empty screen. Guests now get
  // the public leaderboard + real countries to stamp + how it works.
  const [guest, setGuest] = useState(false);
  const [topCountries, setTopCountries] = useState<{ code: string; name_ar: string; name_en: string; experience_count: number }[]>([]);
  const [stats, setStats] = useState<{ countriesWithExperiences: number; experiences: number; travelers: number } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      // ?user_id= shows that member's passport; without it, the session
      // user's. useSearchParams (not window.location) so clicking another
      // member in the leaderboard — a soft navigation to this same route —
      // actually reloads instead of silently doing nothing.
      setData(null);
      setGuest(false);
      setError('');
      const passUrl = userId
        ? `/api/passport?action=getpassport&user_id=${encodeURIComponent(userId)}`
        : '/api/passport?action=getpassport';
      const [p, l, cat] = await Promise.all([
        fetch(passUrl).then((r) => r.json()),
        fetch('/api/passport?action=getpassportleaderboard').then((r) => r.json()),
        fetch('/api/catalog').then((r) => r.json()).catch(() => null),
      ]);
      if (l.ok) setLeaders(l.leaderboard);
      if (cat?.ok) {
        setStats(cat.stats ?? null);
        setTopCountries(
          [...(cat.countries ?? [])]
            .filter((c: { experience_count: number }) => c.experience_count > 0)
            .sort((a: { experience_count: number }, b: { experience_count: number }) => b.experience_count - a.experience_count)
            .slice(0, 12),
        );
      }
      if (!p.ok) {
        if (!userId) { setGuest(true); return; }
        throw new Error(p.error || 'تعذّر تحميل الجواز');
      }
      setData(p);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ غير متوقع');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const nextMilestone = data
    ? MILESTONES.find((m) => m > data.stamp_count) ?? null
    : null;
  const progressTarget = nextMilestone ?? 20;
  const progressPct = data ? Math.min(100, Math.round((data.stamp_count / progressTarget) * 100)) : 0;
  const level = data
    ? data.stamp_count >= 20
      ? 5
      : data.stamp_count >= 10
        ? 4
        : data.stamp_count >= 5
          ? 3
          : data.stamp_count >= 1
            ? 2
            : 1
    : 1;
  const earnedBadges = data ? data.badges.filter((b) => b.earned).length : 0;

  const leaderboardCard = (
    <Card>
      <h2 className={styles.cardTitle}><Icon name="trophy" size={21} /> ترتيب الجوازات</h2>
      {leaders.length === 0 ? (
        <div className={styles.emptyMini} role="status">
          <Icon name="book" size={22} />
          <p>لا توجد جوازات بعد — كن أول من يختم جوازه بنشر تجربة.</p>
        </div>
      ) : (
        leaders.map((row) => {
          const inner = (
            <>
              <span
                className={`${styles.lbRank} ${row.rank === 1 ? styles.lbRank1 : row.rank === 2 ? styles.lbRank2 : row.rank === 3 ? styles.lbRank3 : ''}`}
                aria-label={`الترتيب ${row.rank}`}
              >
                {row.rank}
              </span>
              {row.user?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={row.user.avatar_url} alt="" className={styles.lbAvatar} />
              ) : (
                <span className={`${styles.lbAvatar} ${styles.lbAvatarFallback}`}>{(row.user?.name ?? 'ع').charAt(0)}</span>
              )}
              <span className={styles.lbName}>
                {row.user ? row.user.name : 'عضو'}
                {row.user && <small className={styles.lbUser} dir="ltr">@{row.user.username}</small>}
              </span>
              <span className={styles.lbStats}>
                <b>{row.stamps}</b> دولة · <b>{row.continents}</b> قارة
              </span>
              {row.user && <Icon name="chevron" size={18} />}
            </>
          );
          return row.user ? (
            <Link
              key={row.user.id}
              href={`/profile/${encodeURIComponent(row.user.id)}`}
              className={`${styles.lbRow} ${styles.lbRowLink}`}
              aria-label={`فتح بروفايل ${row.user.name}`}
            >
              {inner}
            </Link>
          ) : (
            <div key={row.rank} className={styles.lbRow}>{inner}</div>
          );
        })
      )}
    </Card>
  );

  return (
    <Shell>
      <div className={styles.page}>
        <p className={styles.kicker}><Icon name="book" size={16} /> أختام · شارات · مستويات</p>
        <h1 className={styles.pageTitle}>جواز السفر</h1>
        <p className={styles.subtitle}>ختم لكل دولة نشرت فيها تجربة — اجمع الأختام والقارات والشارات.</p>

        {loading ? (
          <div aria-busy="true" aria-label="جارٍ تحميل الجواز…">
            <div className={`${styles.skelBook} ${styles.skelPulse}`}>
              <div className={styles.skelLineLight} style={{ width: '45%' }} />
              <div className={styles.skelLineLight} style={{ width: '65%' }} />
              <div className={styles.skelLineLight} style={{ width: '35%' }} />
            </div>
            <div className={`${styles.skelCard} ${styles.skelPulse}`} />
            <div className={`${styles.skelCard} ${styles.skelPulse}`} />
            <p className="muted">جارٍ تحميل الجواز…</p>
          </div>
        ) : data ? (
          <>
            {/* ---- The passport book: petrol cover + paper pages ---- */}
            <div className={styles.book}>
              <div className={styles.cover}>
                <div className={styles.coverTop}>
                  <svg width="44" height="44" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
                    <circle cx="24" cy="24" r="15" fill="none" stroke="#f0b27a" strokeWidth="2" />
                    <ellipse cx="24" cy="24" rx="6.5" ry="15" fill="none" stroke="#f0b27a" strokeWidth="1.2" opacity=".85" />
                    <path d="M10.5 19h27M10.5 29h27" stroke="#f0b27a" strokeWidth="1.2" opacity=".85" fill="none" />
                    <path d="M14 34c5-9 8-3 12-8 3-4 6-5 10-4" fill="none" stroke="#fbf6ec" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="1 5" />
                    <circle cx="37" cy="22" r="2.6" fill="#f0b27a" />
                  </svg>
                  <span className={styles.coverWord}>
                    <b dir="ltr">Sfraa PASSPORT</b>
                    <span>جواز سفر رقمي · Digital Passport</span>
                  </span>
                  <span className={styles.levelSeal} aria-label={`المستوى ${level}: ${LEVEL_NAMES[level]}`}>
                    <small>المستوى</small>
                    <b>{level}</b>
                  </span>
                </div>
                <div className={styles.holder}>
                  {data.user.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={data.user.avatar_url} alt={data.user.name} className={styles.avatar} />
                  ) : (
                    <div className={`${styles.avatar} ${styles.avatarFallback}`}>{data.user.name.charAt(0)}</div>
                  )}
                  <div className={styles.holderText}>
                    <div className={styles.holderName}>{data.user.name}</div>
                    <div className={styles.holderUser}>
                      <span dir="ltr">@{data.user.username}</span> · {LEVEL_NAMES[level]}
                    </div>
                  </div>
                  {data.rank && (
                    <span className={styles.rankPill}>
                      <Icon name="trophy" size={16} /> الترتيب #{data.rank}
                      {data.total_members ? ` من ${data.total_members}` : ''}
                    </span>
                  )}
                </div>
              </div>

              <div className={styles.stats}>
                <div className={styles.stat}>
                  <Icon name="pin" size={19} />
                  <b>{data.stamp_count}</b>
                  <span>دولة مختومة</span>
                </div>
                <div className={styles.stat}>
                  <Icon name="globe" size={19} />
                  <b>{data.continent_count}</b>
                  <span>قارة</span>
                </div>
                <div className={styles.stat}>
                  <Icon name="medal" size={19} />
                  <b>{earnedBadges} / {data.badges.length}</b>
                  <span>شارة</span>
                </div>
                <div className={styles.stat}>
                  <Icon name="star" size={19} filled />
                  <b>{data.user.points}</b>
                  <span>نقطة</span>
                </div>
              </div>

              <div className={styles.progressWrap}>
                <div className={styles.progressLabel}>
                  <span>
                    {nextMilestone
                      ? `الختم التالي عند ${nextMilestone} ${nextMilestone === 1 ? 'دولة' : 'دول'} — باقي ${nextMilestone - data.stamp_count}`
                      : 'أكملت كل مراحل الأختام'}
                  </span>
                  <span dir="ltr">{data.stamp_count} / {progressTarget}</span>
                </div>
                <div
                  className={styles.progressTrack}
                  role="progressbar"
                  aria-label="تقدم الأختام نحو المرحلة التالية"
                  aria-valuemin={0}
                  aria-valuemax={progressTarget}
                  aria-valuenow={Math.min(data.stamp_count, progressTarget)}
                >
                  <div className={styles.progressFill} style={{ width: `${progressPct}%` }} />
                </div>
                <ol className={styles.milestones} aria-label="مراحل الأختام">
                  {MILESTONES.map((m) => (
                    <li key={m} className={data.stamp_count >= m ? styles.milestoneDone : styles.milestone}>
                      {data.stamp_count >= m ? <Icon name="check" size={13} /> : null} {m} {m === 1 ? 'دولة' : 'دول'}
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <Card>
              <h2 className={styles.cardTitle}><Icon name="medal" size={21} /> شارات الإنجاز</h2>
              <div className={styles.badges}>
                {data.badges.map((b) => (
                  <span key={b.key} className={b.earned ? styles.badgeEarned : styles.badgeLocked}>
                    <Icon name={b.earned ? 'medal' : 'lock'} size={16} />
                    {b.name_ar}
                    <span className={styles.srOnly}>{b.earned ? '(محققة)' : '(غير محققة بعد)'}</span>
                  </span>
                ))}
              </div>
              <p className={styles.continentsNote}>
                الشارات: أول ختم · ٥ دول · ١٠ دول · ٢٠ دولة · ٣ قارات · كل القارات
                {data.continents.length > 0 && <> — قاراتك: {data.continents.join('، ')}</>}
              </p>
            </Card>

            <Card>
              <h2 className={styles.cardTitle}><Icon name="pin" size={21} /> الأختام ({data.stamp_count})</h2>
              {data.stamps.length === 0 ? (
                <div className={styles.stateCard} role="status">
                  <span className={styles.stateIcon}><Icon name="pin" size={28} /></span>
                  <h3 className={styles.stateTitle}>صفحات الجواز لسه فاضية</h3>
                  <p className={styles.stateText}>
                    أول تجربة تنشرها عن أي دولة هتختم أول صفحة هنا — بالدولة والتاريخ وحكايتك نفسها.
                  </p>
                  <div className={styles.stateActions}>
                    <Link href="/publish" className="btn btn-gold"><Icon name="plus" /> انشر أول تجربة</Link>
                    <Link href="/map" className="btn btn-ghost"><Icon name="map" /> اختر دولة من الخريطة</Link>
                  </div>
                </div>
              ) : (
                <div className={styles.stampsGrid}>
                  {data.stamps.map((s, i) => {
                    const photo = coverFor(s.country_code, null);
                    const date = stampDate(s.first_experience?.published_at);
                    return (
                      <article key={s.country_code} className={styles.stamp} data-ink={i % 3}>
                        <div
                          className={`${styles.stampPhoto} ${photo ? 'img-warm' : 'media-fallback'}`}
                          style={photo ? { backgroundImage: `url(${photo})` } : undefined}
                          role="img"
                          aria-label={`صورة ${s.name_ar}`}
                        >
                          {/* Ink stamp mark: double ring, code + date, slight rotation */}
                          <span className={styles.stampMark} aria-hidden="true">
                            <span className={styles.stampMarkCode} dir="ltr">{s.country_code}</span>
                            {date && <span className={styles.stampMarkDate}>{date}</span>}
                          </span>
                        </div>
                        <div className={styles.stampBody}>
                          <strong><Link href={`/country/${s.country_code}`}>{s.name_ar}</Link></strong>
                          <p className={styles.stampMeta}>
                            <span dir="ltr">{s.name_en}</span> · {s.continent}
                            {date ? ` · خُتمت ${date}` : ''}
                          </p>
                          <Link href={`/experience/${s.first_experience.id}`} className={styles.stampStory}>
                            {s.first_experience.title}
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Round 4 (Worker G) — daily check-in stamps (Worker D's API fields).
                Labelled separately from the country stamps above: the checkins
                table has NO country_code, so a check-in day is NOT a country
                stamp — it is a daily-presence stamp, counted separately, and it
                never affects badges, continents or rank. */}
            <Card>
              <h2 className={styles.cardTitle}>
                <Icon name="calendar" size={21} /> أختام تسجيل الحضور اليومي ({data.checkin_days ?? 0})
              </h2>
              <div className={styles.badges}>
                <span className={styles.badgeEarned}>
                  <Icon name="flame" size={16} /> السلسلة الحالية: {data.checkin_streak ?? 0} {data.checkin_streak === 1 ? 'يوم' : 'أيام'}
                </span>
                <span className={styles.badgeEarned}>
                  <Icon name="trophy" size={16} /> أطول سلسلة: {data.checkin_longest_streak ?? 0} {data.checkin_longest_streak === 1 ? 'يوم' : 'أيام'}
                </span>
                <span className={styles.badgeEarned}>
                  <Icon name="check" size={16} /> إجمالي أيام الحضور: {data.checkin_days ?? 0} {data.checkin_days === 1 ? 'يوم' : 'أيام'}
                </span>
              </div>
              <p className={styles.continentsNote}>
                هذه الأختام ليست أختام دول: سجل الحضور اليومي لا يرتبط بأي دولة، فلا تُحسب ضمن أختام الدول أعلاه،
                ولا تؤثر في الشارات أو القارات أو الترتيب.
              </p>
              {(data.checkin_stamps ?? []).length === 0 ? (
                <div className={styles.emptyMini} role="status">
                  <Icon name="calendar" size={22} />
                  <p>لم يُسجَّل حضور يومي بعد — سجّل حضورك كل يوم لتبدأ سلسلتك.</p>
                </div>
              ) : (
                <>
                  {(data.checkin_stamps ?? []).slice(0, 30).map((c) => (
                    <div key={c.checked_on} className={styles.lbRow}>
                      <span className={styles.checkinMark} aria-hidden="true">
                        <Icon name="calendar" size={16} />
                      </span>
                      <span className={styles.lbName}>
                        {new Date(`${c.checked_on}T00:00:00`).toLocaleDateString('ar-EG', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                      <span className={styles.lbStats}>
                        <Icon name="flame" size={15} /> سلسلة <b>{c.streak}</b> {c.streak === 1 ? 'يوم' : 'أيام'}
                      </span>
                    </div>
                  ))}
                  {(data.checkin_stamps ?? []).length > 30 && (
                    <p className={styles.continentsNote}>
                      …و {(data.checkin_stamps ?? []).length - 30} يوم حضور أقدم.
                    </p>
                  )}
                </>
              )}
            </Card>

            {leaderboardCard}
          </>
        ) : guest ? (
          <>
            <div className={styles.book}>
              <div className={styles.cover}>
                <div className={styles.coverTop}>
                  <svg width="44" height="44" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
                    <circle cx="24" cy="24" r="15" fill="none" stroke="#f0b27a" strokeWidth="2" />
                    <ellipse cx="24" cy="24" rx="6.5" ry="15" fill="none" stroke="#f0b27a" strokeWidth="1.2" opacity=".85" />
                    <path d="M10.5 19h27M10.5 29h27" stroke="#f0b27a" strokeWidth="1.2" opacity=".85" fill="none" />
                    <path d="M14 34c5-9 8-3 12-8 3-4 6-5 10-4" fill="none" stroke="#fbf6ec" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="1 5" />
                    <circle cx="37" cy="22" r="2.6" fill="#f0b27a" />
                  </svg>
                  <span className={styles.coverWord}>
                    <b dir="ltr">Sfraa PASSPORT</b>
                    <span>جواز سفر رقمي · Digital Passport</span>
                  </span>
                </div>
                <h2 className={styles.guestTitle}>جوازك يبدأ بأول تجربة</h2>
                <p className={styles.guestText}>
                  كل دولة تنشر عنها تجربة حقيقية تاخد ختم في جوازك الرقمي، وتجمع شارات وقارات وترتيب بين المسافرين.
                  {stats ? ` حتى الآن: ${stats.experiences} تجربة عن ${stats.countriesWithExperiences} دولة من ${stats.travelers} مسافر.` : ''}
                </p>
              </div>
              <div className={styles.guestBody}>
                <div className={styles.badges}>
                  {['أول ختم', '٥ دول', '١٠ دول', '٢٠ دولة', '٣ قارات', 'كل القارات'].map((b) => (
                    <span key={b} className={styles.badgeLocked}><Icon name="medal" size={16} /> {b}</span>
                  ))}
                </div>
                <div className={styles.stateActions}>
                  <Link href="/auth" className="btn btn-gold"><Icon name="book" /> سجّل الدخول وابدأ جوازك</Link>
                  <Link href="/search" className="btn btn-ghost"><Icon name="search" /> تصفح التجارب</Link>
                  <Link href="/map" className="btn btn-ghost"><Icon name="map" /> خريطة التجارب</Link>
                </div>
              </div>
            </div>
            {topCountries.length > 0 && (
              <Card>
                <h2 className={styles.cardTitle}><Icon name="globe" size={21} /> دول عليها تجارب حقيقية — اختر أول ختم</h2>
                <div className={styles.stampsGrid}>
                  {topCountries.map((c, i) => {
                    const photo = coverFor(c.code, null);
                    return (
                      <article key={c.code} className={styles.stamp} data-ink={i % 3}>
                        <div
                          className={`${styles.stampPhoto} ${photo ? 'img-warm' : 'media-fallback'}`}
                          style={photo ? { backgroundImage: `url(${photo})` } : undefined}
                          role="img"
                          aria-label={`صورة ${c.name_ar}`}
                        >
                          <span className={styles.stampMark} aria-hidden="true">
                            <span className={styles.stampMarkCode} dir="ltr">{c.code}</span>
                            <span className={styles.stampMarkDate}>{c.experience_count} تجربة</span>
                          </span>
                        </div>
                        <div className={styles.stampBody}>
                          <strong><Link href={`/country/${c.code}`}>{c.name_ar}</Link></strong>
                          <p className={styles.stampMeta}><span dir="ltr">{c.name_en}</span> · {c.experience_count} تجربة</p>
                          <Link href={`/planner?country=${c.code}`} className={styles.stampStory}>
                            <Icon name="compass" size={16} /> خطّط رحلة لها
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </Card>
            )}
            {leaderboardCard}
          </>
        ) : (
          <div className={styles.stateCard} role="alert">
            <RouteMark />
            <h2 className={styles.stateTitle}>الجواز مش واصل</h2>
            <p className={styles.stateText}>{error || 'تعذّر تحميل الجواز.'}</p>
            <p className={styles.stateText}>ممكن الاتصال قطع في الطريق. جرّب تاني، أو تصفح تجارب المسافرين على ما يرجع.</p>
            <div className={styles.stateActions}>
              <button type="button" className="btn" onClick={load}>
                <Icon name="refresh" /> حاول مرة أخرى
              </button>
              <Link href="/search" className="btn btn-ghost"><Icon name="search" /> تصفح التجارب</Link>
              <Link href="/map" className="btn btn-ghost"><Icon name="map" /> خريطة التجارب</Link>
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}

export default function PassportPage() {
  return (
    <Suspense
      fallback={
        <Shell>
          <div className={styles.page} aria-busy="true" aria-label="جارٍ تحميل الجواز…">
            <div className={`${styles.skelBook} ${styles.skelPulse}`}>
              <div className={styles.skelLineLight} style={{ width: '45%' }} />
              <div className={styles.skelLineLight} style={{ width: '65%' }} />
            </div>
            <p className="muted">جارٍ التحميل…</p>
          </div>
        </Shell>
      }
    >
      <PassportInner />
    </Suspense>
  );
}
