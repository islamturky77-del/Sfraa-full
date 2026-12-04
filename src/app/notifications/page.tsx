'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shell, ErrorBox } from '@/components/ui';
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
  poll: '🗳️',
  poll_result: '📊',
  poll_linked: '🔗',
  duel: '⚔️',
  streak_badge: '🏅',
};

export default function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await fetch('/api/notifications?action=getnotifications').then((r) => r.json());
      if (!d.ok) throw new Error(d.error || 'تعذّر تحميل الإشعارات');
      setItems(d.notifications);
      setUnread(d.unread_count);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ غير متوقع');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function markAllRead() {
    try {
      const r = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'marknotificationsread' }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ');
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
      <ErrorBox msg={error} />
      {unread > 0 && (
        <p>
          <button className="btn btn-gold" onClick={markAllRead}>
            تعليم الكل كمقروء
          </button>
        </p>
      )}
      {loading ? (
        <p>جارٍ التحميل…</p>
      ) : items.length === 0 ? (
        <div className={s.emptyCard}>
          <p>🔔 لا توجد إشعارات بعد.</p>
        </div>
      ) : (
        items.map((n) => (
          <div key={n.id} className={`${s.row} ${!n.is_read ? s.rowUnread : ''}`}>
            <span className={s.icon}>{KIND_EMOJI[n.kind] ?? '📣'}</span>
            <div className={s.body}>
              <div className={s.titleRow}>
                <strong>{n.title}</strong>
                {!n.is_read && <span className={s.dot} title="غير مقروء" />}
                {!n.is_read && <span className="badge">جديد</span>}
              </div>
              {n.body && <p className="muted">{n.body}</p>}
              <p className={`${s.time} muted`}>
                {new Date(n.created_at).toLocaleString('ar-EG')}
              </p>
            </div>
          </div>
        ))
      )}
    </Shell>
  );
}
