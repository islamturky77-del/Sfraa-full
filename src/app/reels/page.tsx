'use client';
import{useCallback,useEffect,useRef,useState}from'react';
import Link from'next/link';import{Shell}from'@/components/ui';import ReelEditor from'@/components/ReelEditor';import{flagEmoji,reelFilterCss,type ReelEdit}from'@/lib/reelEdit';import styles from'./reels.module.css';
type Reel={id:string;kind:string;video_url:string|null;image:string|null;caption:string;body?:string;country_code:string;country_name:string;category:string|null;reason:string;likes_count:number;comments_count:number;views_count:number;liked:boolean;saved:boolean;following_author:boolean;is_mine:boolean;author:{id:string;name:string;avatar_url:string|null}|null;edit_metadata?:ReelEdit|null;tags?:string[]};
const CATS=['شاطئ','طعام','مغامرة','ثقافي','تاريخي','عائلي','اقتصادي','فاخر','طبيعة','مدينة'];
export default function ReelsPage(){
 const[reels,setReels]=useState<Reel[]>([]);const[offset,setOffset]=useState(0);const[loading,setLoading]=useState(true);
 const[signedIn,setSignedIn]=useState(false);const[setup,setSetup]=useState(false);const[msg,setMsg]=useState('');
 const[uploadOpen,setUploadOpen]=useState(false);const[commentFor,setCommentFor]=useState<Reel|null>(null);const[comment,setComment]=useState('');
 const feedRef=useRef<HTMLDivElement>(null);const loadingRef=useRef(false);
 const interests=()=>{try{return JSON.parse(localStorage.getItem('sfraa-reel-interests')||'{"countries":[],"categories":[]}')}catch{return{countries:[],categories:[]}}};
 const bumpInterest=(r:Reel,w=1)=>{const x=interests();const add=(a:string[],v:string|null)=>{if(!v)return a;return[v,...a.filter(z=>z!==v)].slice(0,10)};
   localStorage.setItem('sfraa-reel-interests',JSON.stringify({countries:add(x.countries,r.country_code),categories:add(x.categories,r.category)}))};
 const load=useCallback(async(from:number)=>{if(loadingRef.current)return;loadingRef.current=true;
   const x=interests();const q=new URLSearchParams({offset:String(from),countries:x.countries.join(','),categories:x.categories.join(',')});
   const d=await fetch('/api/reels?'+q).then(r=>r.json()).catch(()=>({}));
   if(d.ok){setReels(p=>from?[...p,...d.reels]:d.reels);setOffset(d.next_offset);setSignedIn(d.signed_in);setSetup(d.setup_required)}
   setLoading(false);loadingRef.current=false},[]);
 useEffect(()=>{load(0)},[load]);
 // Play visible video, pause others; heartbeat watch session.
 useEffect(()=>{const feed=feedRef.current;if(!feed)return;
  const timers=new Map<string,any>();
  const obs=new IntersectionObserver(entries=>{entries.forEach(en=>{
   const el=en.target as HTMLElement,id=el.dataset.id!,video=el.querySelector('video') as HTMLVideoElement|null;
   const reel=reels.find(r=>r.id===id);if(!reel)return;
   if(en.intersectionRatio>0.65){bumpInterest(reel);fetch('/api/reels/interact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,kind:reel.kind,action:'view',country_code:reel.country_code,category:reel.category})}).catch(()=>{});
     if(video){video.play().catch(()=>{});
       if(signedIn&&!timers.has(id)){let token='';let done=false;
         const effDur=()=>{const e=reel.edit_metadata;return e&&!e.exported?Math.max(1,((e.trimEnd??video.duration)-e.trimStart)/(e.speed||1)):video.duration};const start=async()=>{if(!video.duration)return;const d=await fetch('/api/reels/watch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'start',id,kind:reel.kind,duration:effDur()})}).then(r=>r.json()).catch(()=>({}));token=d.token||''};
         start();
         const iv=setInterval(async()=>{if(!token||video.paused||done)return;
           const e=reel.edit_metadata,rel=e&&!e.exported?Math.max(0,video.currentTime-e.trimStart)/Math.max(.1,(e.trimEnd??video.duration)-e.trimStart):video.currentTime/video.duration;const complete=video.duration&&rel>=0.92;
           const d=await fetch('/api/reels/watch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:complete?'complete':'heartbeat',token,position:e&&!e.exported?Math.max(0,video.currentTime-e.trimStart)/(e.speed||1):video.currentTime,visible:!document.hidden,playback_rate:1})}).then(r=>r.json()).catch(()=>({}));
           if(d.token)token=d.token;if(d.points){done=true;setMsg(d.message+` · رصيد الموسم ${d.season_balance}`)}else if(d.capped||d.duplicate){done=true;setMsg(d.message)}
         },4000);timers.set(id,iv)}}
   }else{if(video)video.pause();const iv=timers.get(id);if(iv){clearInterval(iv);timers.delete(id)}}
  })},{root:feed,threshold:[0.65]});
  feed.querySelectorAll('[data-id]').forEach(el=>obs.observe(el));
  const sentinel=feed.querySelector('[data-sentinel]');let sobs:IntersectionObserver|null=null;
  if(sentinel){sobs=new IntersectionObserver(e=>{if(e[0].isIntersecting&&reels.length)load(offset)},{root:feed,rootMargin:'600px'});sobs.observe(sentinel)}
  return()=>{obs.disconnect();sobs?.disconnect();timers.forEach(clearInterval)};
 },[reels,offset,signedIn,load]);
 const patch=(id:string,fn:(r:Reel)=>Reel)=>setReels(p=>p.map(r=>r.id===id?fn(r):r));
 async function act(r:Reel,action:string){if(!signedIn){location.href='/auth';return}bumpInterest(r,2);
  const d=await fetch('/api/reels/interact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:r.id,kind:r.kind,action,country_code:r.country_code,category:r.category})}).then(x=>x.json()).catch(()=>({}));
  if(d.ok&&action==='like')patch(r.id,x=>({...x,liked:d.active,likes_count:x.likes_count+(d.active?1:-1)}));
  if(d.ok&&action==='save')patch(r.id,x=>({...x,saved:d.active}));if(!d.ok)setMsg(d.error||'تعذر الإجراء')}
 async function share(r:Reel){const url=location.origin+(r.kind==='experience'?'/experience/'+r.id:'/reels');
  try{navigator.share?await navigator.share({title:r.caption,url}):await navigator.clipboard.writeText(url);setMsg('اتنسخ رابط الريل')}catch{}}
 async function report(r:Reel){if(!signedIn){location.href='/auth';return}
  const d=await fetch('/api/moderation/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({target_type:r.kind==='reel'?'reel':'experience',target_id:r.id,reason:'محتوى غير مناسب'})}).then(x=>x.json()).catch(()=>({}));
  setMsg(d.ok?'وصل البلاغ، شكرًا':'تعذر إرسال البلاغ')}
 async function block(r:Reel){if(!r.author)return;const d=await fetch('/api/moderation/block',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({blocked_id:r.author.id})}).then(x=>x.json()).catch(()=>({}));
  if(d.ok){setReels(p=>p.filter(x=>x.author?.id!==r.author!.id));setMsg('تم حظر صاحب المحتوى')}}
 async function upload(file:File,edit:ReelEdit,meta:{caption:string;country:string;category:string;tags:string},poster:Blob|null,exported:boolean){
  const fd=new FormData();fd.set('file',file);fd.set('caption',meta.caption);fd.set('country_code',meta.country);fd.set('category',meta.category);fd.set('tags',meta.tags);
  fd.set('edit_metadata',JSON.stringify(edit));if(poster)fd.set('poster',poster,'cover.jpg');
  const d=await fetch('/api/reels',{method:'POST',body:fd}).then(r=>r.json()).catch(()=>({}));
  if(!d.ok)throw new Error(d.error||'تعذر الرفع');
  setMsg((d.message||'اترفع الريل')+(exported?' · اتصدّر بالتعديلات':' · التعديلات هتتطبق في المشغّل'));setUploadOpen(false)}
 async function sendComment(){if(!commentFor||!comment.trim())return;
  const d=await fetch('/api/reels/interact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:commentFor.id,kind:commentFor.kind,action:'comment',body:comment,country_code:commentFor.country_code,category:commentFor.category})}).then(r=>r.json()).catch(()=>({}));
  if(d.ok){patch(commentFor.id,x=>({...x,comments_count:x.comments_count+1}));setComment('');setCommentFor(null)}else setMsg(d.error||'تعذر التعليق')}
 return <Shell><div className={styles.wrap}>
  <div className={styles.head}><div><h1>ريلز Sfraa</h1><p>شاهد للنهاية واجمع 10 نقاط عن كل ريل، لحد 100 نقطة يوميًا</p></div>
  <button className={styles.uploadBtn} onClick={()=>signedIn?setUploadOpen(true):location.href='/auth'}>+ ارفع ريل</button></div>
  {msg&&<div className={styles.toast} role="status">{msg}<button onClick={()=>setMsg('')}>×</button></div>}
  {loading?<p className={styles.center}>بنجهز ريلز على ذوقك…</p>:reels.length===0?<div className={styles.center}><p>لسه مفيش ريلز. كن أول مسافر يرفع فيديو.</p><button className={styles.uploadBtn} onClick={()=>setUploadOpen(true)}>ارفع أول ريل</button></div>:
  <div className={styles.feed} ref={feedRef}>{reels.map(r=><section key={r.kind+r.id} data-id={r.id} className={styles.card}>
    {r.video_url?<video src={r.video_url} poster={r.image||undefined} muted loop playsInline preload="metadata"
      style={r.edit_metadata&&!r.edit_metadata.exported?{objectFit:r.edit_metadata.fit,filter:reelFilterCss(r.edit_metadata),transform:`rotate(${r.edit_metadata.rotate}deg) scale(${r.edit_metadata.rotate===90||r.edit_metadata.rotate===270?.56:1})`}:undefined}
      onLoadedMetadata={e=>{const v=e.currentTarget,e2=r.edit_metadata;if(e2&&!e2.exported){v.currentTime=e2.trimStart;v.playbackRate=e2.speed;v.volume=e2.volume/100}}}
      onTimeUpdate={e=>{const v=e.currentTarget,e2=r.edit_metadata;if(e2&&!e2.exported&&e2.trimEnd&&v.currentTime>=e2.trimEnd)v.currentTime=e2.trimStart}}
      onClick={e=>{const v=e.currentTarget;v.paused?v.play():v.pause()}}/>:
     r.image?<img src={r.image} alt=""/>:<div className={styles.fallback}>{r.country_name}</div>}
    {r.edit_metadata&&!r.edit_metadata.exported&&<>{(r.edit_metadata.location||r.edit_metadata.showFlag)&&<span className={styles.stickerTop}>{r.edit_metadata.showFlag?flagEmoji(r.country_code):''} {r.edit_metadata.location}</span>}
    {r.edit_metadata.text&&<span className={styles.overlayText} style={{color:r.edit_metadata.textColor,fontSize:r.edit_metadata.textSize,top:r.edit_metadata.textPos==='top'?'12%':r.edit_metadata.textPos==='center'?'42%':'64%'}}>{r.edit_metadata.text}</span>}
    {(r.edit_metadata.route||r.edit_metadata.distance||r.edit_metadata.cost)&&<span className={styles.badge}>{[r.edit_metadata.route,r.edit_metadata.distance,r.edit_metadata.cost].filter(Boolean).join(' · ')}</span>}
    {r.edit_metadata.showDate&&<span className={styles.date}>{r.edit_metadata.date}</span>}</>}
    <div className={styles.shade}/><div className={styles.meta}>
      <span className={styles.reason}>{r.reason}</span>
      <b>{r.author?.name||'مسافر'} · {r.country_name}{r.category?' · '+r.category:''}</b>
      <h2>{r.caption}</h2>{r.body&&<p>{r.body}</p>}
      {r.tags?.length?<p>{r.tags.map(t=>t.startsWith('#')?t:'#'+t).join(' ')}</p>:null}
      {r.kind==='experience'&&<Link href={'/experience/'+r.id}>افتح التجربة كاملة</Link>}
    </div>
    <div className={styles.rail}>
      <button aria-label="إعجاب" className={r.liked?styles.on:''} onClick={()=>act(r,'like')}>♥<span>{r.likes_count}</span></button>
      <button aria-label="تعليق" onClick={()=>signedIn?setCommentFor(r):location.href='/auth'}>💬<span>{r.comments_count}</span></button>
      <button aria-label="حفظ" className={r.saved?styles.on:''} onClick={()=>act(r,'save')}>🔖<span>حفظ</span></button>
      <button aria-label="مشاركة" onClick={()=>share(r)}>↗<span>شارك</span></button>
      <button aria-label="بلاغ" onClick={()=>report(r)}>⚑<span>بلاغ</span></button>
      {!r.is_mine&&r.author&&<button aria-label="حظر" onClick={()=>block(r)}>⊘<span>حظر</span></button>}
    </div></section>)}<div data-sentinel className={styles.sentinel}/></div>}
  {uploadOpen&&<ReelEditor setup={setup} onClose={()=>setUploadOpen(false)} onPublish={upload}/>}
  {commentFor&&<div className={styles.sheetBack}><div className={styles.sheet}><h2>تعليقك</h2>
    <textarea value={comment} onChange={e=>setComment(e.target.value)} rows={4} placeholder="اكتب تعليقًا مفيدًا"/>
    <div className={styles.row}><button className={styles.uploadBtn} onClick={sendComment}>انشر</button><button onClick={()=>setCommentFor(null)}>إلغاء</button></div></div></div>}
 </div></Shell>;
}
