'use client';

/**
 * «قطة سفرة» — monthly virtual-pet cat game (trial build), SHEIN Puppy-Keep
 * style: no movement controls at all, only taps and big buttons.
 * Feed / play / clean / sleep / pet, daily tasks inside Sfraa earn food.
 *
 * Islam's rules: monthly progress % — easy-ish to 85%, harder after, very
 * hard after 95% up to 100%. Everyone who reaches 100% during the month
 * wins, no cap on winners. Prize is random, assigned once at first entry
 * to the season (5,000 EGP / iPhone / paid trip), shown from the start and
 * fixed all month. Entry free; no purchase improves winning chances.
 *
 * Difficulty: max 24 counted actions/day (per-action daily caps below).
 * Progress per counted action by band:
 *   0–50%: +0.35 · 50–85%: +0.22 · 85–95%: +0.07 · 95–99%: +0.025 ·
 *   99–100%: +0.008
 * A player doing every task + all 24 actions daily needs ≈30–31 days to
 * reach 100% — daily commitment for essentially the whole month.
 *
 * Trial: state in localStorage only, labeled as such. Official prize
 * season needs server-side state + anti-cheat (see docs/cat-game.md).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

const CatScene3D = dynamic(() => import('./CatScene3D'), { ssr: false });
import styles from '@/app/game/cat.module.css';

type ActionId = 'feed' | 'play' | 'clean' | 'sleep' | 'pet';
type Mood = 'idle' | 'eat' | 'play' | 'clean' | 'sleep' | 'pet';

interface CatState {
  season: string;
  prize: number;
  name: string;
  progress: number;
  food: number;
  stats: { full: number; happy: number; energy: number; clean: number };
  day: string;
  actionsToday: Record<ActionId, number>;
  tasksToday: string[];
  lastSeen: number;
  sound: boolean;
}

const PRIZES = [
  { icon: '💵', label: '5,000 جنيه' },
  { icon: '📱', label: 'آيفون' },
  { icon: '✈️', label: 'رحلة سفر مدفوعة' },
];

const ACTIONS: {
  id: ActionId;
  icon: string;
  label: string;
  dailyCap: number;
  mood: Mood;
  fx: Partial<CatState['stats']>;
}[] = [
  { id: 'feed', icon: '🐟', label: 'إطعام', dailyCap: 8, mood: 'eat', fx: { full: 18, happy: 6 } },
  { id: 'play', icon: '🧶', label: 'لعب', dailyCap: 6, mood: 'play', fx: { happy: 16, energy: -10, full: -6 } },
  { id: 'clean', icon: '🫧', label: 'تنظيف', dailyCap: 4, mood: 'clean', fx: { clean: 25, happy: 4 } },
  { id: 'sleep', icon: '🌙', label: 'نوم', dailyCap: 3, mood: 'sleep', fx: { energy: 30, full: -5 } },
  { id: 'pet', icon: '💗', label: 'مداعبة', dailyCap: 3, mood: 'pet', fx: { happy: 12 } },
];

const TASKS = [
  { id: 'checkin', icon: '✅', label: 'تسجيل الحضور اليومي', food: 2, href: '/game' },
  { id: 'browse', icon: '🧭', label: 'تصفح تجربة سفر', food: 2, href: '/search' },
  { id: 'like', icon: '❤️', label: 'إعجاب بتجربة', food: 1, href: '/' },
  { id: 'comment', icon: '💬', label: 'تعليق على تجربة', food: 2, href: '/' },
  { id: 'share', icon: '📤', label: 'مشاركة تجربة', food: 2, href: '/' },
  { id: 'guess', icon: '🌍', label: 'لعبة خمّن الدولة', food: 2, href: '/game' },
];

const KEY = 'sfraa-cat-v1';
const clamp = (v: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));
const todayKey = () => new Date().toISOString().slice(0, 10);
const seasonKey = () => new Date().toISOString().slice(0, 7);

function gainPerAction(progress: number): number {
  if (progress < 50) return 0.35;
  if (progress < 85) return 0.22;
  if (progress < 95) return 0.07;
  if (progress < 99) return 0.025;
  return 0.008;
}

function freshState(): CatState {
  return {
    season: seasonKey(),
    prize: Math.floor(Math.random() * PRIZES.length),
    name: 'لولو',
    progress: 0,
    food: 5,
    stats: { full: 60, happy: 60, energy: 70, clean: 70 },
    day: todayKey(),
    actionsToday: { feed: 0, play: 0, clean: 0, sleep: 0, pet: 0 },
    tasksToday: [],
    lastSeen: Date.now(),
    sound: true,
  };
}

function loadState(): CatState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshState();
    const s = { ...freshState(), ...(JSON.parse(raw) as CatState) };
    if (s.season !== seasonKey()) return { ...freshState(), name: s.name, sound: s.sound };
    if (s.day !== todayKey()) {
      s.day = todayKey();
      s.actionsToday = { feed: 0, play: 0, clean: 0, sleep: 0, pet: 0 };
      s.tasksToday = [];
    }
    // Gentle decay while away: ~2 points/hour, capped.
    const hours = Math.min(24, (Date.now() - s.lastSeen) / 3_600_000);
    if (hours > 0.5) {
      s.stats = {
        full: clamp(s.stats.full - hours * 2),
        happy: clamp(s.stats.happy - hours * 1.2),
        energy: clamp(s.stats.energy - hours * 1.5),
        clean: clamp(s.stats.clean - hours * 1),
      };
    }
    s.lastSeen = Date.now();
    return s;
  } catch {
    return freshState();
  }
}

/** Tiny WebAudio meow/pop — no external files. */
function playSound(kind: Mood) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const t = ctx.currentTime;
    const [f1, f2, dur] =
      kind === 'pet' || kind === 'eat'
        ? [700, 1100, 0.28] // meow-ish rise
        : kind === 'sleep'
          ? [400, 250, 0.5]
          : [500, 850, 0.18];
    osc.frequency.setValueAtTime(f1, t);
    osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.start(t);
    osc.stop(t + dur);
    osc.onended = () => ctx.close();
  } catch {
    /* sound is optional */
  }
}

function stageOf(progress: number): { label: string; scale: number; accessory: string } {
  if (progress >= 100) return { label: 'ملكة سفرة 👑', scale: 1.18, accessory: 'crown' };
  if (progress >= 95) return { label: 'نجمة كبيرة', scale: 1.12, accessory: 'hat' };
  if (progress >= 85) return { label: 'قطة أنيقة', scale: 1.06, accessory: 'collar' };
  if (progress >= 50) return { label: 'قطة شابة', scale: 1, accessory: 'bow' };
  if (progress >= 25) return { label: 'قطة صغيرة نشيطة', scale: 0.92, accessory: 'none' };
  return { label: 'كيتن صغيرة', scale: 0.82, accessory: 'none' };
}

function CatSvg({ mood, progress, sad }: { mood: Mood; progress: number; sad: boolean }) {
  const stage = stageOf(progress);
  const sleeping = mood === 'sleep';
  return (
    <svg
      viewBox="0 0 300 300"
      className={`${styles.cat} ${styles[`mood_${mood}`]}`}
      style={{ transform: `scale(${stage.scale})` }}
      role="img"
      aria-label="قطة سفرة"
    >
      {/* tail */}
      <path className={styles.tail} d="M232 232 Q292 220 282 158 Q278 128 254 124" fill="none" stroke="#f2a65a" strokeWidth="22" strokeLinecap="round" />
      <path className={styles.tail} d="M232 232 Q292 220 282 158" fill="none" stroke="#d97f36" strokeWidth="22" strokeLinecap="round" strokeDasharray="10 26" opacity="0.55" />
      {/* body */}
      <ellipse cx="150" cy="228" rx="82" ry="56" fill="#f7b267" />
      <ellipse cx="150" cy="240" rx="48" ry="36" fill="#fff1de" />
      {/* paws */}
      <ellipse cx="104" cy="276" rx="24" ry="13" fill="#f2a65a" />
      <ellipse cx="196" cy="276" rx="24" ry="13" fill="#f2a65a" />
      {/* ears */}
      <path d="M82 92 L70 34 L126 62 Z" fill="#f7b267" />
      <path d="M218 92 L230 34 L174 62 Z" fill="#f7b267" />
      <path d="M88 80 L82 50 L112 66 Z" fill="#ffb3c1" />
      <path d="M212 80 L218 50 L188 66 Z" fill="#ffb3c1" />
      {/* head */}
      <circle cx="150" cy="128" r="78" fill="#f7b267" />
      {/* stripes */}
      <path d="M128 56 q4 16 0 28 M150 52 q4 16 0 30 M172 56 q-4 16 0 28" stroke="#d97f36" strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.7" />
      {/* muzzle */}
      <ellipse cx="150" cy="160" rx="40" ry="30" fill="#fff1de" />
      {/* eyes */}
      {sleeping ? (
        <>
          <path d="M96 126 q14 10 28 0 M176 126 q14 10 28 0" stroke="#4a2c14" strokeWidth="6" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <g className={styles.eyes}>
          <ellipse cx="112" cy="124" rx="13" ry="17" fill="#33241a" />
          <ellipse cx="188" cy="124" rx="13" ry="17" fill="#33241a" />
          <circle cx="117" cy="117" r="5" fill="#fff" />
          <circle cx="193" cy="117" r="5" fill="#fff" />
        </g>
      )}
      {/* nose + mouth */}
      <path d="M141 150 h18 l-9 10 Z" fill="#e56b8c" />
      {mood === 'eat' ? (
        <ellipse cx="150" cy="176" rx="13" ry="10" fill="#8c4a3a" />
      ) : sad ? (
        <path d="M134 182 q16 -10 32 0" stroke="#4a2c14" strokeWidth="5" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M150 162 q-4 12 -18 10 M150 162 q4 12 18 10" stroke="#4a2c14" strokeWidth="5" fill="none" strokeLinecap="round" />
      )}
      {/* cheeks */}
      <ellipse cx="86" cy="154" rx="15" ry="9" fill="#ffb3c1" opacity="0.8" />
      <ellipse cx="214" cy="154" rx="15" ry="9" fill="#ffb3c1" opacity="0.8" />
      {/* whiskers */}
      <path d="M62 148 L20 140 M64 162 L24 166 M238 148 L280 140 M236 162 L276 166" stroke="#c98a54" strokeWidth="4" strokeLinecap="round" />
      {/* accessories by stage */}
      {stage.accessory === 'bow' && (
        <g transform="translate(214 62)">
          <path d="M0 0 L-26 -14 L-26 14 Z M0 0 L26 -14 L26 14 Z" fill="#e56b8c" />
          <circle r="8" fill="#c94f73" />
        </g>
      )}
      {stage.accessory === 'collar' && (
        <g>
          <path d="M96 196 Q150 222 204 196 L204 210 Q150 236 96 210 Z" fill="#7c4dff" />
          <circle cx="150" cy="222" r="11" fill="#ffd54f" stroke="#c49002" strokeWidth="2" />
        </g>
      )}
      {stage.accessory === 'hat' && (
        <g transform="translate(150 40)">
          <ellipse rx="52" ry="12" fill="#7c4dff" />
          <rect x="-34" y="-42" width="68" height="44" rx="8" fill="#9575ff" />
          <rect x="-34" y="-14" width="68" height="12" fill="#ffd54f" />
        </g>
      )}
      {stage.accessory === 'crown' && (
        <g transform="translate(150 34)">
          <path d="M-42 22 L-42 -16 L-20 4 L0 -26 L20 4 L42 -16 L42 22 Z" fill="#ffd54f" stroke="#c49002" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="0" cy="10" r="7" fill="#e56b8c" />
        </g>
      )}
    </svg>
  );
}

export default function CatGame() {
  const [state, setState] = useState<CatState | null>(null);
  const [mood, setMood] = useState<Mood>('idle');
  const [floaters, setFloaters] = useState<{ id: number; icon: string; x: number }[]>([]);
  const [msg, setMsg] = useState('');
  const [use3d, setUse3d] = useState(true);
  const moodTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setState(loadState());
  }, []);

  const save = useCallback((s: CatState) => {
    s.lastSeen = Date.now();
    localStorage.setItem(KEY, JSON.stringify(s));
    setState({ ...s });
  }, []);

  const countedToday = useMemo(
    () => (state ? Object.values(state.actionsToday).reduce((a, b) => a + b, 0) : 0),
    [state],
  );

  if (!state) return <p className={styles.loading}>جارٍ تحميل قطتك… 🐱</p>;

  const prize = PRIZES[state.prize];
  const stage = stageOf(state.progress);
  const sad = state.stats.full < 25 || state.stats.happy < 25 || state.stats.energy < 20;
  const won = state.progress >= 100;

  function burst(icon: string) {
    const id = Date.now() + Math.random();
    setFloaters((f) => [...f.slice(-7), { id, icon, x: 35 + Math.random() * 30 }]);
    setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 1600);
  }

  function act(action: (typeof ACTIONS)[number]) {
    if (!state) return;
    const s: CatState = JSON.parse(JSON.stringify(state)) as CatState;
    if (s.day !== todayKey()) {
      s.day = todayKey();
      s.actionsToday = { feed: 0, play: 0, clean: 0, sleep: 0, pet: 0 };
      s.tasksToday = [];
    }
    if (action.id === 'feed' && s.food <= 0) {
      setMsg('خلص الأكل 🐟 اعمل مهام اليوم عشان تكسب أكل جديد');
      return;
    }
    const counted = s.actionsToday[action.id] < action.dailyCap && !won;
    if (action.id === 'feed') s.food -= 1;
    for (const [k, v] of Object.entries(action.fx)) {
      const key = k as keyof CatState['stats'];
      s.stats[key] = clamp(s.stats[key] + (v ?? 0));
    }
    let gained = 0;
    if (counted) {
      s.actionsToday[action.id] += 1;
      gained = gainPerAction(s.progress);
      s.progress = clamp(s.progress + gained, 0, 100);
    }
    save(s);
    setMood(action.mood);
    if (s.sound) playSound(action.mood);
    burst(action.id === 'pet' ? '💗' : action.icon);
    if (action.id === 'pet') burst('💕');
    setMsg(
      won
        ? 'وصلت 100% 🎉 جائزتك محفوظة لهذا الشهر'
        : counted
          ? `+${gained.toFixed(gained < 0.1 ? 3 : 2)}% تقدم — ${s.name} مبسوطة 🐱`
          : `وصلت لحد ${action.label} المحسوب اليوم، بس ${s.name} لسه بتحبك 💗`,
    );
    if (moodTimer.current) clearTimeout(moodTimer.current);
    moodTimer.current = setTimeout(() => setMood('idle'), 2200);
  }

  function claimTask(task: (typeof TASKS)[number]) {
    if (!state || state.tasksToday.includes(task.id)) return;
    const s: CatState = JSON.parse(JSON.stringify(state)) as CatState;
    s.tasksToday.push(task.id);
    s.food += task.food;
    save(s);
    burst('🐟');
    setMsg(`+${task.food} 🐟 أكل لقطتك من مهمة: ${task.label}`);
  }

  const statRows = [
    { icon: '🍽️', label: 'الشبع', value: state.stats.full },
    { icon: '😻', label: 'السعادة', value: state.stats.happy },
    { icon: '⚡', label: 'الطاقة', value: state.stats.energy },
    { icon: '🫧', label: 'النظافة', value: state.stats.clean },
  ];

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <h1>🐱 قطة سفرة</h1>
        <p className={styles.trial}>نسخة تجريبية — موسم الجوائز الرسمي قريبًا</p>
      </div>

      <div className={styles.prizeBanner} role="status">
        <span className={styles.prizeIcon}>{prize.icon}</span>
        <div>
          <b>جائزتك هذا الشهر اتحددت عشوائيًا: {prize.label}</b>
          <small>لو وصلت قطتك 100% خلال الشهر تكسبها — كل من يوصل يكسب، من غير سقف</small>
        </div>
      </div>

      <div className={styles.progressBox}>
        <div className={styles.progressTop}>
          <span>
            تقدم {state.name} الشهري · {stage.label}
          </span>
          <b dir="ltr">{state.progress.toFixed(2)}%</b>
        </div>
        <div className={styles.progressTrack} aria-label={`التقدم ${state.progress.toFixed(1)} بالمئة`}>
          <div className={styles.progressFill} style={{ width: `${state.progress}%` }} />
          <i style={{ insetInlineStart: '85%' }} title="85%" />
          <i style={{ insetInlineStart: '95%' }} title="95%" />
        </div>
        <div className={styles.progressMarks} dir="ltr" aria-hidden>
          <span style={{ left: 0 }}>0%</span>
          <span style={{ right: 0 }}>100% 🎁</span>
        </div>
        <p className={styles.dailyLine}>بعد 85% أصعب، وبعد 95% أصعب جدًا</p>
        <p className={styles.dailyLine}>
          أفعال محسوبة اليوم: <b dir="ltr">{countedToday}/24</b> · أكل عندك: <b>🐟 {state.food}</b>
        </p>
      </div>

      <div className={styles.room}>
        {use3d ? (
          <CatScene3D
            mood={mood}
            progress={state.progress}
            onTap={() => act(ACTIONS[4])}
            onFallback={() => setUse3d(false)}
          />
        ) : (
          <>
            <div className={styles.window} aria-hidden>
              <span>🌙</span>
            </div>
            <div className={styles.shelf} aria-hidden>
              🧳 📸 🌍
            </div>
            <div className={styles.rug} aria-hidden />
            <button
              type="button"
              className={styles.catBtn}
              onClick={() => act(ACTIONS[4])}
              aria-label={`مداعبة ${state.name}`}
            >
              <CatSvg mood={mood} progress={state.progress} sad={sad && mood === 'idle'} />
            </button>
          </>
        )}
        {floaters.map((f) => (
          <span key={f.id} className={styles.floater} style={{ insetInlineStart: `${f.x}%` }} aria-hidden>
            {f.icon}
          </span>
        ))}
        {mood === 'sleep' && <span className={styles.zzz} aria-hidden>💤</span>}
        <p className={styles.catName}>
          {state.name} {sad && mood === 'idle' ? '🥺 محتاجة اهتمام' : '😻'}
        </p>
        {use3d && <p className={styles.dragHint}>اسحب للتدوير · اضغط على القطة للمداعبة</p>}
      </div>

      <div className={styles.stats}>
        {statRows.map((r) => (
          <div key={r.label} className={styles.stat}>
            <span>
              {r.icon} {r.label}
            </span>
            <div className={styles.statTrack}>
              <div
                className={`${styles.statFill} ${r.value < 25 ? styles.statLow : ''}`}
                style={{ width: `${r.value}%` }}
              />
            </div>
            <b dir="ltr">{Math.round(r.value)}</b>
          </div>
        ))}
      </div>

      <div className={styles.actions}>
        {ACTIONS.map((a) => {
          const left = Math.max(0, a.dailyCap - state.actionsToday[a.id]);
          const disabled = a.id === 'feed' && state.food <= 0;
          return (
            <button
              key={a.id}
              type="button"
              className={`${styles.actionBtn} ${disabled ? styles.actionOff : ''}`}
              onClick={() => act(a)}
              aria-label={`${a.label} — باقي محسوب اليوم ${left}`}
            >
              <span className={styles.actionIcon}>{a.icon}</span>
              <span>{a.label}</span>
              <small dir="ltr">
                {left}/{a.dailyCap}
              </small>
            </button>
          );
        })}
      </div>
      {msg && (
        <p className={styles.msg} role="status">
          {msg}
        </p>
      )}

      <section className={styles.card}>
        <h2>🎯 مهام اليوم — اكسب أكل لقطتك 🐟</h2>
        <p className={styles.muted}>
          اعمل المهمة داخل سفرة وبعدين اضغط «استلم». الأكل ما بيتباعش، والدخول مجاني.
        </p>
        {TASKS.map((t) => {
          const done = state.tasksToday.includes(t.id);
          return (
            <div key={t.id} className={styles.taskRow}>
              <span>
                {t.icon} {t.label} <b>+{t.food} 🐟</b>
              </span>
              <span className={styles.taskBtns}>
                <Link href={t.href} className={styles.taskGo}>
                  اعملها
                </Link>
                <button type="button" disabled={done} onClick={() => claimTask(t)} className={styles.taskClaim}>
                  {done ? '✓ اتستلمت' : 'استلم'}
                </button>
              </span>
            </div>
          );
        })}
      </section>

      <section className={styles.card}>
        <h2>🐾 قطتك</h2>
        <label className={styles.nameRow}>
          اسم القطة
          <input
            value={state.name}
            maxLength={16}
            onChange={(e) => {
              const s = { ...state, name: e.target.value || 'لولو' };
              save(s);
            }}
            aria-label="اسم القطة"
          />
        </label>
        <label className={styles.nameRow}>
          الصوت
          <button
            type="button"
            className={styles.taskClaim}
            onClick={() => save({ ...state, sound: !state.sound })}
          >
            {state.sound ? '🔊 شغال' : '🔇 صامت'}
          </button>
        </label>
        <p className={styles.muted}>
          قطتك بتكبر مع تقدمك: فيونكة عند 50%، طوق بجرس عند 85%، قبعة عند 95%، وتاج عند 100% 👑
        </p>
      </section>

      <section className={styles.card}>
        <h2>📜 قواعد الموسم</h2>
        <ul className={styles.rules}>
          <li>اعتني بقطتك كل يوم: إطعام ولعب وتنظيف ونوم ومداعبة، واعمل مهام سفرة اليومية عشان تكسب أكل.</li>
          <li>التقدم سهل لحد 85%، وبعدها أصعب، وبعد 95% أصعب جدًا لحد 100%.</li>
          <li>
            <b>كل من يوصل 100% خلال الشهر يكسب — من غير سقف لعدد الفائزين.</b>
          </li>
          <li>
            الجائزة عشوائية وتتحدد لكل مستخدم لحظة بداية اللعبة (5,000 جنيه أو آيفون أو رحلة سفر
            مدفوعة)، وتظهر من البداية وتثبت طول الشهر.
          </li>
          <li>الدخول مجاني، ومفيش شراء يزوّد فرص الفوز. حساب واحد لكل شخص، والغش يلغي الفوز.</li>
          <li>
            دي نسخة تجريبية والتقدم محفوظ على جهازك؛ موسم الجوائز الرسمي هيبدأ بعد الحفظ الخادمي ضد
            الغش والقواعد القانونية النهائية (السن والدول وموعد التسليم).
          </li>
        </ul>
      </section>
    </div>
  );
}
