'use client';

/**
 * «وحش سفرة» — monthly monster game (trial build).
 *
 * Difficulty curve (explicit, by design — Islam's decision: no cap on
 * winners, so reaching 100% itself must be extremely hard):
 *   Progress gain per 1,000 round points, by current monthly progress:
 *     0–50%   : 3.00%   (fast, encouraging start)
 *     50–85%  : 1.80%   (still relatively easy)
 *     85–95%  : 0.55%   (hard)
 *     95–99%  : 0.18%   (very hard)
 *     99–100% : 0.05%   (near-impossible without daily consistency + skill)
 *   A strong player scoring ~3,000 pts/day (5 energy rounds × ~600)
 *   needs ≈ 16.7k + 19.4k + 18.2k + 22.2k + 20k ≈ 96.5k points
 *   ≈ 32 days of daily play to reach 100%. Defeat (being eaten) also
 *   subtracts progress, more at higher bands.
 *
 * TRIAL STATUS: progress is stored in localStorage only. Before an
 * official prize season, progress MUST move server-side (authoritative
 * scoring + anti-cheat + one account per person). See docs/monster-game.md.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import styles from '@/app/game/monster.module.css';

const ROUND_SECONDS = 90;
const DAILY_ENERGY = 5;
const WORLD = 2400;
const SAVE_KEY = 'sfraa-monster-v1';

/** [bandEnd%, gain% per 1000 points] */
const BANDS: Array<[number, number]> = [
  [50, 3.0],
  [85, 1.8],
  [95, 0.55],
  [99, 0.18],
  [100, 0.05],
];

/** Integrate the piecewise curve so crossing a band mid-round is exact. */
export function gainForScore(progress: number, score: number): number {
  let remaining = score / 1000; // in thousands of points
  let p = progress;
  let gained = 0;
  for (const [end, rate] of BANDS) {
    if (remaining <= 0 || p >= 100) break;
    if (p >= end) continue;
    const room = end - p;
    const needed = room / rate;
    if (remaining >= needed) {
      gained += room;
      p = end;
      remaining -= needed;
    } else {
      const g = remaining * rate;
      gained += g;
      p += g;
      remaining = 0;
    }
  }
  return Math.min(gained, 100 - progress);
}

function defeatLoss(progress: number): number {
  if (progress >= 95) return 0.4;
  if (progress >= 85) return 0.25;
  return 0.15;
}

type PrizeId = 'cash' | 'iphone' | 'trip';
const PRIZES: Record<PrizeId, { label: string; icon: string }> = {
  cash: { label: '5,000 جنيه', icon: '💵' },
  iphone: { label: 'آيفون', icon: '📱' },
  trip: { label: 'رحلة سفر مدفوعة', icon: '✈️' },
};
function randomPrize(): PrizeId {
  const ids: PrizeId[] = ['cash', 'iphone', 'trip'];
  return ids[Math.floor(Math.random() * ids.length)];
}

interface Save {
  /** Assigned randomly once at first season entry; fixed all month.
   *  Official season: assigned server-side, tamper-proof, one per person. */
  prize: PrizeId;
  progress: number;
  month: string;
  energyDate: string;
  energyUsed: number;
  animal: string;
  color: string;
  name: string;
  best: number;
  rounds: number;
}

const ANIMALS = ['🦊', '🐱', '🦖', '🐼', '🐸', '🐯'];
const COLORS = ['#7c3aed', '#db2777', '#0891b2', '#16a34a', '#d97706', '#dc2626'];
const FOOD = ['🍎', '🍔', '🍩', '🍕', '🧀', '🍓'];
const PREY = ['🐭', '🐰', '🐔', '🦆', '🐑', '🦌', '🧍', '🚶', '🧑‍🤝‍🧑'];
const PREDATORS = ['🦁', '🐺', '🦖', '🐻'];

function monthKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function dayKey(d = new Date()): string {
  return `${monthKey(d)}-${String(d.getDate()).padStart(2, '0')}`;
}

const DEFAULT_SAVE: Save = {
  prize: 'cash',
  progress: 0,
  month: monthKey(),
  energyDate: dayKey(),
  energyUsed: 0,
  animal: '🦊',
  color: '#7c3aed',
  name: 'وحشي',
  best: 0,
  rounds: 0,
};

interface Entity {
  x: number;
  y: number;
  r: number;
  emoji: string;
  kind: 'food' | 'prey' | 'predator';
  vx: number;
  vy: number;
  wander: number;
}

interface RoundResult {
  score: number;
  eaten: number;
  defeated: boolean;
  counted: boolean;
  delta: number;
  progressAfter: number;
}

export default function MonsterGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [save, setSave] = useState<Save>(DEFAULT_SAVE);
  const saveRef = useRef<Save>(DEFAULT_SAVE);
  const [playing, setPlaying] = useState(false);
  const [hud, setHud] = useState({ score: 0, time: ROUND_SECONDS, eaten: 0, size: 1 });
  const [result, setResult] = useState<RoundResult | null>(null);

  const gameRef = useRef<{
    px: number; py: number; pr: number; score: number; eaten: number;
    timeLeft: number; entities: Entity[]; counted: boolean; over: boolean;
    joyX: number; joyY: number; keys: Set<string>;
  } | null>(null);

  const persist = useCallback((s: Save) => {
    saveRef.current = s;
    setSave(s);
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    } catch {
      /* storage unavailable */
    }
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const s = { ...DEFAULT_SAVE, ...(JSON.parse(raw) as Partial<Save>) };
        if (!s.prize || !PRIZES[s.prize]) s.prize = randomPrize();
        if (s.month !== monthKey()) {
          s.progress = 0;
          s.month = monthKey();
          s.prize = randomPrize();
        }
        if (s.energyDate !== dayKey()) {
          s.energyDate = dayKey();
          s.energyUsed = 0;
        }
        persist(s);
      } else {
        // First entry to the season: assign the random prize now, show it
        // from the start, and keep it fixed all month.
        persist({ ...DEFAULT_SAVE, prize: randomPrize() });
      }
    } catch {
      /* ignore */
    }
  }, [persist]);

  const energyLeft = Math.max(0, DAILY_ENERGY - save.energyUsed);

  const spawn = useCallback((pr: number, px: number, py: number): Entity => {
    const roll = Math.random();
    const kind: Entity['kind'] = roll < 0.45 ? 'food' : roll < 0.91 ? 'prey' : 'predator';
    let r: number;
    let emoji: string;
    if (kind === 'food') {
      r = 8 + Math.random() * 8;
      emoji = FOOD[Math.floor(Math.random() * FOOD.length)];
    } else if (kind === 'prey') {
      r = pr * (0.35 + Math.random() * 0.55);
      emoji = PREY[Math.floor(Math.random() * PREY.length)];
    } else {
      r = pr * (1.2 + Math.random() * 0.7);
      emoji = PREDATORS[Math.floor(Math.random() * PREDATORS.length)];
    }
    // Spawn in a ring around the player, inside the world.
    const a = Math.random() * Math.PI * 2;
    const d = (kind === 'predator' ? 420 : 150) + Math.random() * 520;
    return {
      x: Math.min(WORLD - 40, Math.max(40, px + Math.cos(a) * d)),
      y: Math.min(WORLD - 40, Math.max(40, py + Math.sin(a) * d)),
      r, emoji, kind, vx: 0, vy: 0, wander: Math.random() * Math.PI * 2,
    };
  }, []);

  const endRound = useCallback((defeated: boolean) => {
    const g = gameRef.current;
    if (!g || g.over) return;
    g.over = true;
    const s = saveRef.current;
    let delta = 0;
    let progressAfter = s.progress;
    if (g.counted) {
      if (defeated) {
        delta = -Math.min(defeatLoss(s.progress), s.progress);
      } else {
        delta = gainForScore(s.progress, g.score);
      }
      progressAfter = Math.min(100, Math.max(0, s.progress + delta));
    }
    persist({
      ...s,
      progress: progressAfter,
      best: Math.max(s.best, g.score),
      rounds: s.rounds + 1,
    });
    setResult({
      score: g.score, eaten: g.eaten, defeated,
      counted: g.counted, delta, progressAfter,
    });
    setPlaying(false);
  }, [persist]);

  const startRound = useCallback(() => {
    const s = saveRef.current;
    const counted = s.energyUsed < DAILY_ENERGY;
    if (counted) persist({ ...s, energyUsed: s.energyUsed + 1 });
    const pr = 26;
    const px = WORLD / 2;
    const py = WORLD / 2;
    const entities: Entity[] = [];
    for (let i = 0; i < 150; i++) entities.push(spawn(pr, px, py));
    gameRef.current = {
      px, py, pr, score: 0, eaten: 0, timeLeft: ROUND_SECONDS,
      entities, counted, over: false, joyX: 0, joyY: 0,
      keys: gameRef.current?.keys ?? new Set(),
    };
    setResult(null);
    setHud({ score: 0, time: ROUND_SECONDS, eaten: 0, size: 1 });
    setPlaying(true);
  }, [persist, spawn]);

  // Keyboard control
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (!gameRef.current) gameRef.current = { px: 0, py: 0, pr: 26, score: 0, eaten: 0, timeLeft: 0, entities: [], counted: false, over: true, joyX: 0, joyY: 0, keys: new Set() };
      gameRef.current.keys.add(e.key.toLowerCase());
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => gameRef.current?.keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // Game loop
  useEffect(() => {
    if (!playing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();
    let hudTick = 0;

    const resize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const frame = (now: number) => {
      const g = gameRef.current;
      if (!g || g.over) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      g.timeLeft -= dt;
      if (g.timeLeft <= 0) {
        endRound(false);
        return;
      }

      // Movement: joystick or keys. Bigger = slower.
      let mx = g.joyX;
      let my = g.joyY;
      const k = g.keys;
      if (k.has('arrowleft') || k.has('a')) mx -= 1;
      if (k.has('arrowright') || k.has('d')) mx += 1;
      if (k.has('arrowup') || k.has('w')) my -= 1;
      if (k.has('arrowdown') || k.has('s')) my += 1;
      const mag = Math.hypot(mx, my);
      if (mag > 0.08) {
        const speed = Math.max(120, 300 - g.pr * 1.6);
        g.px += (mx / Math.max(1, mag)) * speed * dt * Math.min(1, mag);
        g.py += (my / Math.max(1, mag)) * speed * dt * Math.min(1, mag);
        g.px = Math.min(WORLD - g.pr, Math.max(g.pr, g.px));
        g.py = Math.min(WORLD - g.pr, Math.max(g.pr, g.py));
      }

      // Entities
      for (const e of g.entities) {
        const dx = g.px - e.x;
        const dy = g.py - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        e.wander += (Math.random() - 0.5) * 0.6;
        let vx = Math.cos(e.wander) * 26;
        let vy = Math.sin(e.wander) * 26;
        if (e.kind === 'predator' && dist < 380) {
          vx = (dx / dist) * 104;
          vy = (dy / dist) * 104;
        } else if (e.kind === 'prey' && dist < 240 && e.r < g.pr) {
          vx = -(dx / dist) * 105;
          vy = -(dy / dist) * 105;
        }
        e.x = Math.min(WORLD - e.r, Math.max(e.r, e.x + vx * dt));
        e.y = Math.min(WORLD - e.r, Math.max(e.r, e.y + vy * dt));

        if (dist < g.pr * 0.85 + e.r * 0.4) {
          if (e.kind === 'predator' && e.r > g.pr * 1.15 && g.timeLeft < ROUND_SECONDS - 3) {
            endRound(true);
            return;
          }
          if (e.r < g.pr * 0.92) {
            const pts = e.kind === 'food' ? 12 : Math.round(18 + e.r * 1.5);
            g.score += pts;
            g.eaten += 1;
            g.pr = Math.min(95, g.pr + e.r * 0.045);
            Object.assign(e, spawn(g.pr, g.px, g.py));
          }
        }
      }

      // Draw
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const camX = Math.min(WORLD - w, Math.max(0, g.px - w / 2));
      const camY = Math.min(WORLD - h, Math.max(0, g.py - h / 2));
      ctx.fillStyle = '#14532d';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 1;
      const grid = 120;
      for (let x = -(camX % grid); x < w; x += grid) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = -(camY % grid); y < h; y += grid) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const e of g.entities) {
        const sx = e.x - camX;
        const sy = e.y - camY;
        if (sx < -90 || sy < -90 || sx > w + 90 || sy > h + 90) continue;
        if (e.kind === 'predator') {
          ctx.beginPath();
          ctx.arc(sx, sy, e.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(220,38,38,0.28)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(248,113,113,0.9)';
          ctx.stroke();
        }
        ctx.font = `${Math.max(14, e.r * 1.7)}px serif`;
        ctx.fillText(e.emoji, sx, sy);
      }
      // Player
      const sx = g.px - camX;
      const sy = g.py - camY;
      ctx.beginPath();
      ctx.arc(sx, sy, g.pr, 0, Math.PI * 2);
      ctx.fillStyle = saveRef.current.color;
      ctx.globalAlpha = 0.9;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fcd34d';
      ctx.stroke();
      ctx.font = `${g.pr * 1.55}px serif`;
      ctx.fillText(saveRef.current.animal, sx, sy);

      hudTick += dt;
      if (hudTick > 0.15) {
        hudTick = 0;
        setHud({
          score: g.score,
          time: Math.max(0, Math.ceil(g.timeLeft)),
          eaten: g.eaten,
          size: Math.round((g.pr / 26) * 10) / 10,
        });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [playing, endRound, spawn]);

  // Pointer joystick
  const joyOrigin = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    joyOrigin.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gameRef.current;
    const o = joyOrigin.current;
    if (!g || !o) return;
    g.joyX = Math.max(-1, Math.min(1, (e.clientX - o.x) / 55));
    g.joyY = Math.max(-1, Math.min(1, (e.clientY - o.y) / 55));
  };
  const onPointerUp = () => {
    joyOrigin.current = null;
    if (gameRef.current) {
      gameRef.current.joyX = 0;
      gameRef.current.joyY = 0;
    }
  };

  const pct = save.progress;

  return (
    <div>
      <div className={styles.hero}>
        <h1>👹 وحش سفرة</h1>
        <p>
          اصنع حيوانك، ابتلع الأصغر منك وكبّر، واهرب من الوحوش الأكبر.
          اجمع تقدمك الشهري حتى 100%… وكل من يوصلها خلال الشهر يكسب!
        </p>
        <span className={styles.trialBadge}>🧪 نسخة تجريبية — موسم الجوائز الرسمي قريبًا</span>
        <div className={styles.prizeBanner}>
          🎲 جائزتك هذا الشهر اتحددت عشوائيًا من بداية اللعبة:{' '}
          <b>{PRIZES[save.prize].icon} {PRIZES[save.prize].label}</b>
          <small>لو وصلت 100% خلال الشهر تكسبها — وهي ثابتة طول الشهر وما بتتغيرش بإعادة اللعب.</small>
        </div>
        <div className={styles.progressWrap} aria-label={`تقدمك الشهري ${pct.toFixed(2)} بالمئة`}>
          <div className={styles.progressBar} style={{ width: `${Math.min(100, pct)}%` }} />
          <span className={styles.marker} style={{ left: '85%' }}>85%</span>
          <span className={styles.marker} style={{ left: '95%' }}>95%</span>
        </div>
        <div className={styles.statRow}>
          <div className={styles.stat}><span>تقدم الشهر</span><b>{pct.toFixed(2)}%</b></div>
          <div className={styles.stat}><span>طاقة اليوم</span><b>{energyLeft} / {DAILY_ENERGY} جولات</b></div>
          <div className={styles.stat}><span>أفضل جولة</span><b>{save.best} نقطة</b></div>
          <div className={styles.stat}><span>جولات لعبتها</span><b>{save.rounds}</b></div>
        </div>
      </div>

      {!playing && (
        <div className="card">
          <h2 className={styles.h2}>اصنع وحشك</h2>
          <div className={styles.pickerRow} role="radiogroup" aria-label="اختر حيوانك">
            {ANIMALS.map((a) => (
              <button
                key={a}
                className={`${styles.pick} ${save.animal === a ? styles.pickOn : ''}`}
                onClick={() => persist({ ...saveRef.current, animal: a })}
                aria-checked={save.animal === a}
                role="radio"
              >
                {a}
              </button>
            ))}
          </div>
          <div className={styles.pickerRow} aria-label="اختر لون وحشك">
            {COLORS.map((c) => (
              <button
                key={c}
                className={`${styles.colorPick} ${save.color === c ? styles.pickOn : ''}`}
                style={{ background: c }}
                onClick={() => persist({ ...saveRef.current, color: c })}
                aria-label={`لون ${c}`}
              />
            ))}
          </div>
          <label className={styles.nameLabel}>
            اسم وحشك
            <input
              value={save.name}
              maxLength={20}
              onChange={(e) => persist({ ...saveRef.current, name: e.target.value })}
            />
          </label>
          <button className="btn btn-gold" onClick={startRound} style={{ fontSize: '1.05rem' }}>
            ▶️ العب جولة ({ROUND_SECONDS} ثانية)
            {energyLeft === 0 ? ' — تدريب بدون تقدم' : ''}
          </button>
          <p className="muted" style={{ marginBottom: 0 }}>
            التحكم: اسحب بإصبعك أو الماوس، أو الأسهم / WASD. ابتلع الأصغر منك،
            واهرب من اللي حواليه هالة حمراء. لو اتاكلت تخسر جزءًا من تقدمك الشهري!
          </p>
        </div>
      )}

      {result && !playing && (
        <div className={`card ${styles.resultCard}`}>
          <h2 className={styles.h2}>{result.defeated ? '😵 وحش أكبر ابتلعك!' : '🏁 انتهت الجولة'}</h2>
          <p>
            نقاط الجولة: <b>{result.score}</b> · ابتلعت: <b>{result.eaten}</b>
            {result.counted ? (
              <>
                {' '}· تقدمك الشهري {result.delta >= 0 ? 'زاد' : 'نقص'}{' '}
                <b>{Math.abs(result.delta).toFixed(3)}%</b> وبقى{' '}
                <b>{result.progressAfter.toFixed(2)}%</b>
              </>
            ) : (
              ' · جولة تدريب، التقدم الشهري لم يتغير (طاقة اليوم خلصت).'
            )}
          </p>
          {result.progressAfter >= 100 && (
            <p className={styles.winLine}>
              🎉 وصلت 100%! في الموسم الرسمي ده معناه إنك كسبت جائزتك المحددة من البداية: {PRIZES[save.prize].icon} {PRIZES[save.prize].label}.
            </p>
          )}
          <button className="btn" onClick={startRound}>العب تاني</button>
        </div>
      )}

      <div className={styles.stageWrap} style={{ display: playing ? 'block' : 'none' }}>
        <div className={styles.hud}>
          <span>⭐ {hud.score}</span>
          <span>⏱️ {hud.time}</span>
          <span>🍽️ {hud.eaten}</span>
          <span>📏 ×{hud.size}</span>
        </div>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          aria-label="ساحة لعب وحش سفرة"
        />
      </div>

      <div className="card">
        <h2 className={styles.h2}>🏆 قواعد موسم الجوائز</h2>
        <ul className={styles.rules}>
          <li>كل من يحقق <b>100%</b> خلال الشهر يكسب، بدون سقف لعدد الفائزين.</li>
          <li>جائزة كل لاعب <b>تتحدد عشوائيًا لحظة بداية اللعبة</b> في الموسم (5,000 جنيه أو آيفون أو رحلة سفر مدفوعة)، وتظهر له من البداية وتثبت طول الشهر ولا تتغير بإعادة اللعب أو بإنشاء حساب جديد لنفس الشخص.</li>
          <li>الدخول <b>مجاني</b> بالكامل، ولا يوجد شراء يزوّد فرص الفوز.</li>
          <li>حساب واحد لكل شخص، والغش أو الحسابات المكررة تلغي النتيجة.</li>
          <li>التقدم سهل نسبيًا حتى 85%، ثم يصعب، وبعد 95% يصبح صعبًا جدًا — الوصول لـ100% يحتاج لعبًا يوميًا ملتزمًا ومهارة طوال الشهر تقريبًا.</li>
          <li>السن المؤهل والدول المشمولة وموعد تسليم الجوائز تُعلن قبل بدء الموسم الرسمي.</li>
          <li>النسخة الحالية <b>تجريبية</b>: تقدمك وجائزتك محفوظان على جهازك للتجربة، وفي الموسم الرسمي يكون إسناد الجائزة والتقدم خادميًا غير قابل للتلاعب، ويبدأ بعد إعلان القواعد النهائية.</li>
        </ul>
        <h3 className={styles.h3}>منحنى الصعوبة بالأرقام</h3>
        <table className={styles.table}>
          <thead>
            <tr><th>مرحلة التقدم</th><th>كل 1,000 نقطة جولات =</th><th>الإحساس</th></tr>
          </thead>
          <tbody>
            <tr><td>0 – 50%</td><td>+3.00%</td><td>سريع ومشجع</td></tr>
            <tr><td>50 – 85%</td><td>+1.80%</td><td>سهل نسبيًا</td></tr>
            <tr><td>85 – 95%</td><td>+0.55%</td><td>صعب</td></tr>
            <tr><td>95 – 99%</td><td>+0.18%</td><td>صعب جدًا</td></tr>
            <tr><td>99 – 100%</td><td>+0.05%</td><td>شبه مستحيل بدون استمرارية ومهارة</td></tr>
          </tbody>
        </table>
        <p className="muted">
          عندك {DAILY_ENERGY} جولات محسوبة يوميًا. لاعب قوي يجمع ~3,000 نقطة يوميًا
          يحتاج نحو 32 يوم لعب يومي للوصول إلى 100%، والهزيمة تنقص تقدمك
          (0.15% قبل 85%، و0.25% حتى 95%، و0.40% بعدها).
        </p>
      </div>
    </div>
  );
}
