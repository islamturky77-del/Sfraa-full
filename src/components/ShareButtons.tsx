'use client';

import { useEffect, useRef, useState } from 'react';
import { recordTaskEvent } from '@/lib/taskEvents';

// Share buttons for an experience (or any page): WhatsApp, Facebook and
// copy-link. The shared URL defaults to the current page URL, resolved on
// the client after mount so server rendering never needs `window`.
export function ShareButtons({
  title,
  text,
  url,
}: {
  title: string;
  /** Message shared alongside the link (defaults to the title). */
  text?: string;
  /** Absolute URL to share; defaults to window.location.href. */
  url?: string;
}) {
  const [pageUrl, setPageUrl] = useState(url ?? '');
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!url) setPageUrl(window.location.href);
  }, [url]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const shareText = text ?? title;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${pageUrl}`)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`;

  const copyLink = async () => {
    const link = pageUrl || window.location.href;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Clipboard API unavailable (older WebView / non-secure context):
      // fall back to a temporary textarea + execCommand('copy').
      const ta = document.createElement('textarea');
      ta.value = link;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        /* nothing more we can do; still show the feedback state */
      }
      document.body.removeChild(ta);
    }
    recordTaskEvent('share');
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2500);
  };

  const linkStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    textDecoration: 'none',
  };

  return (
    <span
      role="group"
      aria-label="مشاركة التجربة"
      style={{ display: 'inline-flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}
    >
      <a
        className="btn"
        style={{ ...linkStyle, background: '#25d366', color: '#06351b' }}
        href={whatsappHref}
        onClick={() => recordTaskEvent('share')}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="مشاركة عبر واتساب"
      >
        💬 واتساب
      </a>
      <a
        className="btn"
        style={{ ...linkStyle, background: '#1877f2', color: '#fff' }}
        href={facebookHref}
        onClick={() => recordTaskEvent('share')}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="مشاركة عبر فيسبوك"
      >
        👍 فيسبوك
      </a>
      <button type="button" className="btn btn-ghost" style={linkStyle} onClick={copyLink} aria-live="polite">
        {copied ? '✅ تم نسخ الرابط' : '🔗 نسخ الرابط'}
      </button>
    </span>
  );
}
