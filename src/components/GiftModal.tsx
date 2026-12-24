'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { GIFTS } from '@/lib/money';

export interface GiftRecipient {
  id: string;
  name: string;
}

interface FeedEntry {
  id: string;
  from: string;
  from_id: string | null;
  to: string;
  to_id: string | null;
  gift_key: string;
  name_ar: string;
  price_cents: number;
  luxury: boolean;
  emoji: string;
  mine: boolean;
  created_at: string;
}

function fmtUsd(cents: number): string {
  return `$${(cents / 100).toLocaleString('en-US')}`;
}

const LUXURY = GIFTS.filter((g) => g.luxury);

/**
 * TikTok-style live-gift modal — ported from the public preview
 * (GIFTS / renderGiftFeed / renderLuxStrip / openGifts / giftFor /
 * sendGift in ~/workspace/sfraa-deploy/index.html).
 *
 * - Live gift feed (latest first, own gifts highlighted, luxury in gold)
 *   read from GET /api/gifts, which reads the `gifts` table — so a gift
 *   sent from any session appears for everyone.
 * - Luxury strip: the 5 luxury gifts with 👑 "فاخرة" tags and a gold
 *   glowing frame; tapping one selects it in the grid.
 * - Gift grid: all 12 gifts from src/lib/money.ts (prices unchanged,
 *   demo mode — sending only records a test-mode ledger entry via
 *   POST /api/earnings/gifts, no real payment moves).
 * - Running counters: gifts the session user has sent / their total $.
 */
export function GiftModal({
  recipient,
  recipients,
  open,
  onClose,
  onSent,
  initialGiftKey,
}: {
  recipient: GiftRecipient;
  recipients?: GiftRecipient[];
  open: boolean;
  onClose: () => void;
  onSent?: () => void;
  initialGiftKey?: string;
}) {
  const people = recipients && recipients.length > 0 ? recipients : [recipient];
  const [to, setTo] = useState<GiftRecipient>(recipient);
  const [selKey, setSelKey] = useState<string>(GIFTS[0].key);
  const [feed, setFeed] = useState<FeedEntry[]>([]);
  const [feedLoading, setFeedLoading] = useState(false);
  const [myCount, setMyCount] = useState(0);
  const [myTotalCents, setMyTotalCents] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    setTo(recipient);
  }, [recipient]);

  const loadFeed = useCallback(async () => {
    setFeedLoading(true);
    try {
      const r = await fetch('/api/gifts?limit=12');
      const d = (await r.json()) as {
        ok: boolean;
        feed?: FeedEntry[];
        myCount?: number;
        myTotalCents?: number;
        error?: string;
      };
      if (d.ok) {
        setFeed(d.feed ?? []);
        setMyCount(d.myCount ?? 0);
        setMyTotalCents(d.myTotalCents ?? 0);
      }
    } catch {
      // Feed is a nice-to-have; the modal still works without it.
    } finally {
      setFeedLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setError('');
      setToast('');
      if (initialGiftKey) setSelKey(initialGiftKey);
      void loadFeed();
    }
  }, [open, loadFeed, initialGiftKey]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!open) return null;

  const sel = GIFTS.find((g) => g.key === selKey) ?? GIFTS[0];

  async function sendGift() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/earnings/gifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sendgift', traveler_id: to.id, gift_key: sel.key }),
      });
      const d = (await r.json()) as { ok: boolean; error?: string; note?: string };
      if (!d.ok) {
        setError(d.error ?? 'تعذر إرسال الهدية');
        return;
      }
      setMyCount((c) => c + 1);
      setMyTotalCents((t) => t + sel.price_cents);
      setFeed((f) => [
        {
          id: `local-${Date.now()}`,
          from: 'أنت',
          from_id: null,
          to: to.name,
          to_id: to.id,
          gift_key: sel.key,
          name_ar: sel.name_ar,
          price_cents: sel.price_cents,
          luxury: sel.luxury,
          emoji: sel.emoji,
          mine: true,
          created_at: new Date().toISOString(),
        },
        ...f,
      ]);
      setToast(`أرسلت «${sel.name_ar}» إلى ${to.name} — ${fmtUsd(sel.price_cents)} 🎁`);
      void loadFeed();
      onSent?.();
    } catch {
      setError('تعذر الاتصال بالخادم');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="gift-overlay" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="gift-sheet" role="dialog" aria-modal="true" aria-labelledby="giftSheetH">
        <button className="gift-x" onClick={onClose} aria-label="إغلاق">✕</button>
        <h3 id="giftSheetH">🎁 قائمة الهدايا المباشرة</h3>
        <p className="gift-sub">
          هدية إلى {to.name} · اختر هدية ثم اضغط «إرسال الهدية» — آخر ٥ هدايا هي الأفخم والأغلى
        </p>

        <div className="gift-to">
          <span className="gift-lbl">الدعم إلى:</span>
          {people.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`tochip${to.id === p.id ? ' on' : ''}`}
              onClick={() => setTo(p)}
            >
              <span className="tochip-ava">{p.name.charAt(0)}</span>
              {p.name}
            </button>
          ))}
        </div>

        <div className="gift-stats">
          <span className="hstat">هدايا أرسلتها: <b>{myCount}</b></span>
          <span className="hstat">إجمالي دعمك: <b dir="ltr">{fmtUsd(myTotalCents)}</b></span>
        </div>

        <ul className="gift-feed" aria-live="polite">
          {feedLoading && feed.length === 0 && <li className="gift-feed-empty">جارٍ تحميل بث الهدايا…</li>}
          {!feedLoading && feed.length === 0 && <li className="gift-feed-empty">لا توجد هدايا بعد — كن أول من يرسل 🎁</li>}
          {feed.map((f) => (
            <li key={f.id} className={f.mine ? 'mine' : ''}>
              <span className={`gic${f.luxury ? ' lux' : ''}`}>{f.emoji}</span>
              <span><b>{f.from}</b> أرسل <b>{f.name_ar}</b> إلى <b>{f.to}</b></span>
              <span className="gp" dir="ltr">{fmtUsd(f.price_cents)}</span>
            </li>
          ))}
        </ul>

        <div className="lux-strip" aria-label="الهدايا الفاخرة">
          {LUXURY.map((g) => (
            <button
              key={g.key}
              type="button"
              className={`lux-mini${sel.key === g.key ? ' sel' : ''}`}
              onClick={() => setSelKey(g.key)}
              aria-pressed={sel.key === g.key}
            >
              <span className="lux-tag">👑 فاخرة</span>
              <span className="gic">{g.emoji}</span>
              <b>{g.name_ar}</b>
              <span className="pr" dir="ltr">{fmtUsd(g.price_cents)}</span>
            </button>
          ))}
        </div>

        <div className="ggrid">
          {GIFTS.map((g) => (
            <button
              key={g.key}
              type="button"
              className={`gtile${g.luxury ? ' lux' : ''}${sel.key === g.key ? ' sel' : ''}`}
              onClick={() => setSelKey(g.key)}
              aria-pressed={sel.key === g.key}
            >
              {g.luxury && <span className="lux-tag">👑 فاخرة</span>}
              <span className="gic">{g.emoji}</span>
              <b>{g.name_ar}</b>
              <span className="pr" dir="ltr">{fmtUsd(g.price_cents)}</span>
            </button>
          ))}
        </div>

        <div className="gfoot">
          <span className="selinfo">
            المختارة: <b>{sel.name_ar}</b> · <span className="pr" dir="ltr">{fmtUsd(sel.price_cents)}</span> ← {to.name}
          </span>
          <button type="button" className="btn-gift" onClick={sendGift} disabled={busy}>
            {busy ? 'جارٍ الإرسال…' : 'إرسال الهدية 🎁'}
          </button>
        </div>

        {error && (
          <p className="gift-err">
            {error}
            {error.includes('تسجيل الدخول') && (
              <> — <Link href="/auth">سجّل الدخول</Link> لإرسال هدية</>
            )}
          </p>
        )}
        <p className="gift-note">
          وضع تجريبي — الهدايا تُسجَّل في سجل الأرباح للعرض فقط، ولا يوجد دفع حقيقي.
        </p>
        {toast && <div className="gift-toast" role="status">{toast}</div>}
      </div>

      <style jsx>{`
        .gift-overlay {
          position: fixed; inset: 0; z-index: 1000;
          background: rgba(20, 6, 40, 0.65);
          display: flex; align-items: flex-end; justify-content: center;
        }
        .gift-sheet {
          background: var(--surface-card); color: var(--text-primary);
          border-radius: 20px 20px 0 0;
          max-width: 680px; width: 100%; max-height: 90vh; overflow: auto;
          position: relative; padding: 18px 18px 24px;
          box-shadow: 0 -8px 40px rgba(0, 0, 0, 0.35);
        }
        .gift-sheet h3 { margin: 0; font-size: 19px; font-weight: 800; color: #2e1065; }
        .gift-sub { margin: 3px 0 0; font-size: 13.5px; color: #6b7280; }
        .gift-x {
          position: absolute; top: 10px; inset-inline-end: 12px;
          border: 0; background: transparent; font-size: 18px; cursor: pointer; color: #6b7280;
        }
        .gift-to { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; }
        .gift-lbl { font-size: 13.5px; font-weight: 700; color: #4b5563; }
        .tochip {
          display: inline-flex; align-items: center; gap: 7px;
          border: 1px solid var(--border-line); background: var(--surface-muted); color: var(--text-primary);
          border-radius: 999px; padding: 5px 13px 5px 6px;
          font-size: 14px; font-weight: 700; min-height: 36px; cursor: pointer; font-family: inherit;
        }
        .tochip.on { border-color: #e8b34b; background: rgba(232, 179, 75, 0.18); color: #92400e; }
        .tochip-ava {
          width: 24px; height: 24px; border-radius: 50%;
          background: #6d28d9; color: #fff;
          display: inline-flex; align-items: center; justify-content: center; font-size: 13px;
        }
        .gift-stats { display: flex; flex-wrap: wrap; gap: 8px 18px; margin-top: 12px; font-size: 14px; }
        .hstat b { color: #6d28d9; }
        .gift-feed {
          list-style: none; margin: 12px 0 0; padding: 0;
          display: flex; flex-direction: column; gap: 7px;
        }
        .gift-feed li {
          display: flex; align-items: center; gap: 9px;
          background: #f3f0ff; border: 1px solid #e5e7eb;
          border-radius: 12px; padding: 7px 12px; font-size: 13.5px;
        }
        .gift-feed li.mine { border-color: rgba(232, 179, 75, 0.55); background: rgba(232, 179, 75, 0.12); }
        .gift-feed .gic {
          flex-shrink: 0; width: 32px; height: 32px; border-radius: 50%;
          background: rgba(109, 40, 217, 0.12);
          display: flex; align-items: center; justify-content: center; font-size: 17px;
        }
        .gift-feed .gic.lux { background: rgba(232, 179, 75, 0.2); }
        .gift-feed .gp { margin-inline-start: auto; font-weight: 800; color: #b45309; white-space: nowrap; }
        .gift-feed-empty { justify-content: center; color: #6b7280; }
        .lux-strip {
          display: grid; grid-template-columns: repeat(5, 1fr); gap: 9px; margin-top: 16px;
        }
        @media (max-width: 820px) { .lux-strip { grid-template-columns: repeat(3, 1fr); } }
        @media (max-width: 520px) { .lux-strip { grid-template-columns: repeat(2, 1fr); } }
        .lux-mini {
          position: relative;
          border: 1px solid rgba(232, 179, 75, 0.6);
          background: linear-gradient(165deg, #3b1470, #1e0845 70%);
          border-radius: 14px; padding: 12px 8px 10px; text-align: center; color: #fff;
          overflow: hidden; cursor: pointer; font-family: inherit;
          box-shadow: 0 0 14px rgba(232, 179, 75, 0.35);
        }
        .lux-mini:hover { border-color: #fcd34d; }
        .lux-mini.sel { border-color: #fcd34d; box-shadow: 0 0 0 2px #e8b34b, 0 0 22px rgba(232, 179, 75, 0.55); }
        .lux-mini .gic {
          width: 46px; height: 46px; margin: 0 auto 6px; border-radius: 50%;
          background: radial-gradient(circle at 35% 30%, #fde9b0, #c07f13 78%);
          color: #5c3d00; display: flex; align-items: center; justify-content: center;
          font-size: 22px;
          box-shadow: 0 0 0 3px rgba(232, 179, 75, 0.25), 0 6px 14px rgba(0, 0, 0, 0.4);
        }
        .lux-mini b { display: block; font-size: 13px; line-height: 1.45; }
        .lux-mini .pr { display: block; margin-top: 3px; font-size: 15px; font-weight: 800; color: #fcd34d; }
        .lux-tag {
          position: absolute; top: 7px; inset-inline-start: 7px;
          font-size: 10px; font-weight: 800; color: #231a02;
          background: #fcd34d; border-radius: 999px; padding: 1px 7px; z-index: 1;
        }
        .ggrid {
          display: grid; grid-template-columns: repeat(4, 1fr); gap: 9px; margin-top: 14px;
        }
        @media (max-width: 520px) { .ggrid { grid-template-columns: repeat(3, 1fr); } }
        .gtile {
          position: relative; border: 1.5px solid var(--border-line); background: var(--surface-card); color: var(--text-primary);
          border-radius: 14px; padding: 13px 6px 10px; text-align: center; color: #1f2937;
          cursor: pointer; font-family: inherit;
        }
        .gtile:hover { border-color: #6d28d9; }
        .gtile.sel { border-color: #6d28d9; background: #f3f0ff; box-shadow: 0 0 0 2px #6d28d9; }
        .gtile .gic {
          width: 48px; height: 48px; margin: 0 auto 6px; border-radius: 50%;
          background: #f3f0ff; display: flex; align-items: center; justify-content: center; font-size: 24px;
        }
        .gtile b { display: block; font-size: 13px; line-height: 1.45; font-weight: 700; }
        .gtile .pr { display: block; margin-top: 3px; font-size: 14.5px; font-weight: 800; color: #6d28d9; }
        .gtile.lux {
          border-color: #d9c08a;
          background: linear-gradient(165deg, #3b1470, #1e0845 75%);
          color: #fff;
          box-shadow: inset 0 0 0 1px rgba(252, 211, 77, 0.35), 0 6px 16px rgba(42, 10, 74, 0.35);
          overflow: hidden;
        }
        .gtile.lux .gic {
          background: radial-gradient(circle at 35% 30%, #fde9b0, #c07f13 78%);
          box-shadow: 0 0 0 3px rgba(232, 179, 75, 0.3), 0 0 18px rgba(232, 179, 75, 0.55);
        }
        .gtile.lux .pr { color: #fcd34d; font-size: 16px; }
        .gtile.lux.sel { border-color: #fcd34d; box-shadow: 0 0 0 2px #e8b34b, 0 0 22px rgba(232, 179, 75, 0.5); }
        .gfoot {
          display: flex; align-items: center; justify-content: space-between;
          gap: 10px; flex-wrap: wrap; margin-top: 14px;
        }
        .selinfo { font-size: 14px; color: #4b5563; }
        .selinfo .pr { font-weight: 800; color: #6d28d9; }
        .btn-gift {
          background: #e8b34b; color: #231a02; border: 0; border-radius: 999px;
          padding: 11px 22px; font-size: 15px; font-weight: 800; min-height: 44px;
          box-shadow: 0 6px 18px rgba(232, 179, 75, 0.35); cursor: pointer; font-family: inherit;
        }
        .btn-gift:hover { background: #f3c563; }
        .btn-gift:disabled { opacity: 0.6; cursor: wait; }
        .gift-err { color: #b91c1c; font-size: 14px; margin: 10px 0 0; }
        .gift-err a { color: #6d28d9; font-weight: 700; }
        .gift-note { color: #6b7280; font-size: 12.5px; margin: 10px 0 0; }
        .gift-toast {
          margin-top: 12px; background: #2e1065; color: #fcd34d;
          border: 1px solid #e8b34b; border-radius: 12px; padding: 10px 14px;
          font-size: 14px; font-weight: 700; text-align: center;
        }
      `}</style>
    </div>
  );
}

/**
 * The 🎁 trigger button for the gift modal — the preview's
 * "🎁 افتح قائمة الهدايا المباشرة" button (giftOpen), or the experience /
 * profile variant "🎁 أرسل هدية دعم" (preview's openExp gift button).
 */
export function GiftButton({
  recipient,
  recipients,
  label = '🎁 افتح قائمة الهدايا المباشرة',
  className = 'btn btn-gold',
}: {
  recipient: GiftRecipient;
  recipients?: GiftRecipient[];
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      <GiftModal
        recipient={recipient}
        recipients={recipients}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
