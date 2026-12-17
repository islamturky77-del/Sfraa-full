import { randomBytes } from 'node:crypto';
import { getServerClient, getStorageBucket } from '@/lib/supabase';
import { getSessionUser } from '@/lib/auth';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// Culture video submission: stored, then queued for human review via
// content_reports (target_type culture_upload). Nothing publishes directly.
export async function POST(req:Request){
  const me=await getSessionUser();
  if(!me) return Response.json({ok:false,error:'يجب تسجيل الدخول أولاً'},{status:401});
  const form=await req.formData().catch(()=>null);
  if(!form) return Response.json({ok:false,error:'بيانات غير صالحة'},{status:400});
  const file=form.get('file'); const title=String(form.get('title')||'').slice(0,120);
  const country=String(form.get('country')||'').slice(0,60);
  const rights=form.get('rights')==='yes';
  if(!(file instanceof File)||!file.size) return Response.json({ok:false,error:'اختر فيديو أولاً'},{status:400});
  if(!['video/mp4','video/webm','video/quicktime'].includes(file.type))
    return Response.json({ok:false,error:'استخدم MP4 أو WebM أو MOV'},{status:400});
  if(file.size>30*1024*1024) return Response.json({ok:false,error:'أقصى حجم 30MB'},{status:400});
  if(!title||!country||!rights) return Response.json({ok:false,error:'اكتب العنوان والدولة وأكد إن الفيديو بتاعك أو معاك حق نشره'},{status:400});
  const db=getServerClient();
  const path=`cultures/${me.id}/${Date.now()}-${randomBytes(6).toString('hex')}.mp4`;
  const {error}=await db.storage.from(getStorageBucket()).upload(path,Buffer.from(await file.arrayBuffer()),{contentType:file.type,upsert:false});
  if(error) return Response.json({ok:false,error:'تعذر رفع الفيديو حاليًا'},{status:503});
  const {data}=db.storage.from(getStorageBucket()).getPublicUrl(path);
  const {error:repErr}=await db.from('content_reports').insert({reporter_id:me.id,target_type:'culture_upload',
    target_id:country,reason:`مراجعة فيديو ثقافات: ${title}`,details:`${data.publicUrl}\nأكد الرافع أن الفيديو ملكه أو لديه حق نشره.`});
  if(repErr) return Response.json({ok:false,error:'اترفع الفيديو لكن تعذر إرساله للمراجعة، كلم الدعم'},{status:503});
  return Response.json({ok:true,message:'وصل فيديوك للمراجعة، هيظهر في ثقافات بعد الموافقة عليه.'});
}
