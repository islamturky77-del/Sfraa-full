export const runtime='nodejs'; export const dynamic='force-dynamic';
import { getSessionUser } from '@/lib/auth'; import { getServerClient } from '@/lib/supabase';
export async function GET(){const me=await getSessionUser();if(!me?.is_admin)return Response.json({ok:false,error:'للمشرفين فقط'},{status:403});
 const db=getServerClient();const {data,error}=await db.from('identity_verifications').select('*,users(name,username,email)').order('submitted_at',{ascending:true}).limit(200);
 if(error)return Response.json({ok:false,error:'جداول التحقق غير مفعلة'},{status:503});return Response.json({ok:true,verifications:data||[]});}
export async function POST(req:Request){const me=await getSessionUser();if(!me?.is_admin)return Response.json({ok:false,error:'للمشرفين فقط'},{status:403});
 const b=await req.json().catch(()=>({})) as Record<string,unknown>;const action=String(b.action||'');
 if(!b.user_id||!['approve','reject'].includes(action))return Response.json({ok:false,error:'طلب غير صالح'},{status:400});
 const db=getServerClient();const now=new Date().toISOString();
 const patch=action==='approve'?{status:'verified',verified_at:now,reviewed_by:me.id,rejection_reason:null,review_note:String(b.note||'').slice(0,500)||null,updated_at:now}
 :{status:'rejected',verified_at:null,reviewed_by:me.id,rejection_reason:String(b.reason||'لم يكتمل التحقق').slice(0,500),updated_at:now};
 const {data,error}=await db.from('identity_verifications').update(patch).eq('user_id',String(b.user_id)).select('*').maybeSingle();
 if(error||!data)return Response.json({ok:false,error:'تعذر تحديث التحقق'},{status:409});
 await db.from('profile_task_audit_log').insert({user_id:String(b.user_id),action:'identity_'+action,details:{admin_id:me.id,reason:b.reason||null}});
 return Response.json({ok:true,verification:data});}
