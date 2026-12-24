export const runtime='nodejs'; export const dynamic='force-dynamic';
import { getSessionUser } from '@/lib/auth';
import { getServerClient } from '@/lib/supabase';

export async function GET(){
  const me=await getSessionUser();
  if(!me?.is_admin) return Response.json({ok:false,error:'للمشرفين فقط'},{status:403});
  const db=getServerClient();
  const {data,error}=await db.from('profile_task_completions')
    .select('*,profile_tasks(task_key,title,category,verification),users(name,username,email)')
    .eq('status','pending').order('created_at',{ascending:true}).limit(200);
  if(error) return Response.json({ok:false,error:'جداول المهام غير مفعلة أو تعذر التحميل'},{status:503});
  return Response.json({ok:true,pending:data||[]});
}
export async function POST(req:Request){
  const me=await getSessionUser();
  if(!me?.is_admin) return Response.json({ok:false,error:'للمشرفين فقط'},{status:403});
  const body=await req.json().catch(()=>({})) as {id?:string;action?:string;reason?:string};
  if(!body.id || !['approve','reject'].includes(String(body.action))) return Response.json({ok:false,error:'طلب غير صالح'},{status:400});
  const db=getServerClient();
  const now=new Date();
  const patch=body.action==='approve'
    ? {status:'verified',verified_at:now.toISOString(),reward_available_at:new Date(now.getTime()+48*3600000).toISOString(),rejection_reason:null,updated_at:now.toISOString()}
    : {status:'rejected',rejection_reason:String(body.reason||'لم يتم إثبات المهمة').slice(0,500),updated_at:now.toISOString()};
  const {data,error}=await db.from('profile_task_completions').update(patch).eq('id',body.id).eq('status','pending').select('*').maybeSingle();
  if(error||!data) return Response.json({ok:false,error:'تعذر تحديث الطلب'},{status:409});
  await db.from('profile_task_audit_log').insert({completion_id:data.id,user_id:data.user_id,action:body.action==='approve'?'manual_approved':'manual_rejected',details:{admin_id:me.id,reason:body.reason||null}});
  return Response.json({ok:true,completion:data});
}
