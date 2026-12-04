'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shell, Card, ErrorBox } from '@/components/ui';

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
      <h1>🔔 الإشعارات</h1>
      <p className="muted">{unread > 0 ? `لديك ${unread} إشعار غير مقروء` : 'لا توجد إشعارات غير مقروءة'}</p>
      <ErrorBox msg={error} />
      {unread > 0 && (
        <button className="btn" onClick={markAllRead}>
          تعليم الكل كمقروء
        </button>
      )}
      {loading ? (
        <p>جارٍ التحميل…</p>
      ) : items.length === 0 ? (
        <Card>
          <p>لا توجد إشعارات بعد.</p>
        </Card>
      ) : (
        items.map((n) => (
          <Card key={n.id}>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '1.4rem' }}>{KIND_EMOJI[n.kind] ?? '📣'}</span>
              <div style={{ flex: 1 }}>
                <strong>{n.title}</strong>
                {!n.is_read && <span className="badge" style={{ marginRight: '0.5rem' }}>جديد</span>}
                {n.body && <p className="muted" style={{ margin: '0.25rem 0' }}>{n.body}</p>}
                <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                  {new Date(n.created_at).toLocaleString('ar-EG')}
                </p>
              </div>
            </div>
          </Card>
        ))
      )}
    </Shell>
  );
}
