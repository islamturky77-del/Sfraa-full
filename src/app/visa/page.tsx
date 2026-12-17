'use client';
import { useMemo, useState } from 'react';
import { Shell } from '@/components/ui';
import { NATIONALITIES, DESTINATIONS, visaFor, VISA_UPDATED, VisaType } from '@/lib/travelSafety';
const LABEL: Record<VisaType,{t:string;e:string;c:string}> = {
  free:{t:'بدون فيزا',e:'✅',c:'#15803d'}, arrival:{t:'فيزا عند الوصول',e:'🛬',c:'#b45309'},
  evisa:{t:'فيزا إلكترونية',e:'💻',c:'#1d4ed8'}, prior:{t:'فيزا مسبقة',e:'🏛️',c:'#b91c1c'},
  unknown:{t:'تحقق من المصدر الرسمي',e:'❓',c:'#6b7280'},
};
export default function VisaPage(){
  const [nat,setNat]=useState('EG'); const [dest,setDest]=useState('TR');
  const r=useMemo(()=>visaFor(nat,dest),[nat,dest]); const d=DESTINATIONS[dest]; const l=LABEL[r.type];
  const sel={width:'100%',padding:'0.8rem',borderRadius:12,border:'1px solid #ddd',fontSize:'1rem'} as const;
  return <Shell>
    <h1>🛂 فحص الفيزا</h1>
    <p className="muted">اختار جنسيتك والدولة اللي رايحها، وهنقولك نوع الفيزا لجواز سفر عادي لغرض السياحة.</p>
    <div className="card" style={{display:'grid',gap:'1rem'}}>
      <label>جنسيتك<select aria-label="الجنسية" style={sel} value={nat} onChange={e=>setNat(e.target.value)}>
        {NATIONALITIES.map(([c,n])=><option key={c} value={c}>{n}</option>)}</select></label>
      <label>الدولة اللي رايحها<select aria-label="الدولة" style={sel} value={dest} onChange={e=>setDest(e.target.value)}>
        {Object.entries(DESTINATIONS).map(([c,v])=><option key={c} value={c}>{v.name}</option>)}</select></label>
      <div style={{textAlign:'center',padding:'1rem',borderRadius:16,background:'#f8fafc'}}>
        <div style={{fontSize:'2.4rem'}}>{l.e}</div>
        <div style={{fontSize:'1.5rem',fontWeight:800,color:l.c}}>{l.t}</div>
        <p>{r.note}</p>
        <p className="muted">آخر تحديث للبيانات: {VISA_UPDATED}</p>
        <a className="btn btn-gold" href={d.source} target="_blank" rel="noopener noreferrer">المصدر الرسمي لـ{d.name} ↗</a>
      </div>
      <p className="muted">⚠️ دي معلومة استرشادية وممكن تتغير في أي وقت، وشروط الإقامة أو جواز آخر أو نوع رحلة مختلف ممكن يغير النتيجة. تأكد دايمًا من المصدر الرسمي قبل حجز الطيران أو الفندق.</p>
    </div>
  </Shell>;
}
