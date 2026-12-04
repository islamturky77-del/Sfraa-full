'use client';

import { useEffect, useRef, useState } from 'react';

// 360° tour viewer (round 4, Worker D) — port of the public preview's
// panoramic tour: a flat photo panned as a 3-copy strip (middle copy
// unmirrored, sides mirrored), gold hotspots at the preview's angles, a
// compass needle, drag / arrow-key panning and auto-rotate. The photo is a
// normal country photo, NOT a real 360° panorama — the page says so plainly.

export interface TourSpot {
  /** angle in degrees (0–360), as in the preview's TOURS data */
  a: number;
  /** vertical position in percent */
  y: number;
  t: string;
  d: string;
}

export interface Tour {
  c: string;
  img: string;
  snd: string;
  place: string;
  countryName: string;
  spots: TourSpot[];
}

const SND_LABEL: Record<string, string> = {
  wind: 'رياح الصحراء',
  sea: 'أمواج البحر',
  city: 'أجواء المدينة',
  market: 'ضجيج السوق',
  garden: 'حديقة المعبد والعصافير',
};

export default function TourViewer({ tour }: { tour: Tour }) {
  const viewRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(800);
  const [pan, setPan] = useState(0);
  const [auto, setAuto] = useState(true);
  const [spot, setSpot] = useState<number | null>(null);
  const dragRef = useRef({ drag: false, sx: 0, span: 0, idleAt: 0, lastTs: 0 });
  const panRef = useRef(0);
  panRef.current = pan;

  const P = Math.max(760, Math.round(w * 1.4));

  // Measure the viewport width; rebuild on resize and on tour change.
  // NOTE: keyed on tour.c (stable id), NOT the tour object — ToursPage
  // builds a fresh tour object on every parent render, and depending on
  // object identity here used to wipe an open hotspot card (see below).
  useEffect(() => {
    const measure = () => {
      if (viewRef.current) setW(viewRef.current.clientWidth || 800);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [tour.c]);

  // Reset pan + open spot when the tour changes (keyed on the stable
  // country code, not object identity — see above).
  useEffect(() => {
    setPan(0);
    panRef.current = 0;
    setSpot(null);
  }, [tour.c]);

  // Auto-rotate (pauses while dragging and 2.4s after a drag ends).
  useEffect(() => {
    let raf = 0;
    const loop = (ts: number) => {
      raf = requestAnimationFrame(loop);
      const st = dragRef.current;
      if (!st.lastTs) st.lastTs = ts;
      const dt = Math.min(100, ts - st.lastTs);
      st.lastTs = ts;
      if (!auto || st.drag) return;
      if (Date.now() - st.idleAt < 2400) return;
      const next = panRef.current + (dt * 0.001 * (P / 360) * 3.4);
      panRef.current = next;
      setPan(next);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [auto, P]);

  const x = ((pan % P) + P) % P;
  const deg = Math.round((x / P) * 360);
  const active = spot !== null ? tour.spots[spot] : null;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const st = dragRef.current;
    st.drag = true;
    st.sx = e.clientX;
    st.span = panRef.current;
    setSpot(null);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (!st.drag) return;
    const dx = e.clientX - st.sx;
    const next = st.span - dx * (P / Math.max(320, w)) * 0.55;
    panRef.current = next;
    setPan(next);
  };
  const endDrag = () => {
    const st = dragRef.current;
    if (st.drag) {
      st.drag = false;
      st.idleAt = Date.now();
    }
  };

  // Pause auto-rotate for ~2.4s (reuses the rAF loop's idleAt check).
  const pauseAuto = () => {
    dragRef.current.idleAt = Date.now();
  };

  // Hotspot activation on pointerdown (not click alone): with auto-rotate
  // ON the strip — and every hotspot button in it — translates every frame,
  // so by pointerup the button has slid out from under the finger and the
  // click event never lands on the button (worst on touch, where a tap is
  // slower). Activating on pointerdown + stopPropagation also keeps the
  // container from starting a drag or clearing the spot. onClick stays as
  // a fallback (keyboard / assistive activation); no preventDefault here —
  // cancelling pointerdown would suppress the compatibility click.
  const onHotspotPointerDown = (e: React.PointerEvent<HTMLButtonElement>, si: number) => {
    e.stopPropagation();
    pauseAuto();
    setSpot(si);
  };
  const onClosePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    pauseAuto();
    setSpot(null);
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = panRef.current + (e.key === 'ArrowLeft' ? -1 : 1) * (P / 18);
    panRef.current = next;
    dragRef.current.idleAt = Date.now();
    setPan(next);
  };

  const copies = [true, false, true]; // mirrored, normal, mirrored
  return (
    <div>
      <div
        ref={viewRef}
        tabIndex={0}
        role="region"
        aria-label={`جولة بانورامية: ${tour.place}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        style={{
          position: 'relative',
          overflow: 'hidden',
          height: 320,
          borderRadius: 16,
          border: '2px solid #6d28d9',
          touchAction: 'pan-y',
          cursor: 'grab',
          background: '#1e1b2e',
          outline: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            height: '100%',
            width: P * 3,
            transform: `translateX(${Math.round(w / 2 - P - x)}px)`,
            willChange: 'transform',
          }}
        >
          {copies.map((mir, k) => (
            <div
              key={k}
              style={{
                width: P,
                height: '100%',
                flexShrink: 0,
                backgroundImage: `url('${tour.img}')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                transform: mir ? 'scaleX(-1)' : undefined,
                position: 'relative',
              }}
            >
              {tour.spots.map((s, si) => {
                const left = mir ? P - (s.a / 360) * P : (s.a / 360) * P;
                return (
                  <button
                    key={si}
                    onPointerDown={(e) => onHotspotPointerDown(e, si)}
                    onPointerUp={pauseAuto}
                    onPointerCancel={pauseAuto}
                    onClick={() => { pauseAuto(); setSpot(si); }}
                    aria-label={s.t}
                    style={{
                      position: 'absolute',
                      left: Math.round(left),
                      top: `${s.y}%`,
                      transform: 'translate(-50%, -50%)',
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      border: '2px solid #fff',
                      background: spot === si ? '#e8b34b' : '#6d28d9',
                      color: '#fff',
                      fontSize: 16,
                      fontWeight: 700,
                      cursor: 'pointer',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.45)',
                      padding: 0,
                      touchAction: 'manipulation',
                    }}
                  >
                    +
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Compass */}
        <div
          style={{
            position: 'absolute',
            top: 10,
            insetInlineEnd: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: 'rgba(20,12,40,0.75)',
            color: '#fff',
            borderRadius: 999,
            padding: '4px 10px',
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          <span
            aria-hidden
            style={{
              display: 'inline-block',
              width: 18,
              height: 18,
              borderRadius: '50%',
              border: '2px solid #e8b34b',
              position: 'relative',
            }}
          >
            <span
              style={{
                position: 'absolute',
                left: '50%',
                top: 1,
                width: 2,
                height: 7,
                background: '#e8b34b',
                transformOrigin: '50% 8px',
                transform: `translateX(-50%) rotate(${deg}deg)`,
              }}
            />
          </span>
          🧭 {deg}°
        </div>

        {/* Rotate toggle */}
        <button
          onClick={() => setAuto((v) => !v)}
          className="btn btn-ghost"
          style={{
            position: 'absolute',
            bottom: 10,
            insetInlineStart: 10,
            background: 'rgba(20,12,40,0.75)',
            color: '#fff',
            borderColor: 'transparent',
          }}
        >
          {auto ? '⏸ إيقاف الدوران' : '▶ تشغيل الدوران'}
        </button>

        {/* Hotspot info card */}
        {active && (
          <div
            style={{
              position: 'absolute',
              left: 12,
              right: 12,
              bottom: 52,
              zIndex: 5,
              background: 'rgba(255,255,255,0.97)',
              color: '#1e1b2e',
              borderRadius: 12,
              padding: '0.75rem 1rem',
              boxShadow: '0 4px 20px rgba(0,0,0,0.35)',
            }}
          >
            <button
              onPointerDown={onClosePointerDown}
              onPointerUp={pauseAuto}
              onPointerCancel={pauseAuto}
              onClick={() => setSpot(null)}
              aria-label="إغلاق"
              style={{
                position: 'absolute',
                top: 6,
                insetInlineEnd: 6,
                width: 28,
                height: 28,
                borderRadius: '50%',
                border: 'none',
                background: '#eee',
                cursor: 'pointer',
                touchAction: 'manipulation',
              }}
            >
              ✕
            </button>
            <b>{active.t}</b>
            <p style={{ margin: '0.3rem 0 0' }}>{active.d}</p>
          </div>
        )}
      </div>

      <p className="muted" style={{ marginTop: '0.5rem' }}>
        🧭 {tour.place} · {tour.countryName} — جولة افتراضية 360° · صوت المكان: {SND_LABEL[tour.snd] ?? tour.snd}
        {' '}· اسحب للتدوير أو استخدم الأسهم ← →، واضغط أي نقطة ذهبية (+) لعرض المعلومة.
      </p>
    </div>
  );
}
