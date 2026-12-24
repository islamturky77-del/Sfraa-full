export const runtime='nodejs'; export const dynamic='force-dynamic';
import { getSessionUser } from '@/lib/auth';
import { getServerClient } from '@/lib/supabase';
export async function GET(){
 const me=await getSessionUser(); if(!me?.is_admin) return Response.json({ok:false,error:'للمشرفين فقط'},{status:403});
 const db=getServerClient();
 const [catalog,claims]=await Promise.all([
  db.from('prize_catalog').select('*').order('required_points'),
  db.from('prize_claims').select('*,prize_catalog(title,category),users(name,username,email,points)').order('created_at',{ascending:true}).limit(200),
 ]);
 if(catalog.error||claims.error) return Response.json({ok:false,error:'جداول الجوائز غير مفعلة'},{status:503});
 return Response.json({ok:true,catalog:catalog.data||[],claims:claims.data||[]});
}
export async function POST(req:Request){
 const me=await getSessionUser(); if(!me?.is_admin) return Response.json({ok:false,error:'للمشرفين فقط'},{status:403});
 const body=await req.json().catch(()=>({})) as Record<string,unknown>;
 const db=getServerClient();
 if(body.action==='configure'){
   const patch:Record<string,unknown>={updated_at:new Date().toISOString()};
   for(const k of ['title','description','required_points','stock','per_user_limit','eligible_countries','expires_at','terms','is_active','value_egp','baseline_stock','delivery_method']) if(k in body) patch[k]=body[k];
   const {data,error}=await db.from('prize_catalog').update(patch).eq('id',String(body.prize_id||'')).select('*').maybeSingle();
   if(error||!data) return Response.json({ok:false,error:'تعذر تحديث الجائزة'},{status:409});
   return Response.json({ok:true,prize:data});
 }
 const {data,error}=await db.rpc('review_prize_claim',{p_claim_id:String(body.claim_id||''),p_admin_id:me.id,p_action:String(body.action||''),p_note:body.note?String(body.note):null});
 if(error||data!==true) return Response.json({ok:false,error:'تعذر مراجعة الطلب'},{status:409});
 return Response.json({ok:true});
}
