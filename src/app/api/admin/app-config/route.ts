export const runtime='nodejs'; export const dynamic='force-dynamic';
import { getSessionUser } from '@/lib/auth'; import { getServerClient } from '@/lib/supabase';
export async function GET(){const me=await getSessionUser();if(!me?.is_admin)return Response.json({ok:false,error:'للمشرفين فقط'},{status:403});
 const db=getServerClient();const {data,error}=await db.from('app_config').select('*').order('key');
 if(error)return Response.json({ok:false,error:'جدول الإعدادات غير مفعل'},{status:503});return Response.json({ok:true,config:data||[]});}
export async function POST(req:Request){const me=await getSessionUser();if(!me?.is_admin)return Response.json({ok:false,error:'للمشرفين فقط'},{status:403});
 const b=await req.json().catch(()=>({})) as Record<string,unknown>;
 // Daily Islam Turky video config only; never auto-publish to Facebook.
 const video=String(b.video_url||'').trim().slice(0,500);const post=String(b.post_id||'').trim().slice(0,200);
 if(video&&!/^https:\/\/(www\.)?facebook\.com\//.test(video))return Response.json({ok:false,error:'رابط الفيديو لازم يكون فيسبوك HTTPS'},{status:400});
 const db=getServerClient();const value={video_url:video,post_id:post,page_url:'https://www.facebook.com/Islamturkyn'};
 const {data,error}=await db.from('app_config').upsert({key:'islam_turky_daily_video',value,updated_by:me.id,updated_at:new Date().toISOString()},{onConflict:'key'}).select('*').single();
 if(error)return Response.json({ok:false,error:'تعذر حفظ الإعداد'},{status:503});
 return Response.json({ok:true,config:data,note:'حدّث أيضًا ISLAM_TURKY_DAILY_VIDEO_URL وISLAM_TURKY_DAILY_POST_ID في Vercel حتى يقرأهما الخادم فورًا.'});}
