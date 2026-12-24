'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ErrorBox } from '@/components/ui';
import { CULTURES, CULTURE_CATS, CultureCard } from '@/lib/cultures';
// «ثقافات» — true full-screen vertical reels (TikTok-style) at the
// owner's request: every card is exactly 100dvh, scroll-snap flips one
// card at a time, no site header/footer inside the section, side action
// rail, bottom text, top progress + counter. Launch content is animated
// story cards written by Sfraa (no copied videos); user videos go
// through review before appearing.
type CardX=CultureCard&{video?:string};
function CardView({c,active}:{c:CardX;active:boolean}){
  const [liked,setLiked]=useState(false); const [saved,setSaved]=useState(false);
  const [answer,setAnswer]=useState<number|null>(null); const [comment,setComment]=useState('');
  const [comments,setComments]=useState<string[]>([]); const [following,setFollowing]=useState(false);
  const [paused,setPaused]=useState(false); const [showComments,setShowComments]=useState(false);
  const videoRef=useRef<HTMLVideoElement>(null);
  useEffect(()=>{try{
    setLiked(localStorage.getItem(`cul_like_${c.id}`)==='1');
    setSaved(localStorage.getItem(`cul_save_${c.id}`)==='1');
    setComments(JSON.parse(localStorage.getItem(`cul_comments_${c.id}`)||'[]'));
  }catch{/* ignore */}},[c.id]);
  useEffect(()=>{
    const v=videoRef.current; if(!v) return;
    if(active&&!paused) v.play().catch(()=>undefined); else v.pause();
  },[active,paused]);
  const toggle=(k:string,v:boolean,set:(b:boolean)=>void)=>{set(!v);try{localStorage.setItem(k,v?'0':'1');}catch{/* ignore */}};
  async function report(){
    const r=await fetch('/api/moderation/report',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({target_type:'culture',target_id:c.id,reason:'بلاغ محتوى ثقافات'})});
    alert(r.ok?'وصل بلاغك للمراجعة':'سجل دخولك عشان تبلغ');
  }
  const railBtn=(label:string,icon:string,onClick:()=>void)=>(
    <button aria-label={label} onClick={e=>{e.stopPropagation();onClick();}}
      style={{background:'rgba(0,0,0,0.35)',border:'none',color:'#fff',borderRadius:999,width:54,height:54,
        fontSize:'1.45rem',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',
        backdropFilter:'blur(4px)'}}>{icon}</button>
  );
  return <article data-culture-card={c.id}
    onClick={()=>setPaused(p=>!p)}
    style={{scrollSnapAlign:'start',scrollSnapStop:'always',height:'100dvh',minHeight:'100dvh',width:'100%',
      position:'relative',overflow:'hidden',background:c.gradient,color:'#fff',flexShrink:0}}>
    {c.video
      ? <video ref={videoRef} src={c.video} loop playsInline muted={false}
          style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover'}}/>
      : <div aria-hidden="true" style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',
          fontSize:'9rem',paddingBottom:'34dvh',
          animation:paused?'none':'culFloat 3s ease-in-out infinite'}}>{c.emoji}</div>}
    <style>{`@keyframes culFloat{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-18px) scale(1.05)}}`}</style>
    {paused&&<div aria-hidden="true" style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',
      fontSize:'4.5rem',background:'rgba(0,0,0,0.25)',pointerEvents:'none'}}>▶️</div>}
    {/* side action rail */}
    <div style={{position:'absolute',left:12,bottom:120,display:'flex',flexDirection:'column',gap:14,alignItems:'center',zIndex:3}}>
      {railBtn('إعجاب',liked?'❤️':'🤍',()=>toggle(`cul_like_${c.id}`,liked,setLiked))}
      {railBtn('تعليقات','💬',()=>setShowComments(true))}
      {railBtn('حفظ',saved?'🔖':'🏷️',()=>toggle(`cul_save_${c.id}`,saved,setSaved))}
      {railBtn('مشاركة','↗️',()=>{navigator.share?.({title:c.title,text:c.body,url:location.href}).catch(()=>undefined);})}
      {railBtn('متابعة سفرة',following?'✓':'➕',()=>setFollowing(f=>!f))}
      {railBtn('إبلاغ','🚩',()=>void report())}
    </div>
    {/* bottom text block */}
    <div style={{position:'absolute',left:0,right:0,bottom:0,zIndex:2,padding:'3.2rem 1rem calc(1rem + env(safe-area-inset-bottom)) 84px',
      background:'linear-gradient(transparent,rgba(0,0,0,0.72) 38%)',display:'grid',gap:'0.55rem'}}
      onClick={e=>e.stopPropagation()}>
      <span className="badge" style={{justifySelf:'start'}}>{c.cat} · {c.country}</span>
      <h2 style={{margin:0,fontSize:'1.55rem'}}>{c.title}</h2>
      <p style={{margin:0,lineHeight:1.9,fontSize:'1.02rem'}}>{c.body}</p>
      <div style={{background:'rgba(255,255,255,0.14)',borderRadius:16,padding:'0.75rem 0.9rem'}}>
        <strong>❓ {c.quiz.q}</strong>
        <div style={{display:'flex',gap:'0.45rem',flexWrap:'wrap',marginTop:8}}>
          {c.quiz.options.map((o,i)=><button key={i} className="btn" onClick={()=>setAnswer(i)}
            style={{padding:'0.45rem 0.9rem',...(answer===i?{background:i===c.quiz.answer?'#16a34a':'#dc2626',color:'#fff'}:{})}}>{o}</button>)}
        </div>
        {answer!==null&&<p style={{margin:'0.45rem 0 0'}}>{answer===c.quiz.answer?'✅ صح! عرفت ثقافة جديدة':'❌ مش دي، جرّب تاني'}</p>}
      </div>
      <div style={{display:'flex',gap:'0.6rem',alignItems:'center',flexWrap:'wrap'}}>
        <Link className="btn btn-gold" href={`/country/${c.code}`}>🌍 صفحة {c.country}</Link>
        <a href={c.source} target="_blank" rel="noopener noreferrer" style={{color:'#fde68a',fontSize:'0.9rem'}}>المصدر: يونسكو ↗</a>
      </div>
    </div>
    {showComments&&<div onClick={e=>e.stopPropagation()}
      style={{position:'absolute',left:0,right:0,bottom:0,zIndex:5,background:'var(--surface-card)',color:'var(--text-primary)',
        borderRadius:'20px 20px 0 0',padding:'1rem 1rem calc(1rem + env(safe-area-inset-bottom))',maxHeight:'55dvh',
        display:'grid',gap:'0.6rem',overflowY:'auto'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <strong>💬 التعليقات</strong>
        <button className="btn" onClick={()=>setShowComments(false)}>✕ إغلاق</button>
      </div>
      {comments.length===0&&<p className="muted" style={{margin:0}}>لسه مفيش تعليقات، اكتب أول تعليق.</p>}
      {comments.map((t,i)=><p key={i} style={{margin:0}}>💬 {t}</p>)}
      <div style={{display:'flex',gap:'0.5rem'}}>
        <input aria-label="تعليق" value={comment} onChange={e=>setComment(e.target.value)} placeholder="اكتب تعليقك…"
          style={{flex:1,padding:'0.8rem',borderRadius:12,border:'1px solid #ddd'}}/>
        <button className="btn btn-gold" onClick={()=>{if(!comment.trim())return;
          const next=[...comments,comment.trim()];setComments(next);setComment('');
          try{localStorage.setItem(`cul_comments_${c.id}`,JSON.stringify(next));}catch{/* ignore */}}}>علّق</button>
      </div>
    </div>}
  </article>;
}
export default function CulturesPage(){
  const [cat,setCat]=useState('الكل'); const [country,setCountry]=useState('الكل');
  const [err,setErr]=useState(''); const [msg,setMsg]=useState(''); const [busy,setBusy]=useState(false);
  const [panel,setPanel]=useState(false); const [index,setIndex]=useState(0);
  const fileRef=useRef<HTMLInputElement>(null); const feedRef=useRef<HTMLDivElement>(null);
  const [title,setTitle]=useState(''); const [upCountry,setUpCountry]=useState('');
  const [rights,setRights]=useState(false);
  const countries=['الكل',...Array.from(new Set(CULTURES.map(c=>c.country)))];
  const items=useMemo(()=>CULTURES.filter(c=>(cat==='الكل'||c.cat===cat)&&(country==='الكل'||c.country===country)),[cat,country]);
  useEffect(()=>{ // lock page scroll; the feed itself scrolls/snaps
    const prev=document.body.style.overflow; document.body.style.overflow='hidden';
    return ()=>{document.body.style.overflow=prev;};
  },[]);
  useEffect(()=>{setIndex(0);feedRef.current?.scrollTo({top:0});},[cat,country]);
  function onScroll(){
    const el=feedRef.current; if(!el) return;
    const i=Math.round(el.scrollTop/el.clientHeight);
    setIndex(Math.max(0,Math.min(items.length-1,i)));
  }
  async function upload(){
    const f=fileRef.current?.files?.[0]; setErr(''); setMsg('');
    if(!f){setErr('اختر فيديو أولاً');return;}
    const fd=new FormData(); fd.append('file',f); fd.append('title',title); fd.append('country',upCountry);
    fd.append('rights',rights?'yes':'no'); setBusy(true);
    try{ const r=await fetch('/api/cultures/upload',{method:'POST',body:fd}); const d=await r.json();
      if(d.ok)setMsg(d.message); else setErr(d.error||'تعذر الرفع');
    }catch{setErr('تعذر الرفع، تأكد من النت');} finally{setBusy(false);}
  }
  return <div style={{position:'fixed',inset:0,background:'#000',zIndex:40}}>
    <div style={{maxWidth:520,margin:'0 auto',height:'100dvh',position:'relative',background:'#000'}}>
      <div ref={feedRef} onScroll={onScroll} data-cultures-feed
        style={{height:'100dvh',overflowY:'auto',scrollSnapType:'y mandatory',scrollbarWidth:'none',
          WebkitOverflowScrolling:'touch',overscrollBehavior:'contain'}}>
        {items.length?items.map((c,i)=><CardView key={c.id} c={c} active={i===index}/>)
          :<div style={{height:'100dvh',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',padding:'2rem',textAlign:'center'}}>
            لا توجد قصص مطابقة للفلتر ده. افتح الفلاتر من فوق وغيّر الاختيار.</div>}
      </div>
      {/* top bar */}
      <div style={{position:'absolute',top:0,left:0,right:0,zIndex:6,padding:'calc(0.7rem + env(safe-area-inset-top)) 0.9rem 1.6rem',
        background:'linear-gradient(rgba(0,0,0,0.55),transparent)',color:'#fff',
        display:'flex',alignItems:'center',gap:'0.7rem'}}>
        <Link href="/" aria-label="رجوع للرئيسية"
          style={{color:'#fff',textDecoration:'none',fontSize:'1.5rem',background:'rgba(0,0,0,0.35)',
            width:44,height:44,borderRadius:999,display:'flex',alignItems:'center',justifyContent:'center'}}>✕</Link>
        <strong style={{fontSize:'1.3rem'}}>🎭 ثقافات</strong>
        <span aria-label="العداد" style={{background:'rgba(0,0,0,0.4)',borderRadius:999,padding:'0.25rem 0.8rem'}}>
          {items.length?index+1:0} / {items.length}</span>
        <span style={{flex:1}}/>
        <button className="btn" onClick={()=>setPanel(true)}>🎛️ فلتر ورفع</button>
      </div>
      {/* progress */}
      <div style={{position:'absolute',top:0,left:0,right:0,height:4,background:'rgba(255,255,255,0.25)',zIndex:7}}>
        <div style={{height:'100%',background:'#f5c542',transition:'width .25s',
          width:items.length?`${((index+1)/items.length)*100}%`:'0%'}}/>
      </div>
      {panel&&<div style={{position:'absolute',inset:0,zIndex:8,background:'rgba(0,0,0,0.55)'}}
        onClick={()=>setPanel(false)}>
        <div onClick={e=>e.stopPropagation()}
          style={{position:'absolute',left:0,right:0,bottom:0,background:'var(--surface-card)',color:'var(--text-primary)',borderRadius:'20px 20px 0 0',
            padding:'1rem 1rem calc(1rem + env(safe-area-inset-bottom))',maxHeight:'82dvh',overflowY:'auto',display:'grid',gap:'0.8rem'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <strong style={{fontSize:'1.15rem'}}>🎭 ثقافات — فلتر ورفع</strong>
            <button className="btn" onClick={()=>setPanel(false)}>✕ إغلاق</button>
          </div>
          <p className="muted" style={{margin:0}}>قصص قصيرة من عادات العالم، اسحب لفوق وقلّب. المحتوى الابتدائي بطاقات قصصية متحركة من كتابة سفرة بمصادر موثقة، وفيديوهات المستخدمين بتظهر بعد المراجعة.</p>
          <div style={{display:'flex',gap:'0.5rem',flexWrap:'wrap'}}>
            {CULTURE_CATS.map(x=><button key={x} className={x===cat?'btn btn-gold':'btn'}
              onClick={()=>{setCat(x);setPanel(false);}}>{x}</button>)}
            <select aria-label="الدولة" value={country} onChange={e=>{setCountry(e.target.value);setPanel(false);}}
              style={{padding:'0.6rem',borderRadius:12,border:'1px solid #ddd'}}>
              {countries.map(x=><option key={x}>{x}</option>)}
            </select>
          </div>
          <h3 style={{margin:0}}>🎥 ارفع فيديو ثقافة من عندك</h3>
          <ErrorBox msg={err}/>{msg&&<p style={{margin:0}}>{msg}</p>}
          <input aria-label="عنوان الفيديو" placeholder="عنوان الفيديو" value={title} onChange={e=>setTitle(e.target.value)}
            style={{padding:'0.8rem',borderRadius:12,border:'1px solid #ddd'}}/>
          <input aria-label="الدولة" placeholder="الدولة" value={upCountry} onChange={e=>setUpCountry(e.target.value)}
            style={{padding:'0.8rem',borderRadius:12,border:'1px solid #ddd'}}/>
          <input ref={fileRef} type="file" accept="video/mp4,video/webm,video/quicktime" aria-label="ملف الفيديو"/>
          <label><input type="checkbox" checked={rights} onChange={e=>setRights(e.target.checked)}/>
            {' '}الفيديو ده بتاعي أو معايا حق نشره، ومش منسوخ من تيك توك أو أي مصدر محمي.</label>
          <button className="btn btn-gold" disabled={busy} onClick={upload}>{busy?'جارٍ الرفع…':'ارفع للمراجعة'}</button>
          <p className="muted" style={{margin:0}}>قواعد النشر: محتوى أصلي بس، احترام الثقافات من غير سخرية أو تعميم، ومراجعة بشرية قبل الظهور.</p>
        </div>
      </div>}
    </div>
  </div>;
}
