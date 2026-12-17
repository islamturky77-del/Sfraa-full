'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Shell, Card, ErrorBox } from '@/components/ui';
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

  const leaderboardCard = (
    <Card>
      <h2>🏆 ترتيب الجوازات</h2>
      {leaders.length === 0 ? (
        <p className="muted">لا توجد جوازات بعد — كن أول من يختم جوازه بنشر تجربة.</p>
      ) : (
        leaders.map((row) => {
          const inner = (
            <>
              <span
                className={`${styles.lbRank} ${row.rank === 1 ? styles.lbRank1 : row.rank === 2 ? styles.lbRank2 : row.rank === 3 ? styles.lbRank3 : ''}`}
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
                {row.user && <small className={styles.lbUser}>@{row.user.username}</small>}
              </span>
              <span className={styles.lbStats}>
                <b>{row.stamps}</b> دولة · <b>{row.continents}</b> قارة
              </span>
              {row.user && <span className={styles.lbChevron} aria-hidden="true">‹</span>}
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
      <h1 className={styles.pageTitle}>🛂 جواز السفر</h1>
      <p className={styles.subtitle}>ختم لكل دولة نشرت فيها تجربة — اجمع الأختام والقارات والشارات.</p>
      <ErrorBox msg={error} />
      {loading ? (
        <p>جارٍ التحميل…</p>
      ) : data ? (
        <>
          <div className={styles.book}>
            <div className={styles.cover}>
              <div className={styles.coverTop}>
                <svg width="40" height="40" viewBox="0 0 48 48" aria-hidden="true">
                  <circle cx="24" cy="24" r="15" fill="none" stroke="#e8b34b" strokeWidth="2" />
                  <ellipse cx="24" cy="24" rx="6.5" ry="15" fill="none" stroke="#e8b34b" strokeWidth="1.2" opacity=".85" />
                  <path d="M10.5 19h27M10.5 29h27" stroke="#e8b34b" strokeWidth="1.2" opacity=".85" fill="none" />
                </svg>
                <span className={styles.coverWord}>
                  <b dir="ltr">SFRAA PASSPORT</b>
                  <span>جواز سفر رقمي · Digital Passport</span>
                </span>
                <span className={styles.chipIcon} aria-hidden="true">🛂</span>
              </div>
              <div className={styles.holder}>
                {data.user.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={data.user.avatar_url} alt={data.user.name} className={styles.avatar} />
                ) : (
                  <div className={`${styles.avatar} ${styles.avatarFallback}`}>{data.user.name.charAt(0)}</div>
                )}
                <div>
                  <div className={styles.holderName}>{data.user.name}</div>
                  <div className={styles.holderUser}>@{data.user.username} · المستوى {level}</div>
                </div>
                {data.rank && <span className={styles.rankPill}>🏆 الترتيب #{data.rank}</span>}
              </div>
            </div>

            <div className={styles.stats}>
              <div className={styles.stat}>
                <b>{data.stamp_count}</b>
                <span>دولة</span>
              </div>
              <div className={styles.stat}>
                <b>{data.continent_count}</b>
                <span>قارة</span>
              </div>
              <div className={styles.stat}>
                <b>{data.rank ? `#${data.rank}` : '—'}</b>
                <span>الترتيب</span>
              </div>
              <div className={styles.stat}>
                <b>⭐ {data.user.points}</b>
                <span>نقطة</span>
              </div>
            </div>

            <div className={styles.progressWrap}>
              <div className={styles.progressLabel}>
                <span>{nextMilestone ? `الختم التالي: ${nextMilestone} دول` : 'أكملت كل الأختام 🏅'}</span>
                <span>
                  {data.stamp_count} / {progressTarget}
                </span>
              </div>
              <div className={styles.progressTrack}>
                <div className={styles.progressFill} style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          </div>

          <Card>
            <h2>🏅 شارات الإنجاز</h2>
            <div className={styles.badges}>
              {data.badges.map((b) => (
                <span key={b.key} className={b.earned ? styles.badgeEarned : styles.badgeLocked}>
                  {b.earned ? '🏅 ' : '🔒 '}
                  {b.name_ar}
                </span>
              ))}
            </div>
            <p className={styles.continentsNote}>
              الشارات: أول ختم · ٥ دول · ١٠ دول · ٢٠ دولة · ٣ قارات · كل القارات
              {data.continents.length > 0 && <> — قاراتك: {data.continents.join('، ')}</>}
            </p>
          </Card>

          <Card>
            <h2>الأختام ({data.stamp_count})</h2>
            {data.stamps.length === 0 ? (
              <>
                <p className={styles.empty}>لا توجد أختام بعد — انشر تجربة عن دولة لتختم جوازك.</p>
                <p className={styles.guestActions}>
                  <Link href="/publish" className="btn btn-gold">＋ انشر أول تجربة</Link>
                  <Link href="/map" className="btn btn-ghost">🗺️ اختر دولة من الخريطة</Link>
                </p>
              </>
            ) : (
              <div className={styles.stampsGrid}>
                {data.stamps.map((s) => {
                  const photo = coverFor(s.country_code, null);
                  return (
                    <div key={s.country_code} className={styles.stamp}>
                      <div
                        className={styles.stampPhoto}
                        style={photo ? { backgroundImage: `url(${photo})` } : undefined}
                      >
                        <span className={styles.stampSeal} aria-hidden="true">✦</span>
                        <span className={styles.stampCode} dir="ltr">{s.country_code}</span>
                      </div>
                      <div className={styles.stampBody}>
                        <strong><Link href={`/country/${s.country_code}`}>{s.name_ar}</Link></strong>
                        <p className={styles.stampMeta}>
                          {s.name_en} · {s.continent}
                        </p>
                        <a href={`/experience/${s.first_experience.id}`}>{s.first_experience.title}</a>
                      </div>
                    </div>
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
            <h2>📅 أختام تسجيل الحضور اليومي ({data.checkin_days ?? 0})</h2>
            <div className={styles.badges}>
              <span className={styles.badgeEarned}>🔥 السلسلة الحالية: {data.checkin_streak ?? 0} {data.checkin_streak === 1 ? 'يوم' : 'أيام'}</span>
              <span className={styles.badgeEarned}>🏆 أطول سلسلة: {data.checkin_longest_streak ?? 0} {data.checkin_longest_streak === 1 ? 'يوم' : 'أيام'}</span>
              <span className={styles.badgeEarned}>✅ إجمالي أيام الحضور: {data.checkin_days ?? 0} {data.checkin_days === 1 ? 'يوم' : 'أيام'}</span>
            </div>
            <p className={styles.continentsNote}>
              هذه الأختام ليست أختام دول: سجل الحضور اليومي لا يرتبط بأي دولة، فلا تُحسب ضمن أختام الدول أعلاه،
              ولا تؤثر في الشارات أو القارات أو الترتيب.
            </p>
            {(data.checkin_stamps ?? []).length === 0 ? (
              <p className={styles.empty}>لم يُسجَّل حضور يومي بعد — سجّل حضورك كل يوم لتبدأ سلسلتك.</p>
            ) : (
              <>
                {(data.checkin_stamps ?? []).slice(0, 30).map((c) => (
                  <div key={c.checked_on} className={styles.lbRow}>
                    <span className={styles.lbRank} aria-hidden="true">📅</span>
                    <span className={styles.lbName}>
                      {new Date(`${c.checked_on}T00:00:00`).toLocaleDateString('ar-EG', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                    <span className={styles.lbStats}>
                      🔥 سلسلة <b>{c.streak}</b> {c.streak === 1 ? 'يوم' : 'أيام'}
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
          <Card>
            <h2>🛂 جوازك يبدأ بأول تجربة</h2>
            <p className="muted">
              كل دولة تنشر عنها تجربة حقيقية تاخد ختم في جوازك الرقمي، وتجمع شارات وقارات وترتيب بين المسافرين.
              {stats ? ` حتى الآن: ${stats.experiences} تجربة عن ${stats.countriesWithExperiences} دولة من ${stats.travelers} مسافر.` : ''}
            </p>
            <div className={styles.badges}>
              {['أول ختم', '٥ دول', '١٠ دول', '٢٠ دولة', '٣ قارات', 'كل القارات'].map((b) => (
                <span key={b} className={styles.badgeLocked}>🏅 {b}</span>
              ))}
            </div>
            <p className={styles.guestActions}>
              <Link href="/auth" className="btn btn-gold">سجّل الدخول وابدأ جوازك</Link>
              <Link href="/search" className="btn btn-ghost">تصفح التجارب</Link>
              <Link href="/map" className="btn btn-ghost">🗺️ خريطة التجارب</Link>
            </p>
          </Card>
          {topCountries.length > 0 && (
            <Card>
              <h2>🌍 دول عليها تجارب حقيقية — اختر أول ختم</h2>
              <div className={styles.stampsGrid}>
                {topCountries.map((c) => {
                  const photo = coverFor(c.code, null);
                  return (
                    <div key={c.code} className={styles.stamp}>
                      <div className={styles.stampPhoto} style={photo ? { backgroundImage: `url(${photo})` } : undefined}>
                        <span className={styles.stampCode} dir="ltr">{c.code}</span>
                      </div>
                      <div className={styles.stampBody}>
                        <strong><Link href={`/country/${c.code}`}>{c.name_ar}</Link></strong>
                        <p className={styles.stampMeta}>{c.name_en} · {c.experience_count} تجربة</p>
                        <Link href={`/planner?country=${c.code}`}>🧭 خطّط رحلة لها</Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
          {leaderboardCard}
        </>
      ) : null}
    </Shell>
  );
}

export default function PassportPage() {
  return (
    <Suspense fallback={<Shell><p>جارٍ التحميل…</p></Shell>}>
      <PassportInner />
    </Suspense>
  );
}
