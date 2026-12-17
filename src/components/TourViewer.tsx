'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// Interactive panoramic tour viewer (rebuilt for mobile).
// Why the old one felt broken on phones: touch-action pan-y let the page
// scroll fight the drag, hotspots were small and slid away under the
// finger while auto-rotating, there was no zoom or vertical look, and the
// "place sound" was only a label. This version owns the touch fully
// (touch-action:none), supports 1-finger drag with inertia, 2-finger pinch
// zoom, double-tap zoom, vertical look, big pulsing numbered hotspots with
// a discovery counter, gentle auto-rotate that stops on touch, generated
// ambient sound per place, and a fullscreen/expand mode. The photo is a
// normal place photo panned as a mirrored strip — labelled honestly.

export interface TourSpot {
  a: number;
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
  const stripRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(800);
  const [deg, setDeg] = useState(0);
  const [auto, setAuto] = useState(true);
  const [spot, setSpot] = useState<number | null>(null);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [soundOn, setSoundOn] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [imgOk, setImgOk] = useState(true);
  const [zoomUi, setZoomUi] = useState(1);

  const P = Math.max(760, Math.round(w * 1.4));
  const st = useRef({
    pan: 0, vy: 0, zoom: 1, vel: 0,
    pointers: new Map<number, { x: number; y: number }>(),
    lastX: 0, lastY: 0, pinchD: 0, pinchZoom: 1,
    idleAt: 0, lastTs: 0, lastTap: 0, moved: 0,
  });
  const autoRef = useRef(auto);
  autoRef.current = auto;
  const audioRef = useRef<{ ctx: AudioContext; gain: GainNode } | null>(null);

  const apply = useCallback(() => {
    const s = st.current;
    const x = ((s.pan % P) + P) % P;
    if (stripRef.current) {
      stripRef.current.style.transform =
        `translate(${Math.round(w / 2 - P - x)}px, ${Math.round(s.vy)}px) scale(${s.zoom})`;
    }
    const d = Math.round((x / P) * 360);
    setDeg((prev) => (prev === d ? prev : d));
  }, [P, w]);

  useEffect(() => {
    const measure = () => { if (viewRef.current) setW(viewRef.current.clientWidth || 800); };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [tour.c, expanded]);

  useEffect(() => {
    st.current.pan = 0; st.current.vy = 0; st.current.zoom = 1; st.current.vel = 0;
    setSpot(null); setFound(new Set()); setImgOk(true); setZoomUi(1);
    const im = new Image();
    im.onerror = () => setImgOk(false);
    im.src = tour.img;
    apply();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour.c]);

  useEffect(() => { apply(); }, [apply, expanded]);

  // Auto-rotate + inertia, direct DOM transform (no 60fps React renders).
  useEffect(() => {
    let raf = 0;
    const loop = (ts: number) => {
      raf = requestAnimationFrame(loop);
      const s = st.current;
      if (!s.lastTs) s.lastTs = ts;
      const dt = Math.min(50, ts - s.lastTs);
      s.lastTs = ts;
      if (s.pointers.size > 0) return;
      if (Math.abs(s.vel) > 0.02) {
        s.pan += s.vel * dt;
        s.vel *= Math.pow(0.94, dt / 16.7);
        apply();
        return;
      }
      if (!autoRef.current || spot !== null) return;
      if (Date.now() - s.idleAt < 3000) return;
      s.pan += dt * 0.001 * (P / 360) * 3.2;
      apply();
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [apply, P, spot]);

  // Ambient sound generated locally (filtered noise, shaped per place).
  const toggleSound = () => {
    if (soundOn) {
      audioRef.current?.ctx.close().catch(() => {});
      audioRef.current = null;
      setSoundOn(false);
      return;
    }
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const len = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = tour.snd === 'sea' ? 520 : tour.snd === 'wind' ? 380 : tour.snd === 'garden' ? 900 : 700;
      const gain = ctx.createGain();
      gain.gain.value = 0.0;
      gain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 1.2);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = tour.snd === 'sea' ? 0.12 : 0.07;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.07;
      lfo.connect(lfoGain); lfoGain.connect(gain.gain);
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      src.start(); lfo.start();
      audioRef.current = { ctx, gain };
      setSoundOn(true);
    } catch { setSoundOn(false); }
  };
  useEffect(() => () => { audioRef.current?.ctx.close().catch(() => {}); }, []);

  const openSpot = (si: number) => {
    st.current.idleAt = Date.now();
    st.current.vel = 0;
    setSpot(si);
    setFound((prev) => new Set(prev).add(si));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const s = st.current;
    s.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    s.lastX = e.clientX; s.lastY = e.clientY; s.moved = 0; s.vel = 0;
    s.idleAt = Date.now();
    if (s.pointers.size === 2) {
      const pts = [...s.pointers.values()];
      s.pinchD = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      s.pinchZoom = s.zoom;
    }
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* noop */ }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = st.current;
    if (!s.pointers.has(e.pointerId)) return;
    s.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    s.idleAt = Date.now();
    if (s.pointers.size === 2) {
      const pts = [...s.pointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (s.pinchD > 0) {
        s.zoom = Math.min(1.9, Math.max(1, s.pinchZoom * (d / s.pinchD)));
        setZoomUi(s.zoom);
        apply();
      }
      return;
    }
    const dx = e.clientX - s.lastX;
    const dy = e.clientY - s.lastY;
    s.lastX = e.clientX; s.lastY = e.clientY;
    s.moved += Math.abs(dx) + Math.abs(dy);
    const step = -dx * (P / Math.max(320, w)) * 0.9 / s.zoom;
    s.pan += step;
    s.vel = step / 16.7;
    s.vy = Math.max(-70, Math.min(70, s.vy + dy * 0.55));
    apply();
  };

  const endPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const s = st.current;
    const wasDrag = s.moved > 8;
    s.pointers.delete(e.pointerId);
    s.idleAt = Date.now();
    if (s.pointers.size === 0 && !wasDrag) {
      const now = Date.now();
      if (now - s.lastTap < 320) {
        s.zoom = s.zoom > 1.15 ? 1 : 1.9;
        setZoomUi(s.zoom);
        if (s.zoom === 1) s.vy = 0;
        apply();
        s.lastTap = 0;
      } else {
        s.lastTap = now;
        setSpot(null);
      }
    }
    if (s.pointers.size === 0 && wasDrag) {
      // keep inertia velocity; loop decays it
    } else if (s.pointers.size === 0) {
      s.vel = 0;
    }
  };

  const toggleExpand = async () => {
    const el = viewRef.current;
    if (!expanded && el?.requestFullscreen) {
      try { await el.requestFullscreen(); setExpanded(true); return; } catch { /* iOS fallback below */ }
    }
    if (expanded && document.fullscreenElement) {
      try { await document.exitFullscreen(); } catch { /* noop */ }
    }
    setExpanded((v) => !v);
  };
  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement) setExpanded(false); };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const active = spot !== null ? tour.spots[spot] : null;
  const done = found.size === tour.spots.length && tour.spots.length > 0;
  const copies = [true, false, true];

  return (
    <div>
      <style>{`@keyframes sfraaPulse{0%{box-shadow:0 0 0 0 rgba(232,179,75,.65)}70%{box-shadow:0 0 0 16px rgba(232,179,75,0)}100%{box-shadow:0 0 0 0 rgba(232,179,75,0)}}`}</style>
      <div
        ref={viewRef}
        dir="ltr"
        role="region"
        aria-label={`جولة بانورامية: ${tour.place}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        style={{
          position: 'relative', overflow: 'hidden',
          height: expanded ? '100%' : 360, minHeight: expanded ? '100dvh' : undefined,
          borderRadius: expanded ? 0 : 16, border: '2px solid #6d28d9',
          touchAction: 'none', cursor: 'grab', background: '#1e1b2e',
          userSelect: 'none', WebkitUserSelect: 'none', WebkitTapHighlightColor: 'transparent',
        }}
      >
        {imgOk ? (
          <div ref={stripRef} style={{ display: 'flex', height: '100%', width: P * 3, willChange: 'transform', transformOrigin: '50% 50%' }}>
            {copies.map((mir, k) => (
              <div key={k} style={{
                width: P, height: '100%', flexShrink: 0, position: 'relative',
                backgroundImage: `url('${tour.img}')`, backgroundSize: 'cover', backgroundPosition: 'center',
                transform: mir ? 'scaleX(-1)' : undefined,
              }}>
                {tour.spots.map((s, si) => {
                  const left = mir ? P - (s.a / 360) * P : (s.a / 360) * P;
                  const isFound = found.has(si);
                  return (
                    <button
                      key={si}
                      aria-label={s.t}
                      onPointerDown={(e) => { e.stopPropagation(); openSpot(si); }}
                      onClick={(e) => { e.stopPropagation(); openSpot(si); }}
                      style={{
                        position: 'absolute', left: Math.round(left), top: `${s.y}%`,
                        transform: `translate(-50%,-50%) ${mir ? 'scaleX(-1)' : ''} scale(${1 / zoomUi})`,
                        width: 46, height: 46, borderRadius: '50%',
                        border: '3px solid #fff',
                        background: spot === si ? '#e8b34b' : isFound ? '#16a34a' : '#6d28d9',
                        color: '#fff', fontSize: 18, fontWeight: 800, cursor: 'pointer',
                        padding: 0, touchAction: 'manipulation', zIndex: 3,
                        animation: isFound ? undefined : 'sfraaPulse 1.8s infinite',
                      }}
                    >
                      {isFound ? '✓' : si + 1}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        ) : (
          <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#fff', padding: 24, textAlign: 'center', background: 'linear-gradient(135deg,#3b0764,#7c2d12)' }}>
            <div>
              <div style={{ fontSize: 44 }}>🧭</div>
              <b>{tour.place}</b>
              <p style={{ opacity: 0.85 }}>صورة هذا المكان غير متاحة الآن — جرّب جولة أخرى من القائمة.</p>
            </div>
          </div>
        )}

        <div style={{ position: 'absolute', top: 10, insetInlineEnd: 10, display: 'flex', gap: 6, zIndex: 4 }}>
          <span style={{ background: 'rgba(20,12,40,0.78)', color: '#fff', borderRadius: 999, padding: '5px 11px', fontSize: 13, fontWeight: 700 }}>
            🧭 {deg}°
          </span>
          <span style={{ background: done ? '#16a34a' : 'rgba(20,12,40,0.78)', color: '#fff', borderRadius: 999, padding: '5px 11px', fontSize: 13, fontWeight: 700 }}>
            {done ? '🏆 أكملت الجولة!' : `✨ اكتشفت ${found.size}/${tour.spots.length}`}
          </span>
        </div>

        <div style={{ position: 'absolute', bottom: 10, insetInlineStart: 10, display: 'flex', gap: 6, zIndex: 4, flexWrap: 'wrap' }}>
          <button onClick={() => setAuto((v) => !v)} style={chipBtn}>{auto ? '⏸ الدوران' : '▶ الدوران'}</button>
          <button onClick={toggleSound} style={chipBtn}>{soundOn ? '🔇 كتم الصوت' : `🔊 ${SND_LABEL[tour.snd] ?? 'صوت المكان'}`}</button>
          <button onClick={toggleExpand} style={chipBtn}>{expanded ? '✕ خروج' : '⛶ ملء الشاشة'}</button>
        </div>

        {active && (
          <div style={{
            position: 'absolute', left: 12, right: 12, bottom: 56, zIndex: 5,
            background: 'rgba(255,255,255,0.97)', color: '#1e1b2e', borderRadius: 14,
            padding: '0.85rem 1rem', boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
          }}>
            <button
              aria-label="إغلاق"
              onPointerDown={(e) => { e.stopPropagation(); setSpot(null); }}
              onClick={() => setSpot(null)}
              style={{ position: 'absolute', top: 8, insetInlineEnd: 8, width: 32, height: 32, borderRadius: '50%', border: 'none', background: '#eee', cursor: 'pointer', touchAction: 'manipulation' }}
            >✕</button>
            <b>📍 {active.t}</b>
            <p style={{ margin: '0.35rem 0 0', lineHeight: 1.7 }}>{active.d}</p>
            {done && <p style={{ margin: '0.5rem 0 0', fontWeight: 800, color: '#16a34a' }}>🏆 برافو! اكتشفت كل نقاط {tour.place}.</p>}
          </div>
        )}
      </div>

      <p className="muted" style={{ marginTop: '0.5rem' }}>
        🧭 {tour.place} · {tour.countryName} — اسحب بإصبعك للتجول، اقرص بإصبعين أو انقر مرتين للزوم،
        واضغط النقاط المرقمة النابضة لاكتشاف أسرار المكان.
      </p>
    </div>
  );
}

const chipBtn: React.CSSProperties = {
  background: 'rgba(20,12,40,0.78)', color: '#fff', border: '1px solid rgba(255,255,255,0.35)',
  borderRadius: 999, padding: '7px 13px', fontSize: 13, fontWeight: 700, cursor: 'pointer',
  touchAction: 'manipulation', minHeight: 38,
};
