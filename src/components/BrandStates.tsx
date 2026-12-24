/**
 * Branded empty / loading / error / not-found states (brand wave A).
 * One visual language everywhere: the table-compass mark: a round table that is also a compass, warm Egyptian copy, a clear next step.
 * No emoji as icons (DESIGN.md). Server- and client-safe: no hooks;
 * interactive bits (retry) arrive as props from the route error page.
 * Styles live in globals.css (.brand-state, .skeleton, .reveal).
 */
import Link from 'next/link';

/** The سفرة table-compass mark: round table + compass + route + pin. */
export function RouteMark({ size = 72, animated = false }: { size?: number; animated?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="15" fill="var(--brand-petrol)" />
      <circle cx="32" cy="32" r="19" stroke="#fbf6ec" strokeWidth="3.2" />
      <circle cx="32" cy="32" r="11.5" stroke="#a8c3a5" strokeWidth="2" />
      <path d="M32 10v6M32 48v6M10 32h6M48 32h6" stroke="#fbf6ec" strokeWidth="3" strokeLinecap="round" />
      <path d="M20 43c6-9 10-3 15-9 3-4 6-6 10-6" stroke="var(--brand-apricot)" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="0.1 6" className={animated ? 'route-animated' : undefined} />
      <circle cx="32" cy="32" r="3" fill="#fbf6ec" />
      <path d="M45 18c3.8 0 6 2.4 6 5.2 0 4-6 8.8-6 8.8s-6-4.8-6-8.8C39 20.4 41.2 18 45 18z" fill="var(--brand-apricot)" className={animated ? 'pulse-dot' : undefined} />
      <circle cx="45" cy="23.2" r="2.2" fill="var(--brand-petrol)" />
    </svg>
  );
}

export function BrandWordmark() {
  return (
    <div style={{ textAlign: 'center', fontSize: '1.6rem', fontWeight: 700, color: 'var(--accent-strong)' }}>
      سفرة <small style={{ fontSize: '0.8rem', letterSpacing: '0.22em', color: 'var(--accent-clay-text)' }}>SFRAA</small>
    </div>
  );
}

export function BrandEmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  children,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="brand-state reveal" role="status">
      <div className="brand-state-mark">
        <RouteMark />
      </div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {actionLabel && actionHref && (
        <div className="brand-state-actions">
          <Link href={actionHref} className="btn btn-gold">
            {actionLabel}
          </Link>
        </div>
      )}
      {children}
    </div>
  );
}

export function BrandLoadingState({ label = 'جارٍ التحميل…' }: { label?: string }) {
  return (
    <div aria-busy="true" aria-label={label} style={{ paddingTop: '2.5rem', textAlign: 'center' }}>
      <BrandWordmark />
      <div className="brand-state-mark" style={{ marginTop: '1.25rem' }}>
        <RouteMark size={96} animated />
      </div>
      <p style={{ fontWeight: 700, margin: '0.25rem 0 0' }}>{label}</p>
      <p className="muted" style={{ margin: '0.25rem 0 0' }}>
        لحظات ونجهّز لك حكايات سفر حقيقية من مسافرين حقيقيين.
      </p>
      <div aria-hidden="true" style={{ maxWidth: '34rem', margin: '1.5rem auto 0', display: 'grid', gap: '0.8rem' }}>
        <div className="skeleton ratio-wide" style={{ borderRadius: '1rem' }} />
        <div className="skeleton" style={{ width: '60%', height: '1rem' }} />
        <div className="skeleton" style={{ width: '80%', height: '1rem' }} />
        <div className="skeleton" style={{ width: '45%', height: '1rem' }} />
      </div>
    </div>
  );
}

export function BrandErrorState({
  title = 'تعثّرت الرحلة لحظة',
  description = 'حدث خطأ غير متوقع في هذه الصفحة. جرّب مرة أخرى، وإن استمرت المشكلة ارجع للرئيسية وكمّل استكشافك من هناك.',
  onRetry,
  digest,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  digest?: string;
}) {
  return (
    <div style={{ paddingTop: '2.5rem' }}>
      <BrandWordmark />
      <div className="brand-state reveal" role="alert">
        <div className="brand-state-mark">
          <RouteMark />
        </div>
        <h1 style={{ fontSize: '1.5rem' }}>{title}</h1>
        <p>{description}</p>
        <div className="brand-state-actions">
          {onRetry && (
            <button type="button" className="btn btn-gold" onClick={onRetry}>
              حاول مرة أخرى
            </button>
          )}
          <Link href="/" className="btn btn-ghost">
            الصفحة الرئيسية
          </Link>
        </div>
        {digest && (
          <p className="muted" style={{ marginTop: '1rem', fontSize: '0.8rem' }} dir="ltr">
            ref: {digest}
          </p>
        )}
      </div>
    </div>
  );
}

export function BrandNotFoundState() {
  return (
    <div style={{ paddingTop: '2.5rem' }}>
      <BrandWordmark />
      <div className="brand-state reveal">
        <div className="brand-state-code" dir="ltr" aria-hidden="true">
          404
        </div>
        <div className="brand-state-mark">
          <RouteMark />
        </div>
        <h1 style={{ fontSize: '1.5rem' }}>يبدو أنك ضللت الطريق</h1>
        <p>
          الصفحة التي تبحث عنها غير موجودة، أو ربما نُقلت إلى وجهة أخرى. لا تقلق —
          حكايات المسافرين الحقيقية بانتظارك في الصفحة الرئيسية.
        </p>
        <div className="brand-state-actions">
          <Link href="/" className="btn btn-gold">
            الصفحة الرئيسية
          </Link>
          <Link href="/search" className="btn btn-ghost">
            ابحث عن وجهة
          </Link>
        </div>
      </div>
    </div>
  );
}
