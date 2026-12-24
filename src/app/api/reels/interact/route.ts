export const runtime='nodejs';export const dynamic='force-dynamic';
import{getServerClient}from'@/lib/supabase';import{getSessionUser}from'@/lib/auth';
export async function POST(req:Request){
 const me=await getSessionUser();const b=await req.json().catch(()=>({})) as any;
 const id=String(b.id||''),kind=b.kind==='reel'?'reel':'experience',action=String(b.action||'');
 if(!id||!['view','like','save','comment','share'].includes(action))return Response.json({ok:false,error:'بيانات غير صالحة'},{status:400});
 const db=getServerClient();
 // Interest signal (works after migration; silently skipped before).
 if(me)await db.from('reel_interactions').insert({user_id:me.id,reel_id:kind==='reel'?id:null,experience_id:kind==='experience'?id:null,country_code:b.country_code||null,category:b.category||null,action,watch_seconds:Math.min(3600,Number(b.watch_seconds)||0),completion:Math.min(1,Math.max(0,Number(b.completion)||0))});
 if(action==='view'||action==='share'){
   if(kind==='experience'){const{data}=await db.from('experiences').select('views_count').eq('id',id).single();await db.from('experiences').update({views_count:(data?.views_count||0)+1}).eq('id',id)}
   else{const{data}=await db.from('reels').select('views_count').eq('id',id).single();if(data)await db.from('reels').update({views_count:(data.views_count||0)+1}).eq('id',id)}
   return Response.json({ok:true})}
 if(!me)return Response.json({ok:false,error:'سجّل الدخول أولاً'},{status:401});
 if(action==='comment'){const body=String(b.body||'').trim().slice(0,500);if(!body)return Response.json({ok:false,error:'اكتب تعليقًا'},{status:400});
   const table=kind==='reel'?'reel_comments':'comments';
   const row=kind==='reel'?{reel_id:id,author_id:me.id,body}:{experience_id:id,author_id:me.id,body};
   const{error}=await db.from(table).insert(row as any);if(error)return Response.json({ok:false,error:'تعذر التعليق حاليًا'},{status:503});
   return Response.json({ok:true})}
 // like/save toggle
 const table=action==='like'?(kind==='reel'?'reel_likes':'likes'):(kind==='reel'?'reel_saves':'saves');
 const key=kind==='reel'?'reel_id':'experience_id';
 const{data:existing}=await db.from(table).select('user_id').eq('user_id',me.id).eq(key,id).maybeSingle();
 if(existing)await db.from(table).delete().eq('user_id',me.id).eq(key,id);
 else{const{error}=await db.from(table).insert({user_id:me.id,[key]:id});if(error)return Response.json({ok:false,error:'تعذر تنفيذ الإجراء حاليًا'},{status:503})}
 return Response.json({ok:true,active:!existing});
}
