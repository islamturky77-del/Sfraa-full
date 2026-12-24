'use client';

// Interactive 3D-style globe (canvas, orthographic projection) + flat map,
// ported from the sfraa public preview's own globe code — same projection,
// same world polygons (src/lib/world.ts), same colours: deep petrol land,
// gold for countries with experiences. Drag to rotate, slow auto-rotate
// after 3.5s idle, wheel/pinch zoom, tap a marker to open that country.
// Works with mouse and touch (pointer events).
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { WORLD } from '@/lib/world';
import { COUNTRIES } from '@/data/countries';

export interface LitCountry {
  code: string;
  name_ar: string;
  count: number;
}

interface GlobeState {
  lon: number;
  lat: number;
  zoom: number;
  drag: boolean;
  moved: number;
  lx: number;
  ly: number;
  lastAct: number;
  proj: Record<string, [number, number]>;
  stars: [number, number, number][];
}

function ringPath(ring: number[]): string {
  let d = '';
  for (let i = 0; i < ring.length; i += 2) {
    const x = ring[i] + 180;
    const y = 90 - ring[i + 1];
    d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1);
  }
  return d + 'Z';
}

function polysPath(polys: number[][][] | undefined): string {
  if (!polys) return '';
  let d = '';
  for (const p of polys) for (const r of p) d += ringPath(r);
  return d;
}

export default function Globe({ lit }: { lit: LitCountry[] }) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<'globe' | 'flat'>('globe');
  const litMap = useMemo(() => {
    const m = new Map<string, LitCountry>();
    for (const c of lit) m.set(c.code, c);
    return m;
  }, [lit]);
  const litRef = useRef(litMap);
  litRef.current = litMap;

  // ---- flat map paths (memoised, computed once) ----
  const flatLand = useMemo(() => polysPath(WORLD.land), []);
  const flatShapes = useMemo(
    () =>
      Object.entries(WORLD.shapes).map(([code, polys]) => ({
        code,
        d: polysPath(polys),
      })),
    [],
  );

  // ---- globe canvas ----
  useEffect(() => {
    if (mode !== 'globe') return;
    const stage = stageRef.current;
    const cv = canvasRef.current;
    if (!stage || !cv) return;
    const gx = cv.getContext('2d');
    if (!gx) return;

    const G: GlobeState = {
      lon: 28,
      lat: 18,
      zoom: 1,
      drag: false,
      moved: 0,
      lx: 0,
      ly: 0,
      lastAct: 0,
      proj: {},
      stars: [],
    };
    const RM =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (let i = 0; i < 130; i++)
      G.stars.push([Math.random(), Math.random(), Math.random() * 1.6 + 0.6]);

    let sp = Math.sin((G.lat * Math.PI) / 180);
    let cp = Math.cos((G.lat * Math.PI) / 180);
    const projPrep = () => {
      sp = Math.sin((G.lat * Math.PI) / 180);
      cp = Math.cos((G.lat * Math.PI) / 180);
    };
    const project = (
      lat: number,
      lng: number,
      R: number,
      cx: number,
      cy: number,
    ): [number, number, number] | null => {
      const phi = (lat * Math.PI) / 180;
      const dl = ((lng - G.lon) * Math.PI) / 180;
      const cosc =
        sp * Math.sin(phi) + cp * Math.cos(phi) * Math.cos(dl);
      if (cosc < 0.02) return null;
      return [
        cx + R * Math.cos(phi) * Math.sin(dl),
        cy - R * (cp * Math.sin(phi) - sp * Math.cos(phi) * Math.cos(dl)),
        cosc,
      ];
    };
    const drawPolys = (
      polys: number[][][],
      R: number,
      cx: number,
      cy: number,
      fill: string,
      stroke: string | null,
      lw: number,
    ) => {
      gx.beginPath();
      let any = false;
      for (const p of polys)
        for (const ring of p) {
          let started = false;
          for (let i = 0; i < ring.length; i += 2) {
            const q = project(ring[i + 1], ring[i], R, cx, cy);
            if (q) {
              if (!started) {
                gx.moveTo(q[0], q[1]);
                started = true;
              } else gx.lineTo(q[0], q[1]);
              any = true;
            } else started = false;
          }
          if (started) gx.closePath();
        }
      if (any) {
        gx.fillStyle = fill;
        gx.fill();
        if (stroke) {
          gx.strokeStyle = stroke;
          gx.lineWidth = lw;
          gx.stroke();
        }
      }
    };

    const drawGlobe = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (
        cv.width !== Math.round(w * dpr) ||
        cv.height !== Math.round(h * dpr)
      ) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      gx.setTransform(dpr, 0, 0, dpr, 0, 0);
      projPrep();
      gx.clearRect(0, 0, w, h);
      gx.fillStyle = 'rgba(247,240,227,0.85)';
      for (let i = 0; i < G.stars.length; i++) {
        const s = G.stars[i];
        gx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(i * 7.3));
        gx.beginPath();
        gx.arc(s[0] * w, s[1] * h, s[2], 0, 6.283);
        gx.fill();
      }
      gx.globalAlpha = 1;
      const cx = w / 2;
      const cy = h * 0.74;
      const R = Math.min(w * 0.62, h * 0.78) * G.zoom;
      const atmo = gx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.22);
      atmo.addColorStop(0, 'rgba(233,162,59,0)');
      atmo.addColorStop(0.55, 'rgba(233,162,59,0.20)');
      atmo.addColorStop(1, 'rgba(233,162,59,0)');
      gx.fillStyle = atmo;
      gx.beginPath();
      gx.arc(cx, cy, R * 1.22, 0, 6.283);
      gx.fill();
      const og = gx.createRadialGradient(
        cx - R * 0.38,
        cy - R * 0.42,
        R * 0.1,
        cx,
        cy,
        R,
      );
      og.addColorStop(0, '#14635f');
      og.addColorStop(0.45, '#0a4a48');
      og.addColorStop(0.8, '#14575a');
      og.addColorStop(1, '#0e4448');
      gx.fillStyle = og;
      gx.beginPath();
      gx.arc(cx, cy, R, 0, 6.283);
      gx.fill();
      gx.save();
      gx.beginPath();
      gx.arc(cx, cy, R, 0, 6.283);
      gx.clip();
      drawPolys(WORLD.land, R, cx, cy, '#0f5552', 'rgba(247,240,227,0.35)', 0.6);
      for (const code of Object.keys(WORLD.shapes)) {
        const isLit = litRef.current.has(code);
        drawPolys(
          WORLD.shapes[code],
          R,
          cx,
          cy,
          isLit ? '#d99a26' : '#1b7a72',
          isLit ? '#ffe6ad' : 'rgba(247,240,227,0.55)',
          0.7,
        );
      }
      const sh = gx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
      sh.addColorStop(0, 'rgba(0,0,0,0)');
      sh.addColorStop(1, 'rgba(3,24,23,0.45)');
      gx.fillStyle = sh;
      gx.fillRect(cx - R, cy - R, R * 2, R * 2);
      gx.restore();
      gx.strokeStyle = 'rgba(247,240,227,0.45)';
      gx.lineWidth = 1;
      gx.beginPath();
      gx.arc(cx, cy, R, 0, 6.283);
      gx.stroke();
      const pulse = RM ? 0 : (Date.now() % 1800) / 1800;
      G.proj = {};
      for (const c of COUNTRIES) {
        const q = project(c.lat, c.lng, R, cx, cy);
        if (!q) continue;
        const litC = litRef.current.get(c.code);
        if (!litC) {
          G.proj[c.code] = [q[0], q[1]];
          gx.fillStyle = 'rgba(247,240,227,0.85)';
          gx.beginPath();
          gx.arc(q[0], q[1], 3, 0, 6.283);
          gx.fill();
          continue;
        }
        G.proj[c.code] = [q[0], q[1]];
        const glow = gx.createRadialGradient(q[0], q[1], 1, q[0], q[1], 22);
        glow.addColorStop(0, 'rgba(255,205,80,0.85)');
        glow.addColorStop(1, 'rgba(255,205,80,0)');
        gx.fillStyle = glow;
        gx.beginPath();
        gx.arc(q[0], q[1], 22, 0, 6.283);
        gx.fill();
        gx.strokeStyle = `rgba(232,179,75,${(0.65 * (1 - pulse)).toFixed(2)})`;
        gx.lineWidth = 1.6;
        gx.beginPath();
        gx.arc(q[0], q[1], 7 + 13 * pulse, 0, 6.283);
        gx.stroke();
        gx.fillStyle = '#e8b34b';
        gx.strokeStyle = '#ffe6ad';
        gx.lineWidth = 2;
        gx.beginPath();
        gx.arc(q[0], q[1], 7, 0, 6.283);
        gx.fill();
        gx.stroke();
        const lbl = `${c.name_ar} · ${litC.count}`;
        gx.font = '600 11px sans-serif';
        const tw = gx.measureText(lbl).width + 14;
        const bx = Math.max(4, Math.min(w - tw - 4, q[0] - tw / 2));
        const by = q[1] + 13;
        gx.fillStyle = 'rgba(0,0,0,0.5)';
        gx.beginPath();
        if ((gx as CanvasRenderingContext2D & { roundRect?: unknown }).roundRect)
          (gx as unknown as { roundRect: (x: number, y: number, w: number, h: number, r: number) => void }).roundRect(bx, by, tw, 19, 6);
        else gx.rect(bx, by, tw, 19);
        gx.fill();
        gx.fillStyle = '#fde9bd';
        gx.textAlign = 'center';
        gx.textBaseline = 'middle';
        gx.fillText(lbl, bx + tw / 2, by + 10);
      }
    };

    let raf = 0;
    const loop = () => {
      if (!G.drag && !RM && Date.now() - G.lastAct > 3500) G.lon += 0.02;
      drawGlobe();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const globeHit = (mx: number, my: number): string | null => {
      const ids = Object.keys(G.proj);
      for (const id of ids) {
        const q = G.proj[id];
        const dx = mx - q[0];
        const dy = my - q[1];
        if (dx * dx + dy * dy < 420) return id;
      }
      return null;
    };
    const onDown = (e: PointerEvent) => {
      G.drag = true;
      G.moved = 0;
      G.lx = e.clientX;
      G.ly = e.clientY;
      G.lastAct = Date.now();
      cv.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!G.drag) return;
      const dx = e.clientX - G.lx;
      const dy = e.clientY - G.ly;
      G.lx = e.clientX;
      G.ly = e.clientY;
      G.moved += Math.abs(dx) + Math.abs(dy);
      G.lon -= dx * 0.25;
      G.lat = Math.max(-55, Math.min(65, G.lat + dy * 0.25));
      G.lastAct = Date.now();
    };
    const onUp = (e: PointerEvent) => {
      G.drag = false;
      G.lastAct = Date.now();
      if (G.moved < 7) {
        const r = cv.getBoundingClientRect();
        const id = globeHit(e.clientX - r.left, e.clientY - r.top);
        if (id) router.push(`/country/${id}`);
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      G.zoom = Math.max(
        0.75,
        Math.min(1.7, G.zoom * (e.deltaY < 0 ? 1.08 : 0.93)),
      );
      G.lastAct = Date.now();
    };
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(raf);
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('wheel', onWheel);
    };
  }, [mode, router]);

  return (
    <div>
      <div
        style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}
        role="tablist"
        aria-label="طريقة عرض الخريطة"
      >
        <button
          type="button"
          className={mode === 'globe' ? 'btn' : 'btn btn-ghost'}
          onClick={() => setMode('globe')}
        >
          الكرة الأرضية
        </button>
        <button
          type="button"
          className={mode === 'flat' ? 'btn' : 'btn btn-ghost'}
          onClick={() => setMode('flat')}
        >
          خريطة مسطحة
        </button>
      </div>
      <div ref={stageRef} className="globe-stage">
        {mode === 'globe' ? (
          <>
            <canvas ref={canvasRef} className="globe-cv" aria-label="كرة أرضية تفاعلية — اسحب للتدوير واضغط على دولة لفتحها" />
            <div className="drag-hint">اسحب للتدوير · واضغط على دولة ذهبية لفتح تجاربها</div>
          </>
        ) : (
          <div className="flat-box">
            <svg
              viewBox="0 0 360 180"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d={flatLand}
                fill="#0f5552"
                stroke="rgba(247,240,227,0.35)"
                strokeWidth="0.35"
              />
              {flatShapes.map((s) => {
                const isLit = litMap.has(s.code);
                return (
                  <path
                    key={s.code}
                    d={s.d}
                    fill={isLit ? '#d99a26' : '#1b7a72'}
                    stroke={isLit ? '#ffe6ad' : 'rgba(247,240,227,0.55)'}
                    strokeWidth="0.55"
                    style={{ cursor: 'pointer' }}
                    onClick={() => router.push(`/country/${s.code}`)}
                  >
                    <title>{litMap.get(s.code)?.name_ar ?? s.code}</title>
                  </path>
                );
              })}
            </svg>
            {lit.map((c) => {
              const geo = COUNTRIES.find((x) => x.code === c.code);
              if (!geo) return null;
              return (
                <button
                  key={c.code}
                  type="button"
                  className="flatmark"
                  style={{
                    left: `${((geo.lng + 180) / 360) * 100}%`,
                    top: `${((90 - geo.lat) / 180) * 100}%`,
                  }}
                  onClick={() => router.push(`/country/${c.code}`)}
                  aria-label={`${c.name_ar} — ${c.count} تجربة`}
                >
                  <span className="dot pulsing" />
                  <span className="lbl">
                    {c.name_ar} · {c.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
