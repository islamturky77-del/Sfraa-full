'use client';
import { useMemo, useState } from 'react';
import { Shell, ErrorBox } from '@/components/ui';
import { SCAM_ALERTS } from '@/lib/travelSafety';
export default function ScamShieldPage(){
  const countries=['الكل',...Array.from(new Set(SCAM_ALERTS.map(a=>a.country)))];
  const [country,setCountry]=useState('الكل'); const [q,setQ]=useState('');
  const [details,setDetails]=useState(''); const [msg,setMsg]=useState(''); const [err,setErr]=useState('');
  const items=useMemo(()=>SCAM_ALERTS.filter(a=>(country==='الكل'||a.country===country)&&
    (`${a.country} ${a.city} ${a.title} ${a.how}`.includes(q.trim()))),[country,q]);
  async function report(){
    setErr(''); setMsg('');
    if(details.trim().length<10){setErr('اكتب تفاصيل الحيلة في 10 حروف على الأقل');return;}
    const r=await fetch('/api/moderation/report',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({target_type:'scam',target_id:country==='الكل'?'general':country,reason:'بلاغ حيلة نصب',details})});
    const d=await r.json().catch(()=>({}));
    if(d.ok){setMsg('وصل بلاغك، شكرًا إنك بتحمي مسافرين تانيين 🛡️');setDetails('');}
    else setErr(d.error||'تعذر إرسال البلاغ، سجل دخولك وحاول تاني');
  }
  return <Shell>
    <h1>🛡️ درع النصب</h1>
    <p className="muted">أشهر حيل النصب على المسافرين وإزاي تتجنبها، قبل ما تقع فيها.</p>
    <div style={{display:'flex',gap:'0.6rem',flexWrap:'wrap',margin:'1rem 0'}}>
      {countries.map(c=><button key={c} className={c===country?'btn btn-gold':'btn'} onClick={()=>setCountry(c)}>{c}</button>)}
    </div>
    <input aria-label="بحث" placeholder="ابحث بمدينة أو حيلة…" value={q} onChange={e=>setQ(e.target.value)}
      style={{width:'100%',padding:'0.8rem',borderRadius:12,border:'1px solid #ddd',marginBottom:'1rem'}}/>
    {items.length===0?<div className="card">لا توجد تنبيهات مطابقة لبحثك.</div>:
      items.map((a,i)=><div className="card" key={i} style={{marginBottom:'0.8rem'}}>
        <strong>⚠️ {a.title}</strong> <span className="badge">{a.country} · {a.city}</span>
        <p><b>بيحصل إزاي؟</b> {a.how}</p><p><b>تتجنبه إزاي؟</b> {a.avoid}</p>
      </div>)}
    <div className="card">
      <h2>شفت حيلة نصب؟ بلّغ عنها</h2>
      <ErrorBox msg={err}/>{msg&&<p>{msg}</p>}
      <textarea aria-label="تفاصيل البلاغ" value={details} onChange={e=>setDetails(e.target.value)} rows={4}
        placeholder="الدولة والمدينة، وإيه اللي حصل بالضبط؟ من غير أسماء أو أرقام شخصية"
        style={{width:'100%',padding:'0.8rem',borderRadius:12,border:'1px solid #ddd'}}/>
      <p><button className="btn btn-gold" onClick={report}>إرسال البلاغ</button></p>
      <p className="muted">البلاغ بيتراجع قبل ما يتحول لتنبيه عام، عشان ما نظلمش حد.</p>
    </div>
  </Shell>;
}
