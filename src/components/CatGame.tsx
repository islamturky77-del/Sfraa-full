'use client';

/**
 * «قطة سفرة» — monthly virtual-pet cat game (trial build), rebuilt on the
 * SHEIN Puppy-Keep loop Islam asked for: daily tasks inside Sfraa earn
 * generous food, feeding is the main satisfying action (x1/x5/x10 with
 * floating +% and a visibly moving bar), streak check-in, milestone gift
 * boxes, friend-help invite links, and a reason to return every day.
 * No movement controls — taps and big buttons only. 3D cat (Three.js).
 *
 * Islam's rules: monthly progress % — easy-ish to 85%, harder after, very
 * hard after 95% up to 100%. Everyone who reaches 100% during the month
 * wins, no cap on winners. Prize is random, assigned once at first entry
 * to the season (5,000 EGP / iPhone / paid trip), shown from the start and
 * fixed all month. Entry free; no purchase improves winning chances.
 *
 * Economy / difficulty (documented in docs/cat-game.md):
 * - Daily tasks pay ~220–390 food 🐟 (streak check-in 20→120 over 7 days,
 *   browse 30, like 15, comment 40, share 40, guess 40, publish 100).
 * - One feeding costs 8 food; counted caps/day: feed 30, play 6, clean 4,
 *   sleep 3, pet 5 = 48 counted actions max.
 * - Progress per counted action by band:
 *   0–50%: +0.15 · 50–85%: +0.10 · 85–95%: +0.045 · 95–99%: +0.016 ·
 *   99–100%: +0.006  → 1,322 counted actions to 100%.
 *   Perfect play (48/day) ≈ 27.5 days; diligent play (~45/day, all tasks)
 *   ≈ 29.4 days; missing tasks regularly pushes past the month. Day 1
 *   still feels fast (~+6.75% for a full day) — SHEIN-style hook, honest end.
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
  coins: number;
  stats: { full: number; happy: number; energy: number; clean: number };
  day: string;
  actionsToday: Record<ActionId, number>;
  tasksToday: string[];
  streak: number;
  lastCheckin: string;
  boxesClaimed: number[];
  inviteCode: string;
  helpsReceived: number;
  lastHelpClaimDay: string;
  accessories: string[];
  equipped: string;
  exchangedDay: string;
  lastSeenDay: string;
  welcomeBackDay: string;
  reminder: boolean;
  lastSeen: number;
  sound: boolean;
}

const PRIZES = [
  { icon: '💵', label: '5,000 جنيه' },
  { icon: '📱', label: 'آيفون' },
  { icon: '✈️', label: 'رحلة سفر مدفوعة' },
];

const FEED_COST = 8;
const HELP_FOOD = 40;

const ACTIONS: {
  id: ActionId;
  icon: string;
  label: string;
  dailyCap: number;
  mood: Mood;
  fx: Partial<CatState['stats']>;
}[] = [
  { id: 'feed', icon: '🐟', label: 'إطعام', dailyCap: 30, mood: 'eat', fx: { full: 10, happy: 3 } },
  { id: 'play', icon: '🧶', label: 'لعب', dailyCap: 6, mood: 'play', fx: { happy: 16, energy: -10, full: -6 } },
  { id: 'clean', icon: '🫧', label: 'تنظيف', dailyCap: 4, mood: 'clean', fx: { clean: 25, happy: 4 } },
  { id: 'sleep', icon: '🌙', label: 'نوم', dailyCap: 3, mood: 'sleep', fx: { energy: 30, full: -5 } },
  { id: 'pet', icon: '💗', label: 'مداعبة', dailyCap: 5, mood: 'pet', fx: { happy: 12 } },
];

const STREAK_REWARDS = [20, 30, 40, 50, 60, 80, 120];

const TASKS = [
  { id: 'checkin', icon: '🔥', label: 'تسجيل الحضور اليومي', food: 0, href: '/game', note: 'سلسلة أيام = أكل أكثر' },
  { id: 'browse', icon: '🧭', label: 'تصفح تجربة سفر', food: 30, href: '/search', note: '' },
  { id: 'like', icon: '❤️', label: 'إعجاب بتجربة', food: 15, href: '/', note: '' },
  { id: 'comment', icon: '💬', label: 'تعليق على تجربة', food: 40, href: '/', note: '' },
  { id: 'share', icon: '📤', label: 'مشاركة تجربة', food: 40, href: '/', note: '' },
  { id: 'guess', icon: '🌍', label: 'لعبة خمّن الدولة', food: 40, href: '/game', note: '' },
  { id: 'publish', icon: '📸', label: 'نشر تجربة أو قصة', food: 100, href: '/publish', note: 'الأكبر مكافأة' },
];

const BOXES = [
  { at: 25, food: 100, coins: 50, label: 'صندوق البداية' },
  { at: 50, food: 150, coins: 100, label: 'صندوق الفيونكة 🎀' },
  { at: 75, food: 250, coins: 150, label: 'صندوق النجمة ⭐' },
  { at: 90, food: 400, coins: 250, label: 'صندوق القمة 🏆' },
];

const SHOP = [
  { id: 'scarf', icon: '🧣', label: 'وشاح سفر', coins: 100 },
  { id: 'glasses', icon: '🕶️', label: 'نظارة شمس', coins: 200 },
  { id: 'captain', icon: '🧢', label: 'قبعة قبطان', coins: 350 },
];

const KEY = 'sfraa-cat-v2';
const OLD_KEY = 'sfraa-cat-v1';
const clamp = (v: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));
const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const seasonKey = () => todayKey().slice(0, 7);
const dayDiff = (a: string, b: string) =>
  Math.round((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 86_400_000);

function gainPerAction(progress: number): number {
  if (progress < 50) return 0.15;
  if (progress < 85) return 0.1;
  if (progress < 95) return 0.045;
  if (progress < 99) return 0.016;
  return 0.006;
}

function freshState(): CatState {
  return {
    season: seasonKey(),
    prize: Math.floor(Math.random() * PRIZES.length),
    name: 'لولو',
    progress: 0,
    food: 80,
    coins: 0,
    stats: { full: 60, happy: 60, energy: 70, clean: 70 },
    day: todayKey(),
    actionsToday: { feed: 0, play: 0, clean: 0, sleep: 0, pet: 0 },
    tasksToday: [],
    streak: 0,
    lastCheckin: '',
    boxesClaimed: [],
    inviteCode: Math.random().toString(36).slice(2, 8).toUpperCase(),
    helpsReceived: 0,
    lastHelpClaimDay: '',
    accessories: [],
    equipped: '',
    exchangedDay: '',
    lastSeenDay: todayKey(),
    welcomeBackDay: '',
    reminder: false,
    lastSeen: Date.now(),
    sound: true,
  };
}

function loadState(): CatState {
  try {
    let raw = localStorage.getItem(KEY);
    if (!raw) {
      // Migrate v1 so the randomly assigned prize and progress stay fixed.
      const old = localStorage.getItem(OLD_KEY);
      if (old) {
        const o = JSON.parse(old) as Partial<CatState>;
        const s = freshState();
        if (o.season === seasonKey()) {
          s.prize = o.prize ?? s.prize;
          s.progress = o.progress ?? 0;
          s.name = o.name ?? s.name;
          s.sound = o.sound ?? true;
          s.food = Math.max(s.food, (o.food ?? 0) * 8);
        }
        return s;
      }
      return freshState();
    }
    const s = { ...freshState(), ...(JSON.parse(raw) as CatState) };
    if (s.season !== seasonKey()) {
      return { ...freshState(), name: s.name, sound: s.sound, inviteCode: s.inviteCode, accessories: s.accessories, equipped: s.equipped };
    }
    if (s.day !== todayKey()) {
      s.day = todayKey();
      s.actionsToday = { feed: 0, play: 0, clean: 0, sleep: 0, pet: 0 };
      s.tasksToday = [];
    }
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
function playSound(kind: Mood | 'coin') {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const t = ctx.currentTime;
    const [f1, f2, dur] =
      kind === 'coin'
        ? [900, 1500, 0.22]
        : kind === 'pet' || kind === 'eat'
          ? [700, 1100, 0.28]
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


interface Floater { id: number; text: string; x: number; big?: boolean }

export default function CatGame() {
  const [state, setState] = useState<CatState | null>(null);
  const [mood, setMood] = useState<Mood>('idle');
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [msg, setMsg] = useState('');
  const [use3d, setUse3d] = useState(true);
  const [helpFrom, setHelpFrom] = useState('');
  const [countdown, setCountdown] = useState('');
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<'tasks' | 'friends' | 'shop' | 'rules'>('tasks');
  const moodTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const s = loadState();
    // Welcome-back bonus after 2+ days away — no harsh punishment.
    if (s.lastSeenDay && dayDiff(s.lastSeenDay, todayKey()) >= 2 && s.welcomeBackDay !== todayKey()) {
      s.food += 60;
      s.welcomeBackDay = todayKey();
      setMsg(`وحشتينا! 🎁 +60 🐟 مكافأة رجوع لقطتك`);
    }
    s.lastSeenDay = todayKey();
    localStorage.setItem(KEY, JSON.stringify(s));
    setState(s);
    // Friend-help link: /game?help=CODE&from=Name
    const q = new URLSearchParams(window.location.search);
    const help = q.get('help');
    if (help && help !== s.inviteCode) setHelpFrom(q.get('from') || 'صديقك');
  }, []);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(24, 0, 0, 0);
      const ms = end.getTime() - now.getTime();
      const h = Math.floor(ms / 3_600_000);
      const m = Math.floor((ms % 3_600_000) / 60_000);
      const sec = Math.floor((ms % 60_000) / 1000);
      setCountdown(`${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`);
    };
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, []);

  const save = useCallback((s: CatState) => {
    s.lastSeen = Date.now();
    s.lastSeenDay = todayKey();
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
  const level = Math.min(11, Math.floor(state.progress / 10) + 1);
  const sad = state.stats.full < 25 || state.stats.happy < 25 || state.stats.energy < 20;
  const won = state.progress >= 100;
  const tasksDone = state.tasksToday.length;
  const streakRewardToday = STREAK_REWARDS[Math.min(state.streak, 6)];
  const foodAvailableToday =
    TASKS.reduce((sum, t) => sum + (t.id === 'checkin' ? streakRewardToday : t.food), 0);
  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/game?help=${state.inviteCode}&from=${encodeURIComponent(state.name)}`
      : '';
  const shareText = `🐱 ساعد قطتي ${state.name} في سفرة واكسب أكل لقطتك إنت كمان! ${inviteUrl}`;
  const equippedItem = SHOP.find((i) => i.id === state.equipped);

  function burst(text: string, big = false) {
    const id = Date.now() + Math.random();
    setFloaters((f) => [...f.slice(-9), { id, text, x: 30 + Math.random() * 40, big }]);
    setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 1800);
  }

  function rollDay(s: CatState) {
    if (s.day !== todayKey()) {
      s.day = todayKey();
      s.actionsToday = { feed: 0, play: 0, clean: 0, sleep: 0, pet: 0 };
      s.tasksToday = [];
    }
  }

  function setMoodFor(m: Mood) {
    setMood(m);
    if (moodTimer.current) clearTimeout(moodTimer.current);
    moodTimer.current = setTimeout(() => setMood('idle'), 2400);
  }

  /** Apply n counted actions of one type (feed x1/x5/x10 or single care). */
  function act(action: (typeof ACTIONS)[number], times = 1) {
    if (!state) return;
    const s: CatState = JSON.parse(JSON.stringify(state)) as CatState;
    rollDay(s);
    let n = times;
    if (action.id === 'feed') {
      const affordable = Math.floor(s.food / FEED_COST);
      if (affordable <= 0) {
        setMsg('خلص الأكل 🐟 اعمل مهام اليوم أو اطلب مساعدة صديق');
        return;
      }
      n = Math.min(n, affordable);
    }
    const capLeft = Math.max(0, action.dailyCap - s.actionsToday[action.id]);
    const counted = won ? 0 : Math.min(n, capLeft);
    if (action.id === 'feed') s.food -= FEED_COST * n;
    for (const [k, v] of Object.entries(action.fx)) {
      const key = k as keyof CatState['stats'];
      s.stats[key] = clamp(s.stats[key] + (v ?? 0) * n);
    }
    let gained = 0;
    for (let i = 0; i < counted; i++) {
      const g = gainPerAction(s.progress);
      gained += g;
      s.progress = clamp(s.progress + g, 0, 100);
    }
    s.actionsToday[action.id] += counted;
    save(s);
    setMoodFor(action.mood);
    if (s.sound) playSound(action.mood);
    burst(action.id === 'pet' ? '💗' : action.icon, n >= 5);
    if (gained > 0) burst(`+${gained.toFixed(gained < 0.1 ? 3 : 2)}%`, n >= 5);
    if (n >= 5) burst('💕');
    setMsg(
      won
        ? 'وصلت 100% 🎉 جائزتك محفوظة لهذا الشهر'
        : counted > 0
          ? `${action.icon} +${gained.toFixed(gained < 0.1 ? 3 : 2)}% — ${s.name} وصلت ${s.progress.toFixed(2)}% 🐱`
          : `وصلت لحد ${action.label} المحسوب اليوم، ارجع بكرة لمهام جديدة 🌅`,
    );
  }

  function claimTask(task: (typeof TASKS)[number]) {
    if (!state || state.tasksToday.includes(task.id)) return;
    const s: CatState = JSON.parse(JSON.stringify(state)) as CatState;
    rollDay(s);
    let food = task.food;
    if (task.id === 'checkin') {
      const gap = s.lastCheckin ? dayDiff(s.lastCheckin, todayKey()) : 99;
      s.streak = gap === 1 ? s.streak + 1 : 1;
      s.lastCheckin = todayKey();
      food = STREAK_REWARDS[Math.min(s.streak - 1, 6)];
    }
    s.tasksToday.push(task.id);
    s.food += food;
    s.coins += 5;
    save(s);
    burst(`+${food} 🐟`, food >= 80);
    if (s.sound) playSound('coin');
    setMsg(
      task.id === 'checkin'
        ? `🔥 سلسلة ${s.streak} ${s.streak === 1 ? 'يوم' : 'أيام'}! +${food} 🐟 — بكرة المكافأة أكبر`
        : `+${food} 🐟 أكل و+5 🪙 من مهمة: ${task.label}`,
    );
  }

  function claimBox(box: (typeof BOXES)[number]) {
    if (!state || state.progress < box.at || state.boxesClaimed.includes(box.at)) return;
    const s: CatState = JSON.parse(JSON.stringify(state)) as CatState;
    s.boxesClaimed.push(box.at);
    s.food += box.food;
    s.coins += box.coins;
    save(s);
    burst('🎁', true);
    burst(`+${box.food} 🐟`, true);
    if (s.sound) playSound('coin');
    setMsg(`🎉 فتحت ${box.label}: +${box.food} 🐟 و+${box.coins} 🪙`);
  }

  function claimHelp() {
    if (!state) return;
    if (state.lastHelpClaimDay === todayKey()) {
      setMsg('استلمت مساعدة صديق النهاردة خلاص 💗 ارجع بكرة');
      setHelpFrom('');
      return;
    }
    const s: CatState = JSON.parse(JSON.stringify(state)) as CatState;
    s.food += HELP_FOOD;
    s.helpsReceived += 1;
    s.lastHelpClaimDay = todayKey();
    save(s);
    burst(`+${HELP_FOOD} 🐟`, true);
    if (s.sound) playSound('coin');
    setMsg(`💗 ${helpFrom} ساعد قطتك! +${HELP_FOOD} 🐟 ليك، وصديقك كسب أكل لقطته كمان`);
    setHelpFrom('');
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMsg('انسخ الرابط يدويًا من خانة الدعوة');
    }
  }

  function buyOrEquip(item: (typeof SHOP)[number]) {
    if (!state) return;
    const s: CatState = JSON.parse(JSON.stringify(state)) as CatState;
    if (s.accessories.includes(item.id)) {
      s.equipped = s.equipped === item.id ? '' : item.id;
    } else {
      if (s.coins < item.coins) {
        setMsg(`محتاج ${item.coins} 🪙 — اكسب عملات من المهام والصناديق`);
        return;
      }
      s.coins -= item.coins;
      s.accessories.push(item.id);
      s.equipped = item.id;
      burst(item.icon, true);
      if (s.sound) playSound('coin');
    }
    save(s);
  }

  function exchangeCoins() {
    if (!state || state.exchangedDay === todayKey()) return;
    if (state.coins < 100) {
      setMsg('محتاج 100 🪙 للاستبدال بـ40 🐟');
      return;
    }
    const s: CatState = JSON.parse(JSON.stringify(state)) as CatState;
    s.coins -= 100;
    s.food += 40;
    s.exchangedDay = todayKey();
    save(s);
    burst('+40 🐟');
    setMsg('استبدلت 100 🪙 بـ40 🐟');
  }

  async function toggleReminder() {
    const s: CatState = JSON.parse(JSON.stringify(state)) as CatState;
    s.reminder = !s.reminder;
    save(s);
    if (s.reminder && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        /* optional */
      }
    }
    setMsg(s.reminder ? '🔔 هنفكرك بمهام قطتك كل يوم' : 'اتقفل التذكير');
  }

  const statRows = [
    { icon: '🍽️', label: 'الشبع', value: state.stats.full },
    { icon: '😻', label: 'السعادة', value: state.stats.happy },
    { icon: '⚡', label: 'الطاقة', value: state.stats.energy },
    { icon: '🫧', label: 'النظافة', value: state.stats.clean },
  ];
  const feedLeft = Math.max(0, 30 - state.actionsToday.feed);

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <h1>🐱 قطة سفرة</h1>
        <p className={styles.trial}>نسخة تجريبية — موسم الجوائز الرسمي قريبًا</p>
      </div>

      <div className={styles.hud} aria-label="موارد اللعبة">
        <span className={styles.hudItem}>🐟 <b dir="ltr">{state.food}</b><small>أكل</small></span>
        <span className={styles.hudItem}>🪙 <b dir="ltr">{state.coins}</b><small>عملات</small></span>
        <span className={styles.hudItem}>🔥 <b dir="ltr">{state.streak}</b><small>سلسلة أيام</small></span>
        <span className={styles.hudItem}>⭐ <b dir="ltr">{level}</b><small>مستوى القطة</small></span>
      </div>

      <div className={styles.prizeBanner} role="status">
        <span className={styles.prizeIcon}>{prize.icon}</span>
        <div>
          <b>جائزتك هذا الشهر اتحددت عشوائيًا: {prize.label}</b>
          <small>لو وصلت قطتك 100% خلال الشهر تكسبها — كل من يوصل يكسب، من غير سقف</small>
        </div>
      </div>

      {helpFrom && (
        <div className={styles.helpBanner} role="status">
          <span>💗 <b>{helpFrom}</b> بعتلك مساعدة لقطتك: +{HELP_FOOD} 🐟 ليك وليه</span>
          <button type="button" className={styles.taskClaim} onClick={claimHelp}>استلم المساعدة</button>
        </div>
      )}

      <div className={styles.progressBox}>
        <div className={styles.progressTop}>
          <span>تقدم {state.name} الشهري · {stage.label} · مستوى {level}</span>
          <b dir="ltr">{state.progress.toFixed(2)}%</b>
        </div>
        <div className={styles.progressTrack} aria-label={`التقدم ${state.progress.toFixed(1)} بالمئة`}>
          <div className={styles.progressFill} style={{ width: `${state.progress}%` }} />
          {BOXES.map((b) => (
            <i key={b.at} style={{ insetInlineStart: `${b.at}%` }} title={`${b.at}%`} />
          ))}
          <i style={{ insetInlineStart: '85%' }} title="85%" />
          <i style={{ insetInlineStart: '95%' }} title="95%" />
        </div>
        <div className={styles.progressMarks} dir="ltr" aria-hidden>
          <span style={{ left: 0 }}>0%</span>
          <span style={{ left: '25%' }}>🎁25</span>
          <span style={{ left: '50%' }}>🎁50</span>
          <span style={{ left: '75%' }}>🎁75</span>
          <span style={{ left: '82%' }}>🎁90</span>
          <span style={{ right: 0 }}>100% 🎁</span>
        </div>
        <p className={styles.dailyLine}>
          بعد 85% أصعب، وبعد 95% أصعب جدًا · أفعال محسوبة اليوم:{' '}
          <b dir="ltr">{countedToday}/48</b> · مهام الغد بعد <b dir="ltr">{countdown}</b>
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
            <div className={styles.window} aria-hidden><span>🌙</span></div>
            <div className={styles.shelf} aria-hidden>🧳 📸 🌍</div>
            <div className={styles.rug} aria-hidden />
            <button type="button" className={styles.catBtn} onClick={() => act(ACTIONS[4])} aria-label={`مداعبة ${state.name}`}>
              <CatSvg mood={mood} progress={state.progress} sad={sad && mood === 'idle'} />
            </button>
          </>
        )}
        {floaters.map((f) => (
          <span key={f.id} className={`${styles.floater} ${f.big ? styles.floaterBig : ''}`} style={{ insetInlineStart: `${f.x}%` }} aria-hidden>
            {f.text}
          </span>
        ))}
        {mood === 'sleep' && <span className={styles.zzz} aria-hidden>💤</span>}
        {equippedItem && <span className={styles.equippedBadge} aria-hidden>{equippedItem.icon}</span>}
        <p className={styles.catName}>
          {state.name} {sad && mood === 'idle' ? '🥺 محتاجة اهتمام' : '😻'}
        </p>
        {use3d && <p className={styles.dragHint}>اسحب للتدوير · اضغط على القطة للمداعبة</p>}
      </div>

      <div className={styles.feedRow}>
        <button
          type="button"
          className={styles.feedMain}
          onClick={() => act(ACTIONS[0], 1)}
          aria-label={`إطعام مرة — يكلف ${FEED_COST} أكل، باقي محسوب اليوم ${feedLeft}`}
        >
          🐟 إطعام <small dir="ltr">-{FEED_COST} · {feedLeft}/30</small>
        </button>
        <button type="button" className={styles.feedMulti} onClick={() => act(ACTIONS[0], 5)} aria-label="إطعام خمس مرات">
          x5<small dir="ltr">-{FEED_COST * 5} 🐟</small>
        </button>
        <button type="button" className={styles.feedMulti} onClick={() => act(ACTIONS[0], 10)} aria-label="إطعام عشر مرات">
          x10<small dir="ltr">-{FEED_COST * 10} 🐟</small>
        </button>
      </div>

      <p className={styles.nextAction} role="status">
        {state.food < FEED_COST
          ? '👇 خطوتك الجاية: اعمل مهمة من تبويب المهام عشان تكسب أكل 🐟'
          : feedLeft <= 0
            ? '✅ خلّصت إطعام النهاردة المحسوب — العب ودلّع قطتك، ومهام الغد بعد ' + countdown
            : `👇 خطوتك الجاية: أطعم ${state.name} (عندك ${state.food} 🐟) أو كمّل مهام اليوم`}
      </p>

      <div className={styles.actions4}>
        {ACTIONS.slice(1).map((a) => {
          const left = Math.max(0, a.dailyCap - state.actionsToday[a.id]);
          return (
            <button
              key={a.id}
              type="button"
              className={styles.actionBtn}
              onClick={() => act(a)}
              aria-label={`${a.label} — باقي محسوب اليوم ${left}`}
            >
              <span className={styles.actionIcon}>{a.icon}</span>
              <span>{a.label}</span>
              <small dir="ltr">{left}/{a.dailyCap}</small>
            </button>
          );
        })}
      </div>
      {msg && <p className={styles.msg} role="status">{msg}</p>}

      <div className={styles.stats}>
        {statRows.map((r) => (
          <div key={r.label} className={styles.stat}>
            <span>{r.icon} {r.label}</span>
            <div className={styles.statTrack}>
              <div className={`${styles.statFill} ${r.value < 25 ? styles.statLow : ''}`} style={{ width: `${r.value}%` }} />
            </div>
            <b dir="ltr">{Math.round(r.value)}</b>
          </div>
        ))}
      </div>

      <nav className={styles.tabs} aria-label="أقسام اللعبة">
        {([
          ['tasks', '🎯 المهام'],
          ['friends', '💗 الأصدقاء'],
          ['shop', '🛍️ المتجر'],
          ['rules', '📜 القواعد'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`${styles.tabBtn} ${tab === id ? styles.tabActive : ''}`}
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === 'tasks' && (
      <>
      <section className={styles.card}>
        <h2>🎁 صناديق المراحل</h2>
        <div className={styles.boxRow}>
          {BOXES.map((b) => {
            const claimed = state.boxesClaimed.includes(b.at);
            const ready = state.progress >= b.at && !claimed;
            return (
              <button
                key={b.at}
                type="button"
                disabled={!ready}
                onClick={() => claimBox(b)}
                className={`${styles.boxBtn} ${ready ? styles.boxReady : ''}`}
                aria-label={`${b.label} عند ${b.at} بالمئة${claimed ? ' — اتفتح' : ready ? ' — جاهز للفتح' : ''}`}
              >
                <span>{claimed ? '✅' : '🎁'}</span>
                <b dir="ltr">{b.at}%</b>
                <small>+{b.food} 🐟 · +{b.coins} 🪙</small>
              </button>
            );
          })}
        </div>
      </section>

      <section className={styles.card}>
        <h2>🎯 مهام اليوم — اكسب أكل لقطتك 🐟</h2>
        <p className={styles.muted}>
          أنجزت <b dir="ltr">{tasksDone}/{TASKS.length}</b> مهام · أكل متاح النهاردة لحد{' '}
          <b>+{foodAvailableToday} 🐟</b> · مهام جديدة بعد <b dir="ltr">{countdown}</b>
        </p>
        <div className={styles.streakRow} aria-label="مكافآت سلسلة الحضور">
          {STREAK_REWARDS.map((r, i) => (
            <span key={i} className={`${styles.streakDay} ${state.streak > i ? styles.streakOn : ''}`}>
              يوم {i + 1}<b>+{r} 🐟</b>
            </span>
          ))}
        </div>
        {TASKS.map((t) => {
          const done = state.tasksToday.includes(t.id);
          const reward = t.id === 'checkin' ? STREAK_REWARDS[Math.min(state.streak, 6)] : t.food;
          return (
            <div key={t.id} className={styles.taskRow}>
              <span>
                {t.icon} {t.label} <b>+{reward} 🐟</b>
                {t.note && <small className={styles.taskNote}> {t.note}</small>}
              </span>
              <span className={styles.taskBtns}>
                {t.id !== 'checkin' && (
                  <Link href={t.href} className={styles.taskGo}>اعملها</Link>
                )}
                <button type="button" disabled={done} onClick={() => claimTask(t)} className={styles.taskClaim}>
                  {done ? '✓ اتستلمت' : 'استلم'}
                </button>
              </span>
            </div>
          );
        })}
        <p className={styles.muted}>الأكل ما بيتباعش، والدخول مجاني، ومفيش شراء يزوّد فرص الفوز.</p>
      </section>

      </>
      )}

      {tab === 'friends' && (
      <>
      <section className={styles.card}>
        <h2>💗 ساعد صديق واكسبوا إنتوا الاتنين</h2>
        <p className={styles.muted}>
          ابعت رابط دعوتك: صديقك يفتحه ويستلم +{HELP_FOOD} 🐟 لقطته، وإنت تكسب +{HELP_FOOD} 🐟
          لقطتك. مساعدات وصلتك: <b dir="ltr">{state.helpsReceived}</b>
        </p>
        <div className={styles.inviteRow}>
          <input readOnly value={inviteUrl} dir="ltr" aria-label="رابط الدعوة الشخصي" onFocus={(e) => e.target.select()} />
          <button type="button" className={styles.taskClaim} onClick={copyInvite}>
            {copied ? '✓ اتنسخ' : 'نسخ الرابط'}
          </button>
        </div>
        <div className={styles.shareRow}>
          <a
            className={styles.shareBtn}
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noreferrer"
          >
            📱 مشاركة واتساب
          </a>
          <a
            className={styles.shareBtn}
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(inviteUrl)}`}
            target="_blank"
            rel="noreferrer"
          >
            📘 مشاركة فيسبوك
          </a>
        </div>
      </section>

      <section className={styles.card}>
        <h2>🏅 لوحة الموسم</h2>
        <div className={styles.taskRow}>
          <span>🐱 {state.name} (قطتك) · {stage.label} · مستوى {level}</span>
          <b dir="ltr">{state.progress.toFixed(2)}%</b>
        </div>
        <p className={styles.muted}>
          دي لوحة محلية توضيحية لقطتك بس. لوحة الصدارة الرسمية بكل اللاعبين هتظهر مع موسم
          الجوائز الرسمي والحفظ الخادمي — من غير أسماء وهمية.
        </p>
      </section>

      </>
      )}

      {tab === 'shop' && (
      <>
      <section className={styles.card}>
        <h2>🛍️ متجر القطة بالعملات 🪙</h2>
        <p className={styles.muted}>إكسسوارات شكلية بس — ما بتزوّدش التقدم ولا فرص الفوز.</p>
        <div className={styles.boxRow}>
          {SHOP.map((item) => {
            const owned = state.accessories.includes(item.id);
            const on = state.equipped === item.id;
            return (
              <button key={item.id} type="button" className={`${styles.boxBtn} ${on ? styles.boxReady : ''}`} onClick={() => buyOrEquip(item)}>
                <span>{item.icon}</span>
                <b>{item.label}</b>
                <small>{on ? '✓ لابساه' : owned ? 'البسيه' : `${item.coins} 🪙`}</small>
              </button>
            );
          })}
          <button
            type="button"
            className={styles.boxBtn}
            disabled={state.exchangedDay === todayKey()}
            onClick={exchangeCoins}
          >
            <span>🐟</span>
            <b>استبدال أكل</b>
            <small>{state.exchangedDay === todayKey() ? 'اتعمل النهاردة' : '100 🪙 = 40 🐟'}</small>
          </button>
        </div>
      </section>

      <section className={styles.card}>
        <h2>🐾 قطتك وإعداداتك</h2>
        <label className={styles.nameRow}>
          اسم القطة
          <input
            value={state.name}
            maxLength={16}
            onChange={(e) => save({ ...state, name: e.target.value || 'لولو' })}
            aria-label="اسم القطة"
          />
        </label>
        <label className={styles.nameRow}>
          تذكير يومي بالمهام
          <button type="button" className={styles.taskClaim} onClick={toggleReminder}>
            {state.reminder ? '🔔 شغال' : '🔕 مقفول'}
          </button>
        </label>
        <label className={styles.nameRow}>
          الصوت
          <button type="button" className={styles.taskClaim} onClick={() => save({ ...state, sound: !state.sound })}>
            {state.sound ? '🔊 شغال' : '🔇 صامت'}
          </button>
        </label>
        <p className={styles.muted}>
          قطتك بتكبر مع تقدمك: فيونكة عند 50%، طوق بجرس عند 85%، قبعة عند 95%، وتاج عند 100% 👑
          ولو غبت يومين أو أكتر هتلاقي مكافأة رجوع +60 🐟 من غير عقاب.
        </p>
      </section>

      </>
      )}

      {tab === 'rules' && (
      <section className={styles.card}>
        <h2>📜 قواعد الموسم</h2>
        <ul className={styles.rules}>
          <li>اعمل مهام سفرة اليومية واكسب أكل، وأطعم قطتك واعتني بيها كل يوم عشان تقدمها يزيد.</li>
          <li>التقدم سهل لحد 85%، وبعدها أصعب، وبعد 95% أصعب جدًا لحد 100% — الوصول محتاج التزام يومي طول الشهر تقريبًا.</li>
          <li><b>كل من يوصل 100% خلال الشهر يكسب — من غير سقف لعدد الفائزين.</b></li>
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
      )}
    </div>
  );
}
