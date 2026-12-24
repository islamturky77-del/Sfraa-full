export const runtime='nodejs';export const dynamic='force-dynamic';
import{createHmac,timingSafeEqual}from'node:crypto';
import{getServerClient}from'@/lib/supabase';import{getSessionUser}from'@/lib/auth';
// Verified watch-to-earn: signed stateless session, heartbeats must advance
// in real time, no seek jumps, visible tab, normal playback rate.
// Reward: 10 pts/reel, cap 10/day (100/day, ~3000/month max).
const secret=()=>process.env.SUPABASE_SERVICE_ROLE_KEY||'sfraa-dev-secret';
const sign=(p:string)=>createHmac('sha256',secret()).update(p).digest('base64url');
const make=(o:any)=>{const p=Buffer.from(JSON.stringify(o)).toString('base64url');return p+'.'+sign(p)};
const read=(t:string)=>{const[p,s]=String(t||'').split('.');if(!p||!s)return null;
 const exp=sign(p);if(exp.length!==s.length||!timingSafeEqual(Buffer.from(exp),Buffer.from(s)))return null;
 try{return JSON.parse(Buffer.from(p,'base64url').toString())}catch{return null}};
export async function POST(req:Request){
 const me=await getSessionUser();if(!me)return Response.json({ok:false,error:'سجّل الدخول لتجميع نقاط المشاهدة'},{status:401});
 const b=await req.json().catch(()=>({})) as any,now=Date.now();
 if(b.action==='start'){
   const duration=Math.min(600,Math.max(3,Number(b.duration)||0));
   if(!b.id||!duration)return Response.json({ok:false,error:'فيديو غير صالح'},{status:400});
   return Response.json({ok:true,token:make({u:me.id,id:String(b.id),kind:b.kind||'reel',duration,start:now,last:now,pos:0,watched:0})});
 }
 const s=read(b.token);if(!s||s.u!==me.id)return Response.json({ok:false,error:'جلسة مشاهدة غير صالحة'},{status:400});
 const pos=Math.max(0,Number(b.position)||0),elapsed=(now-s.last)/1000,delta=pos-s.pos;
 if(b.visible===false||Number(b.playback_rate||1)!==1)return Response.json({ok:false,error:'المشاهدة لازم تكون ظاهرة وبسرعة عادية',token:make({...s,last:now,pos:s.pos})});
 if(delta<-0.5||delta>elapsed+2.5)return Response.json({ok:false,error:'تم رصد تقديم سريع؛ أكمل المشاهدة الطبيعية',token:make({...s,last:now,pos:s.pos})});
 const watched=s.watched+Math.max(0,Math.min(delta,elapsed+0.5));
 const next={...s,last:now,pos:Math.max(s.pos,pos),watched};
 if(b.action!=='complete')return Response.json({ok:true,token:make(next),watched,completion:Math.min(1,pos/s.duration)});
 const completion=pos/s.duration,realElapsed=(now-s.start)/1000;
 if(completion<0.92||watched<s.duration*0.88||realElapsed<s.duration*0.85)
   return Response.json({ok:false,error:'لسه ما كملتش المشاهدة للنهاية',token:make(next),completion});
 const db=getServerClient(),today=new Date().toISOString().slice(0,10),season=today.slice(0,7);
 const{data:todayRows}=await db.from('points_ledger').select('id').eq('user_id',me.id).eq('reason','reel_watch').gte('created_at',today+'T00:00:00Z');
 if((todayRows||[]).length>=10)return Response.json({ok:true,capped:true,points:0,message:'وصلت لحد اليوم: 10 ريلز = 100 نقطة'});
 const exp=new Date(Date.UTC(Number(season.slice(0,4)),Number(season.slice(5,7)),1)).toISOString();
 const{error}=await db.from('points_ledger').insert({user_id:me.id,season_key:season,delta:10,reason:'reel_watch',ref_type:'reel',ref_id:String(s.id),idempotency_key:`reel-watch:${me.id}:${s.kind}:${s.id}:${today}`,expires_at:exp});
 if(error)return Response.json({ok:true,duplicate:true,points:0,message:'أخدت نقاط الريل ده النهاردة خلاص'});
 await db.from('reel_watch_rewards').insert({user_id:me.id,reel_id:s.kind==='reel'?s.id:null,watch_date:today,points:10,completion});
 await db.from('profile_task_events').insert({user_id:me.id,task_key:'watch_reels_complete',season_key:season,event_type:'reel_completed',source:'reels',source_ref:`${s.id}:${today}`,points_delta:10});
 const{data:bal}=await db.from('points_ledger').select('delta').eq('user_id',me.id).eq('season_key',season);
 return Response.json({ok:true,points:10,today_count:(todayRows||[]).length+1,season_balance:(bal||[]).reduce((a:number,r:any)=>a+r.delta,0),message:'+10 نقاط لمشاهدة الريل للنهاية'});
}
