'use client';

/**
 * «قطة سفرة» — monthly cat + farm production game.
 * Loop (Happy-Farm style, per Islam): real tasks inside Sfraa earn seeds,
 * coins and fertilizer → plant plots → water / fertilize / clear weeds and
 * pests → crops grow on real timers → harvest to the warehouse → mill /
 * kitchen turns crops into cat food → feed the 3D cat to advance the
 * monthly %. Market orders pay coins for crops and cat food; farm level
 * unlocks plots, crops and tools. Friend invite links help both sides.
 *
 * Islam's rules: monthly progress % — easy-ish to 85%, harder after, very
 * hard after 95% up to 100%. Everyone who reaches 100% during the month
 * wins, no cap. Prize random, assigned once at first entry (5,000 EGP /
 * iPhone / paid trip), shown from the start, fixed all month. Free entry;
 * no real-money purchase improves winning chances.
 *
 * Calibration (docs/cat-game.md): progress per effective action by band
 * 0–50%: +0.20 · 50–85%: +0.13 · 85–95%: +0.055 · 95–99%: +0.020 ·
 * 99–100%: +0.008 → 1,026 effective actions. Counted caps/day: feeding
 * 16 (golden ≤4 worth x2, premium ≤8 worth x1.5, basic x1) + care 18.
 * Perfect play ≈42 effective/day ≈ 24.4 days; diligent all-tasks play
 * ≈35/day ≈ 29.3 days; casual play misses the month. Day 1 ≈ +4.8%.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

const CatScene3D = dynamic(() => import('./CatScene3D'), { ssr: false });
import { recordTaskEvent, todaysTaskEvents, taskDayKey } from '@/lib/taskEvents';
import styles from '@/app/game/cat.module.css';

type Mood = 'idle' | 'eat' | 'play' | 'clean' | 'sleep' | 'pet';
type CareId = 'play' | 'clean' | 'sleep' | 'pet';
type FoodId = 'basic' | 'premium' | 'golden';
type CropId = 'mint' | 'wheat' | 'carrot' | 'corn' | 'tomato' | 'pumpkin' | 'strawberry';
type Tab = 'farm' | 'tasks' | 'market' | 'friends' | 'rules';
type AccessoryId = 'scarf' | 'glasses' | 'captain';

interface Plot {
  crop: CropId;
  plantedAt: number;
  wateredAt: number; // 0 = not watered yet, timer not started
  readyAt: number;
  fertilized: boolean;
  weedCleared: boolean;
  pestCleared: boolean;
  seedHash: number;
}

interface CatState {
  season: string;
  prize: number;
  name: string;
  progress: number;
  coins: number;
  fertilizer: number;
  seeds: Record<CropId, number>;
  warehouse: Record<CropId, number>;
  catfood: Record<FoodId, number>;
  plots: (Plot | null)[];
  plotsUnlocked: number;
  farmXp: number;
  stats: { full: number; happy: number; energy: number; clean: number };
  day: string;
  feedToday: Record<FoodId, number>;
  careToday: Record<CareId, number>;
  tasksToday: string[];
  ordersDoneToday: string[];
  streak: number;
  lastCheckin: string;
  boxesClaimed: number[];
  inviteCode: string;
  helpsReceived: number;
  lastHelpClaimDay: string;
  accessories: AccessoryId[];
  equippedItems: AccessoryId[];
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

const CROPS: Record<CropId, {
  icon: string; label: string; seedCost: number; growMin: number; yield: number;
  sell: number; xp: number; levelReq: number;
}> = {
  mint:       { icon: '🌿', label: 'نعناع',    seedCost: 4,  growMin: 1,   yield: 3, sell: 3,  xp: 2,  levelReq: 1 },
  wheat:      { icon: '🌾', label: 'قمح',      seedCost: 6,  growMin: 5,   yield: 3, sell: 5,  xp: 3,  levelReq: 1 },
  carrot:     { icon: '🥕', label: 'جزر',      seedCost: 9,  growMin: 15,  yield: 3, sell: 8,  xp: 5,  levelReq: 1 },
  corn:       { icon: '🌽', label: 'ذرة',      seedCost: 14, growMin: 30,  yield: 4, sell: 11, xp: 8,  levelReq: 2 },
  tomato:     { icon: '🍅', label: 'طماطم',    seedCost: 18, growMin: 60,  yield: 4, sell: 14, xp: 12, levelReq: 3 },
  pumpkin:    { icon: '🎃', label: 'قرع عسلي', seedCost: 26, growMin: 120, yield: 5, sell: 20, xp: 18, levelReq: 4 },
  strawberry: { icon: '🍓', label: 'فراولة',   seedCost: 36, growMin: 240, yield: 6, sell: 28, xp: 26, levelReq: 5 },
};
const CROP_IDS = Object.keys(CROPS) as CropId[];

const FOODS: Record<FoodId, { icon: string; label: string; value: number; dailyCap: number }> = {
  basic:   { icon: '🐟', label: 'وجبة أساسية', value: 1,   dailyCap: 16 },
  premium: { icon: '🍗', label: 'وجبة مشبعة',  value: 1.5, dailyCap: 8 },
  golden:  { icon: '👑', label: 'وجبة ذهبية',  value: 2,   dailyCap: 4 },
};
const FOOD_IDS = Object.keys(FOODS) as FoodId[];
const FEED_DAILY_CAP = 16;

const RECIPES: {
  id: string; icon: string; label: string; place: string;
  inputs: Partial<Record<CropId, number>>; output: FoodId; qty: number; xp: number;
}[] = [
  { id: 'light',   icon: '🥣', label: 'وجبة خفيفة بالنعناع', place: 'المطبخ', inputs: { mint: 3 },                output: 'basic',   qty: 2, xp: 4 },
  { id: 'basic',   icon: '🐟', label: 'وجبة أساسية',         place: 'المطحنة', inputs: { wheat: 2, carrot: 1 },    output: 'basic',   qty: 3, xp: 6 },
  { id: 'premium', icon: '🍗', label: 'وجبة مشبعة',          place: 'المطبخ', inputs: { corn: 2, tomato: 2 },     output: 'premium', qty: 3, xp: 12 },
  { id: 'golden',  icon: '👑', label: 'وجبة ذهبية',          place: 'المطبخ الملكي', inputs: { pumpkin: 2, strawberry: 2 }, output: 'golden', qty: 4, xp: 22 },
];

const ORDERS: {
  id: string; customer: string; icon: string;
  wantCrop?: CropId; wantFood?: FoodId; qty: number; coins: number; fertilizer: number; xp: number;
}[] = [
  { id: 'o-wheat', customer: 'مخبز الحارة', icon: '🥖', wantCrop: 'wheat', qty: 6, coins: 90, fertilizer: 2, xp: 10 },
  { id: 'o-carrot', customer: 'سوق الخضار', icon: '🧺', wantCrop: 'carrot', qty: 4, coins: 80, fertilizer: 1, xp: 10 },
  { id: 'o-mint', customer: 'قهوة المسافرين', icon: '☕', wantCrop: 'mint', qty: 6, coins: 70, fertilizer: 1, xp: 8 },
  { id: 'o-basic', customer: 'ملجأ قطط الحي', icon: '🐈', wantFood: 'basic', qty: 3, coins: 120, fertilizer: 2, xp: 14 },
  { id: 'o-corn', customer: 'مطعم الطريق', icon: '🍽️', wantCrop: 'corn', qty: 4, coins: 110, fertilizer: 2, xp: 14 },
  { id: 'o-tomato', customer: 'فندق الشاطئ', icon: '🏨', wantCrop: 'tomato', qty: 3, coins: 120, fertilizer: 2, xp: 16 },
  { id: 'o-premium', customer: 'نادي القطط', icon: '😻', wantFood: 'premium', qty: 2, coins: 190, fertilizer: 3, xp: 20 },
  { id: 'o-pumpkin', customer: 'مهرجان الخريف', icon: '🍂', wantCrop: 'pumpkin', qty: 2, coins: 160, fertilizer: 3, xp: 20 },
  { id: 'o-strawberry', customer: 'محل الحلويات', icon: '🍰', wantCrop: 'strawberry', qty: 4, coins: 240, fertilizer: 3, xp: 24 },
  { id: 'o-golden', customer: 'قصر الملكة لولو', icon: '🏰', wantFood: 'golden', qty: 2, coins: 360, fertilizer: 4, xp: 30 },
];

const CARE: { id: CareId; icon: string; label: string; dailyCap: number; mood: Mood; fx: Partial<CatState['stats']> }[] = [
  { id: 'play', icon: '🧶', label: 'لعب', dailyCap: 6, mood: 'play', fx: { happy: 16, energy: -10, full: -6 } },
  { id: 'clean', icon: '🫧', label: 'تنظيف', dailyCap: 4, mood: 'clean', fx: { clean: 25, happy: 4 } },
  { id: 'sleep', icon: '🌙', label: 'نوم', dailyCap: 3, mood: 'sleep', fx: { energy: 30, full: -5 } },
  { id: 'pet', icon: '💗', label: 'مداعبة', dailyCap: 5, mood: 'pet', fx: { happy: 12 } },
];

const STREAK_COINS = [20, 30, 40, 50, 60, 80, 120];

const TASKS: {
  id: string; icon: string; label: string; href: string; note: string; verify: string;
  coins: number; fertilizer: number; seeds: Partial<Record<CropId, number>>;
}[] = [
  { id: 'checkin', icon: '🔥', label: 'تسجيل الحضور اليومي', href: '/game', note: 'سلسلة أيام = عملات أكثر', verify: 'بيتحقق تلقائيًا أول ما تدخل اللعبة النهاردة', coins: 0, fertilizer: 1, seeds: { wheat: 3 } },
  { id: 'browse', icon: '🧭', label: 'تصفح تجربة سفر', href: '/search', note: '', verify: 'افتح تجربة واقرأها شوية (٨ ثواني أو مرّر لتحت)', coins: 20, fertilizer: 0, seeds: { carrot: 2 } },
  { id: 'like', icon: '❤️', label: 'إعجاب بتجربة', href: '/', note: '', verify: 'اعمل إعجاب فعلي على أي تجربة النهاردة', coins: 10, fertilizer: 0, seeds: { wheat: 2 } },
  { id: 'comment', icon: '💬', label: 'تعليق على تجربة', href: '/', note: '', verify: 'اكتب تعليق فعلي على أي تجربة النهاردة', coins: 30, fertilizer: 1, seeds: { corn: 2 } },
  { id: 'share', icon: '📤', label: 'مشاركة تجربة', href: '/', note: '', verify: 'شارك تجربة واتساب أو فيسبوك أو انسخ رابطها', coins: 30, fertilizer: 0, seeds: { tomato: 1 } },
  { id: 'guess', icon: '🌍', label: 'لعبة خمّن الدولة', href: '/game?tab=guess', note: '', verify: 'العب تخمين النهاردة فعلًا', coins: 40, fertilizer: 0, seeds: { pumpkin: 1 } },
  { id: 'publish', icon: '📸', label: 'نشر تجربة أو قصة', href: '/publish', note: 'الأكبر مكافأة', verify: 'انشر تجربة أو قصة النهاردة', coins: 80, fertilizer: 2, seeds: { strawberry: 2 } },
];

const BOXES = [
  { at: 25, coins: 150, fertilizer: 3, seeds: { corn: 3 } as Partial<Record<CropId, number>>, food: { premium: 2 } as Partial<Record<FoodId, number>>, label: 'صندوق البداية' },
  { at: 50, coins: 250, fertilizer: 5, seeds: { tomato: 3 }, food: { premium: 4 }, label: 'صندوق الفيونكة 🎀' },
  { at: 75, coins: 400, fertilizer: 8, seeds: { pumpkin: 3 }, food: { golden: 2 }, label: 'صندوق النجمة ⭐' },
  { at: 90, coins: 650, fertilizer: 12, seeds: { strawberry: 4 }, food: { golden: 4 }, label: 'صندوق القمة 🏆' },
];

const SHOP: {
  id: AccessoryId; icon: string; label: string; coins: number; slot: string; place: string;
}[] = [
  { id: 'scarf', icon: '🧣', label: 'وشاح سفر', coins: 100, slot: 'الرقبة', place: 'يتلف حوالين رقبتها' },
  { id: 'glasses', icon: '🕶️', label: 'نظارة شمس', coins: 200, slot: 'العيون', place: 'تتلبس على عينيها' },
  { id: 'captain', icon: '🧢', label: 'قبعة قبطان', coins: 350, slot: 'الرأس', place: 'تتلبس على رأسها' },
];
const ACCESSORY_IDS = SHOP.map((item) => item.id);
const isAccessoryId = (value: unknown): value is AccessoryId =>
  typeof value === 'string' && ACCESSORY_IDS.includes(value as AccessoryId);
function sanitizeAccessories(value: unknown): AccessoryId[] {
  return Array.isArray(value) ? [...new Set(value.filter(isAccessoryId))] : [];
}
function sanitizeEquipped(value: unknown, legacy: unknown, owned: AccessoryId[]): AccessoryId[] {
  const equipped = sanitizeAccessories(value).filter((id) => owned.includes(id));
  if (!equipped.length && isAccessoryId(legacy) && owned.includes(legacy)) return [legacy];
  return equipped;
}

/** Plot #7..#12 unlocks: farm level + coins. */
const PLOT_UNLOCKS = [
  { level: 2, coins: 150 }, { level: 3, coins: 250 }, { level: 4, coins: 400 },
  { level: 5, coins: 600 }, { level: 6, coins: 900 }, { level: 7, coins: 1300 },
];
const XP_LEVELS = [0, 50, 120, 220, 350, 520, 750, 1050];

const KEY = 'sfraa-cat-v3';
const OLD_KEYS = ['sfraa-cat-v2', 'sfraa-cat-v1'];
const clamp = (v: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));
const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const seasonKey = () => todayKey().slice(0, 7);
const dayDiff = (a: string, b: string) =>
  Math.round((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 86_400_000);

function gainPerAction(progress: number): number {
  if (progress < 50) return 0.2;
  if (progress < 85) return 0.13;
  if (progress < 95) return 0.055;
  if (progress < 99) return 0.02;
  return 0.008;
}
function farmLevel(xp: number): number {
  let lvl = 1;
  XP_LEVELS.forEach((need, i) => { if (xp >= need) lvl = i + 1; });
  return lvl;
}
function fmtTime(ms: number): string {
  if (ms <= 0) return 'جاهز!';
  const s = Math.ceil(ms / 1000);
  if (s < 60) return `${s} ث`;
  const m = Math.ceil(s / 60);
  if (m < 60) return `${m} د`;
  const h = Math.floor(m / 60);
  return `${h} س ${m % 60} د`;
}
const emptyCrops = (): Record<CropId, number> =>
  ({ mint: 0, wheat: 0, carrot: 0, corn: 0, tomato: 0, pumpkin: 0, strawberry: 0 });

function freshState(): CatState {
  return {
    season: seasonKey(),
    prize: Math.floor(Math.random() * PRIZES.length),
    name: 'لولو',
    progress: 0,
    coins: 120,
    fertilizer: 2,
    seeds: { ...emptyCrops(), mint: 4, wheat: 4, carrot: 2 },
    warehouse: emptyCrops(),
    catfood: { basic: 6, premium: 0, golden: 0 },
    plots: Array(12).fill(null),
    plotsUnlocked: 6,
    farmXp: 0,
    stats: { full: 60, happy: 60, energy: 70, clean: 70 },
    day: todayKey(),
    feedToday: { basic: 0, premium: 0, golden: 0 },
    careToday: { play: 0, clean: 0, sleep: 0, pet: 0 },
    tasksToday: [],
    ordersDoneToday: [],
    streak: 0,
    lastCheckin: '',
    boxesClaimed: [],
    inviteCode: Math.random().toString(36).slice(2, 8).toUpperCase(),
    helpsReceived: 0,
    lastHelpClaimDay: '',
    accessories: [],
    equippedItems: [],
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
      for (const k of OLD_KEYS) {
        const old = localStorage.getItem(k);
        if (old) {
          const o = JSON.parse(old) as Record<string, unknown>;
          const s = freshState();
          if (o.season === seasonKey()) {
            if (typeof o.prize === 'number') s.prize = o.prize;
            if (typeof o.progress === 'number') s.progress = o.progress;
            if (typeof o.name === 'string') s.name = o.name;
            if (typeof o.sound === 'boolean') s.sound = o.sound;
            if (typeof o.coins === 'number') s.coins = Math.max(s.coins, o.coins);
            if (typeof o.food === 'number') s.catfood.basic += Math.floor(o.food / 8);
            if (typeof o.inviteCode === 'string') s.inviteCode = o.inviteCode;
            if (Array.isArray(o.boxesClaimed)) s.boxesClaimed = o.boxesClaimed as number[];
            s.accessories = sanitizeAccessories(o.accessories);
            s.equippedItems = sanitizeEquipped(o.equippedItems, o.equipped, s.accessories);
          }
          return s;
        }
      }
      return freshState();
    }
    const parsed = JSON.parse(raw) as CatState;
    const s: CatState = {
      ...freshState(), ...parsed,
      seeds: { ...emptyCrops(), ...parsed.seeds },
      warehouse: { ...emptyCrops(), ...parsed.warehouse },
      catfood: { ...freshState().catfood, ...parsed.catfood, basic: parsed.catfood?.basic ?? 0 },
      plots: Array.from({ length: 12 }, (_, i) => parsed.plots?.[i] ?? null),
    };
    s.coins = Number.isFinite(s.coins) ? Math.max(0, Math.floor(s.coins)) : freshState().coins;
    s.accessories = sanitizeAccessories((parsed as { accessories?: unknown }).accessories);
    s.equippedItems = sanitizeEquipped(
      (parsed as { equippedItems?: unknown }).equippedItems,
      (parsed as { equipped?: unknown }).equipped,
      s.accessories,
    );
    if (s.season !== seasonKey()) {
      return { ...freshState(), name: s.name, sound: s.sound, inviteCode: s.inviteCode, accessories: s.accessories, equippedItems: s.equippedItems };
    }
    if (s.day !== todayKey()) {
      s.day = todayKey();
      s.feedToday = { basic: 0, premium: 0, golden: 0 };
      s.careToday = { play: 0, clean: 0, sleep: 0, pet: 0 };
      s.tasksToday = [];
      s.ordersDoneToday = [];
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

/** Tiny WebAudio pop — no external files. */
function playSound(kind: Mood | 'coin' | 'harvest') {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const t = ctx.currentTime;
    const [f1, f2, dur] =
      kind === 'coin' || kind === 'harvest' ? [900, 1500, 0.22]
      : kind === 'pet' || kind === 'eat' ? [700, 1100, 0.28]
      : kind === 'sleep' ? [400, 250, 0.5]
      : [500, 850, 0.18];
    osc.frequency.setValueAtTime(f1, t);
    osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.start(t);
    osc.stop(t + dur);
    osc.onended = () => ctx.close();
  } catch { /* sound is optional */ }
}

function stageOf(progress: number): { label: string; scale: number; accessory: string } {
  if (progress >= 100) return { label: 'ملكة سفرة 👑', scale: 1.18, accessory: 'crown' };
  if (progress >= 95) return { label: 'نجمة كبيرة', scale: 1.12, accessory: 'hat' };
  if (progress >= 85) return { label: 'قطة أنيقة', scale: 1.06, accessory: 'collar' };
  if (progress >= 50) return { label: 'قطة شابة', scale: 1, accessory: 'bow' };
  if (progress >= 25) return { label: 'قطة صغيرة نشيطة', scale: 0.92, accessory: 'none' };
  return { label: 'كيتن صغيرة', scale: 0.82, accessory: 'none' };
}

function CatSvg({ mood, progress, sad, equippedItems }: { mood: Mood; progress: number; sad: boolean; equippedItems: AccessoryId[] }) {
  const stage = stageOf(progress);
  const sleeping = mood === 'sleep';
  return (
    <svg viewBox="0 0 300 300" className={`${styles.cat} ${styles[`mood_${mood}`]}`}
      style={{ transform: `scale(${stage.scale})` }} role="img" aria-label="قطة سفرة">
      <path className={styles.tail} d="M232 232 Q292 220 282 158 Q278 128 254 124" fill="none" stroke="#f2a65a" strokeWidth="22" strokeLinecap="round" />
      <ellipse cx="150" cy="228" rx="82" ry="56" fill="#f7b267" />
      <ellipse cx="150" cy="240" rx="48" ry="36" fill="#fff1de" />
      <ellipse cx="104" cy="276" rx="24" ry="13" fill="#f2a65a" />
      <ellipse cx="196" cy="276" rx="24" ry="13" fill="#f2a65a" />
      <path d="M82 92 L70 34 L126 62 Z" fill="#f7b267" />
      <path d="M218 92 L230 34 L174 62 Z" fill="#f7b267" />
      <path d="M88 80 L82 50 L112 66 Z" fill="#ffb3c1" />
      <path d="M212 80 L218 50 L188 66 Z" fill="#ffb3c1" />
      <circle cx="150" cy="128" r="78" fill="#f7b267" />
      <path d="M128 56 q4 16 0 28 M150 52 q4 16 0 30 M172 56 q-4 16 0 28" stroke="#d97f36" strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.7" />
      <ellipse cx="150" cy="160" rx="40" ry="30" fill="#fff1de" />
      {sleeping ? (
        <path d="M96 126 q14 10 28 0 M176 126 q14 10 28 0" stroke="#4a2c14" strokeWidth="6" fill="none" strokeLinecap="round" />
      ) : (
        <g className={styles.eyes}>
          <ellipse cx="112" cy="124" rx="13" ry="17" fill="#33241a" />
          <ellipse cx="188" cy="124" rx="13" ry="17" fill="#33241a" />
          <circle cx="117" cy="117" r="5" fill="#fff" />
          <circle cx="193" cy="117" r="5" fill="#fff" />
        </g>
      )}
      <path d="M141 150 h18 l-9 10 Z" fill="#e56b8c" />
      {mood === 'eat' ? (
        <ellipse cx="150" cy="176" rx="13" ry="10" fill="#8c4a3a" />
      ) : sad ? (
        <path d="M134 182 q16 -10 32 0" stroke="#4a2c14" strokeWidth="5" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M150 162 q-4 12 -18 10 M150 162 q4 12 18 10" stroke="#4a2c14" strokeWidth="5" fill="none" strokeLinecap="round" />
      )}
      <ellipse cx="86" cy="154" rx="15" ry="9" fill="#ffb3c1" opacity="0.8" />
      <ellipse cx="214" cy="154" rx="15" ry="9" fill="#ffb3c1" opacity="0.8" />
      <path d="M62 148 L20 140 M64 162 L24 166 M238 148 L280 140 M236 162 L276 166" stroke="#c98a54" strokeWidth="4" strokeLinecap="round" />
      {stage.accessory === 'bow' && !equippedItems.includes('captain') && (
        <g transform="translate(214 62)"><path d="M0 0 L-26 -14 L-26 14 Z M0 0 L26 -14 L26 14 Z" fill="#e56b8c" /><circle r="8" fill="#c94f73" /></g>
      )}
      {stage.accessory === 'collar' && !equippedItems.includes('scarf') && (
        <g><path d="M96 196 Q150 222 204 196 L204 210 Q150 236 96 210 Z" fill="#7c4dff" /><circle cx="150" cy="222" r="11" fill="#ffd54f" stroke="#c49002" strokeWidth="2" /></g>
      )}
      {stage.accessory === 'hat' && !equippedItems.includes('captain') && (
        <g transform="translate(150 40)"><ellipse rx="52" ry="12" fill="#7c4dff" /><rect x="-34" y="-42" width="68" height="44" rx="8" fill="#9575ff" /><rect x="-34" y="-14" width="68" height="12" fill="#ffd54f" /></g>
      )}
      {stage.accessory === 'crown' && !equippedItems.includes('captain') && (
        <g transform="translate(150 34)"><path d="M-42 22 L-42 -16 L-20 4 L0 -26 L20 4 L42 -16 L42 22 Z" fill="#ffd54f" stroke="#c49002" strokeWidth="3" strokeLinejoin="round" /><circle cx="0" cy="10" r="7" fill="#e56b8c" /></g>
      )}
      {equippedItems.includes('scarf') && (
        <g aria-label="وشاح سفر حوالين رقبة القطة">
          <path d="M78 190 Q150 226 222 190 L218 220 Q150 254 82 220 Z" fill="#159a9c" />
          <path d="M86 198 Q150 230 214 198" fill="none" stroke="#ffd54f" strokeWidth="7" strokeLinecap="round" />
          <g transform="rotate(-8 205 238)">
            <rect x="186" y="208" width="38" height="68" rx="13" fill="#159a9c" />
            <path d="M188 232h34M188 252h34" stroke="#ffd54f" strokeWidth="7" strokeLinecap="round" />
            <path d="M194 276v14M205 276v14M216 276v14" stroke="#0f7476" strokeWidth="5" strokeLinecap="round" />
          </g>
          <circle cx="190" cy="210" r="15" fill="#0f7476" />
        </g>
      )}
      {equippedItems.includes('glasses') && (
        <g aria-label="نظارة شمس على عيني القطة">
          <path d="M76 112 L48 96 M224 112 L252 96" stroke="#263238" strokeWidth="9" strokeLinecap="round" />
          <rect x="72" y="98" width="70" height="54" rx="22" fill="rgba(38,50,56,.78)" stroke="#263238" strokeWidth="7" />
          <rect x="158" y="98" width="70" height="54" rx="22" fill="rgba(38,50,56,.78)" stroke="#263238" strokeWidth="7" />
          <path d="M142 116 Q150 108 158 116" fill="none" stroke="#263238" strokeWidth="8" strokeLinecap="round" />
          <path d="M88 140 L116 108 M174 140 L202 108" stroke="rgba(255,255,255,.55)" strokeWidth="7" strokeLinecap="round" />
        </g>
      )}
      {equippedItems.includes('captain') && (
        <g aria-label="قبعة قبطان على رأس القطة">
          <path d="M76 88 Q82 18 150 14 Q218 18 224 88 Q150 62 76 88 Z" fill="#ffffff" />
          <path d="M78 82 Q150 58 222 82 L224 98 Q150 74 76 98 Z" fill="#17365d" />
          <ellipse cx="150" cy="98" rx="88" ry="17" fill="#17365d" />
          <circle cx="150" cy="72" r="15" fill="#ffd54f" stroke="#c49002" strokeWidth="3" />
          <path d="M150 61v22M140 72h20" stroke="#17365d" strokeWidth="4" strokeLinecap="round" />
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
  const [tab, setTab] = useState<Tab>('farm');
  const [selectedSeed, setSelectedSeed] = useState<CropId>('wheat');
  const [selectedFood, setSelectedFood] = useState<FoodId>('basic');
  const [now, setNow] = useState(Date.now());
  const [verifiedTasks, setVerifiedTasks] = useState<string[]>([]);
  const moodTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Task rewards unlock only after the real action happened today:
  // local action events (recorded by the action itself) plus, for
  // signed-in players, server records of today's like/comment/publish/
  // guess. Check-in verifies automatically on entering the game.
  const refreshVerified = useCallback(async () => {
    recordTaskEvent('checkin');
    const local = todaysTaskEvents() as string[];
    setVerifiedTasks((prev) => [...new Set([...prev, ...local])]);
    try {
      const d = await fetch(`/api/game/tasks?day=${taskDayKey()}`).then((r) => r.json());
      if (d.ok && Array.isArray(d.verified)) {
        setVerifiedTasks((prev) => [...new Set([...prev, ...local, ...d.verified])]);
      }
    } catch {
      /* offline — local events still apply */
    }
  }, []);

  useEffect(() => {
    refreshVerified();
    const onFocus = () => refreshVerified();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [refreshVerified]);

  useEffect(() => {
    if (tab === 'tasks') refreshVerified();
  }, [tab, refreshVerified]);

  useEffect(() => {
    const s = loadState();
    if (s.lastSeenDay && dayDiff(s.lastSeenDay, todayKey()) >= 2 && s.welcomeBackDay !== todayKey()) {
      s.coins += 50;
      s.seeds.wheat += 3;
      s.fertilizer += 1;
      s.welcomeBackDay = todayKey();
      setMsg('وحشتينا! 🎁 +50 🪙 وبذور قمح وسماد مكافأة رجوع');
    }
    s.lastSeenDay = todayKey();
    localStorage.setItem(KEY, JSON.stringify(s));
    setState(s);
    const q = new URLSearchParams(window.location.search);
    const help = q.get('help');
    if (help && help !== s.inviteCode) setHelpFrom(q.get('from') || 'صديقك');
  }, []);

  useEffect(() => {
    const tick = () => {
      setNow(Date.now());
      const d = new Date();
      const end = new Date(d);
      end.setHours(24, 0, 0, 0);
      const ms = end.getTime() - d.getTime();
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

  const clone = useCallback((): CatState | null => {
    if (!state) return null;
    const s = JSON.parse(JSON.stringify(state)) as CatState;
    if (s.day !== todayKey()) {
      s.day = todayKey();
      s.feedToday = { basic: 0, premium: 0, golden: 0 };
      s.careToday = { play: 0, clean: 0, sleep: 0, pet: 0 };
      s.tasksToday = [];
      s.ordersDoneToday = [];
    }
    return s;
  }, [state]);

  const todaysOrders = useMemo(() => {
    const dayNum = Math.floor(new Date(todayKey() + 'T12:00:00').getTime() / 86_400_000);
    return [0, 1, 2].map((i) => ORDERS[(dayNum * 3 + i * 4) % ORDERS.length]);
  }, []);

  if (!state) return <p className={styles.loading}>جارٍ تحميل مزرعتك وقطتك… 🐱🌾</p>;

  const prize = PRIZES[state.prize];
  const stage = stageOf(state.progress);
  const catLevel = Math.min(11, Math.floor(state.progress / 10) + 1);
  const lvl = farmLevel(state.farmXp);
  const nextLvlXp = XP_LEVELS[lvl] ?? null;
  const sad = state.stats.full < 25 || state.stats.happy < 25 || state.stats.energy < 20;
  const won = state.progress >= 100;
  const feedUsed = FOOD_IDS.reduce((a, f) => a + state.feedToday[f], 0);
  const feedLeft = Math.max(0, FEED_DAILY_CAP - feedUsed);
  const totalCatfood = FOOD_IDS.reduce((a, f) => a + state.catfood[f], 0);
  const totalSeeds = CROP_IDS.reduce((a, c) => a + state.seeds[c], 0);
  const inviteUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/game?help=${state.inviteCode}&from=${encodeURIComponent(state.name)}` : '';
  const shareText = `🐱🌾 ساعدني في مزرعة قطة سفرة واكسب بذور وعملات لمزرعتك إنت كمان! ${inviteUrl}`;
  const equippedItems = SHOP.filter((item) => state.equippedItems.includes(item.id));

  function burst(text: string, big = false) {
    const id = Date.now() + Math.random();
    setFloaters((f) => [...f.slice(-9), { id, text, x: 30 + Math.random() * 40, big }]);
    setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 1800);
  }
  function setMoodFor(m: Mood) {
    setMood(m);
    if (moodTimer.current) clearTimeout(moodTimer.current);
    moodTimer.current = setTimeout(() => setMood('idle'), 2400);
  }
  function addProgress(s: CatState, effective: number): number {
    let gained = 0;
    let left = effective;
    while (left > 0.0001 && s.progress < 100) {
      const step = Math.min(1, left);
      const g = gainPerAction(s.progress) * step;
      gained += g;
      s.progress = clamp(s.progress + g, 0, 100);
      left -= step;
    }
    return gained;
  }

  /* ---------- cat feeding & care ---------- */
  function feed(times: number) {
    const s = clone();
    if (!s) return;
    const food = FOODS[selectedFood];
    const typeLeft = Math.max(0, food.dailyCap - s.feedToday[selectedFood]);
    const n = Math.min(times, s.catfood[selectedFood], typeLeft, FEED_DAILY_CAP - FOOD_IDS.reduce((a, f) => a + s.feedToday[f], 0));
    if (n <= 0) {
      setMsg(s.catfood[selectedFood] <= 0
        ? `مفيش ${food.label} ${food.icon} — ازرع واحصد وحوّل المحصول في تبويب الإنتاج والسوق`
        : `وصلت لحد الإطعام المحسوب اليوم (${FEED_DAILY_CAP}) — كمّل زراعة ومهام، وارجع بكرة 🌅`);
      return;
    }
    s.catfood[selectedFood] -= n;
    s.feedToday[selectedFood] += n;
    s.stats.full = clamp(s.stats.full + 10 * n);
    s.stats.happy = clamp(s.stats.happy + 3 * n);
    const gained = won ? 0 : addProgress(s, n * food.value);
    save(s);
    setMoodFor('eat');
    if (s.sound) playSound('eat');
    burst(food.icon, n >= 5);
    if (gained > 0) burst(`+${gained.toFixed(gained < 0.1 ? 3 : 2)}%`, n >= 5);
    setMsg(won ? 'وصلت 100% 🎉 جائزتك محفوظة لهذا الشهر'
      : `${food.icon} +${gained.toFixed(gained < 0.1 ? 3 : 2)}% — ${s.name} وصلت ${s.progress.toFixed(2)}% 🐱`);
  }

  function care(action: (typeof CARE)[number]) {
    const s = clone();
    if (!s) return;
    const counted = won ? 0 : Math.max(0, Math.min(1, action.dailyCap - s.careToday[action.id]));
    for (const [k, v] of Object.entries(action.fx)) {
      const key = k as keyof CatState['stats'];
      s.stats[key] = clamp(s.stats[key] + (v ?? 0));
    }
    const gained = counted ? addProgress(s, 1) : 0;
    s.careToday[action.id] += counted;
    save(s);
    setMoodFor(action.mood);
    if (s.sound) playSound(action.mood);
    burst(action.id === 'pet' ? '💗' : action.icon);
    if (gained > 0) burst(`+${gained.toFixed(gained < 0.1 ? 3 : 2)}%`);
    setMsg(counted > 0
      ? `${action.icon} +${gained.toFixed(gained < 0.1 ? 3 : 2)}% — ${s.name} مبسوطة 😻`
      : `وصلت لحد ${action.label} المحسوب اليوم، ارجع بكرة 🌅`);
  }

  /* ---------- farm ---------- */
  function plotStatus(plot: Plot): { pct: number; ready: boolean; weed: boolean; pest: boolean } {
    if (!plot.wateredAt) return { pct: 0, ready: false, weed: false, pest: false };
    const total = Math.max(1, plot.readyAt - plot.wateredAt);
    const pct = clamp(((now - plot.wateredAt) / total) * 100, 0, 100);
    return {
      pct,
      ready: now >= plot.readyAt,
      weed: pct >= 35 && pct < 100 && !plot.weedCleared && plot.seedHash % 2 === 0,
      pest: pct >= 65 && pct < 100 && !plot.pestCleared && plot.seedHash % 3 !== 0,
    };
  }

  function plant(i: number) {
    const s = clone();
    if (!s || s.plots[i]) return;
    const crop = CROPS[selectedSeed];
    if (lvl < crop.levelReq) { setMsg(`${crop.icon} ${crop.label} يتفتح في مستوى مزرعة ${crop.levelReq} — احصد وحوّل عشان ترفع مستواك`); return; }
    if (s.seeds[selectedSeed] <= 0) { setMsg(`مفيش بذور ${crop.label} ${crop.icon} — اشتري من متجر البذور أو اعمل مهام`); return; }
    s.seeds[selectedSeed] -= 1;
    s.plots[i] = {
      crop: selectedSeed, plantedAt: Date.now(), wateredAt: 0, readyAt: 0,
      fertilized: false, weedCleared: false, pestCleared: false,
      seedHash: Math.floor(Math.random() * 1000),
    };
    save(s);
    burst('🌱');
    setMsg(`زرعت ${crop.icon} ${crop.label} — اسقيها دلوقتي عشان تبدأ تكبر 💧`);
  }

  function water(i: number) {
    const s = clone();
    const plot = s?.plots[i];
    if (!s || !plot || plot.wateredAt) return;
    plot.wateredAt = Date.now();
    plot.readyAt = Date.now() + CROPS[plot.crop].growMin * 60_000;
    save(s);
    burst('💧');
    setMsg(`💧 سقيت ${CROPS[plot.crop].label} — الحصاد بعد ${fmtTime(CROPS[plot.crop].growMin * 60_000)}`);
  }

  function fertilize(i: number) {
    const s = clone();
    const plot = s?.plots[i];
    if (!s || !plot || !plot.wateredAt || plot.fertilized || now >= plot.readyAt) return;
    if (s.fertilizer <= 0) { setMsg('مفيش سماد 🧪 — اكسبه من المهام وطلبات السوق'); return; }
    s.fertilizer -= 1;
    plot.fertilized = true;
    plot.readyAt = Date.now() + (plot.readyAt - Date.now()) * 0.75;
    save(s);
    burst('🧪');
    setMsg(`🧪 سمّدت ${CROPS[plot.crop].label} — النمو بقى أسرع 25%`);
  }

  function clearPlot(i: number, kind: 'weed' | 'pest') {
    const s = clone();
    const plot = s?.plots[i];
    if (!s || !plot) return;
    if (kind === 'weed') plot.weedCleared = true; else plot.pestCleared = true;
    s.farmXp += 2;
    save(s);
    burst(kind === 'weed' ? '🌿' : '🐛');
    setMsg(kind === 'weed' ? '🌿 شلت الأعشاب — المحصول في أمان +2 خبرة' : '🐛 طردت الآفات — المحصول في أمان +2 خبرة');
  }

  function harvest(i: number) {
    const s = clone();
    const plot = s?.plots[i];
    if (!s || !plot || !plot.wateredAt || Date.now() < plot.readyAt) return;
    const crop = CROPS[plot.crop];
    let qty = crop.yield;
    if (!plot.weedCleared && plot.seedHash % 2 === 0) qty -= 1;
    if (!plot.pestCleared && plot.seedHash % 3 !== 0) qty -= 1;
    qty = Math.max(1, qty);
    s.warehouse[plot.crop] += qty;
    s.farmXp += crop.xp;
    s.plots[i] = null;
    save(s);
    burst(`${crop.icon} +${qty}`, true);
    if (s.sound) playSound('harvest');
    setMsg(`🧺 حصدت ${qty} ${crop.icon} ${crop.label} للمخزن +${crop.xp} خبرة — حوّله طعام قطة أو سلّمه لطلب سوق`);
  }

  function harvestAll() {
    const s = clone();
    if (!s) return;
    let total = 0;
    s.plots.forEach((plot, i) => {
      if (plot && plot.wateredAt && Date.now() >= plot.readyAt) {
        const crop = CROPS[plot.crop];
        let qty = crop.yield;
        if (!plot.weedCleared && plot.seedHash % 2 === 0) qty -= 1;
        if (!plot.pestCleared && plot.seedHash % 3 !== 0) qty -= 1;
        qty = Math.max(1, qty);
        s.warehouse[plot.crop] += qty;
        s.farmXp += crop.xp;
        total += qty;
        s.plots[i] = null;
      }
    });
    if (!total) { setMsg('مفيش محصول جاهز للحصاد دلوقتي 🌾'); return; }
    save(s);
    burst(`🧺 +${total}`, true);
    if (s.sound) playSound('harvest');
    setMsg(`🧺 حصدت ${total} محصول للمخزن — حوّله في الإنتاج والسوق`);
  }

  function unlockPlot() {
    const s = clone();
    if (!s || s.plotsUnlocked >= 12) return;
    const req = PLOT_UNLOCKS[s.plotsUnlocked - 6];
    if (lvl < req.level) { setMsg(`الأرض الجديدة تتفتح في مستوى مزرعة ${req.level} 🌾`); return; }
    if (s.coins < req.coins) { setMsg(`محتاج ${req.coins} 🪙 لتوسيع الأرض — سلّم طلبات سوق وبيع محصول`); return; }
    s.coins -= req.coins;
    s.plotsUnlocked += 1;
    save(s);
    burst('🌾', true);
    setMsg(`🎉 وسّعت مزرعتك! بقى عندك ${s.plotsUnlocked} قطعة أرض`);
  }

  function buySeed(cropId: CropId) {
    const s = clone();
    if (!s) return;
    const crop = CROPS[cropId];
    if (lvl < crop.levelReq) { setMsg(`${crop.icon} ${crop.label} يتفتح في مستوى مزرعة ${crop.levelReq}`); return; }
    if (s.coins < crop.seedCost) { setMsg(`محتاج ${crop.seedCost} 🪙 لبذرة ${crop.label} — اعمل مهام أو سلّم طلب سوق`); return; }
    s.coins -= crop.seedCost;
    s.seeds[cropId] += 1;
    save(s);
    setSelectedSeed(cropId);
    setMsg(`اشتريت بذرة ${crop.icon} ${crop.label} — اختر قطعة أرض فاضية وازرعها`);
  }

  function sellCrop(cropId: CropId) {
    const s = clone();
    if (!s || s.warehouse[cropId] <= 0) return;
    s.warehouse[cropId] -= 1;
    s.coins += CROPS[cropId].sell;
    save(s);
    burst(`+${CROPS[cropId].sell} 🪙`);
    setMsg(`بعت ${CROPS[cropId].icon} ${CROPS[cropId].label} بـ${CROPS[cropId].sell} 🪙`);
  }

  function craft(recipe: (typeof RECIPES)[number]) {
    const s = clone();
    if (!s) return;
    for (const [c, q] of Object.entries(recipe.inputs)) {
      if (s.warehouse[c as CropId] < (q ?? 0)) {
        setMsg(`ناقصك ${CROPS[c as CropId].icon} ${CROPS[c as CropId].label} للوصفة — ازرع واحصد الأول`);
        return;
      }
    }
    for (const [c, q] of Object.entries(recipe.inputs)) s.warehouse[c as CropId] -= q ?? 0;
    s.catfood[recipe.output] += recipe.qty;
    s.farmXp += recipe.xp;
    save(s);
    burst(`${FOODS[recipe.output].icon} +${recipe.qty}`, true);
    if (s.sound) playSound('coin');
    setMsg(`${recipe.place} أنتج ${recipe.qty} ${FOODS[recipe.output].icon} ${FOODS[recipe.output].label} +${recipe.xp} خبرة — أطعم قطتك`);
  }

  function deliverOrder(order: (typeof ORDERS)[number]) {
    const s = clone();
    if (!s || s.ordersDoneToday.includes(order.id)) return;
    if (order.wantCrop && s.warehouse[order.wantCrop] < order.qty) {
      setMsg(`ناقصك ${CROPS[order.wantCrop].icon} ${CROPS[order.wantCrop].label} — عندك ${s.warehouse[order.wantCrop]} من ${order.qty}`); return;
    }
    if (order.wantFood && s.catfood[order.wantFood] < order.qty) {
      setMsg(`ناقصك ${FOODS[order.wantFood].icon} ${FOODS[order.wantFood].label} — عندك ${s.catfood[order.wantFood]} من ${order.qty}`); return;
    }
    if (order.wantCrop) s.warehouse[order.wantCrop] -= order.qty;
    if (order.wantFood) s.catfood[order.wantFood] -= order.qty;
    s.coins += order.coins;
    s.fertilizer += order.fertilizer;
    s.farmXp += order.xp;
    s.ordersDoneToday.push(order.id);
    save(s);
    burst(`+${order.coins} 🪙`, true);
    if (s.sound) playSound('coin');
    setMsg(`✅ سلّمت طلب ${order.customer}: +${order.coins} 🪙 و+${order.fertilizer} 🧪 سماد و+${order.xp} خبرة`);
  }

  /* ---------- tasks / boxes / friends ---------- */
  function rewardText(t: (typeof TASKS)[number], coins: number): string {
    const seeds = Object.entries(t.seeds).map(([c, q]) => `${q} بذرة ${CROPS[c as CropId].icon}`).join(' + ');
    return `+${coins} 🪙${seeds ? ` + ${seeds}` : ''}${t.fertilizer ? ` + ${t.fertilizer} 🧪` : ''}`;
  }

  function claimTask(task: (typeof TASKS)[number]) {
    const s = clone();
    if (!s || s.tasksToday.includes(task.id)) return;
    if (!verifiedTasks.includes(task.id)) {
      setMsg(`🔒 لسه ما عملتش المهمة: ${task.verify} — وبعدها دوس استلم`);
      refreshVerified();
      return;
    }
    let coins = task.coins;
    if (task.id === 'checkin') {
      const gap = s.lastCheckin ? dayDiff(s.lastCheckin, todayKey()) : 99;
      s.streak = gap === 1 ? s.streak + 1 : 1;
      s.lastCheckin = todayKey();
      coins = STREAK_COINS[Math.min(s.streak - 1, 6)];
    }
    s.tasksToday.push(task.id);
    s.coins += coins;
    s.fertilizer += task.fertilizer;
    for (const [c, q] of Object.entries(task.seeds)) s.seeds[c as CropId] += q ?? 0;
    save(s);
    burst(`+${coins} 🪙`, coins >= 80);
    if (s.sound) playSound('coin');
    setMsg(task.id === 'checkin'
      ? `🔥 سلسلة ${s.streak} ${s.streak === 1 ? 'يوم' : 'أيام'}! ${rewardText(task, coins)} — بكرة المكافأة أكبر`
      : `${rewardText(task, coins)} من مهمة: ${task.label} — ازرع البذور في المزرعة 🌾`);
  }

  function claimBox(box: (typeof BOXES)[number]) {
    const s = clone();
    if (!s || s.progress < box.at || s.boxesClaimed.includes(box.at)) return;
    s.boxesClaimed.push(box.at);
    s.coins += box.coins;
    s.fertilizer += box.fertilizer;
    for (const [c, q] of Object.entries(box.seeds)) s.seeds[c as CropId] += q ?? 0;
    for (const [f, q] of Object.entries(box.food)) s.catfood[f as FoodId] += q ?? 0;
    save(s);
    burst('🎁', true);
    if (s.sound) playSound('coin');
    setMsg(`🎉 فتحت ${box.label}: +${box.coins} 🪙 وبذور وسماد وطعام قطة`);
  }

  function claimHelp() {
    const s = clone();
    if (!s) return;
    if (s.lastHelpClaimDay === todayKey()) {
      setMsg('استلمت مساعدة صديق النهاردة خلاص 💗 ارجع بكرة');
      setHelpFrom('');
      return;
    }
    s.coins += 30;
    s.seeds.wheat += 3;
    s.fertilizer += 1;
    s.helpsReceived += 1;
    s.lastHelpClaimDay = todayKey();
    save(s);
    burst('+30 🪙', true);
    if (s.sound) playSound('coin');
    setMsg(`💗 ${helpFrom} ساعد مزرعتك! +30 🪙 و3 بذور قمح وسماد — وصديقك كسب زيهم`);
    setHelpFrom('');
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { setMsg('انسخ الرابط يدويًا من خانة الدعوة'); }
  }

  function buyOrEquip(item: (typeof SHOP)[number]) {
    const s = clone();
    if (!s) return;
    s.accessories = sanitizeAccessories(s.accessories);
    s.equippedItems = sanitizeEquipped(s.equippedItems, '', s.accessories);
    if (s.accessories.includes(item.id)) {
      const wearing = s.equippedItems.includes(item.id);
      s.equippedItems = wearing
        ? s.equippedItems.filter((id) => id !== item.id)
        : [...s.equippedItems, item.id];
      save(s);
      burst(item.icon, !wearing);
      if (s.sound) playSound('pet');
      setMsg(wearing
        ? `قلعت ${s.name} ${item.icon} ${item.label} — دوس عليها تاني عشان تلبسها`
        : `لبست ${s.name} ${item.icon} ${item.label} على ${item.slot} 😻`);
      return;
    }
    if (s.coins < item.coins) {
      setMsg(`عملاتك مش كفاية لشراء ${item.icon} ${item.label}: سعرها ${item.coins} 🪙 ومعاك ${s.coins} 🪙، ناقصك ${item.coins - s.coins} 🪙 — اكسب عملات من المهام والسوق`);
      return;
    }
    s.coins -= item.coins;
    s.accessories.push(item.id);
    s.equippedItems = [...s.equippedItems, item.id];
    save(s);
    burst(item.icon, true);
    if (s.sound) playSound('coin');
    setMsg(`اشتريت ${item.icon} ${item.label} بـ${item.coins} 🪙 ولبستها ${s.name} على ${item.slot} على طول 😻 باقي معاك ${s.coins} 🪙`);
  }

  async function toggleReminder() {
    const s = clone();
    if (!s) return;
    s.reminder = !s.reminder;
    save(s);
    if (s.reminder && 'Notification' in window && Notification.permission === 'default') {
      try { await Notification.requestPermission(); } catch { /* optional */ }
    }
    setMsg(s.reminder ? '🔔 هنفكرك بمهامك وحصادك كل يوم' : 'اتقفل التذكير');
  }

  /* ---------- next-action guidance ---------- */
  const plotInfos = state.plots.slice(0, state.plotsUnlocked).map((p) => (p ? plotStatus(p) : null));
  const readyCount = plotInfos.filter((x) => x?.ready).length;
  const dryCount = state.plots.slice(0, state.plotsUnlocked).filter((p) => p && !p.wateredAt).length;
  const weedPestCount = plotInfos.filter((x) => x && (x.weed || x.pest)).length;
  const emptyCount = state.plots.slice(0, state.plotsUnlocked).filter((p) => !p).length;
  const deliverable = todaysOrders.find((o) =>
    !state.ordersDoneToday.includes(o.id) &&
    ((o.wantCrop && state.warehouse[o.wantCrop] >= o.qty) || (o.wantFood && state.catfood[o.wantFood] >= o.qty)));
  const nextAction =
    readyCount > 0 ? `👇 خطوتك الجاية: عندك ${readyCount} محصول جاهز للحصاد 🧺 في تبويب المزرعة`
    : weedPestCount > 0 ? '👇 خطوتك الجاية: فيه أعشاب أو آفات على محصولك 🌿🐛 شيلها عشان ما تخسرش من الحصاد'
    : dryCount > 0 ? `👇 خطوتك الجاية: اسقي ${dryCount} قطعة مزروعة 💧 عشان تبدأ تكبر`
    : emptyCount > 0 && totalSeeds > 0 ? `👇 خطوتك الجاية: عندك ${emptyCount} أرض فاضية و${totalSeeds} بذرة — ازرع في تبويب المزرعة 🌾`
    : totalCatfood > 0 && feedLeft > 0 ? `👇 خطوتك الجاية: أطعم ${state.name} من طعام القطط اللي أنتجته ${FOODS[selectedFood].icon}`
    : deliverable ? `👇 خطوتك الجاية: طلب ${deliverable.customer} جاهز للتسليم في السوق ${deliverable.icon}`
    : emptyCount > 0 ? '👇 خطوتك الجاية: اعمل مهمة من تبويب المهام عشان تكسب بذور وعملات 🎯'
    : `🌱 محاصيلك بتكبر — مهام وطلبات جديدة بعد ${countdown}، وارجع وقت الحصاد`;

  const statRows = [
    { icon: '🍽️', label: 'الشبع', value: state.stats.full },
    { icon: '😻', label: 'السعادة', value: state.stats.happy },
    { icon: '⚡', label: 'الطاقة', value: state.stats.energy },
    { icon: '🫧', label: 'النظافة', value: state.stats.clean },
  ];

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <h1>🐱🌾 قطة سفرة والمزرعة</h1>
        <p className={styles.subtitle}>ازرع واحصد وحوّل المحصول طعامًا لقطتك لحد 100%</p>
      </div>

      <div className={styles.hud} aria-label="موارد اللعبة">
        <span className={styles.hudItem}>🪙 <b dir="ltr">{state.coins}</b><small>عملات</small></span>
        <span className={styles.hudItem}>🌱 <b dir="ltr">{totalSeeds}</b><small>بذور</small></span>
        <span className={styles.hudItem}>🐟 <b dir="ltr">{totalCatfood}</b><small>طعام قطة</small></span>
        <span className={styles.hudItem}>🧪 <b dir="ltr">{state.fertilizer}</b><small>سماد</small></span>
        <span className={styles.hudItem}>🔥 <b dir="ltr">{state.streak}</b><small>سلسلة أيام</small></span>
        <span className={styles.hudItem}>🌾 <b dir="ltr">{lvl}</b><small>مستوى المزرعة</small></span>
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
          <span>💗 <b>{helpFrom}</b> بعتلك مساعدة لمزرعتك: +30 🪙 وبذور وسماد ليك وليه</span>
          <button type="button" className={styles.taskClaim} onClick={claimHelp}>استلم المساعدة</button>
        </div>
      )}

      <div className={styles.progressBox}>
        <div className={styles.progressTop}>
          <span>تقدم {state.name} الشهري · {stage.label} · مستوى قطة {catLevel}</span>
          <b dir="ltr">{state.progress.toFixed(2)}%</b>
        </div>
        <div className={styles.progressTrack} aria-label={`التقدم ${state.progress.toFixed(1)} بالمئة`}>
          <div className={styles.progressFill} style={{ width: `${state.progress}%` }} />
          {BOXES.map((b) => <i key={b.at} style={{ insetInlineStart: `${b.at}%` }} title={`${b.at}%`} />)}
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
          إطعام محسوب اليوم:{' '}
          <b dir="ltr">{feedUsed}/{FEED_DAILY_CAP}</b> · مهام وطلبات الغد بعد <b dir="ltr">{countdown}</b>
        </p>
      </div>

      <div className={styles.room}>
        {use3d ? (
          <CatScene3D mood={mood} progress={state.progress} equippedItems={state.equippedItems}
            onTap={() => care(CARE[3])} onFallback={() => setUse3d(false)} />
        ) : (
          <>
            <div className={styles.window} aria-hidden><span>🌙</span></div>
            <div className={styles.shelf} aria-hidden>🧳 📸 🌍</div>
            <div className={styles.rug} aria-hidden />
            <button type="button" className={styles.catBtn} onClick={() => care(CARE[3])} aria-label={`مداعبة ${state.name}`}>
              <CatSvg mood={mood} progress={state.progress} sad={sad && mood === 'idle'} equippedItems={state.equippedItems} />
            </button>
          </>
        )}
        {floaters.map((f) => (
          <span key={f.id} className={`${styles.floater} ${f.big ? styles.floaterBig : ''}`}
            style={{ insetInlineStart: `${f.x}%` }} aria-hidden>{f.text}</span>
        ))}
        {mood === 'sleep' && <span className={styles.zzz} aria-hidden>💤</span>}
        <p className={styles.catName}>{state.name} {sad && mood === 'idle' ? '🥺 محتاجة اهتمام' : '😻'}</p>
        {use3d && <p className={styles.dragHint}>اسحب للتدوير · اضغط على القطة للمداعبة</p>}
      </div>

      <section className={styles.wardrobe} aria-label="إكسسوارات القطة">
        <div className={styles.wardrobeHead}>
          <h2>🛍️ إكسسوارات {state.name}</h2>
          <span>{equippedItems.length
            ? `لابسة دلوقتي: ${equippedItems.map((item) => `${item.icon} ${item.label}`).join(' · ')}`
            : 'مش لابسة إكسسوارات دلوقتي'}</span>
        </div>
        <p className={styles.muted}>دوس على الإكسسوار عشان يتلبس على القطة على طول، ودوس عليه تاني عشان يتقلع. شكلية بس — ما بتزوّدش التقدم ولا فرص الفوز.</p>
        <div className={styles.accessoryGrid}>
          {SHOP.map((item) => {
            const owned = state.accessories.includes(item.id);
            const on = state.equippedItems.includes(item.id);
            const afford = state.coins >= item.coins;
            const action = on ? 'اقلعيها' : owned ? 'البسيها' : afford ? `اشتري والبسيها بـ${item.coins} عملة` : `سعرها ${item.coins} عملة وعملاتك مش كفاية`;
            return (
              <button key={item.id} type="button" aria-pressed={on}
                aria-label={`${item.label}: ${action}. ${item.place}`}
                className={`${styles.accessoryBtn} ${on ? styles.accessoryOn : ''} ${owned && !on ? styles.accessoryOwned : ''} ${!owned && !afford ? styles.accessoryCantAfford : ''}`}
                onClick={() => buyOrEquip(item)}>
                <span className={styles.accessoryIcon} aria-hidden>{item.icon}</span>
                <b>{item.label}</b>
                <small>{item.place}</small>
                <span className={styles.accessoryStatus}>
                  {on ? '✓ لابساها — دوس للخلع' : owned ? 'عندك — دوس للبس' : afford ? `اشتري والبسيها · ${item.coins} 🪙` : `${item.coins} 🪙 · ناقصك ${item.coins - state.coins}`}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className={styles.foodPick} role="group" aria-label="اختيار نوع طعام القطة">
        {FOOD_IDS.map((f) => (
          <button key={f} type="button" aria-pressed={selectedFood === f}
            className={`${styles.foodChip} ${selectedFood === f ? styles.foodChipOn : ''}`}
            onClick={() => setSelectedFood(f)}>
            {FOODS[f].icon} {FOODS[f].label}
            <small>عندك {state.catfood[f]} · قوة x{FOODS[f].value} · محسوب {state.feedToday[f]}/{FOODS[f].dailyCap}</small>
          </button>
        ))}
      </div>
      <div className={styles.feedRow}>
        <button type="button" className={styles.feedMain} onClick={() => feed(1)}
          aria-label={`إطعام ${FOODS[selectedFood].label} مرة، باقي محسوب اليوم ${feedLeft}`}>
          {FOODS[selectedFood].icon} إطعام <small>باقي اليوم {feedLeft}/{FEED_DAILY_CAP}</small>
        </button>
        <button type="button" className={styles.feedMulti} onClick={() => feed(5)} aria-label="إطعام خمس مرات">
          x5<small>{FOODS[selectedFood].icon} خمس وجبات</small>
        </button>
        <button type="button" className={styles.feedMulti} onClick={() => { setTab('farm'); }} aria-label="الذهاب للمزرعة">
          🌾<small>المزرعة</small>
        </button>
      </div>

      <p className={styles.nextAction} role="status">{nextAction}</p>
      {msg && <p className={styles.msg} role="status">{msg}</p>}

      <div className={styles.actions4}>
        {CARE.map((a) => {
          const left = Math.max(0, a.dailyCap - state.careToday[a.id]);
          return (
            <button key={a.id} type="button" className={styles.actionBtn} onClick={() => care(a)}
              aria-label={`${a.label} — باقي محسوب اليوم ${left}`}>
              <span className={styles.actionIcon}>{a.icon}</span>
              <span>{a.label}</span>
              <small dir="ltr">{left}/{a.dailyCap}</small>
            </button>
          );
        })}
      </div>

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
          ['farm', '🌾 المزرعة'],
          ['tasks', '🎯 المهام'],
          ['market', '🏭 الإنتاج والسوق'],
          ['friends', '💗 الأصدقاء'],
          ['rules', '📜 القواعد'],
        ] as [Tab, string][]).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id}
            className={`${styles.tabBtn} ${tab === id ? styles.tabActive : ''}`}
            onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>

      {tab === 'farm' && (
        <>
          <section className={styles.card}>
            <h2>🌾 مزرعتك — مستوى {lvl} · {state.plotsUnlocked} قطعة أرض</h2>
            <p className={styles.muted}>
              خبرة المزرعة <b dir="ltr">{state.farmXp}</b>
              {nextLvlXp ? <> · المستوى الجاي عند <b dir="ltr">{nextLvlXp}</b></> : ' · أعلى مستوى 🏆'}
              {' '}· اختر بذرة ثم اضغط أرض فاضية، واسقي عشان النمو يبدأ.
            </p>
            <div className={styles.seedPick} role="group" aria-label="اختيار البذرة">
              {CROP_IDS.map((c) => {
                const crop = CROPS[c];
                const locked = lvl < crop.levelReq;
                return (
                  <button key={c} type="button" aria-pressed={selectedSeed === c}
                    className={`${styles.seedChip} ${selectedSeed === c ? styles.seedChipOn : ''} ${locked ? styles.seedLocked : ''}`}
                    onClick={() => setSelectedSeed(c)}>
                    {crop.icon} {crop.label}
                    <small>{locked ? `🔒 مستوى ${crop.levelReq}` : `بذورك ${state.seeds[c]} · ${fmtTime(crop.growMin * 60_000)} · حصاد ${crop.yield}`}</small>
                  </button>
                );
              })}
            </div>
            {readyCount > 0 && (
              <button type="button" className={styles.harvestAll} onClick={harvestAll}>
                🧺 احصد الكل ({readyCount} جاهز)
              </button>
            )}
            <div className={styles.farmGrid}>
              {state.plots.map((plot, i) => {
                if (i >= state.plotsUnlocked) {
                  const req = PLOT_UNLOCKS[i - 6];
                  const isNext = i === state.plotsUnlocked;
                  return (
                    <div key={i} className={`${styles.plot} ${styles.plotLocked}`}>
                      <span className={styles.plotIcon}>🔒</span>
                      <b>أرض جديدة</b>
                      <small>مستوى مزرعة {req.level} · {req.coins} 🪙</small>
                      {isNext && (
                        <button type="button" className={styles.plotBtn} onClick={unlockPlot}>وسّع الأرض</button>
                      )}
                    </div>
                  );
                }
                if (!plot) {
                  return (
                    <button key={i} type="button" className={`${styles.plot} ${styles.plotEmpty}`}
                      onClick={() => plant(i)}
                      aria-label={`ازرع ${CROPS[selectedSeed].label} في قطعة ${i + 1}`}>
                      <span className={styles.plotIcon}>🟫</span>
                      <b>أرض فاضية</b>
                      <small>ازرع {CROPS[selectedSeed].icon} {CROPS[selectedSeed].label} (بذورك {state.seeds[selectedSeed]})</small>
                    </button>
                  );
                }
                const crop = CROPS[plot.crop];
                const st = plotStatus(plot);
                const stageIcon = !plot.wateredAt ? '🌰' : st.ready ? crop.icon : st.pct < 35 ? '🌱' : st.pct < 70 ? '🌿' : '🪴';
                return (
                  <div key={i} className={`${styles.plot} ${st.ready ? styles.plotReady : ''}`}>
                    <span className={styles.plotIcon}>{stageIcon}</span>
                    <b>{crop.icon} {crop.label}</b>
                    {!plot.wateredAt ? (
                      <>
                        <small>مزروعة ومستنية المية</small>
                        <button type="button" className={styles.plotBtn} onClick={() => water(i)}>💧 اسقي</button>
                      </>
                    ) : st.ready ? (
                      <>
                        <small>جاهزة للحصاد 🎉</small>
                        <button type="button" className={`${styles.plotBtn} ${styles.plotBtnHarvest}`} onClick={() => harvest(i)}>🧺 احصد</button>
                      </>
                    ) : (
                      <>
                        <div className={styles.plotTrack}><div className={styles.plotFill} style={{ width: `${st.pct}%` }} /></div>
                        <small>باقي {fmtTime(plot.readyAt - now)}{plot.fertilized ? ' · مسمّدة 🧪' : ''}</small>
                        <span className={styles.plotBtns}>
                          {!plot.fertilized && (
                            <button type="button" className={styles.plotBtn} onClick={() => fertilize(i)}>🧪 سمّد ({state.fertilizer})</button>
                          )}
                          {st.weed && <button type="button" className={styles.plotBtn} onClick={() => clearPlot(i, 'weed')}>🌿 شيل الأعشاب</button>}
                          {st.pest && <button type="button" className={styles.plotBtn} onClick={() => clearPlot(i, 'pest')}>🐛 اطرد الآفات</button>}
                        </span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            <p className={styles.muted}>
              الأعشاب والآفات لو اتسابت تنقّص الحصاد. السماد يسرّع النمو 25%. المحاصيل الأطول وقتًا
              محصولها أكبر ووصفاتها أقوى.
            </p>
          </section>

          <section className={styles.card}>
            <h2>🛒 متجر البذور</h2>
            <div className={styles.shopGrid}>
              {CROP_IDS.map((c) => {
                const crop = CROPS[c];
                const locked = lvl < crop.levelReq;
                return (
                  <div key={c} className={styles.shopItem}>
                    <span>{crop.icon} <b>{crop.label}</b></span>
                    <small>بذورك {state.seeds[c]} · نمو {fmtTime(crop.growMin * 60_000)} · حصاد {crop.yield}</small>
                    <button type="button" className={styles.taskClaim} disabled={locked} onClick={() => buySeed(c)}>
                      {locked ? `🔒 مستوى ${crop.levelReq}` : `اشتري بذرة · ${crop.seedCost} 🪙`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {tab === 'tasks' && (
        <>
          <section className={styles.card}>
            <h2>🎁 صناديق المراحل</h2>
            <div className={styles.boxRow}>
              {BOXES.map((b) => {
                const claimed = state.boxesClaimed.includes(b.at);
                const ready = state.progress >= b.at && !claimed;
                return (
                  <button key={b.at} type="button" disabled={!ready} onClick={() => claimBox(b)}
                    className={`${styles.boxBtn} ${ready ? styles.boxReady : ''}`}
                    aria-label={`${b.label} عند ${b.at} بالمئة${claimed ? ' — اتفتح' : ready ? ' — جاهز للفتح' : ''}`}>
                    <span>{claimed ? '✅' : '🎁'}</span>
                    <b dir="ltr">{b.at}%</b>
                    <small>+{b.coins} 🪙 · بذور وسماد وطعام</small>
                  </button>
                );
              })}
            </div>
          </section>

          <section className={styles.card}>
            <h2>🎯 مهام اليوم — بذور وعملات وسماد لمزرعتك</h2>
            <p className={styles.muted}>
              أنجزت <b dir="ltr">{state.tasksToday.length}/{TASKS.length}</b> مهام ·
              مهام جديدة بعد <b dir="ltr">{countdown}</b>
            </p>
            <div className={styles.streakRow} aria-label="مكافآت سلسلة الحضور">
              {STREAK_COINS.map((r, i) => (
                <span key={i} className={`${styles.streakDay} ${state.streak > i ? styles.streakOn : ''}`}>
                  يوم {i + 1}<b>+{r} 🪙</b>
                </span>
              ))}
            </div>
            {TASKS.map((t) => {
              const claimed = state.tasksToday.includes(t.id);
              const verified = verifiedTasks.includes(t.id);
              const coins = t.id === 'checkin' ? STREAK_COINS[Math.min(state.streak, 6)] : t.coins;
              return (
                <div key={t.id} className={styles.taskRow}>
                  <span>
                    {t.icon} {t.label} <b>{rewardText(t, coins)}</b>
                    {t.note && <small className={styles.taskNote}> {t.note}</small>}
                    <small className={styles.taskNote}>
                      {claimed ? ' ✓ اتستلمت النهاردة'
                        : verified ? ' ✅ اتعملت! دوس استلم'
                        : ` 🔒 لسه ما اتعملتش — ${t.verify}`}
                    </small>
                  </span>
                  <span className={styles.taskBtns}>
                    {!claimed && t.id !== 'checkin' && <Link href={t.href} className={styles.taskGo}>اعملها</Link>}
                    <button
                      type="button"
                      disabled={claimed || !verified}
                      title={!claimed && !verified ? `اعمل المهمة الأول: ${t.verify}` : undefined}
                      onClick={() => claimTask(t)}
                      className={styles.taskClaim}
                    >
                      {claimed ? '✓ اتستلمت' : verified ? 'استلم' : '🔒 استلم'}
                    </button>
                  </span>
                </div>
              );
            })}
            <p className={styles.muted}>الدخول مجاني، ومفيش شراء بفلوس حقيقية يزوّد فرص الفوز.</p>
          </section>
        </>
      )}

      {tab === 'market' && (
        <>
          <section className={styles.card}>
            <h2>🏭 الإنتاج — حوّل المحصول طعام قطة</h2>
            {RECIPES.map((r) => {
              const can = Object.entries(r.inputs).every(([c, q]) => state.warehouse[c as CropId] >= (q ?? 0));
              return (
                <div key={r.id} className={styles.taskRow}>
                  <span>
                    {r.icon} <b>{r.label}</b> <small>({r.place})</small>
                    <small className={styles.taskNote}>
                      {' '}يحتاج {Object.entries(r.inputs).map(([c, q]) =>
                        `${q} ${CROPS[c as CropId].icon} (عندك ${state.warehouse[c as CropId]})`).join(' + ')}
                      {' '}← ينتج {r.qty} {FOODS[r.output].icon} قوة x{FOODS[r.output].value}
                    </small>
                  </span>
                  <button type="button" className={styles.taskClaim} disabled={!can} onClick={() => craft(r)}>
                    أنتج
                  </button>
                </div>
              );
            })}
          </section>

          <section className={styles.card}>
            <h2>🧺 مخزن المحاصيل</h2>
            <div className={styles.shopGrid}>
              {CROP_IDS.map((c) => (
                <div key={c} className={styles.shopItem}>
                  <span>{CROPS[c].icon} <b>{CROPS[c].label}</b></span>
                  <small>في المخزن {state.warehouse[c]} · بيع الواحدة {CROPS[c].sell} 🪙</small>
                  <button type="button" className={styles.taskClaim} disabled={state.warehouse[c] <= 0} onClick={() => sellCrop(c)}>
                    بيع واحدة
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className={styles.card}>
            <h2>📋 طلبات السوق النهاردة</h2>
            <p className={styles.muted}>طلبات جديدة كل يوم بعد <b dir="ltr">{countdown}</b> — التسليم يكسب عملات وسماد وخبرة.</p>
            {todaysOrders.map((o) => {
              const done = state.ordersDoneToday.includes(o.id);
              const have = o.wantCrop ? state.warehouse[o.wantCrop] : o.wantFood ? state.catfood[o.wantFood] : 0;
              const wantLabel = o.wantCrop
                ? `${o.qty} ${CROPS[o.wantCrop].icon} ${CROPS[o.wantCrop].label}`
                : `${o.qty} ${FOODS[o.wantFood as FoodId].icon} ${FOODS[o.wantFood as FoodId].label}`;
              return (
                <div key={o.id} className={styles.taskRow}>
                  <span>
                    {o.icon} <b>{o.customer}</b> عايز {wantLabel}
                    <small className={styles.taskNote}> عندك {have}/{o.qty} · المقابل +{o.coins} 🪙 +{o.fertilizer} 🧪</small>
                  </span>
                  <button type="button" className={styles.taskClaim} disabled={done || have < o.qty} onClick={() => deliverOrder(o)}>
                    {done ? '✓ اتسلّم' : 'سلّم الطلب'}
                  </button>
                </div>
              );
            })}
          </section>

        </>
      )}

      {tab === 'friends' && (
        <>
          <section className={styles.card}>
            <h2>💗 ساعد صديق واكسبوا إنتوا الاتنين</h2>
            <p className={styles.muted}>
              ابعت رابط دعوتك: صديقك يفتحه ويستلم عملات وبذور وسماد لمزرعته، وإنت تكسب زيهم
              لمزرعتك. مساعدات وصلتك: <b dir="ltr">{state.helpsReceived}</b>
            </p>
            <div className={styles.inviteRow}>
              <input readOnly value={inviteUrl} dir="ltr" aria-label="رابط الدعوة الشخصي" onFocus={(e) => e.target.select()} />
              <button type="button" className={styles.taskClaim} onClick={copyInvite}>
                {copied ? '✓ اتنسخ' : 'نسخ الرابط'}
              </button>
            </div>
            <div className={styles.shareRow}>
              <a className={styles.shareBtn} href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer">
                📱 مشاركة واتساب
              </a>
              <a className={styles.shareBtn} href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(inviteUrl)}`} target="_blank" rel="noreferrer">
                📘 مشاركة فيسبوك
              </a>
            </div>
          </section>

          <section className={styles.card}>
            <h2>🏅 لوحة الموسم</h2>
            <div className={styles.taskRow}>
              <span>🐱 {state.name} (قطتك) · {stage.label} · مزرعة مستوى {lvl}</span>
              <b dir="ltr">{state.progress.toFixed(2)}%</b>
            </div>
            <p className={styles.muted}>كل لاعب يوصل بقطته 100% خلال الشهر يكسب جائزته — المنافسة مع نفسك والشهر، مش ضد حد.</p>
          </section>

          <section className={styles.card}>
            <h2>🐾 قطتك وإعداداتك</h2>
            <label className={styles.nameRow}>
              اسم القطة
              <input value={state.name} maxLength={16}
                onChange={(e) => save({ ...state, name: e.target.value || 'لولو' })} aria-label="اسم القطة" />
            </label>
            <label className={styles.nameRow}>
              تذكير يومي بالمهام والحصاد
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
              قطتك بتكبر وتتزيّن كل ما تقدمك يزيد، لحد التاج عند 100% 👑
              ولو غبت يومين أو أكتر هتلاقي مكافأة رجوع من غير عقاب.
            </p>
          </section>
        </>
      )}

      {tab === 'rules' && (
        <section className={styles.card}>
          <h2>📜 قواعد الموسم</h2>
          <ul className={styles.rules}>
            <li>اعمل مهام سفرة اليومية واكسب بذور وعملات وسماد، وازرع أرضك واسقي وسمّد وشيل الأعشاب والآفات لحد الحصاد.</li>
            <li>حوّل المحصول في المطحنة والمطبخ لطعام قطة، وسلّم طلبات السوق عشان تكسب عملات وتوسّع مزرعتك وتفتح محاصيل أقوى.</li>
            <li>أطعم قطتك واعتني بيها كل يوم عشان تقدمها الشهري يزيد. الوجبات الأقوى تقدّمها أسرع.</li>
            <li>العب كل يوم واجمع وطوّر قطتك، واوصل 100% خلال الشهر واكسب جائزتك.</li>
            <li><b>كل من يوصل 100% خلال الشهر يكسب — من غير سقف لعدد الفائزين.</b></li>
            <li>الجائزة عشوائية وتتحدد لكل مستخدم لحظة بداية اللعبة (5,000 جنيه أو آيفون أو رحلة سفر مدفوعة)، وتظهر من البداية وتثبت طول الشهر.</li>
            <li>الدخول مجاني، ومفيش شراء بفلوس حقيقية يزوّد فرص الفوز. حساب واحد لكل شخص، والغش يلغي الفوز.</li>
          </ul>
        </section>
      )}
    </div>
  );
}
