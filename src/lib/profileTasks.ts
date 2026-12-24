import { createHmac, timingSafeEqual } from 'node:crypto';

export const ISLAM_TURKY_TASK_KEY = 'islam_turky_follow_comment';
export const DEFAULT_PAGE_URL = 'https://www.facebook.com/Islamturkyn';

export type ProfileTaskStatus = 'not_started' | 'pending' | 'verified' | 'rejected';

export interface ProfileTaskConfig {
  key: string;
  title: string;
  description: string;
  rewardPoints: number;
  pageUrl: string;
  videoUrl: string;
  targetPostId: string | null;
  pageId: string | null;
  rewardDelayHours: number;
  webhookConfigured: boolean;
}

function positiveInt(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export function getProfileTaskConfig(): ProfileTaskConfig {
  const pageUrl = process.env.ISLAM_TURKY_FACEBOOK_PAGE_URL || DEFAULT_PAGE_URL;
  return {
    key: ISLAM_TURKY_TASK_KEY,
    title: 'تابع صفحة Islam Turky وعلّق على فيديو اليوم',
    description: 'افتح فيديو اليوم، تابع الصفحة، واكتب تعليقًا حقيقيًا. التحقق يتم تلقائيًا عندما يصل تعليقك من فيسبوك.',
    rewardPoints: positiveInt(process.env.ISLAM_TURKY_TASK_REWARD_POINTS, 50),
    pageUrl,
    videoUrl: process.env.ISLAM_TURKY_DAILY_VIDEO_URL || pageUrl,
    targetPostId: process.env.ISLAM_TURKY_DAILY_POST_ID || null,
    pageId: process.env.META_PAGE_ID || null,
    rewardDelayHours: positiveInt(process.env.PROFILE_TASK_REWARD_DELAY_HOURS, 48),
    webhookConfigured: Boolean(process.env.META_WEBHOOK_VERIFY_TOKEN && process.env.META_APP_SECRET),
  };
}

export function normalizeFacebookName(value: string): string {
  return value
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/\s+/g, ' ');
}

export function extractFacebookActorClaim(input: string): string {
  const value = input.trim();
  if (!value) return '';
  try {
    const url = new URL(value);
    const id = url.searchParams.get('id');
    if (id) return id.trim();
    const parts = url.pathname.split('/').filter(Boolean);
    return decodeURIComponent(parts[parts.length - 1] || value).trim();
  } catch {
    return value.replace(/^@/, '').trim();
  }
}

export function verifyMetaSignature(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature || !secret) return false;
  const expected = `sha256=${createHmac('sha256', secret).update(rawBody).digest('hex')}`;
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export interface MetaCommentEvent {
  pageId: string;
  postId: string;
  commentId: string;
  actorId: string;
  actorName: string;
  verb: string;
  message: string | null;
  createdTime: number | null;
  raw: Record<string, unknown>;
}

export function parseMetaCommentEvents(payload: unknown): MetaCommentEvent[] {
  if (!payload || typeof payload !== 'object') return [];
  const root = payload as Record<string, unknown>;
  if (root.object !== 'page' || !Array.isArray(root.entry)) return [];
  const events: MetaCommentEvent[] = [];
  for (const entryValue of root.entry) {
    if (!entryValue || typeof entryValue !== 'object') continue;
    const entry = entryValue as Record<string, unknown>;
    const pageId = String(entry.id || '');
    if (!Array.isArray(entry.changes)) continue;
    for (const changeValue of entry.changes) {
      if (!changeValue || typeof changeValue !== 'object') continue;
      const change = changeValue as Record<string, unknown>;
      if (change.field !== 'feed' || !change.value || typeof change.value !== 'object') continue;
      const value = change.value as Record<string, unknown>;
      if (value.item !== 'comment') continue;
      const from = value.from && typeof value.from === 'object' ? value.from as Record<string, unknown> : {};
      const commentId = String(value.comment_id || '');
      const postId = String(value.post_id || value.parent_id || '');
      const actorId = String(from.id || '');
      if (!pageId || !commentId || !postId || !actorId) continue;
      events.push({
        pageId,
        postId,
        commentId,
        actorId,
        actorName: String(from.name || ''),
        verb: String(value.verb || 'add'),
        message: typeof value.message === 'string' ? value.message : null,
        createdTime: typeof value.created_time === 'number' ? value.created_time : null,
        raw: value,
      });
    }
  }
  return events;
}

export function isMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return error.code === '42P01' || error.code === 'PGRST205' || /does not exist|schema cache|Could not find the table/i.test(error.message || '');
}
