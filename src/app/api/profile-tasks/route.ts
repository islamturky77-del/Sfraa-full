export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { getSessionUser } from '@/lib/auth';
import { getServerClient } from '@/lib/supabase';
import { PROFILE_TASKS, taskByKey, type ProfileTaskDef } from '@/lib/profileTaskCatalog';
import {
  extractFacebookActorClaim,
  getProfileTaskConfig,
  isMissingTableError,
} from '@/lib/profileTasks';

type Db = ReturnType<typeof getServerClient>;
type Row = Record<string, any>;

function seasonKey(d=new Date()): string { return d.toISOString().slice(0,7); }
function periodKey(def: ProfileTaskDef): string {
  if (def.period !== 'weekly') return seasonKey();
  const d = new Date();
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

async function rows(db: Db, table: string, select: string, build: (q: any) => any): Promise<Row[]> {
  try {
    const q = build(db.from(table).select(select));
    const { data, error } = await q;
    return error ? [] : ((data || []) as Row[]);
  } catch { return []; }
}
const uniq = (xs: unknown[]) => new Set(xs.filter(Boolean).map(String)).size;
const inSeason=(v:unknown)=>String(v||'').slice(0,7)===seasonKey();

async function computeProgress(db: Db, me: Row): Promise<Record<string, number>> {
  const uid = me.id;
  const [referrals, myExps, comments, ratings, follows, pollVotes, polls, views, games, plans, phraseVotes, checkins, groupTrips, bookings, reelWatch] = await Promise.all([
    rows(db,'referrals','referred_id,created_at',q=>q.eq('referrer_id',uid)),
    rows(db,'experiences','id,country_code,title,body,tip,avoid,economy_total,cover_image_url,images,title_en,body_en,created_at',q=>q.eq('author_id',uid)),
    rows(db,'comments','id,created_at',q=>q.eq('author_id',uid)),
    rows(db,'ratings','id,created_at',q=>q.eq('user_id',uid)),
    rows(db,'follows','following_id,created_at',q=>q.eq('follower_id',uid)),
    rows(db,'poll_votes','poll_id,created_at',q=>q.eq('user_id',uid)),
    rows(db,'polls','id,created_at',q=>q.eq('author_id',uid)),
    rows(db,'experience_views','experience_id,created_at',q=>q.eq('viewer_id',uid)),
    rows(db,'game_plays','correct,played_on',q=>q.eq('user_id',uid)),
    rows(db,'trip_plans','id,created_at',q=>q.eq('user_id',uid)),
    rows(db,'phrase_votes','phrase_id,created_at',q=>q.eq('user_id',uid)),
    rows(db,'checkins','checked_on,streak',q=>q.eq('user_id',uid).order('checked_on',{ascending:false}).limit(400)),
    rows(db,'group_trips','id,program',q=>q.limit(300)),
    rows(db,'group_bookings','trip_id,user_id,status',q=>q.limit(1000)),
    rows(db,'points_ledger','reason,created_at,delta',q=>q.eq('user_id',uid).eq('reason','reel_watch').limit(1000)),
  ]);
  const seasonReferrals=referrals.filter(r=>inSeason(r.created_at)); const referredIds = seasonReferrals.map(r=>String(r.referred_id));
  let activeReferred = new Set<string>();
  let referredExpAuthors = new Set<string>();
  let referredUsers: Row[] = [];
  if (referredIds.length) {
    const [ru, re, rc, rl] = await Promise.all([
      rows(db,'users','id,nationality',q=>q.in('id',referredIds)),
      rows(db,'experiences','author_id,created_at',q=>q.in('author_id',referredIds)),
      rows(db,'comments','author_id,created_at',q=>q.in('author_id',referredIds)),
      rows(db,'likes','user_id,created_at',q=>q.in('user_id',referredIds)),
    ]);
    referredUsers = ru;
    re.filter(r=>inSeason(r.created_at)).forEach(r=>{activeReferred.add(String(r.author_id)); referredExpAuthors.add(String(r.author_id));});
    rc.filter(r=>inSeason(r.created_at)).forEach(r=>activeReferred.add(String(r.author_id)));
    rl.filter(r=>inSeason(r.created_at)).forEach(r=>activeReferred.add(String(r.user_id)));
  }
  const seasonExps=myExps.filter(e=>inSeason(e.created_at)); const seasonComments=comments.filter(c=>inSeason(c.created_at)); const myCountries = new Set(seasonExps.map(e=>String(e.country_code)));
  const newCountryInvite = referredUsers.some(u=>activeReferred.has(String(u.id)) && u.nationality && !myCountries.has(String(u.nationality))) ? 1 : 0;

  let followedCountries = 0;
  if (follows.length) {
    const seasonFollows=follows.filter(f=>inSeason(f.created_at)); const fu = seasonFollows.length?await rows(db,'users','id,nationality',q=>q.in('id',seasonFollows.map(f=>f.following_id))):[];
    followedCountries = uniq(fu.map(u=>u.nationality));
  }
  let viewedCountries = 0;
  if (views.length) {
    const seasonViews=views.filter(v=>inSeason(v.created_at)); const ve = seasonViews.length?await rows(db,'experiences','id,country_code',q=>q.in('id',[...new Set(seasonViews.map(v=>v.experience_id))])):[];
    viewedCountries = uniq(ve.map(e=>e.country_code));
  }
  const completeExp = seasonExps.filter(e => String(e.body||'').length >= 300 && (e.cover_image_url || (Array.isArray(e.images)&&e.images.length)) && (e.tip || e.economy_total)).length;
  const cheapTip = seasonExps.filter(e => e.tip || e.economy_total).length;
  const translated = seasonExps.filter(e => e.title_en || e.body_en).length;
  const mistake = seasonExps.filter(e => e.avoid).length;
  const voteDays = uniq(pollVotes.filter(v=>inSeason(v.created_at)).map(v=>String(v.created_at||'').slice(0,10)));
  const streak = Math.max(0, ...checkins.filter(c=>inSeason(c.checked_on)).map(c=>Math.min(Number(c.streak)||0,31)));
  const weekAgo = Date.now() - 7*86400000;
  const weeklyExp = myExps.filter(e=>new Date(e.created_at).getTime()>=weekAgo).length;
  const weeklyComments = comments.filter(c=>new Date(c.created_at).getTime()>=weekAgo).length;
  const weeklyReferrals = referrals.filter(r=>new Date(r.created_at).getTime()>=weekAgo && activeReferred.has(String(r.referred_id))).length;
  const weekly = Math.min(3,weeklyExp)+Math.min(5,weeklyComments)+Math.min(2,weeklyReferrals);
  const myTrips = groupTrips.filter(t=>t.program?.organizer_id===uid).map(t=>String(t.id));
  const groupInterested = myTrips.length ? Math.max(...myTrips.map(id=>bookings.filter(b=>String(b.trip_id)===id && b.user_id!==uid).length),0) : 0;

  return {
    invite_5_active: activeReferred.size,
    invite_10_active: activeReferred.size,
    friend_first_experience: referredExpAuthors.size,
    team_5: activeReferred.size,
    invite_new_country: newCountryInvite,
    publish_complete_experience: completeExp,
    cheap_tip: cheapTip,
    translate_experience: translated,
    travel_mistake: mistake,
    follow_5_countries_comments: Math.min(followedCountries, seasonComments.length),
    answer_5: seasonComments.length,
    rate_10: ratings.filter(r=>inSeason(r.created_at)).length,
    qa_post: polls.filter(r=>inSeason(r.created_at)).length,
    vote_7_days: voteDays,
    visit_5_countries: viewedCountries,
    guess_country_5: games.filter(g=>g.correct&&inSeason(g.played_on)).length,
    planner_trip: plans.filter(r=>inSeason(r.created_at)).length,
    learn_20_phrases: phraseVotes.filter(r=>inSeason(r.created_at)).length,
    streak_7: streak,
    streak_14: streak,
    weekly_challenge: weekly,
    passport_level: myCountries.size>=5 ? 500 : seasonExps.length*100,
    stamps_10: myCountries.size,
    group_trip_5: groupInterested,
    watch_reels_complete: reelWatch.filter(r=>String(r.created_at||'').slice(0,10)===new Date().toISOString().slice(0,10)).length,
  };
}

async function ensureTasks(db: Db) {
  const cfg = getProfileTaskConfig();
  const payload = PROFILE_TASKS.map(def=>({
    task_key: def.key,
    title: def.title,
    description: def.description,
    reward_points: def.key===cfg.key ? cfg.rewardPoints : def.reward,
    target_url: def.key===cfg.key ? cfg.videoUrl : (def.href || null),
    target_post_id: def.key===cfg.key ? cfg.targetPostId : null,
    category: def.category,
    verification: def.verification,
    target_count: def.target,
    period: def.period,
    is_active: true,
    updated_at: new Date().toISOString(),
  }));
  const { data, error } = await db.from('profile_tasks').upsert(payload,{onConflict:'task_key'}).select('*');
  return { cfg, tasks: (data||[]) as Row[], error };
}

async function maybeGrant(db: Db, completion: Row | null) {
  if (!completion || completion.status !== 'verified' || completion.reward_granted_at) return completion;
  const available = completion.reward_available_at ? new Date(String(completion.reward_available_at)).getTime() : 0;
  if (available > Date.now()) return completion;
  const { data, error } = await db.rpc('grant_profile_task_reward', { p_completion_id: completion.id });
  if (!error && data === true) {
    const refreshed = await db.from('profile_task_completions').select('*').eq('id', completion.id).maybeSingle();
    return refreshed.data || completion;
  }
  return completion;
}

function serialize(def: ProfileTaskDef, progress: number, completion: Row | null, cfg: ReturnType<typeof getProfileTaskConfig>) {
  const status = completion?.status || (progress>0 ? 'pending' : 'not_started');
  return {
    ...def,
    reward: def.key===cfg.key ? cfg.rewardPoints : def.reward,
    href: def.key===cfg.key ? cfg.videoUrl : def.href,
    pageUrl: cfg.pageUrl,
    progress: Math.min(progress, def.target),
    rawProgress: progress,
    status,
    completion: completion ? {
      status: completion.status,
      facebook_name_claim: completion.facebook_name_claim,
      evidence: completion.evidence,
      verified_at: completion.verified_at,
      reward_available_at: completion.reward_available_at,
      reward_granted_at: completion.reward_granted_at,
      rejection_reason: completion.rejection_reason,
    } : null,
  };
}

export async function GET() {
  const cfg = getProfileTaskConfig();
  const me = await getSessionUser();
  if (!me) return Response.json({ ok:false,error:'سجل دخولك أولًا' },{status:401});
  const db = getServerClient();
  const progress = await computeProgress(db, me as unknown as Row).catch(()=>({} as Record<string,number>));
  try {
    const { tasks, error } = await ensureTasks(db);
    if (error || !tasks.length) {
      return Response.json({ ok:true, setup_required:isMissingTableError(error), referral_code:me.referral_code,
        tasks: PROFILE_TASKS.map(def=>serialize(def,progress[def.key]||0,null,cfg)),
        message:'المهام ظاهرة وتقدمك محسوب، لكن حفظ المطالبات محتاج تفعيل جداول قاعدة البيانات.' });
    }
    const byKey = new Map(tasks.map(t=>[String(t.task_key),t]));
    const { data: completions } = await db.from('profile_task_completions').select('*').eq('user_id',me.id);
    const compByTask = new Map<string,Row>();
    for (const c of (completions||[]) as Row[]) {
      const task = tasks.find(t=>t.id===c.task_id);
      if (task && c.period_key===periodKey(taskByKey(String(task.task_key))!)) compByTask.set(String(task.task_key),c);
    }
    const out=[];
    for (const def of PROFILE_TASKS) {
      let completion = compByTask.get(def.key) || null;
      completion = await maybeGrant(db, completion);
      out.push(serialize(def, progress[def.key]||0, completion, cfg));
    }
    const fb = out.find(t=>t.key===cfg.key); const ledger=await Promise.resolve(db.rpc('season_points_balance',{p_user_id:me.id,p_season:seasonKey()})).then(r=>r.error?null:r.data).catch(()=>null);
    return Response.json({ ok:true, setup_required:false, referral_code:me.referral_code, season_key:seasonKey(), season_points:ledger, points_expire:'end_of_month', tasks:out,
      task: cfg, completion: fb?.completion || null, status: fb?.status || 'not_started' });
  } catch {
    return Response.json({ ok:false,error:'تعذر تحميل المهام دلوقتي' },{status:500});
  }
}

export async function POST(req: Request) {
  const me = await getSessionUser();
  if (!me) return Response.json({ ok:false,error:'سجل دخولك أولًا' },{status:401});
  const body = await req.json().catch(()=>({})) as Row;
  const def = taskByKey(String(body.task_key || getProfileTaskConfig().key));
  if (!def) return Response.json({ ok:false,error:'المهمة غير معروفة' },{status:400});
  const db = getServerClient();
  try {
    const { cfg, tasks, error } = await ensureTasks(db);
    if (error || !tasks.length) return Response.json({ ok:false,setup_required:isMissingTableError(error),error:'جداول المهام لسه مش مفعلة في قاعدة البيانات' },{status:503});
    const task = tasks.find(t=>t.task_key===def.key);
    if (!task) return Response.json({ ok:false,error:'المهمة غير مفعلة' },{status:404});
    const pKey = periodKey(def);
    const existingRes = await db.from('profile_task_completions').select('*')
      .eq('user_id',me.id).eq('task_id',task.id).eq('period_key',pKey).maybeSingle();
    const existing = existingRes.data as Row | null;
    if (existing?.status==='verified') {
      const checked = await maybeGrant(db, existing);
      return Response.json({ ok:true,status:'verified',completion:checked });
    }

    let status: 'pending'|'verified' = 'pending';
    let evidence = String(body.evidence || '').trim().slice(0,2000) || null;
    let progressCount = 0;
    if (def.verification==='webhook') {
      const facebookName = String(body.facebook_name || '').trim().slice(0,120);
      if (facebookName.length < 2) return Response.json({ ok:false,error:'اكتب اسمك على فيسبوك زي ما بيظهر في التعليق بالظبط' },{status:400});
      evidence = evidence || facebookName;
    } else if (def.verification==='manual') {
      if (!evidence || evidence.length < 8) return Response.json({ ok:false,error:'حط دليل واضح للمهمة عشان المراجعة' },{status:400});
    } else {
      const progress = await computeProgress(db, me as unknown as Row);
      progressCount = progress[def.key] || 0;
      if (progressCount < def.target) {
        return Response.json({ ok:false,error:`لسه ما كملتش المهمة: ${progressCount}/${def.target}`,progress:progressCount,target:def.target },{status:409});
      }
      status = 'verified';
    }

    const now = new Date();
    const payload: Row = {
      user_id: me.id, task_id: task.id, period_key: pKey, season_key: seasonKey(), status,
      facebook_name_claim: def.verification==='webhook' ? String(body.facebook_name||'').trim().slice(0,120) : null,
      facebook_actor_claim: def.verification==='webhook' ? (extractFacebookActorClaim(String(body.facebook_profile||'')).slice(0,160)||null) : null,
      target_post_id: def.verification==='webhook' ? (cfg.targetPostId || task.target_post_id || null) : null,
      evidence, progress_count: progressCount,
      reward_points: task.reward_points ?? def.reward,
      verified_at: status==='verified' ? now.toISOString() : null,
      reward_available_at: status==='verified' ? new Date(now.getTime()+def.delayHours*3600000).toISOString() : null,
      rejection_reason: null, updated_at: now.toISOString(),
    };
    const saved = existing
      ? await db.from('profile_task_completions').update(payload).eq('id',existing.id).select('*').single()
      : await db.from('profile_task_completions').insert(payload).select('*').single();
    if (saved.error) throw saved.error;
    await db.from('profile_task_audit_log').insert({
      completion_id: saved.data.id, user_id: me.id,
      action: status==='verified' ? 'server_verified' : (def.verification==='manual' ? 'manual_claim_submitted' : 'task_started'),
      details:{ task_key:def.key, verification:def.verification, progress:progressCount, period_key:pKey },
    });
    const checked = await maybeGrant(db, saved.data);
    return Response.json({ ok:true,status:checked?.status||status,completion:checked,video_url:cfg.videoUrl });
  } catch {
    return Response.json({ ok:false,error:'تعذر تنفيذ طلب المهمة دلوقتي' },{status:500});
  }
}
