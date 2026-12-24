export const runtime='nodejs'; export const dynamic='force-dynamic';
import { getSessionUser } from '@/lib/auth'; import { getServerClient } from '@/lib/supabase'; import { isMissingTableError } from '@/lib/profileTasks';
const PRIVACY_VERSION='identity-privacy-2026-12-24';
export async function GET(){const me=await getSessionUser();if(!me)return Response.json({ok:false,error:'سجل دخولك أولًا'},{status:401});
 const db=getServerClient();const {data,error}=await db.from('identity_verifications').select('status,method,country_code,age_band,guardian_consent_at,submitted_at,verified_at,rejection_reason,privacy_notice_version').eq('user_id',me.id).maybeSingle();
 return Response.json({ok:true,setup_required:isMissingTableError(error),verification:data||{status:'not_started'},privacy_notice_version:PRIVACY_VERSION,
  notice:'التحقق الكامل مطلوب قبل جوائز مادية. لا ترفع صورة بطاقة هنا ولا تبعتها في محادثة؛ التحقق يتم عبر مزود آمن أو مراجعة إدارية، ونخزن الحالة ومرجعًا مبهمًا وفئة العمر فقط.'});}
export async function POST(req:Request){const me=await getSessionUser();if(!me)return Response.json({ok:false,error:'سجل دخولك أولًا'},{status:401});
 const b=await req.json().catch(()=>({})) as Record<string,unknown>;
 const country=String(b.country_code||'');const age=String(b.age_band||'');const method=String(b.method||'manual_admin');
 if(!['EG','SA'].includes(country))return Response.json({ok:false,error:'الجوائز المادية لمصر والسعودية أول فترة'},{status:400});
 if(!['16_17','18_plus'].includes(age))return Response.json({ok:false,error:'لازم تكون 16 سنة أو أكثر'},{status:400});
 if(b.privacy_accepted!==true)return Response.json({ok:false,error:'لازم توافق على إشعار خصوصية التحقق'},{status:400});
 if(age==='16_17'&&b.guardian_consent!==true)return Response.json({ok:false,error:'لازم موافقة ولي الأمر تحت 18 سنة'},{status:400});
 if(!['secure_provider','manual_admin'].includes(method))return Response.json({ok:false,error:'طريقة تحقق غير صالحة'},{status:400});
 const db=getServerClient();const now=new Date().toISOString();
 const payload={user_id:me.id,status:'pending',method,country_code:country,age_band:age,
  guardian_consent_at:age==='16_17'?now:null,guardian_consent_method:age==='16_17'?'in_app_guardian_attestation_pending_review':null,
  privacy_notice_version:PRIVACY_VERSION,submitted_at:now,rejection_reason:null,updated_at:now};
 const {data,error}=await db.from('identity_verifications').upsert(payload,{onConflict:'user_id'}).select('status,method,country_code,age_band,guardian_consent_at,submitted_at').single();
 if(error)return Response.json({ok:false,setup_required:isMissingTableError(error),error:'جداول التحقق لسه مش مفعلة في قاعدة البيانات'},{status:503});
 await db.from('profile_task_audit_log').insert({user_id:me.id,action:'identity_verification_submitted',details:{method,country,age_band:age}});
 return Response.json({ok:true,verification:data,next:method==='secure_provider'?'هنفتح مزود التحقق الآمن عند تفعيله.':'طلبك في المراجعة الإدارية، وهنطلب الإثبات عبر قناة آمنة فقط.'});}
