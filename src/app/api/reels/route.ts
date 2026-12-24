export const runtime='nodejs';export const dynamic='force-dynamic';export const fetchCache='force-no-store';
import {randomBytes} from 'node:crypto';
import {getServerClient,getStorageBucket} from '@/lib/supabase';
import {getSessionUser} from '@/lib/auth';
import {usersById} from '@/lib/community';
import {sanitizeReelEdit} from '@/lib/reelEdit';
// Reels v1 ranking: explainable affinity (country/category/creator) from
// watch completion + likes/saves/comments, engagement, recency, quality,
// small exploration, then greedy diversity. No sensitive inference.
type R=Record<string,any>;
const hash=(s:string)=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return (h%1000)/1000};
async function affinity(db:any,me:any,localC:string[],localCat:string[]){
 const country=new Map<string,number>(),cat=new Map<string,number>(),creators=new Set<string>();
 localC.forEach((c,i)=>country.set(c,(country.get(c)||0)+3-i*.2));localCat.forEach((c,i)=>cat.set(c,(cat.get(c)||0)+3-i*.2));
 if(!me)return{country,cat,creators};
 const [{data:follows},{data:likes},{data:saves},{data:comments}]=await Promise.all([
  db.from('follows').select('following_id').eq('follower_id',me.id),
  db.from('likes').select('experience_id').eq('user_id',me.id).limit(500),
  db.from('saves').select('experience_id').eq('user_id',me.id).limit(500),
  db.from('comments').select('experience_id').eq('author_id',me.id).limit(500)]);
 (follows||[]).forEach((x:R)=>creators.add(x.following_id));
 const ids=[...(likes||[]),...(saves||[]),...(comments||[])].map((x:R)=>x.experience_id);
 if(ids.length){const{data}=await db.from('experiences').select('id,country_code,trip_type').in('id',[...new Set(ids)]);
  const m=new Map<string,R>((data||[]).map((e:R)=>[e.id,e]));
  const add=(rows:R[],w:number)=>rows.forEach(x=>{const e=m.get(x.experience_id);if(e){country.set(e.country_code,(country.get(e.country_code)||0)+w);if(e.trip_type)cat.set(e.trip_type,(cat.get(e.trip_type)||0)+w)}});
  add(likes||[],2);add(saves||[],3);add(comments||[],2.5)}
 const{data:ints}=await db.from('reel_interactions').select('country_code,category,action,watch_seconds,completion').eq('user_id',me.id).order('created_at',{ascending:false}).limit(500);
 (ints||[]).forEach((x:R)=>{const w=x.action==='like'?3:x.action==='save'?4:x.action==='comment'?3.5:Math.min(3,(x.completion||0)*3+(x.watch_seconds||0)/20);
  if(x.country_code)country.set(x.country_code,(country.get(x.country_code)||0)+w);
  if(x.category)cat.set(x.category,(cat.get(x.category)||0)+w)});
 return{country,cat,creators};
}
export async function GET(req:Request){
 try{const db=getServerClient(),me=await getSessionUser().catch(()=>null),u=new URL(req.url);
 const offset=Math.max(0,Number(u.searchParams.get('offset'))||0);
 const localC=(u.searchParams.get('countries')||'').split(',').filter(Boolean).slice(0,10);
 const localCat=(u.searchParams.get('categories')||'').split(',').filter(Boolean).slice(0,10);
 const aff=await affinity(db,me,localC,localCat);
 const{data:countries}=await db.from('countries').select('code,name_ar').limit(300);
 const cmap=new Map((countries||[]).map((c:R)=>[c.code,c.name_ar]));
 let items:R[]=[],setup=false;
 const{data:reels,error}=await db.from('reels').select('*').eq('status','approved').order('created_at',{ascending:false}).limit(300);
 if(error)setup=true;else items=(reels||[]).map((r:R)=>({id:r.id,kind:'reel',author_id:r.author_id,video_url:r.video_url,image:r.poster_url,caption:r.caption,country_code:r.country_code,category:r.category,tags:r.tags||[],edit_metadata:r.edit_metadata||null,likes_count:r.likes_count||0,comments_count:r.comments_count||0,views_count:r.views_count||0,created_at:r.created_at,quality:3}));
 const{data:exps}=await db.from('experiences').select('id,author_id,country_code,city,title,body,tip,trip_type,cover_image_url,images,views_count,likes_count,rating_avg,created_at').order('created_at',{ascending:false}).limit(300);
 items.push(...(exps||[]).map((e:R)=>({id:e.id,kind:'experience',author_id:e.author_id,video_url:null,image:e.cover_image_url||(Array.isArray(e.images)?e.images[0]:null),caption:e.title,body:String(e.body||'').slice(0,220),country_code:e.country_code,city:e.city,category:e.trip_type,tags:[],likes_count:e.likes_count||0,comments_count:0,views_count:e.views_count||0,created_at:e.created_at,quality:e.rating_avg||0})));
 const now=Date.now(),day=new Date().toISOString().slice(0,10);
 items.forEach(r=>{const ageH=Math.max(1,(now-new Date(r.created_at).getTime())/36e5);
  r._score=(aff.country.get(r.country_code)||0)*8+(aff.cat.get(r.category)||0)*7+(aff.creators.has(r.author_id)?18:0)
   +Math.log1p(r.likes_count)*4+Math.log1p(r.views_count)*1.5+(r.quality||0)*2+36/Math.sqrt(ageH)+hash(day+r.id)*8;
  r.reason=(aff.country.get(r.country_code)||0)>2?'لأنك بتحب الدولة دي':(aff.cat.get(r.category)||0)>2?'من نوع المحتوى اللي بتحبه':aff.creators.has(r.author_id)?'من مسافر بتتابعه':'رائج وجديد في سفرة'});
 items.sort((a,b)=>b._score-a._score);
 // Greedy diversity: avoid same country/category/author back-to-back.
 const ordered:R[]=[],pool=[...items];
 while(pool.length){let best=0,bestScore=-1e9;pool.slice(0,30).forEach((r,i)=>{let s=r._score;const last=ordered[ordered.length-1];
   if(last){if(last.country_code===r.country_code)s-=12;if(last.category&&last.category===r.category)s-=7;if(last.author_id===r.author_id)s-=15}
   if(s>bestScore){bestScore=s;best=i}});ordered.push(pool.splice(best,1)[0]!)}
 const page=ordered.slice(offset,offset+10);
 const users=await usersById(db,page.map(r=>r.author_id));
 const liked=new Set<string>(),saved=new Set<string>();
 if(me){const ids=page.filter(r=>r.kind==='experience').map(r=>r.id);
  if(ids.length){const[{data:l},{data:s}]=await Promise.all([db.from('likes').select('experience_id').eq('user_id',me.id).in('experience_id',ids),db.from('saves').select('experience_id').eq('user_id',me.id).in('experience_id',ids)]);
   (l||[]).forEach((x:R)=>liked.add(x.experience_id));(s||[]).forEach((x:R)=>saved.add(x.experience_id))}}
 return Response.json({ok:true,signed_in:!!me,setup_required:setup,next_offset:offset+page.length,total:ordered.length,
  reels:page.map(r=>({...r,_score:undefined,country_name:cmap.get(r.country_code)||r.country_code,author:users.get(r.author_id)||null,liked:liked.has(r.id),saved:saved.has(r.id),following_author:aff.creators.has(r.author_id),is_mine:me?.id===r.author_id}))});
 }catch(e){return Response.json({ok:false,error:e instanceof Error?e.message:'تعذر تحميل ريلز'},{status:500})}
}
const TYPES=['video/mp4','video/webm','video/quicktime'];
function magic(type:string,b:Buffer){if(type==='video/webm')return b.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]));return b.subarray(4,8).toString()==='ftyp'}
export async function POST(req:Request){
 const me=await getSessionUser();if(!me)return Response.json({ok:false,error:'سجّل الدخول أولاً'},{status:401});
 const form=await req.formData().catch(()=>null);if(!form)return Response.json({ok:false,error:'بيانات غير صالحة'},{status:400});
 const file=form.get('file'),caption=String(form.get('caption')||'').trim().slice(0,300);
 const country=String(form.get('country_code')||'').trim().toUpperCase(),category=String(form.get('category')||'').trim().slice(0,40)||null;
 const tags=String(form.get('tags')||'').split(/[\s,،]+/).map(x=>x.trim().replace(/^#+/,'')).filter(Boolean).slice(0,8);
 let editMetadata=null;try{editMetadata=sanitizeReelEdit(JSON.parse(String(form.get('edit_metadata')||'null')))}catch{}
 const poster=form.get('poster');
 if(!(file instanceof File)||!file.size)return Response.json({ok:false,error:'اختر فيديو'},{status:400});
 if(!TYPES.includes(file.type))return Response.json({ok:false,error:'استخدم MP4 أو WebM أو MOV'},{status:400});
 if(file.size>50*1024*1024)return Response.json({ok:false,error:'حجم الفيديو أكبر من 50MB'},{status:400});
 if(!caption||!/^[A-Z]{2}$/.test(country))return Response.json({ok:false,error:'اكتب وصفًا واختر الدولة'},{status:400});
 const buf=Buffer.from(await file.arrayBuffer());if(!magic(file.type,buf))return Response.json({ok:false,error:'محتوى الملف لا يطابق نوع الفيديو'},{status:400});
 const db=getServerClient(),ext=file.type==='video/webm'?'webm':file.type==='video/quicktime'?'mov':'mp4';
 const path=`reels/${me.id}/${Date.now()}-${randomBytes(6).toString('hex')}.${ext}`;
 const{error:upErr}=await db.storage.from(getStorageBucket()).upload(path,buf,{contentType:file.type,upsert:false});
 if(upErr)return Response.json({ok:false,error:'تعذر رفع الفيديو'},{status:500});
 const{data}=db.storage.from(getStorageBucket()).getPublicUrl(path);
 let posterUrl:string|null=null,posterPath:string|null=null;
 if(poster instanceof File&&poster.size>0&&poster.size<=3*1024*1024&&['image/jpeg','image/png','image/webp'].includes(poster.type)){
  const pbuf=Buffer.from(await poster.arrayBuffer());
  const ok=poster.type==='image/jpeg'?(pbuf[0]===0xff&&pbuf[1]===0xd8):poster.type==='image/png'?pbuf.subarray(0,4).equals(Buffer.from([137,80,78,71])):pbuf.subarray(0,4).toString()==='RIFF';
  if(ok){posterPath=`reels/${me.id}/${Date.now()}-cover.${poster.type==='image/png'?'png':poster.type==='image/webp'?'webp':'jpg'}`;
   const{error:pe}=await db.storage.from(getStorageBucket()).upload(posterPath,pbuf,{contentType:poster.type,upsert:false});
   if(!pe)posterUrl=db.storage.from(getStorageBucket()).getPublicUrl(posterPath).data.publicUrl;else posterPath=null}}
 const duration=editMetadata?Math.max(0,((editMetadata.trimEnd??0)-editMetadata.trimStart)/(editMetadata.speed||1))||null:null;
 let ins=await db.from('reels').insert({author_id:me.id,video_url:data.publicUrl,poster_url:posterUrl,caption,country_code:country,category,tags,status:'pending',duration_seconds:duration,edit_metadata:editMetadata}).select('*').single();
 if(ins.error&&/edit_metadata|column/i.test(ins.error.message||''))
  ins=await db.from('reels').insert({author_id:me.id,video_url:data.publicUrl,poster_url:posterUrl,caption,country_code:country,category,tags,status:'pending',duration_seconds:duration}).select('*').single();
 const{data:reel,error}=ins;
 if(error){await db.storage.from(getStorageBucket()).remove(posterPath?[path,posterPath]:[path]);
  return Response.json({ok:false,setup_required:true,error:'رفع الريلز جاهز لكنه محتاج تفعيل قاعدة بيانات الريلز أولاً'},{status:503})}
 return Response.json({ok:true,reel,message:'اترفع الريل وهيظهر بعد مراجعة سريعة'});
}
