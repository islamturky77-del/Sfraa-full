export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getServerClient } from '@/lib/supabase';
import {
  getProfileTaskConfig,
  isMissingTableError,
  normalizeFacebookName,
  parseMetaCommentEvents,
  verifyMetaSignature,
  type MetaCommentEvent,
} from '@/lib/profileTasks';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get('hub.mode');
  const token = url.searchParams.get('hub.verify_token');
  const challenge = url.searchParams.get('hub.challenge');
  const expected = process.env.META_WEBHOOK_VERIFY_TOKEN;
  if (mode === 'subscribe' && expected && token === expected && challenge) {
    return new Response(challenge, { status: 200, headers: { 'Content-Type': 'text/plain' } });
  }
  return new Response('Forbidden', { status: 403 });
}

async function processEvent(event: MetaCommentEvent) {
  const cfg = getProfileTaskConfig();
  const db = getServerClient();

  const inserted = await db.from('facebook_comment_events').insert({
    comment_id: event.commentId,
    page_id: event.pageId,
    post_id: event.postId,
    actor_id: event.actorId,
    actor_name: event.actorName || null,
    verb: event.verb,
    message: event.message,
    event_created_at: event.createdTime ? new Date(event.createdTime * 1000).toISOString() : null,
    payload: event.raw,
  }).select('id').maybeSingle();

  // Duplicate webhook delivery: comment_id is unique, so this is idempotent.
  if (inserted.error) {
    if (isMissingTableError(inserted.error)) return { setup_required: true };
    return { duplicate: true };
  }
  const eventRowId = inserted.data?.id;

  if (event.verb !== 'add') {
    await db.from('facebook_comment_events').update({ processed_at: new Date().toISOString() }).eq('id', eventRowId);
    return { ignored: 'verb' };
  }
  if (cfg.pageId && event.pageId !== cfg.pageId) return { ignored: 'page' };
  if (cfg.targetPostId && event.postId !== cfg.targetPostId) return { ignored: 'post' };

  const taskRes = await db.from('profile_tasks').select('*').eq('task_key', cfg.key).maybeSingle();
  if (!taskRes.data) return { ignored: 'task_missing' };
  const task = taskRes.data;

  const pendingRes = await db.from('profile_task_completions')
    .select('*')
    .eq('task_id', task.id)
    .eq('status', 'pending')
    .is('facebook_comment_id', null);
  const pending = pendingRes.data || [];
  const actorName = normalizeFacebookName(event.actorName);
  const matches = pending.filter((c: Record<string, unknown>) => {
    const claim = String(c.facebook_actor_claim || '');
    const nameClaim = normalizeFacebookName(String(c.facebook_name_claim || ''));
    const postOk = !c.target_post_id || c.target_post_id === event.postId;
    return postOk && (claim === event.actorId || (actorName && nameClaim === actorName));
  });

  // Exact actor-id claim wins. Name-only matching must be unambiguous.
  const exact = matches.filter((c: Record<string, unknown>) => c.facebook_actor_claim === event.actorId);
  const chosen = exact.length === 1 ? exact[0] : matches.length === 1 ? matches[0] : null;
  if (!chosen) {
    await db.from('facebook_comment_events').update({ processed_at: new Date().toISOString() }).eq('id', eventRowId);
    return { matched: false, ambiguous: matches.length > 1 };
  }

  const verifiedAt = new Date();
  const availableAt = new Date(verifiedAt.getTime() + cfg.rewardDelayHours * 60 * 60 * 1000);
  const updated = await db.from('profile_task_completions').update({
    status: 'verified',
    facebook_actor_id: event.actorId,
    facebook_actor_name: event.actorName || null,
    facebook_comment_id: event.commentId,
    target_post_id: event.postId,
    verified_at: verifiedAt.toISOString(),
    reward_available_at: availableAt.toISOString(),
    rejection_reason: null,
    updated_at: verifiedAt.toISOString(),
  }).eq('id', chosen.id).eq('status', 'pending').select('*').maybeSingle();

  if (updated.error || !updated.data) return { matched: false, conflict: true };
  await db.from('facebook_comment_events').update({
    matched_completion_id: chosen.id,
    processed_at: new Date().toISOString(),
  }).eq('id', eventRowId);
  await db.from('profile_task_audit_log').insert({
    completion_id: chosen.id,
    user_id: chosen.user_id,
    action: 'comment_verified',
    details: { comment_id: event.commentId, post_id: event.postId, actor_id: event.actorId, reward_available_at: availableAt.toISOString() },
  });
  await db.from('notifications').insert({
    user_id: chosen.user_id,
    kind: 'profile_task_verified',
    title: 'تم التحقق من مهمة Islam Turky',
    body: `تعليقك وصل وتم التحقق. نقاطك هتتضاف بعد ${cfg.rewardDelayHours} ساعة للمراجعة ضد الإلغاء والغش.`,
  }).then(() => undefined, () => undefined);
  return { matched: true };
}

export async function POST(req: Request) {
  const raw = await req.text();
  const secret = process.env.META_APP_SECRET || '';
  if (!secret || !verifyMetaSignature(raw, req.headers.get('x-hub-signature-256'), secret)) {
    return new Response('Invalid signature', { status: 401 });
  }
  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { return new Response('Bad JSON', { status: 400 }); }
  const events = parseMetaCommentEvents(payload);
  const results = [];
  for (const event of events) results.push(await processEvent(event));
  return Response.json({ ok: true, received: events.length, results });
}
