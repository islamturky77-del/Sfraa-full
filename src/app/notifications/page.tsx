'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Shell, ErrorBox } from '@/components/ui';
import { scheduleWeeklyChallengeReminder, setCatReminder } from '@/lib/native';
import s from './notifications.module.css';

interface Notification {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  ref_id: string | null;
  is_read: boolean;
  created_at: string;
}

const KIND_EMOJI: Record<string, string> = {
  comment: '💬',
  comment_reply: '↩️',
  like: '❤️',
  follow: '👤',
  weekly_challenge: '🏆',
  country_experience: '🌍',
  poll: '🗳️',
  poll_result: '📊',
  poll_linked: '🔗',
  duel: '⚔️',
  streak_badge: '🏅',
  checkin: '📍',
  gift: '🎁',
  group_trip_request: '👥',
  group_trip_cancelled: '👥',
  group_trip_accepted: '🎉',
  tip: '💰',
  referral: '🤝',
  withdrawal: '🏦',
  guide_booking: '🧭',
  guide_review: '⭐',
  consultation: '💬',
  consult: '💬',
  consult_message: '💬',
  deal_rated: '⭐',
};

/** Deep link for a notification, when its kind + ref_id identify a page. */
function hrefFor(n: Notification): string | null {
  switch (n.kind) {
    case 'comment':
    case 'comment_reply':
    case 'like':
    case 'country_experience':
      return n.ref_id ? `/experience/${n.ref_id}` : null;
    case 'weekly_challenge':
      return '/challenges';
    case 'group_trip_request':
    case 'group_trip_cancelled':
    case 'group_trip_accepted':
      return '/group-trips';
    case 'follow':
      return n.ref_id ? `/profile/${n.ref_id}` : null;
    case 'poll':
    case 'poll_result':
    case 'poll_linked':
      return '/polls';
    case 'guide_booking':
    case 'guide_review':
      return '/guides';
    case 'consultation':
    case 'consult':
    case 'consult_message':
      return '/consultations';
    case 'withdrawal':
    case 'referral':
    case 'gift':
    case 'tip':
      return '/earnings';
    case 'streak_badge':
    case 'checkin':
      return '/account';
    default:
      if (n.kind.startsWith('bring')) return '/bring';
      if (n.kind.startsWith('souvenir') || n.kind.startsWith('market')) return '/market';
      return null;
  }
}

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'الآن';
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `منذ ${days} يوم`;
  return new Date(iso).toLocaleDateString('ar-EG');
}

export default function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tableMissing, setTableMissing] = useState(false);
  const reminderScheduled = useRef(false);
  const [prefs, setPrefs] = useState({ replies: true, groupTrips: true, cat: true, challenges: true });
  useEffect(() => {
    try { const raw = localStorage.getItem('sfraa_notif_prefs'); if (raw) setPrefs({ ...prefs, ...JSON.parse(raw) }); } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function togglePref(key: keyof typeof prefs) {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try { localStorage.setItem('sfraa_notif_prefs', JSON.stringify(next)); } catch { /* ignore */ }
    if (key === 'cat') void setCatReminder(next.cat);
  }
  const visible = items.filter((n) => {
    if (['comment','comment_reply','like','follow'].includes(n.kind)) return prefs.replies;
    if (n.kind.startsWith('group_trip')) return prefs.groupTrips;
    if (n.kind === 'weekly_challenge') return prefs.challenges;
    return true;
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await fetch('/api/notifications?action=getnotifications').then((r) => r.json());
      if (!d.ok) throw new Error(d.error || 'تعذّر تحميل الإشعارات');
      const rows = (d.notifications ?? []) as Notification[];
      setItems(rows);
      setUnread(d.unread_count ?? 0);
      setTableMissing(Boolean(d.table_missing));
      // Native shells: (re)schedule the repeating weekly-challenge local
      // reminder whenever the center is opened. No-op on web.
      if (!reminderScheduled.current) {
        reminderScheduled.current = true;
        const challenge = rows.find((n) => n.kind === 'weekly_challenge');
        void scheduleWeeklyChallengeReminder(challenge?.body ?? undefined);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ غير متوقع');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function markRead(ids?: string[]) {
    // Optimistic: reflect locally first, then persist.
    setItems((prev) =>
      prev.map((n) => (!ids || ids.includes(n.id) ? { ...n, is_read: true } : n)),
    );
    setUnread((prev) => (ids ? Math.max(0, prev - ids.length) : 0));
    try {
      const r = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'marknotificationsread', ...(ids ? { ids } : {}) }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      if (!ids) await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ');
      await load();
    }
  }

  return (
    <Shell>
      <div className={s.hero}>
        <div>
          <h1>🔔 الإشعارات</h1>
          <p>{unread > 0 ? `لديك ${unread} إشعار غير مقروء` : 'لا توجد إشعارات غير مقروءة'}</p>
        </div>
        {unread > 0 && <span className={s.unreadPill}>{unread} جديد</span>}
      </div>
      <div className={s.emptyCard} style={{ textAlign: 'right' }}>
        <strong>⚙️ إشعارات ذكية — اختار اللي يوصلك بس</strong>
        {([['replies','💬 الردود والتفاعل على تجاربك'],['groupTrips','👥 الرحلات الجماعية وطلبات الانضمام'],['cat','🐱 تذكير قطة سفرة اليومي (على التطبيق)'],['challenges','🏆 تحدي الأسبوع']] as const).map(([k,label]) => (
          <label key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.55rem 0', cursor: 'pointer' }}>
            <span>{label}</span>
            <input type="checkbox" checked={prefs[k]} onChange={() => togglePref(k)} aria-label={label} />
          </label>
        ))}
        <p className="muted">الإيقاف بيخفي النوع ده من المركز هنا، وتذكير القطة بيتلغي من جهازك فورًا في نسخة التطبيق.</p>
      </div>
      <ErrorBox msg={error} />
      {tableMissing && (
        <div className={s.emptyCard}>
          <p>🔔 مركز الإشعارات غير مفعّل بعد على قاعدة البيانات.</p>
          <p className="muted">سيظهر هنا كل جديد فور تفعيله — تعليقات على تجاربك، تحدي الأسبوع، وتجارب جديدة في الدول التي تتابعها.</p>
        </div>
      )}
      {!tableMissing && unread > 0 && (
        <p>
          <button className="btn btn-gold" onClick={() => markRead()}>
            تعليم الكل كمقروء
          </button>
        </p>
      )}
      {loading ? (
        <p>جارٍ التحميل…</p>
      ) : tableMissing ? null : visible.length === 0 ? (
        <div className={s.emptyCard}>
          <p>🔔 لا توجد إشعارات بعد.</p>
          <p className="muted">ستصلك هنا التعليقات على تجاربك، وتحدي كل أسبوع، والتجارب الجديدة في الدول التي تتابعها.</p>
        </div>
      ) : (
        visible.map((n) => {
          const href = hrefFor(n);
          const inner = (
            <>
              <span className={s.icon}>{KIND_EMOJI[n.kind] ?? '📣'}</span>
              <div className={s.body}>
                <div className={s.titleRow}>
                  <strong>{n.title}</strong>
                  {!n.is_read && <span className={s.dot} title="غير مقروء" />}
                  {!n.is_read && <span className="badge">جديد</span>}
                </div>
                {n.body && <p className="muted">{n.body}</p>}
                <p className={`${s.time} muted`} title={new Date(n.created_at).toLocaleString('ar-EG')}>
                  {relativeTime(n.created_at)}
                </p>
              </div>
            </>
          );
          const className = `${s.row} ${!n.is_read ? s.rowUnread : ''}`;
          return href ? (
            <Link
              key={n.id}
              href={href}
              className={`${className} ${s.rowLink}`}
              onClick={() => {
                if (!n.is_read) void markRead([n.id]);
              }}
            >
              {inner}
            </Link>
          ) : (
            <div key={n.id} className={className}>
              {inner}
              {!n.is_read && (
                <button type="button" className={s.markBtn} onClick={() => markRead([n.id])}>
                  تعليم كمقروء
                </button>
              )}
            </div>
          );
        })
      )}
    </Shell>
  );
}
