'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Shell, ErrorBox } from '@/components/ui';
import { CULTURES, CULTURE_CATS, CultureCard } from '@/lib/cultures';
// «ثقافات» vertical story feed. Launch content is animated story cards
// written by Sfraa (no copied videos); user videos go through review.
function CardView({c}:{c:CultureCard}){
  const [liked,setLiked]=useState(false); const [saved,setSaved]=useState(false);
  const [answer,setAnswer]=useState<number|null>(null); const [comment,setComment]=useState('');
  const [comments,setComments]=useState<string[]>([]); const [following,setFollowing]=useState(false);
  useEffect(()=>{try{
    setLiked(localStorage.getItem(`cul_like_${c.id}`)==='1');
    setSaved(localStorage.getItem(`cul_save_${c.id}`)==='1');
    setComments(JSON.parse(localStorage.getItem(`cul_comments_${c.id}`)||'[]'));
  }catch{/* ignore */}},[c.id]);
  const toggle=(k:string,v:boolean,set:(b:boolean)=>void)=>{set(!v);try{localStorage.setItem(k,v?'0':'1');}catch{/* ignore */}};
  async function report(){
    const r=await fetch('/api/moderation/report',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({target_type:'culture',target_id:c.id,reason:'بلاغ محتوى ثقافات'})});
    alert(r.ok?'وصل بلاغك للمراجعة':'سجل دخولك عشان تبلغ');
  }
  return <article style={{scrollSnapAlign:'start',minHeight:'78vh',borderRadius:24,background:c.gradient,color:'#fff',
    padding:'1.4rem',display:'flex',flexDirection:'column',justifyContent:'flex-end',gap:'0.7rem',marginBottom:'1rem'}}>
    <div style={{fontSize:'4.5rem',textAlign:'center',animation:'culFloat 3s ease-in-out infinite'}}>{c.emoji}</div>
    <style>{`@keyframes culFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}`}</style>
    <span className="badge">{c.cat} · {c.country}</span>
    <h2 style={{margin:0}}>{c.title}</h2><p style={{lineHeight:2}}>{c.body}</p>
    <div style={{background:'rgba(0,0,0,0.25)',borderRadius:16,padding:'0.9rem'}}>
      <strong>❓ سؤال سريع: {c.quiz.q}</strong>
      <div style={{display:'flex',gap:'0.5rem',flexWrap:'wrap',marginTop:8}}>
        {c.quiz.options.map((o,i)=><button key={i} className="btn" onClick={()=>setAnswer(i)}
          style={answer===i?{background:i===c.quiz.answer?'#16a34a':'#dc2626',color:'#fff'}:{}}>{o}</button>)}
      </div>
      {answer!==null&&<p>{answer===c.quiz.answer?'✅ صح! عرفت ثقافة جديدة':'❌ مش دي، جرّب تاني'}</p>}
    </div>
    <div style={{display:'flex',gap:'0.5rem',flexWrap:'wrap'}}>
      <button className="btn" onClick={()=>toggle(`cul_like_${c.id}`,liked,setLiked)}>{liked?'❤️ عجبني':'🤍 إعجاب'}</button>
      <button className="btn" onClick={()=>toggle(`cul_save_${c.id}`,saved,setSaved)}>{saved?'🔖 محفوظ':'🔖 حفظ'}</button>
      <button className="btn" onClick={()=>navigator.share?.({title:c.title,text:c.body,url:location.href}).catch(()=>{})}>↗ مشاركة</button>
      <button className="btn" onClick={()=>setFollowing(f=>!f)}>{following?'✓ بتابع سفرة':'➕ تابع سفرة'}</button>
      <Link className="btn btn-gold" href={`/country/${c.code}`}>🌍 صفحة {c.country}</Link>
      <button className="btn" onClick={report}>🚩 إبلاغ</button>
    </div>
    {comments.map((t,i)=><p key={i} style={{margin:0}}>💬 {t}</p>)}
    <div style={{display:'flex',gap:'0.5rem'}}>
      <input aria-label="تعليق" value={comment} onChange={e=>setComment(e.target.value)} placeholder="اكتب تعليقك…"
        style={{flex:1,padding:'0.7rem',borderRadius:12,border:'none'}}/>
      <button className="btn btn-gold" onClick={()=>{if(!comment.trim())return;
        const next=[...comments,comment.trim()];setComments(next);setComment('');
        try{localStorage.setItem(`cul_comments_${c.id}`,JSON.stringify(next));}catch{/* ignore */}}}>علّق</button>
    </div>
    <a href={c.source} target="_blank" rel="noopener noreferrer" style={{color:'#fde68a'}}>مصدر المعلومة: يونسكو للتراث الثقافي ↗</a>
  </article>;
}
export default function CulturesPage(){
  const [cat,setCat]=useState('الكل'); const [country,setCountry]=useState('الكل');
  const [err,setErr]=useState(''); const [msg,setMsg]=useState(''); const [busy,setBusy]=useState(false);
  const fileRef=useRef<HTMLInputElement>(null); const [title,setTitle]=useState(''); const [upCountry,setUpCountry]=useState('');
  const [rights,setRights]=useState(false);
  const countries=['الكل',...Array.from(new Set(CULTURES.map(c=>c.country)))];
  const items=useMemo(()=>CULTURES.filter(c=>(cat==='الكل'||c.cat===cat)&&(country==='الكل'||c.country===country)),[cat,country]);
  async function upload(){
    const f=fileRef.current?.files?.[0]; setErr(''); setMsg('');
    if(!f){setErr('اختر فيديو أولاً');return;}
    const fd=new FormData(); fd.append('file',f); fd.append('title',title); fd.append('country',upCountry);
    fd.append('rights',rights?'yes':'no'); setBusy(true);
    try{ const r=await fetch('/api/cultures/upload',{method:'POST',body:fd}); const d=await r.json();
      if(d.ok)setMsg(d.message); else setErr(d.error||'تعذر الرفع');
    }catch{setErr('تعذر الرفع، تأكد من النت');} finally{setBusy(false);}
  }
  return <Shell>
    <h1>🎭 ثقافات</h1>
    <p className="muted">قصص قصيرة من عادات العالم وتقاليده، مرر لفوق واكتشف. المحتوى الابتدائي بطاقات قصصية متحركة من كتابة سفرة بمصادر موثقة، وفيديوهات المستخدمين بتظهر بعد المراجعة.</p>
    <div style={{display:'flex',gap:'0.5rem',flexWrap:'wrap',margin:'0.8rem 0'}}>
      {CULTURE_CATS.map(x=><button key={x} className={x===cat?'btn btn-gold':'btn'} onClick={()=>setCat(x)}>{x}</button>)}
      <select aria-label="الدولة" value={country} onChange={e=>setCountry(e.target.value)}
        style={{padding:'0.6rem',borderRadius:12,border:'1px solid #ddd'}}>
        {countries.map(x=><option key={x}>{x}</option>)}
      </select>
    </div>
    <div style={{scrollSnapType:'y mandatory',maxHeight:'82vh',overflowY:'auto',borderRadius:24}}>
      {items.length?items.map(c=><CardView key={c.id} c={c}/>):<div className="card">لا توجد قصص مطابقة للفلتر ده.</div>}
    </div>
    <div className="card" style={{marginTop:'1rem'}}>
      <h2>🎥 ارفع فيديو ثقافة من عندك</h2>
      <ErrorBox msg={err}/>{msg&&<p>{msg}</p>}
      <div style={{display:'grid',gap:'0.7rem'}}>
        <input aria-label="عنوان الفيديو" placeholder="عنوان الفيديو" value={title} onChange={e=>setTitle(e.target.value)}
          style={{padding:'0.8rem',borderRadius:12,border:'1px solid #ddd'}}/>
        <input aria-label="الدولة" placeholder="الدولة" value={upCountry} onChange={e=>setUpCountry(e.target.value)}
          style={{padding:'0.8rem',borderRadius:12,border:'1px solid #ddd'}}/>
        <input ref={fileRef} type="file" accept="video/mp4,video/webm,video/quicktime" aria-label="ملف الفيديو"/>
        <label><input type="checkbox" checked={rights} onChange={e=>setRights(e.target.checked)}/>
          {' '}الفيديو ده بتاعي أو معايا حق نشره، ومش منسوخ من تيك توك أو أي مصدر محمي.</label>
        <button className="btn btn-gold" disabled={busy} onClick={upload}>{busy?'جارٍ الرفع…':'ارفع للمراجعة'}</button>
        <p className="muted">قواعد النشر: محتوى أصلي بس، احترام الثقافات من غير سخرية أو تعميم، ومراجعة بشرية قبل الظهور. المخالف بيتحذف وحسابه ممكن يتحظر.</p>
      </div>
    </div>
  </Shell>;
}
